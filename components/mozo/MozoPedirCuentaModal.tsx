"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  LoaderCircle,
  Send,
  WalletCards,
  X,
} from "lucide-react";
import { formatearMoneda } from "@/lib/formatters";

interface MozoPedirCuentaModalProps {
  isOpen: boolean;
  onClose: () => void;
  mesaNombre: string;
  totalPagar: number | string;
  cantidadPersonas?: number;
  cantidadPedidos: number;
  pedidosPendientesCocina: number;
  onSolicitarCuenta: (metodoPago: string, observacion: string) => Promise<void>;
  procesando: boolean;
}

const METODOS_PAGO = [
  { id: "EFECTIVO", label: "Efectivo" },
  { id: "YAPE", label: "Yape" },
  { id: "PLIN", label: "Plin" },
  { id: "TARJETA", label: "Tarjeta" },
];

export function MozoPedirCuentaModal({
  isOpen,
  onClose,
  mesaNombre,
  totalPagar,
  cantidadPersonas = 1,
  cantidadPedidos,
  pedidosPendientesCocina,
  onSolicitarCuenta,
  procesando,
}: MozoPedirCuentaModalProps) {
  const [metodoSeleccionado, setMetodoSeleccionado] = useState("EFECTIVO");
  const [notaCaja, setNotaCaja] = useState("");

  if (!isOpen) return null;

  async function handleSubmit() {
    await onSolicitarCuenta(metodoSeleccionado, notaCaja.trim());
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] sm:max-h-[85vh] w-full sm:max-w-lg overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[#FFFDF9] border border-[#E8DAC2] text-[#26211E] shadow-2xl flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8DAC2] p-4 sm:p-5 bg-[#F8F4EA]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF8E7] text-[#B8643B] border border-[#DEC8A5]">
              <WalletCards size={20} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-[#B8643B]">
                {mesaNombre}
              </p>
              <h2 className="text-base sm:text-lg font-black text-[#26211E]">
                Solicitar Cuenta a Caja
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F4E7CF] text-[#5D4037] hover:bg-[#DEC8A5] active:scale-95 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* Advertencia si hay platos pendientes en cocina */}
          {pedidosPendientesCocina > 0 && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-[#FEF3C7] p-3.5 text-xs text-amber-950">
              <AlertTriangle size={17} className="text-amber-800 shrink-0 mt-0.5" />
              <div>
                <p className="font-black text-amber-900">Platos aún en preparación</p>
                <p className="mt-0.5 text-amber-800">
                  Esta mesa tiene {pedidosPendientesCocina} comanda(s) pendiente(s) en cocina.
                </p>
              </div>
            </div>
          )}

          {/* Resumen del Monto */}
          <div className="rounded-2xl border border-[#E8DAC2] bg-[#F8F4EA] p-4 text-center">
            <p className="text-xs font-bold text-[#746961]">Total a cobrar en caja</p>
            <p className="mt-1 text-3xl font-black text-[#B8643B]">
              {formatearMoneda(totalPagar)}
            </p>
            <p className="mt-1 text-[11px] text-[#746961]">
              {cantidadPersonas} personas • {cantidadPedidos} comandas enviadas
            </p>
          </div>

          {/* Selección de Método de Pago Previsto */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#6B5E55]">
              Método de pago previsto por el cliente
            </label>
            <div className="grid grid-cols-2 gap-2">
              {METODOS_PAGO.map((m) => {
                const seleccionado = metodoSeleccionado === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMetodoSeleccionado(m.id)}
                    className={`flex items-center justify-between rounded-xl border p-3 text-xs font-black transition active:scale-95 cursor-pointer ${
                      seleccionado
                        ? "border-[#B8643B] bg-[#FFF8E7] text-[#B8643B] shadow-2xs"
                        : "border-[#E8DAC2] bg-[#FFFDF9] text-[#5D4037] hover:bg-[#F4E7CF]"
                    }`}
                  >
                    <span>{m.label}</span>
                    {seleccionado && <Check size={16} className="text-[#B8643B]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Observación para Caja */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#6B5E55]">
              Nota o indicación para Caja (Opcional)
            </label>
            <textarea
              rows={2}
              value={notaCaja}
              onChange={(e) => setNotaCaja(e.target.value)}
              placeholder="Ej: Cliente solicita factura con RUC, o paga mitad efectivo mitad Yape..."
              className="w-full rounded-xl border border-[#E8DAC2] bg-[#FFFDF9] p-3 text-xs sm:text-sm text-[#26211E] placeholder-[#94867D] outline-none focus:border-[#B8643B] focus:ring-2 focus:ring-[#B8643B]/20"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-[#E8DAC2] p-4 sm:p-5 bg-[#F8F4EA] flex gap-2 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-[#DEC8A5] bg-[#F4E7CF] py-3 text-xs sm:text-sm font-black text-[#35251F] hover:bg-[#DEC8A5] active:scale-95 transition cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={procesando}
            onClick={handleSubmit}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#B8643B] hover:bg-[#9E4F28] py-3 text-xs sm:text-sm font-black text-white shadow-md shadow-[#B8643B]/20 transition active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {procesando ? (
              <LoaderCircle size={16} className="animate-spin text-white" />
            ) : (
              <Send size={15} />
            )}
            <span>{procesando ? "Notificando..." : "Pedir Cuenta"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
