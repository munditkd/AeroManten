"use client";

import { useState } from "react";

type Aeronave = { id: string; matricula: string };
type Deposito = { id: string; nombre: string };
type Ubicacion = { id: string; codigo: string; depositoId: string; descripcion?: string | null };

// El componente SIEMPRE pertenece a una aeronave (campo obligatorio). El
// server vuelve a validar esto sin importar lo que mande el cliente (ver
// createActivo/updateActivo). Va primero en el formulario de carga.
export function AeronaveSelect({
  aeronaves,
  aeronaveIdInicial = "",
}: {
  aeronaves: Aeronave[];
  aeronaveIdInicial?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gris-700">Aeronave *</label>
      <select
        name="aeronaveId"
        required
        defaultValue={aeronaveIdInicial}
        className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
      >
        <option value="" disabled>
          Seleccioná la aeronave
        </option>
        {aeronaves.map((aeronave) => (
          <option key={aeronave.id} value={aeronave.id}>
            {aeronave.matricula}
          </option>
        ))}
      </select>
      <p className="mt-1 text-xs text-gris-400">
        Aeronave a la que pertenece el componente, aunque esté en depósito.
      </p>
    </div>
  );
}

// La casilla "Montado" define si el componente está instalado en su aeronave
// (sin depósito) o guardado en depósito como repuesto. Depósito y ubicación
// son opcionales. El server vuelve a forzar depósito/ubicación a null si está
// montado (ver depositoUbicacionData).
export function MontadoDepositoSelector({
  depositos,
  ubicaciones,
  montadoInicial = false,
  depositoIdInicial,
  ubicacionIdInicial = "",
}: {
  depositos: Deposito[];
  ubicaciones: Ubicacion[];
  montadoInicial?: boolean;
  depositoIdInicial?: string;
  ubicacionIdInicial?: string;
}) {
  const [montado, setMontado] = useState(montadoInicial);

  const defaultDepositoId = depositoIdInicial ?? "";
  const [depositoId, setDepositoId] = useState(defaultDepositoId);
  const ubicacionesFiltradas = ubicaciones.filter((u) => u.depositoId === depositoId);

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm text-gris-700">
        <input
          type="checkbox"
          name="montado"
          value="true"
          checked={montado}
          onChange={(e) => setMontado(e.target.checked)}
          className="h-4 w-4 rounded border-gris-300 text-celeste-700 focus:ring-celeste-600"
        />
        Montado en la aeronave
      </label>

      {montado ? (
        <p className="rounded-md bg-gris-50 px-3 py-2 text-xs text-gris-500">
          Al estar montado en la aeronave, este componente no tiene depósito ni ubicación.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gris-700">Depósito</label>
            <select
              name="depositoId"
              value={depositoId}
              onChange={(e) => setDepositoId(e.target.value)}
              className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none"
            >
              <option value="">Sin depósito</option>
              {depositos.map((deposito) => (
                <option key={deposito.id} value={deposito.id}>
                  {deposito.nombre}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gris-700">Ubicación</label>
            <select
              key={depositoId}
              name="ubicacionId"
              defaultValue={depositoId === defaultDepositoId ? ubicacionIdInicial : ""}
              disabled={!depositoId}
              className="mt-1 w-full rounded-md border border-gris-300 px-3 py-2 text-sm focus:border-celeste-600 focus:outline-none disabled:bg-gris-50"
            >
              <option value="">Sin ubicación</option>
              {ubicacionesFiltradas.map((ubicacion) => (
                <option key={ubicacion.id} value={ubicacion.id}>
                  {ubicacion.codigo}
                  {ubicacion.descripcion ? ` — ${ubicacion.descripcion}` : ""}
                </option>
              ))}
            </select>
            {depositoId && ubicacionesFiltradas.length === 0 && (
              <p className="mt-1 text-xs text-gris-400">
                Este depósito todavía no tiene ubicaciones.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
