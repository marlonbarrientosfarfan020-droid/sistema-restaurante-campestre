"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  X,
  Clock,
  Phone,
  ChefHat,
  Utensils,
  Zap,
  QrCode,
} from "lucide-react";
import type { PublicProduct } from "@/services/public-menu.service";

interface ProductDetailModalProps {
  producto: PublicProduct | null;
  onClose: () => void;
}

export function ProductDetailModal({
  producto,
  onClose,
}: ProductDetailModalProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (producto) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [producto, onClose]);

  if (!producto) return null;

  const precioFormateado = `S/ ${Number(producto.precioVenta).toFixed(2)}`;
  const imagenSrc =
    !imageError && producto.imagenUrl
      ? producto.imagenUrl
      : "/img/logo-smartfast.jpg";

  const whatsappMessage = encodeURIComponent(
    `¡Hola SmartFast! Deseo consultar/pedir: "${producto.nombre}" (${precioFormateado}).`
  );
  const whatsappUrl = `https://wa.me/51987654321?text=${whatsappMessage}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center bg-[#0A1A30]/85 backdrop-blur-md p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] sm:max-h-[88vh] w-full sm:max-w-2xl overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[#0F2744] border border-white/15 text-white shadow-2xl flex flex-col animate-in slide-in-from-bottom-6 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-video w-full bg-[#0A1A30] overflow-hidden">
          <Image
            src={imagenSrc}
            alt={producto.nombre}
            fill
            className="object-cover object-center"
            onError={() => setImageError(true)}
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F2744] via-transparent to-black/60" />

          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0A1A30]/85 text-slate-200 hover:text-white border border-white/15 hover:border-[#F97316] backdrop-blur-md transition active:scale-95 cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X size={20} />
          </button>

          <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0A1A30]/90 backdrop-blur-md px-3.5 py-1 text-xs font-black uppercase tracking-wider text-[#FDBA74] border border-[#F97316]/30">
              <Zap size={12} className="text-[#F97316]" />
              {producto.categoria.nombre}
            </span>

            {producto.disponible ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/90 backdrop-blur-md px-3 py-1 text-xs font-bold text-emerald-400 border border-emerald-500/30">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Disponible hoy
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-950/90 backdrop-blur-md px-3 py-1 text-xs font-bold text-rose-400 border border-rose-500/30">
                Agotado por hoy
              </span>
            )}
          </div>

          <div className="absolute bottom-4 left-4 right-4 z-10 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#FDBA74] uppercase tracking-widest">
                Menú SmartFast
              </p>
              <h3 className="text-2xl sm:text-3xl font-black text-white drop-shadow-md">
                {producto.nombre}
              </h3>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[10px] uppercase font-bold text-slate-300 block">
                Precio
              </span>
              <span className="text-2xl sm:text-3xl font-black text-[#F97316] drop-shadow-md">
                {precioFormateado}
              </span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Utensils size={14} className="text-[#F97316]" />
              <span>Descripción</span>
            </h4>
            <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
              {producto.descripcion ||
                "Preparación rápida elaborada al momento con ingredientes seleccionados y estándares SmartFast."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-[#0A1A30] p-3.5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F97316]/15 text-[#F97316] border border-[#F97316]/30">
                <Clock size={18} />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">
                  Tiempo Estimado
                </p>
                <p className="text-sm font-black text-white">
                  {producto.tiempoPreparacion} minutos aprox
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0A1A30] p-3.5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <ChefHat size={18} />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">
                  Preparación
                </p>
                <p className="text-sm font-black text-white">100% al instante</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#F97316]/25 bg-[#0A1A30] p-4 flex items-start gap-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F97316]/20 text-[#F97316] border border-[#F97316]/30 shrink-0 mt-0.5">
              <QrCode size={18} />
            </div>
            <div className="text-xs sm:text-sm">
              <p className="font-bold text-[#FDBA74]">
                ¿Estás en el restaurante?
              </p>
              <p className="text-slate-300 mt-0.5">
                Escanea el código QR de tu mesa para enviar este pedido directo a cocina y seguir su estado al instante.
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 p-4 sm:p-5 bg-[#0A1A30] flex flex-col sm:flex-row items-center justify-between gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sf-btn-accent w-full sm:w-auto flex-1 flex items-center justify-center gap-2 rounded-2xl py-3.5 px-6 font-black text-sm"
          >
            <Phone size={17} />
            <span>Consultar / Pedir por WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 py-3.5 px-6 text-sm font-bold text-slate-200 transition active:scale-95 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
