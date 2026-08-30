"use client";

import React from "react";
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
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] sm:max-h-[85vh] w-full sm:max-w-2xl overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[#FFFDF9] border border-[#E8DAC2] text-[#26211E] shadow-2xl flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8DAC2] p-4 sm:p-5 bg-[#F8F4EA]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF8E7] text-[#B8643B] border border-[#DEC8A5] shrink-0">
              <ReceiptText size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wider text-[#B8643B] truncate">
                {mesaNombre} {atencionCodigo ? `• Atención ${atencionCodigo}` : ""}
              </p>
              <h2 className="text-base sm:text-lg font-black text-[#26211E] truncate">
                Consumo Acumulado / Pre-cuenta
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F4E7CF] text-[#5D4037] hover:bg-[#DEC8A5] active:scale-95 transition cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Lista de Platos Acumulados */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
          {items.length === 0 ? (
            <div className="py-12 text-center text-[#746961]">
              <ReceiptText size={40} className="mx-auto text-[#DEC8A5]" />
              <p className="mt-3 font-black text-sm text-[#26211E]">Aún no hay consumo registrado</p>
              <p className="text-xs text-[#746961] mt-1">Los platos confirmados se consolidarán aquí</p>
            </div>
          ) : (
            <div className="space-y-2">
              {items.map((item) => (
                <div
                  key={item.productoId}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#E8DAC2] bg-[#F8F4EA] p-3 text-xs"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#B8643B] text-[11px] font-black text-white">
                      {item.cantidad}
                    </span>
                    <div className="min-w-0">
                      <p className="font-black text-[#26211E] text-xs sm:text-sm truncate">
                        {item.nombre}
                      </p>
                      <p className="text-[11px] font-bold text-[#746961] mt-0.5">
                        P. Unit: {formatearMoneda(item.precioUnitario)}
                      </p>
                      {item.observaciones.length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {item.observaciones.map((obs, i) => (
                            <p key={i} className="text-[10px] italic text-[#B8643B] font-medium">
                              • {obs}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <span className="font-black text-[#26211E] text-xs sm:text-sm shrink-0">
                    {formatearMoneda(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer con Totales y Botón Imprimir Precuenta */}
        <div className="border-t border-[#E8DAC2] p-4 sm:p-5 bg-[#F8F4EA] space-y-3 pb-safe">
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-[#746961] font-bold">
              <span>Subtotal:</span>
              <span>{formatearMoneda(subtotal)}</span>
            </div>
            {Number(descuento) > 0 && (
              <div className="flex justify-between text-emerald-800 font-bold">
                <span>Descuento aplicado:</span>
                <span>-{formatearMoneda(descuento)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm sm:text-base font-black text-[#26211E] pt-1 border-t border-[#E8DAC2]">
              <span>Total Consumo:</span>
              <span className="text-[#B8643B]">{formatearMoneda(total)}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-[#DEC8A5] bg-[#F4E7CF] py-3 text-xs sm:text-sm font-black text-[#35251F] hover:bg-[#DEC8A5] active:scale-95 transition cursor-pointer"
            >
              Cerrar
            </button>

            {items.length > 0 && (
              <button
                type="button"
                disabled={imprimiendo}
                onClick={onImprimirPrecuenta}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#B8643B] hover:bg-[#9E4F28] py-3 text-xs sm:text-sm font-black text-white shadow-md shadow-[#B8643B]/20 transition active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {imprimiendo ? (
                  <LoaderCircle size={16} className="animate-spin text-white" />
                ) : (
                  <Printer size={16} />
                )}
                <span>{imprimiendo ? "Imprimiendo..." : "Imprimir Pre-cuenta"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
