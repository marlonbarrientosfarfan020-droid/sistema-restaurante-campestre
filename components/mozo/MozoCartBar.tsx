"use client";

import { useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  MessageSquare,
  Minus,
  Plus,
  Printer,
  Send,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { formatearMoneda } from "@/lib/formatters";
import type { ProductoMozo } from "./MozoProductGrid";

export type ItemCarritoMozo = {
  producto: ProductoMozo;
  cantidad: number;
  observacion: string;
};

interface MozoCartBarProps {
  carrito: ItemCarritoMozo[];
  consumoActualMesa: number | string;
  onCambiarCantidad: (productoId: string, nuevaCantidad: number) => void;
  onCambiarObservacion: (productoId: string, observacion: string) => void;
  onRemoverItem: (productoId: string) => void;
  onEnviarEImprimir: () => Promise<void>;
  procesando: boolean;
}

export function MozoCartBar({
  carrito,
  consumoActualMesa,
  onCambiarCantidad,
  onCambiarObservacion,
  onRemoverItem,
  onEnviarEImprimir,
  procesando,
}: MozoCartBarProps) {
  const [expandido, setExpandido] = useState(true);
  const [productoEditandoNota, setProductoEditandoNota] = useState<string | null>(null);
  const enviandoRef = useRef(false);

  const totalCantidad = carrito.reduce((sum, item) => sum + item.cantidad, 0);
  const subtotalNuevoPedido = carrito.reduce(
    (sum, item) => sum + Number(item.producto.precioVenta) * item.cantidad,
    0
  );

  async function handleClickEnviar() {
    if (procesando || enviandoRef.current || carrito.length === 0) return;
    try {
      enviandoRef.current = true;
      await onEnviarEImprimir();
    } finally {
      enviandoRef.current = false;
    }
  }

  if (carrito.length === 0) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-800 bg-slate-950/98 p-3 sm:p-4 pb-safe text-white shadow-2xl backdrop-blur-xl animate-in slide-in-from-bottom duration-200">
      <div className="mx-auto max-w-5xl space-y-3">
        {/* Encabezado del Carrito Desplegable */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setExpandido(!expandido)}
            className="flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white transition"
          >
            <ShoppingCart size={16} className="text-amber-400" />
            <span className="font-black">
              Nuevo Pedido ({totalCantidad} {totalCantidad === 1 ? "plato" : "platos"})
            </span>
            {expandido ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>

          <span className="text-xs font-bold text-slate-400">
            Consumo acumulado mesa:{" "}
            <strong className="text-emerald-400 font-black">
              {formatearMoneda(consumoActualMesa)}
            </strong>
          </span>
        </div>

        {/* Lista de Platos en Nuevo Pedido */}
        {expandido && (
          <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
            {carrito.map((item) => {
              const subtotalItem = Number(item.producto.precioVenta) * item.cantidad;
              const tieneNota = Boolean(item.observacion?.trim());
              const editandoEstaNota = productoEditandoNota === item.producto.id;

              return (
                <div
                  key={item.producto.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/90 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs sm:text-sm font-black text-white">
                        {item.producto.nombre}
                      </p>
                      <p className="text-[11px] font-bold text-amber-400">
                        {formatearMoneda(subtotalItem)}
                      </p>
                    </div>

                    {/* Botón Nota */}
                    <button
                      type="button"
                      onClick={() =>
                        setProductoEditandoNota(
                          editandoEstaNota ? null : item.producto.id
                        )
                      }
                      className={`flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-bold transition active:scale-95 ${
                        tieneNota
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                          : "bg-slate-800 text-slate-400 hover:text-white"
                      }`}
                      title="Agregar indicación para cocina"
                    >
                      <MessageSquare size={13} />
                      <span>{tieneNota ? "Con nota" : "Nota"}</span>
                    </button>

                    {/* Controles de Cantidad */}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onCambiarCantidad(item.producto.id, item.cantidad - 1)
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-800 text-white hover:bg-slate-700 active:scale-95"
                      >
                        <Minus size={14} />
                      </button>

                      <span className="min-w-6 text-center font-black text-sm text-white">
                        {item.cantidad}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          onCambiarCantidad(item.producto.id, item.cantidad + 1)
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 active:scale-95"
                      >
                        <Plus size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoverItem(item.producto.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 active:scale-95 ml-1"
                        title="Eliminar del pedido"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Input de Nota si está editando o si ya tiene nota */}
                  {(editandoEstaNota || tieneNota) && (
                    <div className="pt-1">
                      <input
                        type="text"
                        placeholder="Ej: Sin sal, bien cocido, primero para los niños..."
                        value={item.observacion}
                        onChange={(e) =>
                          onCambiarObservacion(item.producto.id, e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Barra de Totales y Botón Único Principal */}
        <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-800">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400">
              Total nuevo pedido
            </p>
            <p className="text-xl sm:text-2xl font-black text-amber-400">
              {formatearMoneda(subtotalNuevoPedido)}
            </p>
          </div>

          {/* BOTÓN PRINCIPAL: ENVIAR E IMPRIMIR (1 SOLO CLIC) */}
          <button
            type="button"
            disabled={procesando}
            onClick={handleClickEnviar}
            className="flex-1 max-w-sm flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 py-3.5 px-6 font-black text-slate-950 shadow-xl shadow-amber-500/25 transition active:scale-95 disabled:opacity-50 text-sm sm:text-base cursor-pointer"
          >
            {procesando ? (
              <>
                <LoaderCircle size={20} className="animate-spin text-slate-950" />
                <span>Enviando e imprimiendo...</span>
              </>
            ) : (
              <>
                <Printer size={20} className="text-slate-950" />
                <Send size={16} className="text-slate-950 -ml-1" />
                <span>ENVIAR E IMPRIMIR</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
