"use client";

import { UtensilsCrossed, RotateCcw } from "lucide-react";
import { ProductCardLuxury } from "./ProductCardLuxury";
import type { PublicProduct } from "@/services/public-menu.service";

interface MenuGridProps {
  productos: PublicProduct[];
  onOpenDetail: (producto: PublicProduct) => void;
  onResetFiltros: () => void;
}

export function MenuGrid({
  productos,
  onOpenDetail,
  onResetFiltros,
}: MenuGridProps) {
  if (productos.length === 0) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#0F2744]/60 p-12 text-center max-w-lg mx-auto my-12 backdrop-blur-sm">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F97316]/15 border border-[#F97316]/30 text-[#F97316] mx-auto mb-4">
          <UtensilsCrossed size={32} />
        </div>
        <h4 className="text-xl font-black text-white mb-2">
          No se encontraron productos
        </h4>
        <p className="text-sm text-slate-300 mb-6">
          No hay coincidencias con tu búsqueda o categoría seleccionada.
        </p>
        <button
          type="button"
          onClick={onResetFiltros}
          className="sf-btn-accent inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-xs font-black cursor-pointer"
        >
          <RotateCcw size={15} />
          <span>Ver todos los productos</span>
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-7">
      {productos.map((producto) => (
        <ProductCardLuxury
          key={producto.id}
          producto={producto}
          onOpenDetail={onOpenDetail}
        />
      ))}
    </div>
  );
}
