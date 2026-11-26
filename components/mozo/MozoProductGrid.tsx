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
      <div className="space-y-2 sticky top-[98px] z-20 bg-[#F4F7FB]/95 pb-2 backdrop-blur-md pt-1">
        {/* Buscador */}
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => onBusquedaChange(e.target.value)}
            placeholder="Buscar plato o bebida..."
            disabled={deshabilitado}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-xs sm:text-sm font-bold text-[#0F2744] shadow-2xs outline-none placeholder:text-slate-400 focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/10 disabled:opacity-60 transition"
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => onBusquedaChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[#0F2744] hover:bg-slate-200"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Chips de Categorías */}
        {categoriasChips.length > 0 && (
          <PosCategoryChips
            categorias={categoriasChips}
            categoriaSeleccionada={categoriaActiva}
            onSeleccionar={(id) => setCategoriaActiva(id)}
            mostrarTodos={true}
            totalTodos={productos.length}
          />
        )}
      </div>

      {/* Grid de Productos: 2 columnas en celular, 3 en tablet, 4 en desktop */}
      {productosFiltrados.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <UtensilsCrossed size={32} className="mx-auto text-slate-300" />
          <p className="mt-2 text-sm font-black text-[#0F2744]">No se encontraron platos</p>
          <p className="text-xs text-slate-500 mt-1">Intenta con otro término o categoría</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5 pb-24">
          {productosFiltrados.map((producto) => {
            const cantidad = cantidadesEnCarrito[producto.id] || 0;

            return (
              <div
                key={producto.id}
                onClick={() => !deshabilitado && onAgregarProducto(producto)}
                className={`group relative flex flex-col justify-between rounded-2xl border bg-white p-2.5 sm:p-3 shadow-2xs transition-all active:scale-[0.98] cursor-pointer select-none ${
                  cantidad > 0
                    ? "border-[#F97316] bg-[#FFF7ED]/50 shadow-xs"
                    : "border-slate-200 hover:border-[#F97316]"
                }`}
              >
                {/* Badge de cantidad si ya está en carrito */}
                {cantidad > 0 && (
                  <div className="absolute -top-1.5 -right-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[#F97316] text-[11px] font-black text-white shadow-sm ring-2 ring-white">
                    {cantidad}
                  </div>
                )}

                {/* Imagen del Producto */}
                <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#F4F7FB] border border-slate-200/70">
                  {producto.imagenUrl ? (
                    <Image
                      src={producto.imagenUrl}
                      alt={producto.nombre}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className="object-cover transition-transform duration-200 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-300">
                      <UtensilsCrossed size={28} />
                    </div>
                  )}
                </div>

                {/* Info: Nombre y Precio */}
                <div className="mt-2 flex-1 flex flex-col justify-between">
                  <div>
                    {producto.categoria && (
                      <span className="block text-[9px] font-black uppercase text-[#F97316] tracking-wider truncate">
                        {producto.categoria.nombre}
                      </span>
                    )}
                    <h3 className="text-xs sm:text-sm font-black text-[#0F2744] leading-snug line-clamp-2 mt-0.5">
                      {producto.nombre}
                    </h3>
                  </div>

                  <div className="mt-2 flex items-center justify-between pt-1.5 border-t border-slate-100">
                    <span className="text-xs sm:text-sm font-black text-[#0F2744]">
                      {formatearMoneda(producto.precioVenta)}
                    </span>

                    <button
                      type="button"
                      disabled={deshabilitado}
                      onClick={(e) => {
                        e.stopPropagation();
                        onAgregarProducto(producto);
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F97316] text-white shadow-2xs transition hover:bg-[#EA580C] active:scale-90 disabled:opacity-50 cursor-pointer shrink-0"
                      title="Agregar producto"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
