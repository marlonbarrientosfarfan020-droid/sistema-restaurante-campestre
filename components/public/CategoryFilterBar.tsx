"use client";

import { useRef } from "react";
import { Search, X, UtensilsCrossed, Zap } from "lucide-react";
import type { PublicCategory } from "@/services/public-menu.service";

interface CategoryFilterBarProps {
  categorias: PublicCategory[];
  categoriaSeleccionada: string;
  onSelectCategoria: (categoriaId: string) => void;
  busqueda: string;
  onBusquedaChange: (valor: string) => void;
  totalPlatos: number;
}

export function CategoryFilterBar({
  categorias,
  categoriaSeleccionada,
  onSelectCategoria,
  busqueda,
  onBusquedaChange,
  totalPlatos,
}: CategoryFilterBarProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="sticky top-[68px] z-30 bg-[#0A1A30]/95 backdrop-blur-xl border-b border-white/10 shadow-2xl py-4 transition-all duration-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F97316]/15 border border-[#F97316]/30 text-[#F97316]">
              <UtensilsCrossed size={17} />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Carta Digital SmartFast</h3>
              <p className="text-xs text-slate-400">
                {totalPlatos} {totalPlatos === 1 ? "producto disponible" : "productos y bebidas disponibles"}
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-80">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => onBusquedaChange(e.target.value)}
              placeholder="Buscar plato, combo o bebida..."
              className="w-full rounded-2xl border border-white/15 bg-[#0F2744] pl-10 pr-9 py-2.5 text-xs sm:text-sm text-white placeholder-slate-400 outline-none transition focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/30"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => onBusquedaChange("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                aria-label="Limpiar búsqueda"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none scroll-smooth"
        >
          <button
            type="button"
            onClick={() => onSelectCategoria("TODOS")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-black whitespace-nowrap transition-all duration-200 active:scale-95 shrink-0 cursor-pointer ${
              categoriaSeleccionada === "TODOS"
                ? "bg-[#F97316] text-white shadow-lg shadow-[#F97316]/25"
                : "bg-[#0F2744] border border-white/10 text-slate-300 hover:border-[#F97316]/50 hover:text-white"
            }`}
          >
            <Zap size={14} />
            <span>Todos</span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                categoriaSeleccionada === "TODOS"
                  ? "bg-white/20 text-white"
                  : "bg-white/10 text-slate-300"
              }`}
            >
              {totalPlatos}
            </span>
          </button>

          {categorias.map((cat) => {
            const activo = categoriaSeleccionada === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategoria(cat.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all duration-200 active:scale-95 shrink-0 cursor-pointer ${
                  activo
                    ? "bg-[#F97316] text-white font-black shadow-lg shadow-[#F97316]/25"
                    : "bg-[#0F2744] border border-white/10 text-slate-300 hover:border-[#F97316]/50 hover:text-white"
                }`}
              >
                <span>{cat.nombre}</span>
                {cat.totalProductos > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                      activo ? "bg-white/20 text-white" : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {cat.totalProductos}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
