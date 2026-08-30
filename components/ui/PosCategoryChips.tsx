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
            className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition active:scale-95 cursor-pointer select-none ${
              categoriaSeleccionada === "TODOS"
                ? "bg-[#B8643B] text-white shadow-xs"
                : "bg-[#FFFDF9] text-[#5D4037] border border-[#E8DAC2] hover:bg-[#F4E7CF]"
            }`}
          >
            <Utensils size={13} className={categoriaSeleccionada === "TODOS" ? "text-white" : "text-[#B8643B]"} />
            <span>Todos</span>
            {typeof totalTodos === "number" && (
              <span
                className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                  categoriaSeleccionada === "TODOS"
                    ? "bg-white/20 text-white"
                    : "bg-[#F4E7CF] text-[#5D4037]"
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
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition active:scale-95 cursor-pointer select-none ${
                activo
                  ? "bg-[#B8643B] text-white shadow-xs"
                  : "bg-[#FFFDF9] text-[#5D4037] border border-[#E8DAC2] hover:bg-[#F4E7CF]"
              }`}
            >
              {cat.icono}
              <span>{cat.nombre}</span>
              {typeof cat.cantidad === "number" && (
                <span
                  className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                    activo
                      ? "bg-white/20 text-white"
                      : "bg-[#F4E7CF] text-[#5D4037]"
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
