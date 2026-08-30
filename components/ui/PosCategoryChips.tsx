"use client";

import React, { useRef } from "react";
import { Utensils } from "lucide-react";

export type CategoryChipItem = {
  id: string;
  nombre: string;
  icono?: React.ReactNode;
  cantidad?: number;
};

interface PosCategoryChipsProps {
  categorias: CategoryChipItem[];
  categoriaSeleccionada: string;
  onSeleccionar: (id: string) => void;
  mostrarTodos?: boolean;
  totalTodos?: number;
}

export function PosCategoryChips({
  categorias,
  categoriaSeleccionada,
  onSeleccionar,
  mostrarTodos = true,
  totalTodos,
}: PosCategoryChipsProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative w-full">
      <div
        ref={containerRef}
        className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none py-1 px-0.5 touch-pan-x"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {mostrarTodos && (
          <button
            type="button"
            onClick={() => onSeleccionar("TODOS")}
            className={`flex shrink-0 items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-black transition active:scale-95 cursor-pointer select-none ${
              categoriaSeleccionada === "TODOS"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20"
                : "bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-50"
            }`}
          >
            <Utensils size={14} className={categoriaSeleccionada === "TODOS" ? "text-slate-950" : "text-amber-500"} />
            <span>Todos</span>
            {typeof totalTodos === "number" && (
              <span
                className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                  categoriaSeleccionada === "TODOS"
                    ? "bg-slate-950/15 text-slate-950"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {totalTodos}
              </span>
            )}
          </button>
        )}

        {categorias.map((cat) => {
          const activo = categoriaSeleccionada === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSeleccionar(cat.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-black transition active:scale-95 cursor-pointer select-none ${
                activo
                  ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20"
                  : "bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-50"
              }`}
            >
              {cat.icono}
              <span>{cat.nombre}</span>
              {typeof cat.cantidad === "number" && (
                <span
                  className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                    activo
                      ? "bg-slate-950/15 text-slate-950"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {cat.cantidad}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
