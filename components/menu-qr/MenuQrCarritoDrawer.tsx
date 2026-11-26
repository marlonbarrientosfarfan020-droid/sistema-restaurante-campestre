"use client";

import {
  X,
  Minus,
  Plus,
  Trash2,
  LoaderCircle,
  UtensilsCrossed,
  Send,
  Sparkles,
} from "lucide-react";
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

  const cantidadTotal = items.reduce((sum, item) => sum + item.cantidad, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0A1A30]/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-[#0F2744] text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F97316] text-white shadow-sm">
              <UtensilsCrossed size={19} />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight">Tu Pedido Actual</h2>
              <p className="text-[11px] font-medium text-slate-300">
                {cantidadTotal === 0
                  ? "Autoservicio SmartFast"
                  : `${cantidadTotal} ${cantidadTotal === 1 ? "item listo" : "items listos"} para cocina`}
              </p>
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

        {/* Lista de Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F4F7FB]">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <div className="h-16 w-16 rounded-2xl bg-[#0F2744]/5 border border-slate-200 flex items-center justify-center mb-4">
                <UtensilsCrossed size={32} className="text-[#0F2744]/40" />
              </div>
              <p className="font-extrabold text-[#0F2744] text-lg">Tu orden está vacía</p>
              <p className="text-sm text-slate-500 mt-1 max-w-xs">
                Elige tus platos y bebidas favoritas de la carta SmartFast para enviarlos directo a cocina.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const subtotal = Number(item.producto.precioVenta) * item.cantidad;
              return (
                <div
                  key={item.producto.id}
                  className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-bold text-[#0F2744] text-sm truncate">
                        {item.producto.nombre}
                      </h4>
                      <p className="text-xs font-semibold text-slate-500">
                        {formatearMoneda(item.producto.precioVenta)} c/u
                      </p>
                    </div>
                    <span className="font-extrabold text-[#0F2744] text-sm shrink-0">
                      {formatearMoneda(subtotal)}
                    </span>
                  </div>

                  {item.observacion && (
                    <p className="text-xs text-[#C2410C] font-semibold bg-[#FFF7ED] px-2.5 py-1.5 rounded-xl border border-[#FED7AA]">
                      Nota: {item.observacion}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onRemover(item.producto.id)}
                      className="text-xs text-rose-600 font-bold hover:text-rose-700 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-rose-50 transition"
                    >
                      <Trash2 size={13} />
                      <span>Quitar</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDecrementar(item.producto.id)}
                        className="h-8 w-8 flex items-center justify-center rounded-xl bg-slate-50 border border-slate-200 text-[#0F2744] hover:bg-slate-100 font-bold transition"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="font-extrabold text-sm w-6 text-center text-[#0F2744]">
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => onIncrementar(item.producto.id)}
                        className="h-8 w-8 flex items-center justify-center rounded-xl bg-[#0F2744] text-white hover:bg-[#17365D] font-bold transition"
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
          <div className="p-4 border-t border-slate-200 bg-white space-y-3 shadow-[0_-8px_24px_rgba(15,39,68,0.06)]">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                Nota general para la cocina (opcional)
              </label>
              <input
                type="text"
                placeholder="Ej. Servir bebidas primero, todo caliente..."
                value={observacionGeneral}
                onChange={(e) => onObservacionGeneralChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-medium text-[#0F2744] placeholder:text-slate-400 focus:outline-none focus:border-[#0F2744] focus:bg-white transition"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#F4F7FB] px-3.5 py-2.5 border border-slate-200/80">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                <Sparkles size={14} className="text-[#F97316]" />
                <span>Total del Pedido</span>
              </div>
              <span className="text-2xl font-black text-[#0F2744] tracking-tight">
                {formatearMoneda(total)}
              </span>
            </div>

            <button
              type="button"
              onClick={onEnviarPedido}
              disabled={enviando}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#F97316] py-3.5 font-extrabold text-white shadow-lg shadow-[#F97316]/25 hover:bg-[#EA580C] active:scale-[0.98] transition disabled:opacity-50 cursor-pointer"
            >
              {enviando ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  <span>Enviando a cocina...</span>
                </>
              ) : (
                <>
                  <Send size={17} />
                  <span>Confirmar y Enviar a Cocina</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
