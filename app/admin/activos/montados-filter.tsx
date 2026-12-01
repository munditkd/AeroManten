"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Filtro desplegable por matrícula de aeronave. Reutilizable para distintas
// vistas del listado de Componentes (montados, o todos los de una aeronave).
export function FiltroPorAeronave({
  label,
  vista,
  todasLabel,
  aeronaves,
  selectedAeronaveId,
  active,
}: {
  label: string;
  vista: string;
  // Texto de la opción "sin filtrar por matrícula". Si no se pasa, no se
  // muestra esa opción (ej. cuando ya existe un botón "Todos" aparte).
  todasLabel?: string;
  aeronaves: { id: string; matricula: string }[];
  selectedAeronaveId?: string;
  active: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
          active
            ? "border-celeste-700 bg-celeste-700 text-white"
            : "border-gris-300 text-gris-700 hover:bg-gris-50"
        }`}
      >
        {label}
      </button>

      {open && (
        <div className="absolute left-0 z-20 mt-2 w-56 rounded-md border border-gris-200 bg-white py-1 shadow-lg">
          {todasLabel && (
            <Link
              href={`/admin/activos?vista=${vista}`}
              onClick={() => setOpen(false)}
              className={`block px-4 py-2 text-sm hover:bg-gris-50 hover:text-celeste-700 ${
                active && !selectedAeronaveId ? "font-medium text-celeste-700" : "text-gris-700"
              }`}
            >
              {todasLabel}
            </Link>
          )}
          {aeronaves.map((aeronave) => (
            <Link
              key={aeronave.id}
              href={`/admin/activos?vista=${vista}&aeronaveId=${aeronave.id}`}
              onClick={() => setOpen(false)}
              className={`block px-4 py-2 text-sm hover:bg-gris-50 hover:text-celeste-700 ${
                selectedAeronaveId === aeronave.id
                  ? "font-medium text-celeste-700"
                  : "text-gris-700"
              }`}
            >
              {aeronave.matricula}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
