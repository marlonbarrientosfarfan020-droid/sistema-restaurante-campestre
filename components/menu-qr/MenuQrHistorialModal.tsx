"use client";

import { X, History, Receipt, Clock } from "lucide-react";
import { formatearHora, formatearMoneda } from "@/lib/formatters";

export type PedidoHistorialQR = {
  id: string;
  numero: string;
  estado: string;
  subtotal: number | string;
  fechaPedido: string;
  detalles: Array<{
    id: string;
    cantidad: number | string;
    subtotal: number | string;
    observacion?: string | null;
    producto: {
      id: string;
      nombre: string;
      precioVenta: number | string;
    };
  }>;
};

interface MenuQrHistorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  pedidos: PedidoHistorialQR[];
  mesaNombre: string;
}

function badgeEstadoPedidoQR(estado: string) {
  switch (estado) {
    case "RECIBIDO":
    case "NUEVO":
      return "bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]";
    case "PREPARANDO":
    case "EN_PREPARACION":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "LISTO":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "EN_ENTREGA":
      return "bg-sky-50 text-sky-700 border-sky-200";
    case "ENTREGADO":
    case "PAGADO":
      return "bg-slate-100 text-[#0F2744] border-slate-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export function MenuQrHistorialModal({
  isOpen,
  onClose,
  pedidos,
  mesaNombre,
}: MenuQrHistorialModalProps) {
  if (!isOpen) return null;

  const totalAcumulado = pedidos.reduce(
    (sum, p) => sum + Number(p.subtotal),
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1A30]/70 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-[#0F2744] text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F97316] text-white">
              <History size={20} />
            </div>
            <div>
              <h3 className="font-extrabold text-lg leading-tight">Pedidos de {mesaNombre}</h3>
              <p className="text-xs text-slate-300">Historial en vivo y cuenta acumulada</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Resumen Total */}
        <div className="bg-[#FFF7ED] px-5 py-4 border-b border-[#FED7AA] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#C2410C]">
            <Receipt size={15} />
            <span>Total Consumido en Mesa</span>
          </div>
          <span className="text-2xl font-black text-[#0F2744]">
            {formatearMoneda(totalAcumulado)}
          </span>
        </div>

        {/* Lista de Pedidos */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F4F7FB]">
          {pedidos.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <History size={36} className="mx-auto text-slate-300 mb-3" />
              <p className="font-bold text-[#0F2744]">Aún no se han enviado pedidos</p>
              <p className="text-xs text-slate-500 mt-1">
                Tus órdenes enviadas a cocina aparecerán aquí al instante.
              </p>
            </div>
          ) : (
            pedidos.map((pedido) => (
              <article
                key={pedido.id}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs"
              >
                <div className="flex items-center justify-between bg-[#F8FAFC] px-4 py-2.5 border-b border-slate-200 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[#0F2744] font-mono">
                      #{pedido.numero}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
                      <Clock size={12} />
                      {formatearHora(pedido.fechaPedido)}
                    </span>
                  </div>
                  <span
                    className={`font-extrabold px-2.5 py-0.5 rounded-full border text-[10px] uppercase tracking-wider ${badgeEstadoPedidoQR(
                      pedido.estado
                    )}`}
                  >
                    {pedido.estado.replaceAll("_", " ")}
                  </span>
                </div>

                <div className="p-3.5 divide-y divide-slate-100 text-xs">
                  {pedido.detalles.map((det) => (
                    <div
                      key={det.id}
                      className="py-1.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[#0F2744]/8 px-1.5 font-extrabold text-[#0F2744]">
                          {det.cantidad}x
                        </span>
                        <span className="font-semibold text-slate-800 truncate">
                          {det.producto.nombre}
                        </span>
                      </div>
                      <span className="font-extrabold text-[#0F2744] shrink-0">
                        {formatearMoneda(det.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-white flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#0F2744] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#17365D] transition cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
