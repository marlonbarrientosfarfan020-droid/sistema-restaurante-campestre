"use client";

import { X, Minus, Plus, Trash2, LoaderCircle, UtensilsCrossed } from "lucide-react";
import { formatearMoneda } from "@/lib/formatters";

export type ItemCarritoQR = {
  producto: {
    id: string;
    codigo: string;
    nombre: string;
    precioVenta: number | string;
    tiempoPreparacion?: number;
  };
  cantidad: number;
  observacion: string;
};

interface MenuQrCarritoDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: ItemCarritoQR[];
  observacionGeneral: string;
  onObservacionGeneralChange: (obs: string) => void;
  onIncrementar: (productoId: string) => void;
  onDecrementar: (productoId: string) => void;
  onRemover: (productoId: string) => void;
  onEnviarPedido: () => void;
  enviando: boolean;
}

export function MenuQrCarritoDrawer({
  isOpen,
  onClose,
  items,
  observacionGeneral,
  onObservacionGeneralChange,
  onIncrementar,
  onDecrementar,
  onRemover,
  onEnviarPedido,
  enviando,
}: MenuQrCarritoDrawerProps) {
  if (!isOpen) return null;

  const total = items.reduce(
    (sum, item) => sum + Number(item.producto.precioVenta) * item.cantidad,
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="text-emerald-600" size={20} />
            <h2 className="text-lg font-black text-slate-900">Tu Pedido Actual</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Lista de Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <UtensilsCrossed size={48} className="text-slate-300 mb-3" />
              <p className="font-black text-slate-700 text-lg">Tu orden está vacía</p>
              <p className="text-sm text-slate-500 mt-1">
                Selecciona tus platos favoritos del menú campestre para ordenar.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const subtotal = Number(item.producto.precioVenta) * item.cantidad;
              return (
                <div
                  key={item.producto.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">
                        {item.producto.nombre}
                      </h4>
                      <p className="text-xs font-semibold text-slate-500">
                        {formatearMoneda(item.producto.precioVenta)} c/u
                      </p>
                    </div>
                    <span className="font-black text-slate-900 text-sm">
                      {formatearMoneda(subtotal)}
                    </span>
                  </div>

                  {item.observacion && (
                    <p className="text-xs text-amber-700 font-medium bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                      Obs: {item.observacion}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                    <button
                      type="button"
                      onClick={() => onRemover(item.producto.id)}
                      className="text-xs text-rose-600 font-bold hover:text-rose-700 flex items-center gap-1"
                    >
                      <Trash2 size={13} />
                      <span>Quitar</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDecrementar(item.producto.id)}
                        className="h-7 w-7 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="font-black text-sm w-5 text-center text-slate-900">
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => onIncrementar(item.producto.id)}
                        className="h-7 w-7 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer y Enviar */}
        {items.length > 0 && (
          <div className="p-4 border-t border-slate-200 bg-white space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                Nota general para la cocina (opcional)
              </label>
              <input
                type="text"
                placeholder="Ej. Servir bebidas primero, todo caliente..."
                value={observacionGeneral}
                onChange={(e) => onObservacionGeneralChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex justify-between items-center py-2">
              <span className="font-bold text-slate-600 text-sm">Total del Pedido:</span>
              <span className="text-2xl font-black text-slate-950">
                {formatearMoneda(total)}
              </span>
            </div>

            <button
              type="button"
              onClick={onEnviarPedido}
              disabled={enviando}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 font-black text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 active:scale-95 transition disabled:opacity-50"
            >
              {enviando ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  <span>Enviando a cocina...</span>
                </>
              ) : (
                <span>Confirmar y Enviar a Cocina</span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
