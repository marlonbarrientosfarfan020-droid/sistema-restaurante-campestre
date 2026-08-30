"use client";

import { BellRing, ReceiptText, Users } from "lucide-react";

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
    <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-slate-950/95 backdrop-blur-md text-white px-4 py-3.5 shadow-lg">
      <div className="mx-auto max-w-5xl flex items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
            {restauranteNombre}
          </span>
          <div className="flex items-center gap-2 mt-0.5">
            <h1 className="text-lg font-black text-white">{mesaNombre}</h1>
            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black text-emerald-300 border border-emerald-500/30">
              {zonaNombre}
            </span>
            <span className="hidden sm:flex items-center gap-1 text-[11px] text-slate-400">
              <Users size={12} />
              {capacidad}p
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Botón Llamar Mozo */}
          <button
            type="button"
            onClick={onLlamarMozo}
            disabled={llamandoMozo || mozoLlamado}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black transition ${
              mozoLlamado
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                : "bg-slate-800 text-slate-200 hover:bg-slate-700 active:scale-95"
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
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black transition ${
              cuentaSolicitada
                ? "bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/20"
                : "bg-emerald-600/90 text-white hover:bg-emerald-500 active:scale-95"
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
              className="flex items-center gap-1 rounded-xl bg-slate-800 px-3 py-2 text-xs font-black text-emerald-400 hover:bg-slate-700"
            >
              <span>{cantidadPedidos}</span>
              <span className="hidden sm:inline">pedidos</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
