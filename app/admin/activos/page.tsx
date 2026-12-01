import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { obtenerEstados } from "@/lib/estados";
import { obtenerClases, obtenerCategoriasDeEntidad } from "@/lib/clases";
import { obtenerDepositos, obtenerUbicaciones } from "@/lib/depositos";
import { createActivo } from "./actions";
import { FiltroPorAeronave } from "./montados-filter";
import { ClaseCategoriaSelector } from "@/app/_components/clase-categoria-selector";
import { AeronaveSelect, MontadoDepositoSelector } from "./aeronave-deposito-selector";

export default async function ActivosPage({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string; aeronaveId?: string }>;
}) {
  const { vista, aeronaveId } = await searchParams;

  let where: Prisma.ActivoWhereInput = {};
  if (vista === "deposito") {
    where = { montado: false };
  } else if (vista === "montados") {
    where = aeronaveId ? { aeronaveId, montado: true } : { montado: true };
  } else if (vista === "aeronave") {
    // Todos los componentes de una aeronave, montados y en depósito juntos.
    where = aeronaveId ? { aeronaveId } : {};
  }

  const [activos, aeronaves, estados, clases, categorias, depositos, ubicaciones] =
    await Promise.all([
      prisma.activo.findMany({
        where,
        orderBy: [{ aeronave: { matricula: "asc" } }, { clase: { nombre: "asc" } }],
        include: {
          aeronave: true,
          estado: true,
          clase: true,
          categoria: true,
          deposito: true,
          ubicacion: true,
        },
      }),
      prisma.aeronave.findMany({ orderBy: { matricula: "asc" } }),
      obtenerEstados("Activo"),
      obtenerClases("Activo"),
      obtenerCategoriasDeEntidad("Activo"),
      obtenerDepositos(),
      obtenerUbicaciones(),
    ]);

  const aeronaveSeleccionada = aeronaveId
    ? aeronaves.find((aeronave) => aeronave.id === aeronaveId)
    : undefined;

  let tituloListado = "Todos los Componentes";
  if (vista === "deposito") {
    tituloListado = "Componentes en Depósito";
  } else if (vista === "montados") {
    tituloListado = aeronaveSeleccionada
      ? `Componentes Montados sobre ${aeronaveSeleccionada.matricula}`
      : "Componentes Montados";
  } else if (vista === "aeronave") {
    tituloListado = aeronaveSeleccionada
      ? `Componentes de ${aeronaveSeleccionada.matricula}`
      : "Todos los Componentes";
  }

  const pill = (active: boolean) =>
    `rounded-md border px-3 py-1.5 text-sm font-medium ${
      active
        ? "border-celeste-700 bg-celeste-700 text-white"
        : "border-gris-300 text-gris-700 hover:bg-gris-50"
    }`;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gris-900">Componentes</h1>
      <p className="mt-1 text-sm text-gris-500">
        Componentes de las aeronaves: motores, hélices, transponders, etc. Un componente
        puede estar montado en una aeronave o en depósito como repuesto.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Link href="/admin/activos" className={pill(!vista)}>
              Todos los Componentes
            </Link>
            <FiltroPorAeronave
              label="Por aeronave"
              vista="aeronave"
              aeronaves={aeronaves}
              selectedAeronaveId={vista === "aeronave" ? aeronaveId : undefined}
              active={vista === "aeronave"}
            />
            <FiltroPorAeronave
              label="Componentes montados"
              vista="montados"
              todasLabel="Todas las matrículas"
              aeronaves={aeronaves}
              selectedAeronaveId={vista === "montados" ? aeronaveId : undefined}
              active={vista === "montados"}
            />
            <Link href="/admin/activos?vista=deposito" className={pill(vista === "deposito")}>
              Componentes en Depósito
            </Link>
          </div>

          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-gris-700">
            {tituloListado}
          </p>

          <div className="overflow-x-auto rounded-lg border border-gris-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gris-200 bg-gris-50 text-xs uppercase text-gris-500">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Aeronave</th>
                  <th className="px-4 py-3">Descripción</th>
                  <th className="px-4 py-3">Fabricante</th>
                  <th className="px-4 py-3">N° de Parte</th>
                  <th className="px-4 py-3">N° de serie</th>
                  <th className="px-4 py-3">Clase</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3">Montado</th>
                  <th className="px-4 py-3">Depósito</th>
                  <th className="px-4 py-3">Ubicación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gris-100">
                {activos.map((activo) => (
                  <tr key={activo.id} className="hover:bg-gris-50">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Link
                        href={`/admin/activos/${activo.id}`}
                        className="font-medium text-celeste-700 hover:underline"
                      >
                        {activo.codigo}
                      </Link>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {activo.aeronave ? (
                        <Link
                          href={`/admin/aeronaves/${activo.aeronaveId}`}
                          className="text-celeste-700 hover:underline"
                        >
                          {activo.aeronave.matricula}
                        </Link>
                      ) : (
                        <span className="text-gris-400">Sin asignar</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gris-600">
                      {activo.descripcion ? (
                        <Link
                          href={`/admin/activos/${activo.id}`}
                          className="hover:underline"
                        >
                          {activo.descripcion}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 text-gris-600 whitespace-nowrap">
                      {activo.marca ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-gris-600 whitespace-nowrap">
                      {activo.modelo ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-gris-600 whitespace-nowrap">
                      {activo.numeroSerie ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-gris-600 whitespace-nowrap">
                      {activo.clase.nombre}
                    </td>
                    <td className="px-4 py-3 text-gris-600 whitespace-nowrap">
                      {activo.categoria?.nombre ?? "—"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {activo.montado ? (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                          Montado
                        </span>
                      ) : (
                        <span className="rounded-full bg-gris-100 px-2 py-0.5 text-xs text-gris-600">
                          En depósito
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gris-600 whitespace-nowrap">
                      {activo.deposito?.nombre ?? "—"}
                    </td>
                    <td
                      className="px-4 py-3 text-gris-600 whitespace-nowrap"
                      title={activo.ubicacion?.descripcion ?? undefined}
                    >
                      {activo.ubicacion?.codigo ?? "—"}
                    </td>
                  </tr>
                ))}
                {activos.length === 0 && (
                  <tr>
                    <td
                      colSpan={11}
                      className="px-4 py-6 text-center text-gris-500"
                    >
                      {vista === "deposito"
                        ? "No hay componentes en depósito."
                        : vista === "montados"
                          ? "No hay componentes montados con ese filtro."
                          : "Todavía no hay componentes cargados."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="rounded-lg border border-gris-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-gris-900">
              Nuevo componente
            </h2>
            {clases.length === 0 && (
              <p className="mt-4 text-sm text-gris-500">
                Primero tenés que{" "}
                <Link href="/admin/clases" className="text-celeste-700 hover:underline">
                  crear una Clase para Componentes
                </Link>
                .
              </p>
            )}
            {depositos.length === 0 && (
              <p className="mt-4 text-sm text-gris-500">
                Primero tenés que{" "}
                <Link href="/admin/depositos" className="text-celeste-700 hover:underline">
                  crear un Depósito
                </Link>
                .
              </p>
            )}
            <form action={createActivo} className="mt-4 space-y-3">
                <AeronaveSelect aeronaves={aeronaves} />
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
                <ClaseCategoriaSelector clases={clases} categorias={categorias} claseRequerida />
                <div>
                  <label className="block text-xs font-medium text-gris-700">
                    Estado
                  </label>
                  <select
                    name="estadoId"
                    defaultValue=""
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
                <MontadoDepositoSelector
                  depositos={depositos}
                  ubicaciones={ubicaciones}
                />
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
                  className="w-full rounded-md bg-celeste-700 py-2 text-sm font-medium text-white hover:bg-celeste-800"
                >
                  Crear componente
                </button>
              </form>
          </div>
        </div>
      </div>
    </div>
  );
}
