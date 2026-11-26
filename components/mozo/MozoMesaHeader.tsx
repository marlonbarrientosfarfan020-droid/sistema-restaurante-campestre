"use client";

import React from "react";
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
    <header className="sticky top-0 z-30 bg-[#0A1A30] px-3 py-2.5 sm:px-4 sm:py-3 text-white shadow-md border-b border-white/10">
      <div className="mx-auto max-w-6xl space-y-2">
        {/* Fila 1: Navegación + Mesa y Zona */}
        <div className="flex items-center justify-between gap-3">
          {onVolver ? (
            <button
              type="button"
              onClick={onVolver}
              className="flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/10 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-white/20 active:scale-95 transition cursor-pointer shrink-0"
            >
              <ArrowLeft size={15} />
              <span>Mis Mesas</span>
            </button>
          ) : (
            <Link
              href="/dashboard/mozo"
              className="flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/10 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-white/20 active:scale-95 transition shrink-0"
            >
              <ArrowLeft size={15} />
              <span>Mis Mesas</span>
            </Link>
          )}

          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline-block rounded-lg bg-[#F97316]/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#FDBA74] border border-[#F97316]/40 truncate">
              {zonaNombre}
            </span>

            <h1 className="text-base sm:text-lg font-black text-white truncate">
              {mesaNombre}
            </h1>

            <span className="flex items-center gap-1 rounded-lg bg-white/10 px-2 py-0.5 text-[11px] font-bold text-slate-200 shrink-0">
              <Users size={12} className="text-[#F97316]" />
              <span>{cantidadPersonas}</span>
            </span>
          </div>
        </div>

        {/* Fila 2: Chips Táctiles de Métricas y Acciones Rápidas */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-0.5">
          {/* Chip Consumo Actual */}
          <button
            type="button"
            onClick={onVerConsumo}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600/25 border border-emerald-500/40 px-3 py-1.5 text-xs font-extrabold text-emerald-200 transition hover:bg-emerald-600/35 active:scale-95 cursor-pointer shrink-0 shadow-2xs"
            title="Ver consumo y pre-cuenta"
          >
            <ReceiptText size={14} className="text-emerald-300" />
            <span>Consumo: {formatearMoneda(totalConsumo)}</span>
          </button>

          {/* Chip Historial de Pedidos */}
          <button
            type="button"
            onClick={onVerPedidos}
            className="flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/10 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-white/20 active:scale-95 cursor-pointer shrink-0"
            title="Ver comandas enviadas"
          >
            <History size={14} className="text-[#FDBA74]" />
            <span>{cantidadPedidos} {cantidadPedidos === 1 ? "pedido" : "pedidos"}</span>
          </button>

          {/* Chip Pedir Cuenta / Cuenta Solicitada */}
          {!cuentaSolicitada ? (
            <button
              type="button"
              onClick={onPedirCuenta}
              className="flex items-center gap-1.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] px-3 py-1.5 text-xs font-extrabold text-white shadow-2xs transition active:scale-95 cursor-pointer shrink-0 ml-auto"
            >
              <WalletCards size={14} />
              <span>Pedir Cuenta</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl bg-emerald-600/25 border border-emerald-500/50 px-3 py-1.5 text-xs font-extrabold text-emerald-200 shrink-0 ml-auto">
              <CheckCircle2 size={13} className="text-emerald-300" />
              <span>Cuenta Pedida</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
