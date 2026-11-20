"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verificarPermiso } from "@/lib/permisos";
import { verificarSinReferencias } from "@/lib/eliminar-guard";

function str(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

function num(formData: FormData, key: string): number | undefined {
  const value = str(formData, key);
  if (value === undefined) return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

// Un valor vacío significa "sin relación" (null), no "no tocar el campo".
function optionalRelationId(formData: FormData, key: string): string | null {
  const value = formData.get(key);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function mantenimientoData(formData: FormData) {
  return {
    horas: num(formData, "horas"),
    ciclos: num(formData, "ciclos"),
    meses: num(formData, "meses"),
    personas: num(formData, "personas"),
    horasHombre: num(formData, "horasHombre"),
    categoriaId: optionalRelationId(formData, "categoriaId"),
  };
}

export async function createMantenimientoPreventivo(formData: FormData) {
  await verificarPermiso("insertar");

  const codigo = str(formData, "codigo");
  const descripcion = str(formData, "descripcion");
  const tarea = str(formData, "tarea");
  const claseId = str(formData, "claseId");
  if (!codigo || !descripcion || !tarea) {
    throw new Error("Código, descripción y tarea son obligatorios");
  }
  if (!claseId) {
    throw new Error("La clase (MP / BS / DA) es obligatoria");
  }

  try {
    await prisma.mantenimientoPreventivo.create({
      data: {
        codigo: codigo.toUpperCase(),
        descripcion,
        tarea,
        claseId,
        ...mantenimientoData(formData),
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error(`Ya existe un mantenimiento con el código ${codigo.toUpperCase()}`);
    }
    throw error;
  }

  revalidatePath("/admin/mantenimiento-preventivo");
}

export async function updateMantenimientoPreventivo(id: string, formData: FormData) {
  await verificarPermiso("modificar");

  const codigo = str(formData, "codigo");
  const descripcion = str(formData, "descripcion");
  const tarea = str(formData, "tarea");
  const claseId = str(formData, "claseId");
  if (!codigo || !descripcion || !tarea) {
    throw new Error("Código, descripción y tarea son obligatorios");
  }
  if (!claseId) {
    throw new Error("La clase (MP / BS / DA) es obligatoria");
  }

  try {
    await prisma.mantenimientoPreventivo.update({
      where: { id },
      data: {
        codigo: codigo.toUpperCase(),
        descripcion,
        tarea,
        claseId,
        ...mantenimientoData(formData),
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error(`Ya existe un mantenimiento con el código ${codigo.toUpperCase()}`);
    }
    throw error;
  }

  revalidatePath(`/admin/mantenimiento-preventivo/${id}`);
  revalidatePath("/admin/mantenimiento-preventivo");
}

export async function deleteMantenimientoPreventivo(id: string) {
  await verificarPermiso("borrar");

  const [relaciones, ordenesTrabajo] = await Promise.all([
    prisma.activoMantenimientoPreventivo.count({ where: { mantenimientoPreventivoId: id } }),
    prisma.ordenTrabajo.count({ where: { mantenimientoPreventivoId: id } }),
  ]);
  verificarSinReferencias([
    { nombre: "Componentes/Aeronaves relacionados", cantidad: relaciones },
    { nombre: "Órdenes de Trabajo", cantidad: ordenesTrabajo },
  ]);

  await prisma.mantenimientoPreventivo.delete({ where: { id } });
  revalidatePath("/admin/mantenimiento-preventivo");
  redirect("/admin/mantenimiento-preventivo");
}
