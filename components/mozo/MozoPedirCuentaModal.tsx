"use client";

import { useState } from "react";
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
  { id: "EFECTIVO", label: "Efectivo", icon: "💵" },
  { id: "YAPE", label: "Yape", icon: "📱" },
  { id: "PLIN", label: "Plin", icon: "📱" },
  { id: "TARJETA", label: "Tarjeta", icon: "💳" },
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
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center bg-slate-950/80 backdrop-blur-md p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] sm:max-h-[85vh] w-full sm:max-w-lg overflow-hidden rounded-t-3xl sm:rounded-3xl bg-slate-950 border border-slate-800 text-white shadow-2xl flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 p-4 sm:p-5 bg-slate-900/80">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <WalletCards size={20} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                {mesaNombre}
              </p>
              <h2 className="text-xl font-black text-white">Pedir Cuenta a Caja</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Total Box */}
          <div className="rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-950/60 to-slate-900 p-4 text-center">
            <p className="text-xs uppercase font-bold text-blue-300">Total a Pagar</p>
            <p className="text-3xl font-black text-emerald-400 mt-1">
              {formatearMoneda(totalPagar)}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {cantidadPersonas} comensales • {cantidadPedidos} comandas enviadas
            </p>
          </div>

          {/* Alerta de pedidos pendientes en cocina */}
          {pedidosPendientesCocina > 0 && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-3 text-amber-300">
              <AlertTriangle size={20} className="shrink-0 mt-0.5 text-amber-400" />
              <div className="text-xs">
                <p className="font-bold">
                  Hay {pedidosPendientesCocina} comanda(s) aún en preparación
                </p>
                <p className="text-amber-300/80 mt-0.5">
                  Asegúrate de que cocina haya terminado y entregado todos los platos antes de solicitar la cuenta final.
                </p>
              </div>
            </div>
          )}

          {/* Selector de Método de Pago Previsto */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
              Método de Pago Anunciado:
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {METODOS_PAGO.map((metodo) => {
                const seleccionado = metodoSeleccionado === metodo.id;
                return (
                  <button
                    key={metodo.id}
                    type="button"
                    onClick={() => setMetodoSeleccionado(metodo.id)}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border text-left transition active:scale-95 cursor-pointer ${
                      seleccionado
                        ? "border-amber-500 bg-amber-500/15 text-white shadow-sm"
                        : "border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{metodo.icon}</span>
                      <span className="font-bold text-sm">{metodo.label}</span>
                    </div>
                    {seleccionado && (
                      <Check size={16} className="text-amber-400 font-black" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nota para Caja */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
              Nota o Indicación para Caja (Opcional):
            </label>
            <input
              type="text"
              value={notaCaja}
              onChange={(e) => setNotaCaja(e.target.value)}
              placeholder="Ej: Paga con billete de 100, solicita Factura..."
              className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-800 p-4 pb-safe bg-slate-900/90 flex flex-col gap-2.5">
          <button
            type="button"
            disabled={procesando || pedidosPendientesCocina > 0}
            onClick={handleSubmit}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 py-3.5 px-5 font-black text-white shadow-lg shadow-blue-500/20 transition active:scale-95 disabled:opacity-50 text-sm cursor-pointer"
          >
            {procesando ? (
              <LoaderCircle size={18} className="animate-spin text-white" />
            ) : (
              <Send size={18} className="text-white" />
            )}
            <span>Notificar y Solicitar Cuenta a Caja</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl border border-slate-800 bg-slate-900 hover:bg-slate-800 py-2.5 px-4 text-xs font-bold text-slate-300 transition active:scale-95 cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
