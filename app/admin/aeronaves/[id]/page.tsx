import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  updateAeronave,
  deleteAeronave,
  createMantenimiento,
  deleteMantenimiento,
} from "../actions";
import { createActivo } from "../../activos/actions";
import {
  calcularVencimiento,
  ESTADO_LABEL,
  ESTADO_BADGE_CLASS,
} from "@/lib/mantenimiento-preventivo";
import { obtenerEstados } from "@/lib/estados";
import { obtenerClases, obtenerCategoriasDeEntidad } from "@/lib/clases";
import { ClaseCategoriaSelector } from "@/app/_components/clase-categoria-selector";

function toDateInput(value: Date | null | undefined) {
  return value ? value.toISOString().slice(0, 10) : "";
}

export default async function AeronaveDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [
    aeronave,
    relacionesMP,
    estados,
    clasesAeronave,
    categoriasAeronave,
    clasesActivo,
    categoriasActivo,
  ] = await Promise.all([
    prisma.aeronave.findUnique({
      where: { id },
      include: {
        activos: { orderBy: { clase: { nombre: "asc" } }, include: { clase: true } },
        mantenimientos: {
          orderBy: { fecha: "desc" },
          include: { activo: { include: { clase: true } } },
        },
      },
    }),
    prisma.activoMantenimientoPreventivo.findMany({
      where: { aeronaveId: id },
      include: {
        mantenimientoPreventivo: true,
        realizaciones: { orderBy: { fecha: "desc" }, take: 1 },
      },
    }),
    obtenerEstados("Aeronave"),
    obtenerClases("Aeronave"),
    obtenerCategoriasDeEntidad("Aeronave"),
    obtenerClases("Activo"),
    obtenerCategoriasDeEntidad("Activo"),
  ]);

  if (!aeronave) notFound();

  const mpConVencimiento = relacionesMP.map((relacion) => {
    const ultima = relacion.realizaciones[0] ?? null;
    const venc = calcularVencimiento({
      mp: relacion.mantenimientoPreventivo,
      activoHoras: aeronave.horasTSN,
      activoCiclos: aeronave.ciclosTSN,
      ultimaRealizacion: ultima
        ? { fecha: ultima.fecha, horas: ultima.horas, ciclos: ultima.ciclos }
        : null,
    });
    return { relacion, venc };
  });

  const updateAeronaveWithId = updateAeronave.bind(null, aeronave.id);
  const deleteAeronaveWithId = deleteAeronave.bind(null, aeronave.id);

  return (
    <div>
      <Link
        href="/admin/aeronaves"
        className="text-sm text-gris-500 hover:text-celeste-700"
      >
        ← Aeronaves
      </Link>

      <h1 className="mt-2 text-2xl font-semibold text-gris-900">
        {aeronave.matricula}
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="rounded-lg border border-gris-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-gris-900">
            Datos de la aeronave
          </h2>
          <form action={updateAeronaveWithId} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-gris-700">
                Matrícula *
              </label>
              <input
                name="matricula"
                required
                defaultValue={aeronave.matricula}
                className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm uppercase focus:border-celeste-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gris-700">
                Estado
              </label>
              <select
                name="estadoId"
                defaultValue={aeronave.estadoId ?? ""}
                className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
              >
                <option value="">Sin clasificar</option>
                {estados.map((estado) => (
                  <option key={estado.id} value={estado.id}>
                    {estado.status}
                  </option>
                ))}
              </select>
            </div>
            <ClaseCategoriaSelector
              clases={clasesAeronave}
              categorias={categoriasAeronave}
              claseIdInicial={aeronave.claseId ?? ""}
              categoriaIdInicial={aeronave.categoriaId ?? ""}
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Fabricante
                </label>
                <input
                  name="marca"
                  defaultValue={aeronave.marca ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Número de Parte
                </label>
                <input
                  name="modelo"
                  defaultValue={aeronave.modelo ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gris-700">
                Número de serie
              </label>
              <input
                name="numeroSerie"
                defaultValue={aeronave.numeroSerie ?? ""}
                className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gris-700">
                Fecha de fabricación
              </label>
              <input
                name="fechaFabricacion"
                type="date"
                defaultValue={toDateInput(aeronave.fechaFabricacion)}
                className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Horas TSN
                </label>
                <input
                  name="horasTSN"
                  type="number"
                  step="0.1"
                  defaultValue={aeronave.horasTSN ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Horas TSO
                </label>
                <input
                  name="horasTSO"
                  type="number"
                  step="0.1"
                  defaultValue={aeronave.horasTSO ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Ciclos TSN
                </label>
                <input
                  name="ciclosTSN"
                  type="number"
                  defaultValue={aeronave.ciclosTSN ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Ciclos TSO
                </label>
                <input
                  name="ciclosTSO"
                  type="number"
                  defaultValue={aeronave.ciclosTSO ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Meses TSN
                </label>
                <input
                  name="mesesTSN"
                  type="number"
                  defaultValue={aeronave.mesesTSN ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Meses TSO
                </label>
                <input
                  name="mesesTSO"
                  type="number"
                  defaultValue={aeronave.mesesTSO ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-md bg-celeste-700 py-2 text-sm font-medium text-white hover:bg-celeste-800"
            >
              Guardar cambios
            </button>
          </form>

          <form action={deleteAeronaveWithId} className="mt-3">
            <button
              type="submit"
              className="w-full rounded-md border border-red-200 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Eliminar aeronave
            </button>
          </form>
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-gris-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gris-900">
                Mantenimientos Preventivos
              </h2>
              <Link
                href="/admin/mantenimiento-preventivo/relacionar-mp"
                className="text-xs font-medium text-celeste-700 hover:underline"
              >
                Relacionar más MP
              </Link>
            </div>
            <p className="mt-1 text-xs text-gris-500">
              MP aplicados a la aeronave completa (ej. Recorrida General).
            </p>
            <ul className="mt-4 divide-y divide-gris-100">
              {mpConVencimiento.map(({ relacion, venc }) => (
                <li key={relacion.id} className="py-3">
                  <Link
                    href={`/admin/mantenimiento-preventivo/relacionar-mp/${relacion.id}`}
                    className="font-medium text-celeste-700 hover:underline"
                  >
                    {relacion.mantenimientoPreventivo.codigo}
                  </Link>{" "}
                  <span
                    className={`ml-1 rounded-full px-2 py-0.5 text-xs font-medium ${ESTADO_BADGE_CLASS[venc.estado]}`}
                  >
                    {ESTADO_LABEL[venc.estado]}
                  </span>
                  <p className="text-xs text-gris-500">
                    {relacion.mantenimientoPreventivo.descripcion}
                  </p>
                </li>
              ))}
              {mpConVencimiento.length === 0 && (
                <li className="py-3 text-sm text-gris-500">
                  Esta aeronave todavía no tiene MP relacionados.
                </li>
              )}
            </ul>
          </div>

          <div className="rounded-lg border border-gris-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-gris-900">
              Componentes
            </h2>
            <ul className="mt-4 divide-y divide-gris-100">
              {aeronave.activos.map((activo) => (
                <li key={activo.id} className="py-3">
                  <Link
                    href={`/admin/activos/${activo.id}`}
                    className="font-medium text-celeste-700 hover:underline"
                  >
                    {activo.clase.nombre}
                  </Link>
                  <p className="text-xs text-gris-500">
                    {[activo.marca, activo.modelo].filter(Boolean).join(" ") ||
                      "Sin marca/modelo cargado"}
                  </p>
                  <p className="mt-1">
                    {activo.montado ? (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                        Montado
                      </span>
                    ) : (
                      <span className="rounded-full bg-gris-100 px-2 py-0.5 text-xs text-gris-600">
                        En depósito
                      </span>
                    )}
                  </p>
                </li>
              ))}
              {aeronave.activos.length === 0 && (
                <li className="py-3 text-sm text-gris-500">
                  Todavía no hay componentes cargados.
                </li>
              )}
            </ul>
          </div>

          <div className="rounded-lg border border-gris-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-gris-900">
              Agregar componente
            </h2>
            <p className="mt-1 text-xs text-gris-500">
              Se agrega montado en esta aeronave. Para uno en depósito, usá la
              pantalla de Componentes.
            </p>
            <form action={createActivo} className="mt-4 space-y-3">
              <input type="hidden" name="aeronaveId" value={aeronave.id} />
              <input type="hidden" name="montado" value="true" />
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Descripción *
                </label>
                <textarea
                  name="descripcion"
                  required
                  rows={2}
                  maxLength={150}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gris-700">
                    Fabricante *
                  </label>
                  <input
                    name="marca"
                    required
                    className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gris-700">
                    Número de Parte *
                  </label>
                  <input
                    name="modelo"
                    required
                    className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Número de serie *
                </label>
                <input
                  name="numeroSerie"
                  required
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <ClaseCategoriaSelector
                clases={clasesActivo}
                categorias={categoriasActivo}
                claseRequerida
              />
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Fecha de fabricación
                </label>
                <input
                  name="fechaFabricacion"
                  type="date"
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gris-700">
                    Horas TSN
                  </label>
                  <input
                    name="horasTSN"
                    type="number"
                    step="0.1"
                    className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gris-700">
                    Horas TSO
                  </label>
                  <input
                    name="horasTSO"
                    type="number"
                    step="0.1"
                    className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gris-700">
                    Ciclos TSN
                  </label>
                  <input
                    name="ciclosTSN"
                    type="number"
                    className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gris-700">
                    Ciclos TSO
                  </label>
                  <input
                    name="ciclosTSO"
                    type="number"
                    className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gris-700">
                    Meses TSN
                  </label>
                  <input
                    name="mesesTSN"
                    type="number"
                    className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gris-700">
                    Meses TSO
                  </label>
                  <input
                    name="mesesTSO"
                    type="number"
                    className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-md bg-marron-600 py-2 text-sm font-medium text-white hover:bg-marron-700"
              >
                Agregar componente
              </button>
            </form>
          </div>

          <div className="rounded-lg border border-gris-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-gris-900">
              Historial de mantenimiento
            </h2>
            <ul className="mt-4 divide-y divide-gris-100">
              {aeronave.mantenimientos.map((registro) => (
                <li
                  key={registro.id}
                  className="flex items-start justify-between gap-4 py-3"
                >
                  <div>
                    <p className="text-sm text-gris-900">
                      {registro.descripcion}
                      {registro.activo && (
                        <span className="ml-2 rounded-full bg-gris-100 px-2 py-0.5 text-xs text-gris-600">
                          {registro.activo.clase.nombre}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gris-500">
                      {registro.fecha.toLocaleDateString("es-AR")}
                    </p>
                  </div>
                  <form action={deleteMantenimiento.bind(null, registro.id)}>
                    <button
                      type="submit"
                      className="text-xs font-medium text-red-500 hover:underline"
                    >
                      Eliminar
                    </button>
                  </form>
                </li>
              ))}
              {aeronave.mantenimientos.length === 0 && (
                <li className="py-3 text-sm text-gris-500">
                  Todavía no hay registros de mantenimiento.
                </li>
              )}
            </ul>
          </div>

          <div className="rounded-lg border border-gris-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-gris-900">
              Agregar registro
            </h2>
            <form action={createMantenimiento} className="mt-4 space-y-3">
              <input type="hidden" name="aeronaveId" value={aeronave.id} />
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Componente
                </label>
                <select
                  name="activoId"
                  defaultValue=""
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                >
                  <option value="">General (toda la aeronave)</option>
                  {aeronave.activos.map((activo) => (
                    <option key={activo.id} value={activo.id}>
                      {activo.clase.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Fecha *
                </label>
                <input
                  name="fecha"
                  type="date"
                  required
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Descripción *
                </label>
                <textarea
                  name="descripcion"
                  required
                  rows={3}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-md bg-marron-600 py-2 text-sm font-medium text-white hover:bg-marron-700"
              >
                Agregar registro
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
