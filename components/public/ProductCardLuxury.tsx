"use client";

import { useState } from "react";
import Image from "next/image";
import { Clock, ChevronRight, Zap } from "lucide-react";
import type { PublicProduct } from "@/services/public-menu.service";

interface ProductCardLuxuryProps {
  producto: PublicProduct;
  onOpenDetail: (producto: PublicProduct) => void;
}

export function ProductCardLuxury({
  producto,
  onOpenDetail,
}: ProductCardLuxuryProps) {
  const [imageError, setImageError] = useState(false);

  const precioFormateado = `S/ ${Number(producto.precioVenta).toFixed(2)}`;

  const imagenSrc =
    !imageError && producto.imagenUrl
      ? producto.imagenUrl
      : "/img/logo-smartfast.jpg";

  return (
    <article
      onClick={() => onOpenDetail(producto)}
      className="group relative flex flex-col justify-between rounded-3xl border border-white/10 bg-[#0F2744]/85 backdrop-blur-md overflow-hidden shadow-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-[#F97316]/60 cursor-pointer"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0A1A30]">
        <Image
          src={imagenSrc}
          alt={producto.nombre}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
          className="object-cover object-center transition-transform duration-500 group-hover:scale-110"
          onError={() => setImageError(true)}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F2744] via-transparent to-black/30" />

        <div className="absolute top-3 left-3 z-10">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#0A1A30]/90 backdrop-blur-md px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#FDBA74] border border-[#F97316]/30 shadow-md">
            <Zap size={10} className="text-[#F97316]" />
            {producto.categoria.nombre}
          </span>
        </div>

        <div className="absolute top-3 right-3 z-10">
          {producto.disponible ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/85 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold text-emerald-400 border border-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Disponible
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-950/85 backdrop-blur-md px-2.5 py-1 text-[10px] font-bold text-rose-400 border border-rose-500/30">
              Agotado
            </span>
          )}
        </div>

        <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5 text-[11px] font-bold text-slate-200 bg-[#0A1A30]/85 backdrop-blur-md px-2.5 py-1 rounded-xl border border-white/10">
          <Clock size={12} className="text-[#F97316]" />
          <span>{producto.tiempoPreparacion} min</span>
        </div>
      </div>

      <div className="flex flex-col flex-1 p-5 justify-between">
        <div>
          <h4 className="text-lg sm:text-xl font-black text-white group-hover:text-[#FDBA74] transition-colors duration-200 line-clamp-1 mb-2">
            {producto.nombre}
          </h4>

          <p className="text-xs sm:text-sm text-slate-300 line-clamp-2 leading-relaxed mb-4">
            {producto.descripcion ||
              "Preparado al momento con ingredientes frescos y calidad SmartFast."}
          </p>
        </div>

        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Precio
            </p>
            <p className="text-xl sm:text-2xl font-black text-[#F97316]">
              {precioFormateado}
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetail(producto);
            }}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-white/10 hover:bg-[#F97316] hover:text-white border border-white/15 hover:border-[#F97316] px-3.5 py-2 text-xs font-black text-white transition-all duration-200 active:scale-95 group/btn cursor-pointer"
          >
            <span>Ver Detalle</span>
            <ChevronRight
              size={14}
              className="group-hover/btn:translate-x-0.5 transition-transform"
            />
          </button>
        </div>
      </div>
    </article>
  );
}
