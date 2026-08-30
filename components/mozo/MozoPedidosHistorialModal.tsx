"use client";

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
      return { label: "Nuevo", bg: "bg-blue-500/20 text-blue-400 border-blue-500/30" };
    case "RECIBIDO":
      return { label: "Recibido", bg: "bg-sky-500/20 text-sky-400 border-sky-500/30" };
    case "PREPARANDO":
      return { label: "En Preparación", bg: "bg-amber-500/20 text-amber-400 border-amber-500/30" };
    case "LISTO":
      return { label: "Listo para entrega", bg: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" };
    case "EN_ENTREGA":
      return { label: "En entrega", bg: "bg-purple-500/20 text-purple-400 border-purple-500/30" };
    case "ENTREGADO":
      return { label: "Entregado", bg: "bg-slate-700/40 text-slate-400 border-slate-700/50" };
    case "ANULADO":
      return { label: "Anulado", bg: "bg-rose-500/20 text-rose-400 border-rose-500/30" };
    default:
      return { label: estado, bg: "bg-slate-700/40 text-slate-300 border-slate-700" };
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
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <History size={20} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                {mesaNombre} • {zonaNombre}
              </p>
              <h2 className="text-xl font-black text-white">
                Comandas Enviadas ({pedidos.length})
              </h2>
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
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {pedidos.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-8 text-center text-slate-400">
              <ReceiptText size={40} className="mx-auto text-slate-600 mb-2" />
              <p className="font-bold">Aún no se han enviado pedidos a cocina.</p>
              <p className="text-xs text-slate-500 mt-1">
                Agrega platos a la orden y presiona &quot;ENVIAR E IMPRIMIR&quot;.
              </p>
            </div>
          ) : (
            pedidos.map((pedido) => {
              const badge = obtenerBadgeEstado(pedido.estado);

              return (
                <article
                  key={pedido.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-base text-white">
                        {pedido.numero}
                      </span>
                      <span
                        className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${badge.bg}`}
                      >
                        {badge.label}
                      </span>
                      {pedido.origen === "CLIENTE_QR" && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          📱 QR
                        </span>
                      )}
                    </div>

                    {/* Botones de Reimpresión Independientes */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={imprimiendo}
                        onClick={() => onReimprimirCocina(pedido.id)}
                        className="flex items-center gap-1 text-[11px] font-bold rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 px-2.5 py-1.5 transition active:scale-95 disabled:opacity-50"
                        title="Reimprimir en Impresora 1 (Cocina)"
                      >
                        <Printer size={13} />
                        <span>Cocina</span>
                      </button>

                      <button
                        type="button"
                        disabled={imprimiendo}
                        onClick={() => onReimprimirControl(pedido.id)}
                        className="flex items-center gap-1 text-[11px] font-bold rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-400 px-2.5 py-1.5 transition active:scale-95 disabled:opacity-50"
                        title="Reimprimir en Impresora 2 (Caja/Control)"
                      >
                        <Printer size={13} />
                        <span>Caja</span>
                      </button>

                      <span className="font-black text-emerald-400 text-sm ml-1">
                        {formatearMoneda(pedido.subtotal)}
                      </span>
                    </div>
                  </div>

                  {/* Desglose de Platos del Pedido */}
                  <div className="space-y-1.5 border-t border-slate-800/80 pt-2.5">
                    {pedido.detalles.map((detalle) => (
                      <div
                        key={detalle.id}
                        className="flex items-start justify-between gap-2 text-sm"
                      >
                        <div className="flex-1 min-w-0">
                          <span className="font-bold text-white mr-1.5">
                            {Number(detalle.cantidad)} ×
                          </span>
                          <span className="text-slate-300">
                            {detalle.producto.nombre}
                          </span>
                          {detalle.observacion && (
                            <p className="text-xs text-amber-400 font-medium mt-0.5 flex items-center gap-1">
                              <span>↳ Obs:</span> {detalle.observacion}
                            </p>
                          )}
                        </div>
                        <span className="font-bold text-slate-400 text-xs shrink-0">
                          {formatearMoneda(detalle.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-800 p-4 pb-safe bg-slate-900/90 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400">
              Total acumulado en pedidos
            </p>
            <p className="text-lg font-black text-emerald-400">
              {formatearMoneda(totalMesa)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl bg-slate-800 hover:bg-slate-700 px-5 py-2.5 text-xs font-black text-white transition active:scale-95"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
