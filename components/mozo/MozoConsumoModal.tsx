"use client";

import { LoaderCircle, Printer, ReceiptText, X } from "lucide-react";
import { formatearMoneda } from "@/lib/formatters";

export type ConsolidadoItem = {
  productoId: string;
  nombre: string;
  precioUnitario: number;
  cantidad: number;
  subtotal: number;
  observaciones: string[];
};

interface MozoConsumoModalProps {
  isOpen: boolean;
  onClose: () => void;
  mesaNombre: string;
  atencionCodigo?: string;
  items: ConsolidadoItem[];
  subtotal: number | string;
  descuento: number | string;
  total: number | string;
  onImprimirPrecuenta: () => Promise<void>;
  imprimiendo: boolean;
}

export function MozoConsumoModal({
  isOpen,
  onClose,
  mesaNombre,
  atencionCodigo,
  items,
  subtotal,
  descuento,
  total,
  onImprimirPrecuenta,
  imprimiendo,
}: MozoConsumoModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center bg-slate-950/80 backdrop-blur-md p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] sm:max-h-[85vh] w-full sm:max-w-2xl overflow-hidden rounded-t-3xl sm:rounded-3xl bg-slate-950 border border-slate-800 text-white shadow-2xl flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 p-4 sm:p-5 bg-slate-900/80">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <ReceiptText size={20} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                {mesaNombre} {atencionCodigo ? `• Atención ${atencionCodigo}` : ""}
              </p>
              <h2 className="text-xl font-black text-white">Consumo Acumulado</h2>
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
          {items.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-slate-400">
              <ReceiptText size={40} className="mx-auto text-slate-600 mb-2" />
              <p className="font-bold">Sin consumo registrado aún.</p>
              <p className="text-xs text-slate-500 mt-1">
                Los platos enviados a cocina se acumularán automáticamente aquí.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  <tr>
                    <th className="py-3 px-4">Cant. / Producto</th>
                    <th className="py-3 px-3 text-right">P. Unit</th>
                    <th className="py-3 px-4 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {items.map((item) => (
                    <tr key={item.productoId} className="hover:bg-slate-800/30">
                      <td className="py-3 px-4">
                        <div className="font-bold text-white">
                          <span className="text-amber-400 font-black mr-2">
                            {item.cantidad}×
                          </span>
                          {item.nombre}
                        </div>
                        {item.observaciones.length > 0 && (
                          <p className="text-xs text-amber-400/90 mt-0.5">
                            Nota: {item.observaciones.join(", ")}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-400 font-medium">
                        {formatearMoneda(item.precioUnitario)}
                      </td>
                      <td className="py-3 px-4 text-right font-black text-emerald-400">
                        {formatearMoneda(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Resumen Totales */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-2">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Subtotal:</span>
              <span className="font-bold text-slate-200">
                {formatearMoneda(subtotal)}
              </span>
            </div>
            {Number(descuento) > 0 && (
              <div className="flex justify-between text-xs text-amber-400">
                <span>Descuento:</span>
                <span className="font-bold">
                  -{formatearMoneda(descuento)}
                </span>
              </div>
            )}
            <div className="border-t border-slate-800 pt-2 flex justify-between items-baseline">
              <span className="font-black text-base text-white">TOTAL CONSUMO:</span>
              <span className="text-2xl font-black text-emerald-400">
                {formatearMoneda(total)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-800 p-4 pb-safe bg-slate-900/90 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            disabled={imprimiendo || items.length === 0}
            onClick={onImprimirPrecuenta}
            className="w-full sm:w-auto flex-1 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 py-3.5 px-5 font-black text-slate-950 shadow-lg shadow-amber-500/20 transition active:scale-95 disabled:opacity-50 text-sm cursor-pointer"
          >
            {imprimiendo ? (
              <LoaderCircle size={18} className="animate-spin text-slate-950" />
            ) : (
              <Printer size={18} className="text-slate-950" />
            )}
            <span>Imprimir Pre-cuenta</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto rounded-2xl border border-slate-700 bg-slate-800 hover:bg-slate-700 py-3.5 px-5 text-sm font-bold text-slate-200 transition active:scale-95 cursor-pointer"
          >
            Continuar atendiendo
          </button>
        </div>
      </div>
    </div>
  );
}
