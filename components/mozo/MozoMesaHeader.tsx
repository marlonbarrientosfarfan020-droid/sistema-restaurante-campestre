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
    <header className="sticky top-0 z-30 bg-[#35251F] px-3 py-2.5 sm:px-4 sm:py-3 text-[#F8F4EA] shadow-md border-b border-[#4A3730]">
      <div className="mx-auto max-w-6xl space-y-2">
        {/* Fila 1: Navegación + Mesa y Zona */}
        <div className="flex items-center justify-between gap-3">
          {onVolver ? (
            <button
              type="button"
              onClick={onVolver}
              className="flex items-center gap-1.5 rounded-xl bg-[#4D362C] px-3 py-1.5 text-xs font-black text-[#FFF8E7] hover:bg-[#5E4337] active:scale-95 transition cursor-pointer shrink-0"
            >
              <ArrowLeft size={15} />
              <span>Mis Mesas</span>
            </button>
          ) : (
            <Link
              href="/dashboard/mozo"
              className="flex items-center gap-1.5 rounded-xl bg-[#4D362C] px-3 py-1.5 text-xs font-black text-[#FFF8E7] hover:bg-[#5E4337] active:scale-95 transition shrink-0"
            >
              <ArrowLeft size={15} />
              <span>Mis Mesas</span>
            </Link>
          )}

          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline-block rounded-lg bg-[#B8643B]/25 px-2 py-0.5 text-[10px] font-black uppercase text-[#DEC8A5] border border-[#B8643B]/40 truncate">
              {zonaNombre}
            </span>

            <h1 className="text-base sm:text-lg font-black text-[#FFF8E7] truncate">
              {mesaNombre}
            </h1>

            <span className="flex items-center gap-1 rounded-lg bg-[#4D362C] px-2 py-0.5 text-[11px] font-bold text-[#DEC8A5] shrink-0">
              <Users size={12} className="text-[#B8643B]" />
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
            className="flex items-center gap-1.5 rounded-xl bg-[#2D6A4F]/80 border border-[#2D6A4F] px-3 py-1.5 text-xs font-black text-[#E8F5E9] transition hover:bg-[#2D6A4F] active:scale-95 cursor-pointer shrink-0 shadow-2xs"
            title="Ver consumo y pre-cuenta"
          >
            <ReceiptText size={14} className="text-emerald-300" />
            <span>Consumo: {formatearMoneda(totalConsumo)}</span>
          </button>

          {/* Chip Historial de Pedidos */}
          <button
            type="button"
            onClick={onVerPedidos}
            className="flex items-center gap-1.5 rounded-xl bg-[#4D362C] border border-[#4A3730] px-3 py-1.5 text-xs font-bold text-[#F4E7CF] transition hover:bg-[#5E4337] active:scale-95 cursor-pointer shrink-0"
            title="Ver comandas enviadas"
          >
            <History size={14} className="text-[#DEC8A5]" />
            <span>{cantidadPedidos} {cantidadPedidos === 1 ? "pedido" : "pedidos"}</span>
          </button>

          {/* Chip Pedir Cuenta / Cuenta Solicitada */}
          {!cuentaSolicitada ? (
            <button
              type="button"
              onClick={onPedirCuenta}
              className="flex items-center gap-1.5 rounded-xl bg-[#B8643B] hover:bg-[#9E4F28] px-3 py-1.5 text-xs font-black text-white shadow-2xs transition active:scale-95 cursor-pointer shrink-0 ml-auto"
            >
              <WalletCards size={14} />
              <span>Pedir Cuenta</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl bg-[#2D6A4F]/90 border border-emerald-500/80 px-3 py-1.5 text-xs font-black text-emerald-200 shrink-0 ml-auto">
              <CheckCircle2 size={13} className="text-emerald-300" />
              <span>Cuenta Pedida</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
