"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";

type Props = {
  abierto: boolean;
  titulo: string;
  descripcion?: string;
  children: ReactNode;
  onCerrar: () => void;
};

export default function ProductoModal({
  abierto,
  titulo,
  descripcion,
  children,
  onCerrar,
}: Props) {
  if (!abierto) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1A30]/75 p-3 backdrop-blur-sm md:p-6">
      <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white border border-slate-200 shadow-2xl">
        <header className="sticky top-0 z-20 flex items-start justify-between gap-4 border-b border-slate-200 bg-[#0F2744] text-white px-5 py-5 md:px-7">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-[#FDBA74]">
              SmartFast · Catálogo
            </p>

            <h2 className="mt-1 text-2xl font-black text-white">
              {titulo}
            </h2>

            {descripcion && (
              <p className="mt-1 text-sm text-slate-300">
                {descripcion}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="rounded-xl bg-white/10 p-3 text-slate-200 transition hover:bg-white/20 cursor-pointer"
            aria-label="Cerrar ventana"
          >
            <X size={21} />
          </button>
        </header>

        <div className="p-5 md:p-7">{children}</div>
      </div>
    </div>
  );
}