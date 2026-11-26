"use client";

import {
  Plus,
  RefreshCcw,
  Search,
} from "lucide-react";

type Props = {
  busqueda: string;
  cargando: boolean;
  onCambiarBusqueda: (valor: string) => void;
  onNuevaCategoria: () => void;
  onRecargar: () => void;
};

export default function CategoriaToolbar({
  busqueda,
  cargando,
  onCambiarBusqueda,
  onNuevaCategoria,
  onRecargar,
}: Props) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
      <div className="relative w-full lg:max-w-md">
        <Search
          size={19}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          value={busqueda}
          onChange={(evento) =>
            onCambiarBusqueda(evento.target.value)
          }
          placeholder="Buscar por código, nombre o descripción..."
          className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-3 pl-11 pr-4 text-sm text-[#0F2744] outline-none transition focus:border-[#0F2744] focus:bg-white"
        />
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onRecargar}
          disabled={cargando}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-sm font-bold text-[#0F2744] transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCcw
            size={18}
            className={
              cargando ? "animate-spin text-[#F97316]" : ""
            }
          />
          Actualizar
        </button>

        <button
          type="button"
          onClick={onNuevaCategoria}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#F97316] px-5 py-3 text-sm font-black text-white shadow-sm shadow-[#F97316]/25 transition hover:bg-[#EA580C] cursor-pointer"
        >
          <Plus size={18} />
          Nueva categoría
        </button>
      </div>
    </div>
  );
}