"use client";

import React, { useRef, useState } from "react";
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
    <div className="fixed bottom-0 inset-x-0 z-40 border-t border-[#4A3730] bg-[#35251F]/98 p-3 sm:p-4 pb-safe text-[#F8F4EA] shadow-2xl backdrop-blur-xl animate-in slide-in-from-bottom duration-200">
      <div className="mx-auto max-w-5xl space-y-3">
        {/* Encabezado del Carrito Desplegable */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setExpandido(!expandido)}
            className="flex items-center gap-2 text-xs font-bold text-[#DEC8A5] hover:text-[#FFF8E7] transition cursor-pointer"
          >
            <ShoppingCart size={16} className="text-[#E6A078]" />
            <span className="font-black">
              Nuevo Pedido ({totalCantidad} {totalCantidad === 1 ? "plato" : "platos"})
            </span>
            {expandido ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>

          <span className="text-xs font-bold text-[#D7CCC8]">
            Consumo mesa:{" "}
            <strong className="text-emerald-300 font-black">
              {formatearMoneda(consumoActualMesa)}
            </strong>
          </span>
        </div>

        {/* Lista de Platos en Nuevo Pedido */}
        {expandido && (
          <div className="max-h-44 space-y-2 overflow-y-auto pr-1 scrollbar-none">
            {carrito.map((item) => {
              const subtotalItem = Number(item.producto.precioVenta) * item.cantidad;
              const tieneNota = Boolean(item.observacion?.trim());
              const editandoEstaNota = productoEditandoNota === item.producto.id;

              return (
                <div
                  key={item.producto.id}
                  className="rounded-xl border border-[#4A3730] bg-[#4D362C] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs sm:text-sm font-black text-[#FFF8E7]">
                        {item.producto.nombre}
                      </p>
                      <p className="text-[11px] font-bold text-[#DEC8A5]">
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
                      className={`flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                        tieneNota
                          ? "bg-[#B8643B]/30 text-[#FFF8E7] border border-[#B8643B]"
                          : "bg-[#35251F] text-[#D7CCC8] hover:text-[#FFF8E7]"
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
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#35251F] text-[#FFF8E7] hover:bg-[#2D1F1A] active:scale-95 cursor-pointer"
                      >
                        <Minus size={14} />
                      </button>

                      <span className="min-w-6 text-center font-black text-sm text-[#FFF8E7]">
                        {item.cantidad}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          onCambiarCantidad(item.producto.id, item.cantidad + 1)
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B8643B] text-white font-bold hover:bg-[#9E4F28] active:scale-95 cursor-pointer"
                      >
                        <Plus size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoverItem(item.producto.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-950/40 text-red-300 hover:bg-red-900/60 active:scale-95 ml-1 cursor-pointer"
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
                        placeholder="Ej: Sin cebolla, bien cocido, primero para niños..."
                        value={item.observacion}
                        onChange={(e) =>
                          onCambiarObservacion(item.producto.id, e.target.value)
                        }
                        className="w-full rounded-lg border border-[#5E4337] bg-[#35251F] px-3 py-1.5 text-xs text-[#FFF8E7] placeholder-[#94867D] outline-none focus:border-[#B8643B]"
                      >
                      </input>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Barra de Totales y Botón Único Principal */}
        <div className="flex items-center justify-between gap-4 pt-1 border-t border-[#4A3730]">
          <div>
            <p className="text-[10px] uppercase font-bold text-[#DEC8A5]">
              Total pedido
            </p>
            <p className="text-xl sm:text-2xl font-black text-[#FFF8E7]">
              {formatearMoneda(subtotalNuevoPedido)}
            </p>
          </div>

          {/* BOTÓN PRINCIPAL: ENVIAR E IMPRIMIR (1 SOLO TOQUE) */}
          <button
            type="button"
            disabled={procesando}
            onClick={handleClickEnviar}
            className="flex-1 max-w-sm flex items-center justify-center gap-2 rounded-xl bg-[#B8643B] hover:bg-[#9E4F28] py-3.5 px-6 font-black text-white shadow-xl shadow-[#B8643B]/30 transition active:scale-95 disabled:opacity-50 text-sm sm:text-base cursor-pointer"
          >
            {procesando ? (
              <>
                <LoaderCircle size={18} className="animate-spin text-white" />
                <span>Enviando e imprimiendo...</span>
              </>
            ) : (
              <>
                <Printer size={18} className="text-white" />
                <Send size={15} className="text-white -ml-0.5" />
                <span>ENVIAR E IMPRIMIR</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
