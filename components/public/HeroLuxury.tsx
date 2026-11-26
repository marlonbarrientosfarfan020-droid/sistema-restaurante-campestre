"use client";

import Link from "next/link";
import {
  ChevronDown,
  Clock,
  MapPin,
  QrCode,
  Sparkles,
  UtensilsCrossed,
  Zap,
} from "lucide-react";

export function HeroLuxury() {
  return (
    <section
      id="inicio"
      className="relative min-h-[88vh] sm:min-h-[92vh] flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#0A1A30] via-[#0F2744] to-[#0A1A30] pt-24"
    >
      {/* Malla tecnológica sutil */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(#38BDF8 1px, transparent 1px), radial-gradient(#F97316 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          backgroundPosition: "0 0, 20px 20px",
        }}
      />
      <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#F97316]/15 rounded-full blur-3xl" />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center py-12 sm:py-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#F97316]/40 bg-[#F97316]/15 px-4 py-2 text-xs sm:text-sm font-bold text-[#FDBA74] backdrop-blur-md shadow-lg mb-6 animate-in fade-in slide-in-from-bottom-3 duration-500">
          <Zap size={16} className="text-[#F97316]" />
          <span>SMARTFAST · COMIDA RÁPIDA E INTELIGENTE</span>
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight text-white leading-[1.06] mb-6">
          Ordena inteligente,{" "}
          <span className="bg-gradient-to-r from-[#F97316] via-[#FB923C] to-amber-300 bg-clip-text text-transparent">
            disfruta al instante
          </span>
        </h1>

        <p className="mx-auto max-w-2xl text-base sm:text-xl text-slate-300 font-normal leading-relaxed mb-10">
          Explora nuestra carta digital actualizada en tiempo real, escanea el código QR de tu mesa y envía tu pedido directo a cocina sin filas ni demoras.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Link
            href="#carta"
            className="sf-btn-accent w-full sm:w-auto inline-flex items-center justify-center gap-3 rounded-2xl px-8 py-4 text-base font-black"
          >
            <UtensilsCrossed size={20} />
            <span>Explorar Carta Digital</span>
          </Link>

          <Link
            href="#ubicacion"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/5 hover:bg-white/15 hover:border-[#F97316]/60 px-7 py-4 text-base font-bold text-slate-200 backdrop-blur-md transition"
          >
            <MapPin size={18} className="text-[#F97316]" />
            <span>Ubicación y Horarios</span>
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-6 max-w-3xl mx-auto border-t border-white/10 pt-8">
          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-3 sm:p-4 text-center">
            <Clock className="mx-auto text-[#F97316] mb-1.5" size={22} />
            <p className="text-lg sm:text-2xl font-black text-white">~15 min</p>
            <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
              Preparación Ágil
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-3 sm:p-4 text-center">
            <QrCode className="mx-auto text-sky-400 mb-1.5" size={22} />
            <p className="text-lg sm:text-2xl font-black text-white">QR en Mesa</p>
            <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
              Autoservicio Digital
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-3 sm:p-4 text-center">
            <Sparkles className="mx-auto text-emerald-400 mb-1.5" size={22} />
            <p className="text-lg sm:text-2xl font-black text-white">En Vivo</p>
            <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
              Stock y Precios
            </p>
          </div>
        </div>
      </div>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 text-slate-400 animate-bounce">
        <Link href="#carta" aria-label="Ir a la carta">
          <ChevronDown size={28} className="text-[#F97316] hover:text-white transition" />
        </Link>
      </div>
    </section>
  );
}
