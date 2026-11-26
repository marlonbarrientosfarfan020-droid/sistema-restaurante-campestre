"use client";

import { useState, useMemo } from "react";
import { CategoryFilterBar } from "./CategoryFilterBar";
import { MenuGrid } from "./MenuGrid";
import { ProductDetailModal } from "./ProductDetailModal";
import type {
  PublicCategory,
  PublicProduct,
} from "@/services/public-menu.service";

interface PublicMenuContainerProps {
  categorias: PublicCategory[];
  productos: PublicProduct[];
}

export function PublicMenuContainer({
  categorias,
  productos,
}: PublicMenuContainerProps) {
  const [categoriaSeleccionada, setCategoriaSeleccionada] =
    useState<string>("TODOS");
  const [busqueda, setBusqueda] = useState<string>("");
  const [productoModal, setProductoModal] = useState<PublicProduct | null>(null);

  const productosFiltrados = useMemo(() => {
    return productos.filter((p) => {
      const coincideCategoria =
        categoriaSeleccionada === "TODOS" ||
        p.categoria.id === categoriaSeleccionada;

      const termino = busqueda.trim().toLowerCase();
      const coincideBusqueda =
        !termino ||
        p.nombre.toLowerCase().includes(termino) ||
        (p.descripcion && p.descripcion.toLowerCase().includes(termino)) ||
        p.categoria.nombre.toLowerCase().includes(termino);

      return coincideCategoria && coincideBusqueda;
    });
  }, [productos, categoriaSeleccionada, busqueda]);

  const handleResetFiltros = () => {
    setCategoriaSeleccionada("TODOS");
    setBusqueda("");
  };

  return (
    <section id="carta" className="relative bg-[#0A1A30] min-h-screen py-10">
      <CategoryFilterBar
        categorias={categorias}
        categoriaSeleccionada={categoriaSeleccionada}
        onSelectCategoria={setCategoriaSeleccionada}
        busqueda={busqueda}
        onBusquedaChange={setBusqueda}
        totalPlatos={productos.length}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 pb-16">
        <div className="mb-6 flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Mostrando {productosFiltrados.length} de {productos.length} opciones
          </p>

          {categoriaSeleccionada !== "TODOS" && (
            <button
              type="button"
              onClick={() => setCategoriaSeleccionada("TODOS")}
              className="text-xs font-bold text-[#F97316] hover:text-[#FDBA74] transition cursor-pointer"
            >
              Ver todas las categorías
            </button>
          )}
        </div>

        <MenuGrid
          productos={productosFiltrados}
          onOpenDetail={(prod) => setProductoModal(prod)}
          onResetFiltros={handleResetFiltros}
        />
      </div>

      <ProductDetailModal
        producto={productoModal}
        onClose={() => setProductoModal(null)}
      />
    </section>
  );
}
