"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  History,
  ReceiptText,
  Users,
  WalletCards,
} from "lucide-react";
import { formatearMoneda } from "@/lib/formatters";

interface MozoMesaHeaderProps {
  mesaNombre: string;
  zonaNombre: string;
  cantidadPersonas?: number;
  cantidadPedidos: number;
  totalConsumo: number | string;
  cuentaSolicitada: boolean;
  onVerPedidos: () => void;
  onVerConsumo: () => void;
  onPedirCuenta: () => void;
  onVolver?: () => void;
}

export function MozoMesaHeader({
  mesaNombre,
  zonaNombre,
  cantidadPersonas = 1,
  cantidadPedidos,
  totalConsumo,
  cuentaSolicitada,
  onVerPedidos,
  onVerConsumo,
  onPedirCuenta,
  onVolver,
}: MozoMesaHeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-slate-950 px-3 py-2.5 sm:px-4 sm:py-3 text-white shadow-xl border-b border-slate-800/80">
      <div className="mx-auto max-w-6xl space-y-2">
        {/* Fila 1: Navegación + Mesa y Zona */}
        <div className="flex items-center justify-between gap-3">
          {onVolver ? (
            <button
              type="button"
              onClick={onVolver}
              className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-black text-white hover:bg-white/20 active:scale-95 transition cursor-pointer shrink-0"
            >
              <ArrowLeft size={16} />
              <span>Mis Mesas</span>
            </button>
          ) : (
            <Link
              href="/dashboard/mozo"
              className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-black text-white hover:bg-white/20 active:scale-95 transition shrink-0"
            >
              <ArrowLeft size={16} />
              <span>Mis Mesas</span>
            </Link>
          )}

          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline-block rounded-lg bg-amber-500/15 px-2 py-0.5 text-[10px] font-black uppercase text-amber-400 border border-amber-500/30 truncate">
              {zonaNombre}
            </span>

            <h1 className="text-lg sm:text-xl font-black text-white truncate">
              {mesaNombre}
            </h1>

            <span className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-300 shrink-0">
              <Users size={12} className="text-amber-400" />
              <span>{cantidadPersonas}</span>
            </span>
          </div>
        </div>

        {/* Fila 2: Chips Táctiles de Métricas y Acciones Rápidas */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-0.5">
          {/* Chip Consumo Actual / Pre-cuenta */}
          <button
            type="button"
            onClick={onVerConsumo}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-950/70 border border-emerald-700/60 px-3 py-1.5 text-xs font-black text-emerald-300 transition hover:bg-emerald-900/60 active:scale-95 cursor-pointer shrink-0"
            title="Ver consumo y pre-cuenta"
          >
            <ReceiptText size={14} className="text-emerald-400" />
            <span>Consumo: {formatearMoneda(totalConsumo)}</span>
          </button>

          {/* Chip Historial de Pedidos */}
          <button
            type="button"
            onClick={onVerPedidos}
            className="flex items-center gap-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-slate-850 active:scale-95 cursor-pointer shrink-0"
            title="Ver comandas enviadas"
          >
            <History size={14} className="text-sky-400" />
            <span>{cantidadPedidos} {cantidadPedidos === 1 ? "pedido" : "pedidos"}</span>
          </button>

          {/* Chip Pedir Cuenta / Cuenta Solicitada */}
          {!cuentaSolicitada ? (
            <button
              type="button"
              onClick={onPedirCuenta}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 px-3 py-1.5 text-xs font-black text-white shadow-sm shadow-blue-500/20 transition active:scale-95 cursor-pointer shrink-0 ml-auto"
            >
              <WalletCards size={14} />
              <span>Pedir Cuenta</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl bg-blue-950/90 border border-blue-600/80 px-3 py-1.5 text-xs font-black text-blue-300 shrink-0 ml-auto">
              <CheckCircle2 size={13} className="text-blue-400" />
              <span>Cuenta Pedida</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
