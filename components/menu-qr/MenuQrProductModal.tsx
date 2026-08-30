"use client";

import { useState } from "react";
import Image from "next/image";
import { X, Minus, Plus, Clock3, UtensilsCrossed } from "lucide-react";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
        {/* Imagen o Placeholder */}
        <div className="relative h-56 w-full bg-slate-100 shrink-0">
          {producto.imagenUrl ? (
            <Image
              src={producto.imagenUrl}
              alt={producto.nombre}
              fill
              className="object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center bg-emerald-950/5 text-emerald-800">
              <UtensilsCrossed size={48} />
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 h-9 w-9 rounded-full bg-slate-950/60 text-white backdrop-blur-md flex items-center justify-center hover:bg-slate-950/80 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-xl font-black text-slate-950">{producto.nombre}</h3>
              <span className="text-xl font-black text-emerald-600 shrink-0">
                {formatearMoneda(precio)}
              </span>
            </div>

            {producto.descripcion && (
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                {producto.descripcion}
              </p>
            )}

            {producto.tiempoPreparacion > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-amber-700 font-bold mt-2">
                <Clock3 size={14} />
                <span>Tiempo estimado: ~{producto.tiempoPreparacion} min</span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Indicaciones especiales para este plato (opcional)
            </label>
            <input
              type="text"
              placeholder="Ej. Sin cebolla, bien cocido, salsa aparte..."
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-600">Cantidad:</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCantidad((prev) => Math.max(1, prev - 1))}
                className="h-8 w-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-800 hover:bg-slate-200 font-bold"
              >
                <Minus size={16} />
              </button>
              <span className="text-lg font-black text-slate-900 w-6 text-center">
                {cantidad}
              </span>
              <button
                type="button"
                onClick={() => setCantidad((prev) => prev + 1)}
                className="h-8 w-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-800 hover:bg-slate-200 font-bold"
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
            className="w-full flex items-center justify-between rounded-2xl bg-emerald-600 px-5 py-3.5 font-black text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 active:scale-95 transition"
          >
            <span>Agregar a la orden</span>
            <span>{formatearMoneda(subtotal)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
