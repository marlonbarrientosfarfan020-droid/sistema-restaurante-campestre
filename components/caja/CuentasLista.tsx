"use client";

import { Clock3, Store } from "lucide-react";
import type { CuentaCaja } from "@/hooks/useCaja";
import { formatearHora, formatearMoneda } from "@/lib/formatters";

interface CuentasListaProps {
  cuentas: CuentaCaja[];
  cuentaSeleccionada: CuentaCaja | null;
  onSeleccionarCuenta: (cuenta: CuentaCaja) => void;
}

export function CuentasLista({
  cuentas,
  cuentaSeleccionada,
  onSeleccionarCuenta,
}: CuentasListaProps) {
  if (cuentas.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <Store size={40} className="mx-auto text-slate-300" />
        <p className="mt-3 font-black text-slate-700">No hay cuentas pendientes</p>
        <p className="mt-1 text-sm text-slate-500">
          Aparecerán aquí cuando una mesa solicite la cuenta.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 max-h-[650px] overflow-y-auto pr-1">
      {cuentas.map((cuenta) => {
        const activa = cuentaSeleccionada?.id === cuenta.id;
        const pagada = cuenta.estado === "PAGADA" || cuenta.estado === "CERRADA";

        return (
          <button
            key={cuenta.id}
            type="button"
            onClick={() => onSeleccionarCuenta(cuenta)}
            className={`w-full rounded-2xl border p-4 text-left transition ${
              activa
                ? "border-emerald-500 bg-emerald-50 shadow-sm"
                : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase text-slate-500">
                  {cuenta.mesa.zona.nombre}
                </p>
                <h2 className="mt-1 text-2xl font-black text-slate-950">
                  {cuenta.mesa.nombre}
                </h2>
                <p className="mt-1 text-xs text-slate-500">{cuenta.codigo}</p>
              </div>

              <div className="text-right">
                <p
                  className={`text-xl font-black ${
                    pagada ? "text-emerald-600" : "text-slate-950"
                  }`}
                >
                  {formatearMoneda(cuenta.total)}
                </p>
                <span
                  className={`mt-1 inline-block rounded-full px-2.5 py-1 text-[10px] font-black ${
                    pagada
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {pagada ? "PAGADA" : "POR COBRAR"}
                </span>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs font-bold text-slate-500">
              <Clock3 size={15} />
              Cuenta solicitada {formatearHora(cuenta.fechaSolicitudCuenta)}
            </div>
          </button>
        );
      })}
    </div>
  );
}
