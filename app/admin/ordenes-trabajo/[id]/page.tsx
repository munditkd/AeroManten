import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  PRIORIDADES_OT,
  PRIORIDAD_OT_LABEL,
  PRIORIDAD_OT_BADGE_CLASS,
} from "@/lib/ordenes-trabajo";
import { obtenerEstados, claseBadgeEstado } from "@/lib/estados";
import { obtenerClases, obtenerCategoriasDeEntidad } from "@/lib/clases";
import {
  updateOrdenTrabajo,
  deleteOrdenTrabajo,
  createTarea,
  updateTarea,
  deleteTarea,
  addTareaPieza,
  deleteTareaPieza,
} from "../actions";
import { ActionForm } from "@/app/_components/action-form";
import { ConfirmDeleteButton } from "@/app/_components/confirm-delete-button";
import { ClaseCategoriaSelector } from "@/app/_components/clase-categoria-selector";

function toDateInput(value: Date | null | undefined) {
  return value ? value.toISOString().slice(0, 10) : "";
}

export default async function OrdenTrabajoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [
    ot,
    aeronaves,
    activos,
    personal,
    mantenimientosPreventivos,
    estados,
    estadosTarea,
    piezas,
    clases,
    categorias,
  ] = await Promise.all([
    prisma.ordenTrabajo.findUnique({
      where: { id },
      include: {
        tareas: {
          orderBy: { createdAt: "asc" },
          include: {
            estado: true,
            personal: true,
            piezas: { orderBy: { createdAt: "asc" }, include: { pieza: true } },
          },
        },
        originador: true,
        estado: true,
      },
    }),
    prisma.aeronave.findMany({ orderBy: { matricula: "asc" } }),
    prisma.activo.findMany({
      orderBy: { clase: { nombre: "asc" } },
      include: { aeronave: true, clase: true },
    }),
    prisma.personal.findMany({ orderBy: [{ apellido: "asc" }, { nombre: "asc" }] }),
    prisma.mantenimientoPreventivo.findMany({ orderBy: { codigo: "asc" } }),
    obtenerEstados("OrdenTrabajo"),
    obtenerEstados("OrdenTrabajoTarea"),
    prisma.pieza.findMany({ orderBy: { nombre: "asc" } }),
    obtenerClases("OrdenTrabajo"),
    obtenerCategoriasDeEntidad("OrdenTrabajo"),
  ]);

  if (!ot) notFound();

  const updateOrdenTrabajoWithId = updateOrdenTrabajo.bind(null, ot.id);
  const deleteOrdenTrabajoWithId = deleteOrdenTrabajo.bind(null, ot.id);
  const createTareaWithId = createTarea.bind(null, ot.id);

  return (
    <div>
      <Link href="/admin/ordenes-trabajo" className="text-sm text-gris-500 hover:text-celeste-700">
        ← Órdenes de Trabajo
      </Link>

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold text-gris-900">{ot.codigo}</h1>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${claseBadgeEstado(ot.estado.rstatus)}`}
        >
          {ot.estado.status}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${PRIORIDAD_OT_BADGE_CLASS[ot.prioridad]}`}
        >
          {PRIORIDAD_OT_LABEL[ot.prioridad]}
        </span>
      </div>
      <p className="mt-1 text-sm text-gris-500">
        Actualizado {ot.updatedAt.toLocaleString("es-AR")}
        {ot.actualizadoPor ? ` por ${ot.actualizadoPor}` : ""}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={`/admin/ordenes-trabajo/${ot.id}/reporte/pdf`}
          className="rounded-md border border-gris-300 px-3 py-1.5 text-sm font-medium text-gris-700 hover:bg-gris-50"
        >
          Descargar PDF
        </a>
        <a
          href={`/admin/ordenes-trabajo/${ot.id}/reporte/excel`}
          className="rounded-md border border-gris-300 px-3 py-1.5 text-sm font-medium text-gris-700 hover:bg-gris-50"
        >
          Descargar Excel
        </a>
        <a
          href={`/admin/ordenes-trabajo/${ot.id}/reporte/jpg`}
          className="rounded-md border border-gris-300 px-3 py-1.5 text-sm font-medium text-gris-700 hover:bg-gris-50"
        >
          Descargar JPG
        </a>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="rounded-lg border border-gris-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-gris-900">Datos de la orden</h2>
          <ActionForm action={updateOrdenTrabajoWithId} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gris-700">Código</label>
                <input
                  disabled
                  value={ot.codigo}
                  className="mt-1 w-full rounded-md border border-gris-200 bg-gris-50 px-3 py-2 text-sm text-gris-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">Fecha *</label>
                <input
                  name="fecha"
                  type="date"
                  required
                  defaultValue={toDateInput(ot.fecha)}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gris-700">Descripción *</label>
              <textarea
                name="descripcion"
                required
                rows={2}
                defaultValue={ot.descripcion}
                className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
              />
            </div>

            <ClaseCategoriaSelector
              clases={clases}
              categorias={categorias}
              claseIdInicial={ot.claseId ?? ""}
              categoriaIdInicial={ot.categoriaId ?? ""}
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gris-700">Estado</label>
                <select
                  name="estadoId"
                  defaultValue={ot.estadoId}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                >
                  {estados.map((estado) => (
                    <option key={estado.id} value={estado.id}>
                      {estado.status}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">Prioridad</label>
                <select
                  name="prioridad"
                  defaultValue={ot.prioridad}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                >
                  {PRIORIDADES_OT.map((prioridad) => (
                    <option key={prioridad} value={prioridad}>
                      {PRIORIDAD_OT_LABEL[prioridad]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gris-700">Departamento</label>
              <input
                name="departamento"
                defaultValue={ot.departamento ?? ""}
                className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-gris-100 pt-3">
              <div>
                <label className="block text-xs font-medium text-gris-700">Aeronave</label>
                <select
                  name="aeronaveId"
                  defaultValue={ot.aeronaveId ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                >
                  <option value="">Sin aeronave</option>
                  {aeronaves.map((aeronave) => (
                    <option key={aeronave.id} value={aeronave.id}>
                      {aeronave.matricula}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">Componente</label>
                <select
                  name="activoId"
                  defaultValue={ot.activoId ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                >
                  <option value="">Sin componente específico</option>
                  {activos.map((activo) => (
                    <option key={activo.id} value={activo.id}>
                      {activo.clase.nombre} {activo.aeronave ? `(${activo.aeronave.matricula})` : "(depósito)"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gris-700">
                Plan de inspección / tarea (MP)
              </label>
              <select
                name="mantenimientoPreventivoId"
                defaultValue={ot.mantenimientoPreventivoId ?? ""}
                className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
              >
                <option value="">Sin plan asociado</option>
                {mantenimientosPreventivos.map((mp) => (
                  <option key={mp.id} value={mp.id}>
                    {mp.codigo} — {mp.descripcion}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gris-700">Originador</label>
                <input
                  disabled
                  value={
                    ot.originador
                      ? `${ot.originador.apellido}, ${ot.originador.nombre}`
                      : "Sin especificar"
                  }
                  className="mt-1 w-full rounded-md border border-gris-200 bg-gris-50 px-3 py-2 text-sm text-gris-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">Responsable</label>
                <select
                  name="responsableId"
                  defaultValue={ot.responsableId ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                >
                  <option value="">Sin asignar</option>
                  {personal.map((persona) => (
                    <option key={persona.id} value={persona.id}>
                      {persona.apellido}, {persona.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-gris-100 pt-3">
              <div>
                <label className="block text-xs font-medium text-gris-700">Fecha inicio</label>
                <input
                  name="fechaInicio"
                  type="date"
                  defaultValue={toDateInput(ot.fechaInicio)}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Fecha fin planificado
                </label>
                <input
                  name="fechaFinPlanificado"
                  type="date"
                  defaultValue={toDateInput(ot.fechaFinPlanificado)}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Duración estimada (hs)
                </label>
                <input
                  name="duracionEstimada"
                  type="number"
                  step="0.1"
                  defaultValue={ot.duracionEstimada ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">
                  Duración real (hs)
                </label>
                <input
                  name="duracionReal"
                  type="number"
                  step="0.1"
                  defaultValue={ot.duracionReal ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">Fecha cerrado</label>
                <input
                  name="fechaCerrado"
                  type="date"
                  defaultValue={toDateInput(ot.fechaCerrado)}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gris-700">Falla</label>
              <textarea
                name="falla"
                rows={2}
                defaultValue={ot.falla ?? ""}
                className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gris-700">Costo</label>
                <input
                  name="costo"
                  type="number"
                  step="0.01"
                  defaultValue={ot.costo ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gris-700">Hs totales</label>
                <input
                  name="hsTotales"
                  type="number"
                  step="0.1"
                  defaultValue={ot.hsTotales ?? ""}
                  className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gris-700">Comentarios</label>
              <textarea
                name="comentarios"
                rows={2}
                defaultValue={ot.comentarios ?? ""}
                className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-md bg-celeste-700 py-2 text-sm font-medium text-white hover:bg-celeste-800"
            >
              Guardar cambios
            </button>
          </ActionForm>

          <ActionForm action={deleteOrdenTrabajoWithId} className="mt-3">
            <button
              type="submit"
              className="w-full rounded-md border border-red-200 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Eliminar orden de trabajo
            </button>
          </ActionForm>
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-gris-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gris-900">Tareas</h2>
              <p className="text-xs text-gris-500">
                Para cerrar la OT, todas deben estar Realizadas o Canceladas.
              </p>
            </div>

            <div className="mt-4 space-y-3">
              {ot.tareas.map((tarea) => {
                const updateTareaWithId = updateTarea.bind(null, ot.id, tarea.id);
                const deleteTareaWithId = deleteTarea.bind(null, ot.id, tarea.id);

                return (
                  <details key={tarea.id} name="tarea-ot" className="rounded-lg border border-gris-200">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 hover:bg-gris-50">
                      <p className="text-sm font-medium text-gris-900">{tarea.descripcion}</p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${claseBadgeEstado(tarea.estado.rstatus)}`}
                      >
                        {tarea.estado.status}
                      </span>
                    </summary>

                    <div className="border-t border-gris-100 p-4">
                      <ActionForm action={updateTareaWithId} className="space-y-2">
                        <div>
                          <label className="block text-xs font-medium text-gris-700">
                            Descripción
                          </label>
                          <textarea
                            name="descripcion"
                            required
                            rows={2}
                            defaultValue={tarea.descripcion}
                            className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-medium text-gris-700">Estado</label>
                            <select
                              name="estadoId"
                              defaultValue={tarea.estadoId}
                              className="mt-1 w-full rounded-md border border-gris-300 px-2 py-1.5 text-sm focus:border-celeste-600 focus:outline-none"
                            >
                              {estadosTarea.map((estado) => (
                                <option key={estado.id} value={estado.id}>
                                  {estado.status}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gris-700">Operario</label>
                            <select
                              name="personalId"
                              defaultValue={tarea.personalId ?? ""}
                              className="mt-1 w-full rounded-md border border-gris-300 px-2 py-1.5 text-sm focus:border-celeste-600 focus:outline-none"
                            >
                              <option value="">Sin especificar</option>
                              {personal.map((persona) => (
                                <option key={persona.id} value={persona.id}>
                                  {persona.apellido}, {persona.nombre}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-xs font-medium text-gris-700">Fecha</label>
                            <input
                              name="fecha"
                              type="date"
                              defaultValue={toDateInput(tarea.fecha)}
                              className="mt-1 w-full rounded-md border border-gris-300 px-2 py-1.5 text-sm focus:border-celeste-600 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gris-700">Horas</label>
                            <input
                              name="horas"
                              type="number"
                              step="0.1"
                              defaultValue={tarea.horas ?? ""}
                              className="mt-1 w-full rounded-md border border-gris-300 px-2 py-1.5 text-sm focus:border-celeste-600 focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gris-700">Costo</label>
                            <input
                              name="costo"
                              type="number"
                              step="0.01"
                              defaultValue={tarea.costo ?? ""}
                              className="mt-1 w-full rounded-md border border-gris-300 px-2 py-1.5 text-sm focus:border-celeste-600 focus:outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gris-700">
                            Comentario
                          </label>
                          <textarea
                            name="comentarios"
                            rows={2}
                            defaultValue={tarea.comentarios ?? ""}
                            className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full rounded-md border border-gris-300 py-1.5 text-xs font-medium text-gris-700 hover:bg-gris-50"
                        >
                          Guardar tarea
                        </button>
                      </ActionForm>

                      <ActionForm action={deleteTareaWithId} className="mt-3">
                        <button
                          type="submit"
                          className="text-xs font-medium text-red-500 hover:underline"
                        >
                          Eliminar tarea
                        </button>
                      </ActionForm>

                      <div className="mt-4 border-t border-gris-100 pt-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gris-700">
                          Rotables y Consumibles utilizados
                        </p>
                        <ul className="mt-2 divide-y divide-gris-100">
                          {tarea.piezas.map((uso) => {
                            const deleteTareaPiezaWithId = deleteTareaPieza.bind(
                              null,
                              ot.id,
                              uso.id
                            );
                            return (
                              <li
                                key={uso.id}
                                className="flex items-center justify-between py-2 text-sm"
                              >
                                <span className="text-gris-700">
                                  {uso.pieza.nombre} — {uso.cantidad} {uso.pieza.unidadMedida}
                                </span>
                                <ConfirmDeleteButton
                                  action={deleteTareaPiezaWithId}
                                  mensaje={`¿Quitar "${uso.pieza.nombre}" de esta tarea? Se repone el stock.`}
                                  className="text-xs font-medium text-red-500 hover:underline"
                                >
                                  Quitar
                                </ConfirmDeleteButton>
                              </li>
                            );
                          })}
                          {tarea.piezas.length === 0 && (
                            <li className="py-2 text-sm text-gris-500">
                              Todavía no se usaron rotables y consumibles en esta tarea.
                            </li>
                          )}
                        </ul>

                        <ActionForm
                          action={addTareaPieza.bind(null, ot.id, tarea.id)}
                          className="mt-3 flex items-end gap-2"
                        >
                          <div className="flex-1">
                            <label className="block text-xs font-medium text-gris-700">
                              Pieza
                            </label>
                            <select
                              name="piezaId"
                              defaultValue=""
                              required
                              className="mt-1 w-full rounded-md border border-gris-300 px-2 py-1.5 text-sm focus:border-celeste-600 focus:outline-none"
                            >
                              <option value="" disabled>
                                Elegí un rotable y consumible
                              </option>
                              {piezas.map((pieza) => (
                                <option key={pieza.id} value={pieza.id}>
                                  {pieza.nombre} (stock: {pieza.stock} {pieza.unidadMedida})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="w-24">
                            <label className="block text-xs font-medium text-gris-700">
                              Cantidad
                            </label>
                            <input
                              name="cantidad"
                              type="number"
                              step="0.01"
                              required
                              className="mt-1 w-full rounded-md border border-gris-300 px-2 py-1.5 text-sm focus:border-celeste-600 focus:outline-none"
                            />
                          </div>
                          <button
                            type="submit"
                            className="rounded-md border border-celeste-700 px-3 py-1.5 text-xs font-medium text-celeste-700 hover:bg-celeste-50"
                          >
                            Agregar
                          </button>
                        </ActionForm>
                      </div>
                    </div>
                  </details>
                );
              })}
              {ot.tareas.length === 0 && (
                <p className="text-sm text-gris-500">Todavía no hay tareas cargadas en esta OT.</p>
              )}
            </div>

            <ActionForm action={createTareaWithId} className="mt-4 space-y-2 border-t border-gris-100 pt-4">
              <label className="block text-xs font-medium text-gris-700">Nueva tarea</label>
              <textarea
                name="descripcion"
                required
                rows={2}
                placeholder="Descripción de la tarea a realizar"
                className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-md bg-celeste-700 py-2 text-sm font-medium text-white hover:bg-celeste-800"
              >
                Agregar tarea
              </button>
            </ActionForm>
          </div>
        </div>
      </div>
    </div>
  );
}
