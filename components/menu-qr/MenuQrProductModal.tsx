"use client";

import { useState } from "react";
import Image from "next/image";
import { X, Minus, Plus, Clock3, UtensilsCrossed, ShoppingBag } from "lucide-react";
import { formatearMoneda } from "@/lib/formatters";

export type ProductoModalData = {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  precioVenta: number | string;
  imagenUrl: string | null;
  tiempoPreparacion: number;
};

interface MenuQrProductModalProps {
  producto: ProductoModalData | null;
  onClose: () => void;
  onAgregarAlCarrito: (producto: ProductoModalData, cantidad: number, observacion: string) => void;
}

export function MenuQrProductModal({
  producto,
  onClose,
  onAgregarAlCarrito,
}: MenuQrProductModalProps) {
  const [cantidad, setCantidad] = useState(1);
  const [observacion, setObservacion] = useState("");

  if (!producto) return null;

  const precio = Number(producto.precioVenta) || 0;
  const subtotal = precio * cantidad;

  function handleAgregar() {
    if (!producto) return;
    onAgregarAlCarrito(producto, cantidad, observacion.trim());
    setCantidad(1);
    setObservacion("");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1A30]/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
        {/* Imagen o Placeholder */}
        <div className="relative h-56 w-full bg-[#0F2744] shrink-0">
          {producto.imagenUrl ? (
            <Image
              src={producto.imagenUrl}
              alt={producto.nombre}
              fill
              className="object-cover"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0F2744] to-[#17365D] text-white/75 gap-2">
              <UtensilsCrossed size={44} className="text-[#F97316]" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-slate-300">
                SmartFast Kitchen
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 h-9 w-9 rounded-full bg-[#0A1A30]/70 text-white backdrop-blur-md flex items-center justify-center hover:bg-[#0A1A30] transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          <div>
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-xl font-black text-[#0F2744] leading-tight">
                {producto.nombre}
              </h3>
              <span className="text-xl font-black text-[#F97316] shrink-0">
                {formatearMoneda(precio)}
              </span>
            </div>

            {producto.descripcion && (
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                {producto.descripcion}
              </p>
            )}

            {producto.tiempoPreparacion > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] border border-[#FED7AA] px-2.5 py-1 text-[11px] text-[#C2410C] font-bold mt-3">
                <Clock3 size={13} />
                <span>Listo en ~{producto.tiempoPreparacion} min</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F2744] mb-1.5">
              Personaliza tu pedido (opcional)
            </label>
            <input
              type="text"
              placeholder="Ej. Sin cebolla, bien cocido, salsa aparte..."
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-medium text-[#0F2744] placeholder:text-slate-400 focus:outline-none focus:border-[#0F2744] focus:bg-white transition"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Cantidad
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCantidad((prev) => Math.max(1, prev - 1))}
                className="h-9 w-9 rounded-xl bg-[#F4F7FB] border border-slate-200 flex items-center justify-center text-[#0F2744] hover:bg-slate-200 font-bold transition"
              >
                <Minus size={16} />
              </button>
              <span className="text-lg font-black text-[#0F2744] w-7 text-center">
                {cantidad}
              </span>
              <button
                type="button"
                onClick={() => setCantidad((prev) => prev + 1)}
                className="h-9 w-9 rounded-xl bg-[#0F2744] flex items-center justify-center text-white hover:bg-[#17365D] font-bold transition"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <button
            type="button"
            onClick={handleAgregar}
            className="w-full flex items-center justify-between rounded-2xl bg-[#F97316] px-5 py-3.5 font-extrabold text-white shadow-lg shadow-[#F97316]/25 hover:bg-[#EA580C] active:scale-[0.98] transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag size={17} />
              <span>Agregar a la orden</span>
            </span>
            <span className="text-base font-black">{formatearMoneda(subtotal)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
