"use client";

import {
  Plus,
  RefreshCcw,
  Search,
} from "lucide-react";

type Props = {
  busqueda: string;
  categoriaId: string;
  categorias: Array<{
    id: string;
    nombre: string;
  }>;
  cargando: boolean;
  onCambiarBusqueda: (valor: string) => void;
  onCambiarCategoria: (valor: string) => void;
  onNuevo: () => void;
  onRecargar: () => void;
};

export default function ProductoToolbar({
  busqueda,
  categoriaId,
  categorias,
  cargando,
  onCambiarBusqueda,
  onCambiarCategoria,
  onNuevo,
  onRecargar,
}: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
      <div className="grid gap-3.5 lg:grid-cols-[1fr_260px_auto]">
        <div className="relative">
          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            value={busqueda}
            onChange={(evento) =>
              onCambiarBusqueda(evento.target.value)
            }
            placeholder="Buscar plato por nombre, código o descripción..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-3 pl-11 pr-4 text-sm text-[#0F2744] outline-none transition focus:border-[#0F2744] focus:bg-white"
          />
        </div>

        <select
          value={categoriaId}
          onChange={(evento) =>
            onCambiarCategoria(evento.target.value)
          }
          className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-sm font-bold text-[#0F2744] outline-none transition focus:border-[#0F2744] focus:bg-white"
        >
          <option value="">Todas las categorías</option>

          {categorias.map((categoria) => (
            <option
              key={categoria.id}
              value={categoria.id}
            >
              {categoria.nombre}
            </option>
          ))}
        </select>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onRecargar}
            disabled={cargando}
            className="flex items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 font-bold text-[#0F2744] transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            title="Actualizar productos"
          >
            <RefreshCcw
              size={18}
              className={cargando ? "animate-spin text-[#F97316]" : ""}
            />
          </button>

          <button
            type="button"
            onClick={onNuevo}
            className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#F97316] px-5 py-3 text-sm font-black text-white shadow-sm shadow-[#F97316]/25 transition hover:bg-[#EA580C] cursor-pointer"
          >
            <Plus size={18} />
            Nuevo producto
          </button>
        </div>
      </div>
    </section>
  );
}