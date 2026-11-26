"use client";

import { BellRing, ReceiptText, Users, History } from "lucide-react";
import { SmartFastLogo } from "@/components/brand/SmartFastLogo";

interface MenuQrHeaderProps {
  restauranteNombre: string;
  mesaNombre: string;
  zonaNombre: string;
  capacidad: number;
  cuentaSolicitada: boolean;
  mozoLlamado: boolean;
  solicitandoCuenta: boolean;
  llamandoMozo: boolean;
  onLlamarMozo: () => void;
  onPedirCuenta: () => void;
  onVerHistorial: () => void;
  cantidadPedidos: number;
}

export function MenuQrHeader({
  restauranteNombre,
  mesaNombre,
  zonaNombre,
  capacidad,
  cuentaSolicitada,
  mozoLlamado,
  solicitandoCuenta,
  llamandoMozo,
  onLlamarMozo,
  onPedirCuenta,
  onVerHistorial,
  cantidadPedidos,
}: MenuQrHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A1A30]/95 backdrop-blur-md text-white px-4 py-3 shadow-lg">
      <div className="mx-auto max-w-5xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <SmartFastLogo size="xs" tone="dark" showWordmark={false} />
          <div className="min-w-0">
            <span className="block text-[10px] font-black uppercase tracking-[0.16em] text-[#FDBA74] truncate">
              {restauranteNombre} · QR Mesa
            </span>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <h1 className="text-base sm:text-lg font-black text-white leading-none">
                {mesaNombre}
              </h1>
              <span className="rounded-full bg-[#F97316]/20 px-2 py-0.5 text-[10px] font-extrabold text-[#FDBA74] border border-[#F97316]/35">
                {zonaNombre}
              </span>
              <span className="hidden sm:flex items-center gap-1 text-[11px] text-slate-300 font-medium">
                <Users size={12} />
                {capacidad}p
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Botón Llamar Mozo */}
          <button
            type="button"
            onClick={onLlamarMozo}
            disabled={llamandoMozo || mozoLlamado}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
              mozoLlamado
                ? "bg-[#FFF7ED]/15 text-[#FDBA74] border border-[#F97316]/40"
                : "bg-white/10 text-slate-100 hover:bg-white/15 active:scale-95"
            }`}
          >
            <BellRing size={14} className={llamandoMozo ? "animate-bounce" : ""} />
            <span className="hidden sm:inline">
              {mozoLlamado ? "Mozo Notificado" : "Llamar Mozo"}
            </span>
          </button>

          {/* Botón Pedir Cuenta */}
          <button
            type="button"
            onClick={onPedirCuenta}
            disabled={solicitandoCuenta || cuentaSolicitada}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
              cuentaSolicitada
                ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20"
                : "bg-[#F97316] text-white hover:bg-[#EA580C] active:scale-95 shadow-sm shadow-[#F97316]/30"
            }`}
          >
            <ReceiptText size={14} />
            <span className="hidden sm:inline">
              {cuentaSolicitada ? "Cuenta Pedida" : "Pedir Cuenta"}
            </span>
          </button>

          {/* Ver pedidos acumulados */}
          {cantidadPedidos > 0 && (
            <button
              type="button"
              onClick={onVerHistorial}
              className="flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-extrabold text-white hover:bg-white/15 transition cursor-pointer"
            >
              <History size={13} className="text-[#FDBA74]" />
              <span>{cantidadPedidos}</span>
              <span className="hidden sm:inline">pedidos</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
