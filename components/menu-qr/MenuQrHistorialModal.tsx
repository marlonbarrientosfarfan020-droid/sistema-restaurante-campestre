"use client";

import { X, History } from "lucide-react";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <History className="text-emerald-400" size={22} />
            <div>
              <h3 className="font-black text-lg">Pedidos de {mesaNombre}</h3>
              <p className="text-xs text-slate-400">Historial y cuenta acumulada</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Resumen Total */}
        <div className="bg-emerald-50 p-4 border-b border-emerald-100 flex items-center justify-between">
          <span className="text-xs font-black uppercase text-emerald-800">Total Consumido:</span>
          <span className="text-2xl font-black text-emerald-950">
            {formatearMoneda(totalAcumulado)}
          </span>
        </div>

        {/* Lista de Pedidos */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {pedidos.length === 0 ? (
            <div className="text-center py-10 text-slate-500">
              <p className="font-bold">Aún no se han enviado pedidos a cocina.</p>
            </div>
          ) : (
            pedidos.map((pedido) => (
              <article
                key={pedido.id}
                className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden"
              >
                <div className="flex items-center justify-between bg-slate-100/80 px-4 py-2.5 border-b border-slate-200 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-amber-700">{pedido.numero}</span>
                    <span className="font-semibold text-slate-500">
                      {formatearHora(pedido.fechaPedido)}
                    </span>
                  </div>
                  <span className="font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px]">
                    {pedido.estado}
                  </span>
                </div>

                <div className="p-3 divide-y divide-slate-100 text-xs">
                  {pedido.detalles.map((det) => (
                    <div
                      key={det.id}
                      className="py-1.5 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-900">{det.cantidad}x</span>
                        <span className="font-medium text-slate-800">{det.producto.nombre}</span>
                      </div>
                      <span className="font-bold text-slate-900">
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
        <div className="p-4 border-t border-slate-200 text-right">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-black text-white hover:bg-slate-800 transition"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
