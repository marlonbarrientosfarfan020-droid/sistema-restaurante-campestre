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
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center bg-[#0A1A30]/70 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] sm:max-h-[85vh] w-full sm:max-w-lg overflow-hidden rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 text-[#0F2744] shadow-2xl flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 p-4 sm:p-5 bg-[#0F2744] text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F97316] text-white">
              <WalletCards size={20} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-[#FDBA74]">
                {mesaNombre}
              </p>
              <h2 className="text-base sm:text-lg font-black text-white">
                Solicitar Cuenta a Caja
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-slate-200 hover:bg-white/20 active:scale-95 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* Advertencia si hay platos pendientes en cocina */}
          {pedidosPendientesCocina > 0 && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#FED7AA] bg-[#FFF7ED] p-3.5 text-xs text-[#9A3412]">
              <AlertTriangle size={17} className="text-[#F97316] shrink-0 mt-0.5" />
              <div>
                <p className="font-black text-[#9A3412]">Platos aún en preparación</p>
                <p className="mt-0.5 text-[#C2410C]">
                  Esta mesa tiene {pedidosPendientesCocina} comanda(s) pendiente(s) en cocina.
                </p>
              </div>
            </div>
          )}

          {/* Resumen del Monto */}
          <div className="rounded-2xl border border-slate-200 bg-[#F4F7FB] p-4 text-center">
            <p className="text-xs font-bold text-slate-500">Total a cobrar en caja</p>
            <p className="mt-1 text-3xl font-black text-[#0F2744]">
              {formatearMoneda(totalPagar)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {cantidadPersonas} personas · {cantidadPedidos} comandas enviadas
            </p>
          </div>

          {/* Selección de Método de Pago Previsto */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#0F2744]">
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
                    className={`flex items-center justify-between rounded-xl border p-3 text-xs font-extrabold transition active:scale-95 cursor-pointer ${
                      seleccionado
                        ? "border-[#F97316] bg-[#FFF7ED] text-[#C2410C] shadow-2xs"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span>{m.label}</span>
                    {seleccionado && <Check size={16} className="text-[#F97316]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Observación para Caja */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0F2744]">
              Nota o indicación para Caja (Opcional)
            </label>
            <textarea
              rows={2}
              value={notaCaja}
              onChange={(e) => setNotaCaja(e.target.value)}
              placeholder="Ej: Cliente solicita factura con RUC, o paga mitad efectivo mitad Yape..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs sm:text-sm text-[#0F2744] placeholder:text-slate-400 outline-none focus:border-[#0F2744] focus:bg-white transition"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 p-4 sm:p-5 bg-white flex gap-2 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] py-3 text-xs sm:text-sm font-extrabold text-[#0F2744] hover:bg-slate-100 active:scale-95 transition cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={procesando}
            onClick={handleSubmit}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] py-3 text-xs sm:text-sm font-black text-white shadow-md shadow-[#F97316]/25 transition active:scale-95 disabled:opacity-50 cursor-pointer"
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
