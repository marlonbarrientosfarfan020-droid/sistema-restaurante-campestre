"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { Plus, Search, UtensilsCrossed, X } from "lucide-react";
import { formatearMoneda } from "@/lib/formatters";
import { PosCategoryChips, type CategoryChipItem } from "@/components/ui/PosCategoryChips";

export type ProductoMozo = {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  precioVenta: number | string;
  imagenUrl: string | null;
  categoria?: {
    id: string;
    codigo: string;
    nombre: string;
  };
};

interface MozoProductGridProps {
  productos: ProductoMozo[];
  busqueda: string;
  onBusquedaChange: (valor: string) => void;
  onAgregarProducto: (producto: ProductoMozo) => void;
  cantidadesEnCarrito: Record<string, number>;
  deshabilitado?: boolean;
}

export function MozoProductGrid({
  productos,
  busqueda,
  onBusquedaChange,
  onAgregarProducto,
  cantidadesEnCarrito,
  deshabilitado = false,
}: MozoProductGridProps) {
  const [categoriaActiva, setCategoriaActiva] = useState<string>("TODOS");

  // Extraer categorías únicas con conteo
  const categoriasChips = useMemo<CategoryChipItem[]>(() => {
    const mapa = new Map<string, { id: string; nombre: string; cantidad: number }>();

    productos.forEach((p) => {
      if (p.categoria?.id) {
        const existente = mapa.get(p.categoria.id);
        if (existente) {
          existente.cantidad += 1;
        } else {
          mapa.set(p.categoria.id, {
            id: p.categoria.id,
            nombre: p.categoria.nombre,
            cantidad: 1,
          });
        }
      }
    });

    return Array.from(mapa.values()).sort((a, b) => a.nombre.localeCompare(b.nombre, "es-PE"));
  }, [productos]);

  // Filtrar productos por búsqueda y categoría
  const productosFiltrados = useMemo(() => {
    const term = busqueda.trim().toLowerCase();

    return productos.filter((p) => {
      const coincideBusqueda =
        !term ||
        p.nombre.toLowerCase().includes(term) ||
        p.codigo.toLowerCase().includes(term) ||
        (p.descripcion && p.descripcion.toLowerCase().includes(term));

      const coincideCategoria =
        categoriaActiva === "TODOS" || (p.categoria && p.categoria.id === categoriaActiva);

      return coincideBusqueda && coincideCategoria;
    });
  }, [productos, busqueda, categoriaActiva]);

  return (
    <div className="space-y-3">
      {/* Barra de Filtros: Buscador + Chips de Categorías */}
      <div className="space-y-2 sticky top-[106px] z-20 bg-slate-100/95 pb-2 backdrop-blur-md pt-1">
        {/* Buscador */}
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => onBusquedaChange(e.target.value)}
            placeholder="Buscar plato o bebida (ej: chicharrón, cuy, limonada)..."
            disabled={deshabilitado}
            className="w-full rounded-2xl border border-slate-200/90 bg-white py-2.5 pl-10 pr-9 text-xs sm:text-sm font-bold text-slate-900 shadow-sm outline-none placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 disabled:opacity-60 transition"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => onBusquedaChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Chips de Categorías */}
        {categoriasChips.length > 0 && (
          <PosCategoryChips
            categorias={categoriasChips}
            categoriaSeleccionada={categoriaActiva}
            onSeleccionar={setCategoriaActiva}
            mostrarTodos={true}
            totalTodos={productos.length}
          />
        )}
      </div>

      {/* Cuadrícula de Platos */}
      {productosFiltrados.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <UtensilsCrossed size={36} className="mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-black text-slate-700">No se encontraron platos</p>
          <p className="text-xs text-slate-400 mt-1">
            {busqueda
              ? `No hay coincidencias para "${busqueda}"`
              : "No hay platos disponibles en esta categoría"}
          </p>
          {busqueda && (
            <button
              type="button"
              onClick={() => onBusquedaChange("")}
              className="mt-3 inline-flex items-center gap-1 rounded-xl bg-amber-500/15 text-amber-700 px-3 py-1.5 text-xs font-black hover:bg-amber-500/25"
            >
              Limpiar búsqueda
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 pb-32">
          {productosFiltrados.map((producto) => {
            const cantidadEnCarrito = cantidadesEnCarrito[producto.id] || 0;

            return (
              <article
                key={producto.id}
                onClick={() => !deshabilitado && onAgregarProducto(producto)}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-white p-2.5 shadow-sm pos-touch-card cursor-pointer select-none ${
                  cantidadEnCarrito > 0
                    ? "border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/20"
                    : "border-slate-200/90 hover:border-slate-300"
                }`}
              >
                {/* Imagen o Placeholder */}
                <div className="relative h-24 sm:h-28 w-full overflow-hidden rounded-xl bg-slate-100 mb-2">
                  {producto.imagenUrl ? (
                    <Image
                      src={producto.imagenUrl}
                      alt={producto.nombre}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                      className="object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-300">
                      <UtensilsCrossed size={26} />
                    </div>
                  )}

                  {/* Badge de cantidad si ya fue agregado */}
                  {cantidadEnCarrito > 0 && (
                    <span className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 text-[11px] font-black text-slate-950 shadow-md">
                      {cantidadEnCarrito}
                    </span>
                  )}
                </div>

                {/* Nombre y Código */}
                <div className="space-y-0.5 min-h-[38px]">
                  <h3 className="line-clamp-2 text-xs sm:text-sm font-black text-slate-900 leading-tight">
                    {producto.nombre}
                  </h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {producto.codigo}
                  </p>
                </div>

                {/* Precio y Botón Agregar */}
                <div className="mt-2.5 flex items-center justify-between gap-1 pt-1.5 border-t border-slate-100">
                  <p className="font-black text-emerald-700 text-xs sm:text-sm tabular-nums">
                    {formatearMoneda(producto.precioVenta)}
                  </p>

                  <button
                    type="button"
                    disabled={deshabilitado}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAgregarProducto(producto);
                    }}
                    className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-sm transition hover:bg-amber-400 active:scale-90 disabled:opacity-50 cursor-pointer"
                    title="Agregar plato"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
