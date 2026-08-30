"use client";

import React from "react";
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
      <div className="rounded-2xl border border-dashed border-[#DEC8A5] bg-[#FFFDF9] p-8 text-center">
        <Store size={36} className="mx-auto text-[#DEC8A5]" />
        <p className="mt-3 font-black text-[#26211E] text-sm">No hay cuentas en este filtro</p>
        <p className="mt-1 text-xs text-[#746961]">
          Aparecerán aquí cuando las mesas soliciten la cuenta o estén abiertas.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 max-h-[650px] overflow-y-auto pr-1 scrollbar-none">
      {cuentas.map((cuenta) => {
        const activa = cuentaSeleccionada?.id === cuenta.id;
        const pagada = cuenta.estado === "PAGADA" || cuenta.estado === "CERRADA";
        const pideCuenta = cuenta.estado === "SOLICITO_CUENTA";

        return (
          <button
            key={cuenta.id}
            type="button"
            onClick={() => onSeleccionarCuenta(cuenta)}
            className={`w-full rounded-2xl border p-3.5 sm:p-4 text-left transition-all active:scale-[0.98] cursor-pointer shadow-2xs ${
              activa
                ? "border-[#B8643B] bg-[#FFF8E7] shadow-xs ring-1 ring-[#B8643B]"
                : "border-[#E8DAC2] bg-[#FFFDF9] hover:border-[#B8643B] hover:bg-[#F8F4EA]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-black uppercase text-[#746961]">
                  {cuenta.mesa.zona?.nombre || "Salón"}
                </span>
                <h3 className="text-lg sm:text-xl font-black text-[#26211E] truncate">
                  {cuenta.mesa.nombre}
                </h3>
                <p className="text-[11px] font-bold text-[#746961] mt-0.5">
                  Atención #{cuenta.codigo}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p className="text-base sm:text-lg font-black text-[#B8643B]">
                  {formatearMoneda(cuenta.total)}
                </p>
                <span
                  className={`mt-1 inline-block rounded-md px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                    pagada
                      ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                      : pideCuenta
                      ? "bg-sky-100 text-sky-900 border border-sky-300"
                      : "bg-[#F4E7CF] text-[#5D4037] border border-[#DEC8A5]"
                  }`}
                >
                  {pagada ? "PAGADA" : pideCuenta ? "PIDIÓ CUENTA" : "ABIERTA"}
                </span>
              </div>
            </div>

            {cuenta.fechaSolicitudCuenta && (
              <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-bold text-[#746961] pt-2 border-t border-[#E8DAC2]/60">
                <Clock3 size={13} className="text-[#B8643B]" />
                <span>Cuenta pedida: {formatearHora(cuenta.fechaSolicitudCuenta)}</span>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
