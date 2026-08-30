"use client";

import React from "react";
import { History, Printer, ReceiptText, X } from "lucide-react";
import { formatearMoneda } from "@/lib/formatters";

export type PedidoHistorialItem = {
  id: string;
  numero: string;
  estado: string;
  origen: string;
  subtotal: number | string;
  fechaPedido: string;
  observacion?: string | null;
  detalles: Array<{
    id: string;
    cantidad: number | string;
    precioUnitario: number | string;
    subtotal: number | string;
    observacion?: string | null;
    producto: {
      id: string;
      codigo: string;
      nombre: string;
      imagenUrl?: string | null;
    };
  }>;
};

interface MozoPedidosHistorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  mesaNombre: string;
  zonaNombre: string;
  pedidos: PedidoHistorialItem[];
  totalMesa: number | string;
  onReimprimirCocina: (pedidoId: string) => Promise<void>;
  onReimprimirControl: (pedidoId: string) => Promise<void>;
  imprimiendo: boolean;
}

function obtenerBadgeEstado(estado: string) {
  switch (estado) {
    case "NUEVO":
    case "PENDIENTE_CONFIRMACION":
      return { label: "Nuevo", bg: "bg-sky-100 text-sky-800 border-sky-300" };
    case "RECIBIDO":
      return { label: "Recibido", bg: "bg-sky-100 text-sky-800 border-sky-300" };
    case "PREPARANDO":
      return { label: "En Preparación", bg: "bg-amber-100 text-amber-900 border-amber-300" };
    case "LISTO":
      return { label: "Listo", bg: "bg-emerald-100 text-emerald-900 border-emerald-300" };
    case "EN_ENTREGA":
      return { label: "En entrega", bg: "bg-purple-100 text-purple-900 border-purple-300" };
    case "ENTREGADO":
      return { label: "Entregado", bg: "bg-[#F4E7CF] text-[#5D4037] border-[#DEC8A5]" };
    case "ANULADO":
      return { label: "Anulado", bg: "bg-red-100 text-red-800 border-red-300" };
    default:
      return { label: estado, bg: "bg-[#F8F4EA] text-[#5D4037] border-[#DEC8A5]" };
  }
}

export function MozoPedidosHistorialModal({
  isOpen,
  onClose,
  mesaNombre,
  zonaNombre,
  pedidos,
  totalMesa,
  onReimprimirCocina,
  onReimprimirControl,
  imprimiendo,
}: MozoPedidosHistorialModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] sm:max-h-[85vh] w-full sm:max-w-2xl overflow-hidden rounded-t-3xl sm:rounded-3xl bg-[#FFFDF9] border border-[#E8DAC2] text-[#26211E] shadow-2xl flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8DAC2] p-4 sm:p-5 bg-[#F8F4EA]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF8E7] text-[#B8643B] border border-[#DEC8A5]">
              <History size={20} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-[#B8643B]">
                {mesaNombre} • {zonaNombre}
              </p>
              <h2 className="text-base sm:text-lg font-black text-[#26211E]">
                Comandas Enviadas ({pedidos.length})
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

        {/* Lista de Comandas */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {pedidos.length === 0 ? (
            <div className="py-12 text-center text-[#746961]">
              <ReceiptText size={40} className="mx-auto text-[#DEC8A5]" />
              <p className="mt-3 font-black text-sm text-[#26211E]">No hay comandas enviadas</p>
              <p className="text-xs text-[#746961] mt-1">Los pedidos enviados a cocina aparecerán aquí</p>
            </div>
          ) : (
            pedidos.map((ped, idx) => {
              const badge = obtenerBadgeEstado(ped.estado);
              const hora = new Date(ped.fechaPedido).toLocaleTimeString("es-PE", {
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <div
                  key={ped.id}
                  className="rounded-2xl border border-[#E8DAC2] bg-[#F8F4EA] p-4 space-y-3 shadow-2xs"
                >
                  {/* Fila Superior: Comanda # + Hora + Estado */}
                  <div className="flex items-center justify-between gap-2 border-b border-[#E8DAC2] pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#B8643B] text-[10px] font-black text-white">
                        #{pedidos.length - idx}
                      </span>
                      <span className="font-black text-xs sm:text-sm text-[#26211E]">
                        Pedido #{ped.numero}
                      </span>
                      <span className="text-[11px] text-[#746961] font-bold">
                        • {hora}
                      </span>
                    </div>

                    <span
                      className={`rounded-lg border px-2.5 py-0.5 text-[10px] font-black uppercase ${badge.bg}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  {/* Lista de Detalles */}
                  <div className="space-y-1.5">
                    {ped.detalles.map((det) => (
                      <div
                        key={det.id}
                        className="flex items-center justify-between text-xs py-1"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-black text-[#B8643B]">
                            {det.cantidad}x
                          </span>
                          <span className="font-bold text-[#26211E] truncate">
                            {det.producto.nombre}
                          </span>
                          {det.observacion && (
                            <span className="text-[10px] italic text-[#746961] truncate">
                              ({det.observacion})
                            </span>
                          )}
                        </div>
                        <span className="font-bold text-[#26211E] shrink-0">
                          {formatearMoneda(det.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Observación general */}
                  {ped.observacion && (
                    <p className="rounded-lg bg-[#FFF8E7] border border-[#DEC8A5] p-2 text-[11px] font-medium text-[#5D4037]">
                      Nota general: {ped.observacion}
                    </p>
                  )}

                  {/* Botones de Reimpresión */}
                  <div className="flex items-center justify-between pt-2 border-t border-[#E8DAC2] text-xs">
                    <span className="font-bold text-[#746961]">
                      Subtotal:{" "}
                      <strong className="text-[#26211E]">
                        {formatearMoneda(ped.subtotal)}
                      </strong>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={imprimiendo}
                        onClick={() => onReimprimirCocina(ped.id)}
                        className="flex items-center gap-1 text-[11px] font-bold rounded-lg bg-[#FFFDF9] hover:bg-[#F4E7CF] border border-[#DEC8A5] text-[#5D4037] px-2.5 py-1 transition active:scale-95 disabled:opacity-50 cursor-pointer"
                        title="Reimprimir en impresora de Cocina"
                      >
                        <Printer size={12} />
                        <span>Cocina</span>
                      </button>

                      <button
                        type="button"
                        disabled={imprimiendo}
                        onClick={() => onReimprimirControl(ped.id)}
                        className="flex items-center gap-1 text-[11px] font-bold rounded-lg bg-[#FFFDF9] hover:bg-[#F4E7CF] border border-[#DEC8A5] text-[#5D4037] px-2.5 py-1 transition active:scale-95 disabled:opacity-50 cursor-pointer"
                        title="Reimprimir ticket de control en Recepción"
                      >
                        <Printer size={12} />
                        <span>Control</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#E8DAC2] p-4 sm:p-5 bg-[#F8F4EA] flex justify-between items-center pb-safe">
          <div>
            <p className="text-[11px] font-bold text-[#746961]">Consumo Total Mesa</p>
            <p className="text-lg font-black text-[#B8643B]">
              {formatearMoneda(totalMesa)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#DEC8A5] bg-[#F4E7CF] px-5 py-2.5 text-xs sm:text-sm font-black text-[#35251F] hover:bg-[#DEC8A5] active:scale-95 transition cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
