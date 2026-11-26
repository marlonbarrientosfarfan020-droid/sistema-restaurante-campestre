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
      return { label: "Nuevo", bg: "bg-sky-50 text-sky-700 border-sky-200" };
    case "RECIBIDO":
      return { label: "Recibido", bg: "bg-sky-50 text-sky-700 border-sky-200" };
    case "PREPARANDO":
      return { label: "En Preparación", bg: "bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]" };
    case "LISTO":
      return { label: "Listo", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    case "EN_ENTREGA":
      return { label: "En entrega", bg: "bg-indigo-50 text-indigo-700 border-indigo-200" };
    case "ENTREGADO":
      return { label: "Entregado", bg: "bg-slate-100 text-[#0F2744] border-slate-200" };
    case "ANULADO":
      return { label: "Anulado", bg: "bg-rose-50 text-rose-700 border-rose-200" };
    default:
      return { label: estado, bg: "bg-slate-100 text-slate-700 border-slate-200" };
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
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center bg-[#0A1A30]/70 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] sm:max-h-[85vh] w-full sm:max-w-2xl overflow-hidden rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 text-[#0F2744] shadow-2xl flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 p-4 sm:p-5 bg-[#0F2744] text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F97316] text-white">
              <History size={20} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-[#FDBA74]">
                {mesaNombre} · {zonaNombre}
              </p>
              <h2 className="text-base sm:text-lg font-black text-white">
                Comandas Enviadas ({pedidos.length})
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

        {/* Lista de Comandas */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#F4F7FB]">
          {pedidos.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <ReceiptText size={40} className="mx-auto text-slate-300" />
              <p className="mt-3 font-black text-sm text-[#0F2744]">No hay comandas enviadas</p>
              <p className="text-xs text-slate-500 mt-1">Los pedidos enviados a cocina aparecerán aquí</p>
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
                  className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs"
                >
                  {/* Fila Superior: Comanda # + Hora + Estado */}
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F97316] text-[10px] font-black text-white">
                        #{pedidos.length - idx}
                      </span>
                      <span className="font-black text-xs sm:text-sm text-[#0F2744]">
                        Pedido #{ped.numero}
                      </span>
                      <span className="text-[11px] text-slate-500 font-bold">
                        · {hora}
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
                          <span className="font-black text-[#F97316]">
                            {det.cantidad}x
                          </span>
                          <span className="font-bold text-[#0F2744] truncate">
                            {det.producto.nombre}
                          </span>
                          {det.observacion && (
                            <span className="text-[10px] italic text-slate-500 truncate">
                              ({det.observacion})
                            </span>
                          )}
                        </div>
                        <span className="font-bold text-[#0F2744] shrink-0">
                          {formatearMoneda(det.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Observación general */}
                  {ped.observacion && (
                    <p className="rounded-lg bg-[#FFF7ED] border border-[#FED7AA] p-2 text-[11px] font-semibold text-[#C2410C]">
                      Nota general: {ped.observacion}
                    </p>
                  )}

                  {/* Botones de Reimpresión */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="font-bold text-slate-500">
                      Subtotal:{" "}
                      <strong className="text-[#0F2744]">
                        {formatearMoneda(ped.subtotal)}
                      </strong>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={imprimiendo}
                        onClick={() => onReimprimirCocina(ped.id)}
                        className="flex items-center gap-1 text-[11px] font-bold rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-[#0F2744] px-2.5 py-1 transition active:scale-95 disabled:opacity-50 cursor-pointer"
                        title="Reimprimir en impresora de Cocina"
                      >
                        <Printer size={12} />
                        <span>Cocina</span>
                      </button>

                      <button
                        type="button"
                        disabled={imprimiendo}
                        onClick={() => onReimprimirControl(ped.id)}
                        className="flex items-center gap-1 text-[11px] font-bold rounded-lg bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 text-[#0F2744] px-2.5 py-1 transition active:scale-95 disabled:opacity-50 cursor-pointer"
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
        <div className="border-t border-slate-200 p-4 sm:p-5 bg-white flex justify-between items-center pb-safe">
          <div>
            <p className="text-[11px] font-bold text-slate-500">Consumo Total Mesa</p>
            <p className="text-lg font-black text-[#F97316]">
              {formatearMoneda(totalMesa)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#0F2744] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:bg-[#17365D] active:scale-95 transition cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
