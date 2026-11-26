"use client";

import React from "react";
import { BarChart3 } from "lucide-react";
import { formatearMoneda } from "@/lib/formatters";

interface VentasPorHoraItem {
  hora: number;
  etiqueta: string;
  total: number;
}

export function VentasPorHoraChart({
  datos,
  cargando,
}: {
  datos: VentasPorHoraItem[];
  cargando: boolean;
}) {
  const maxTotal = Math.max(1, ...datos.map((d) => d.total));
  const totalDia = datos.reduce((sum, d) => sum + d.total, 0);
  const horaPico = datos.reduce(
    (best, curr) => (curr.total > best.total ? curr : best),
    datos[0] ?? { hora: 12, etiqueta: "12:00", total: 0 }
  );

  // Mostrar franja comercial relevante (08:00 - 22:00) si hay datos completos, o todas las entradas
  const franjaVisible =
    datos.length >= 24 ? datos.filter((d) => d.hora >= 8 && d.hora <= 22) : datos;

  return (
    <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF1F8] text-[#0F2744]">
            <BarChart3 size={18} />
          </div>
          <div>
            <h3 className="text-base font-black text-[#0F2744]">
              Ritmo de Ventas por Hora
            </h3>
            <p className="text-[11px] font-medium text-[#64748B]">
              Distribución de ingresos en la jornada actual
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {totalDia > 0 && horaPico && (
            <span className="rounded-full bg-[#FFF3EB] border border-[#FED7AA] px-3 py-1 text-[11px] font-extrabold text-[#C2410C]">
              Hora pico: {horaPico.etiqueta} ({formatearMoneda(horaPico.total)})
            </span>
          )}
        </div>
      </div>

      {cargando ? (
        <div className="h-44 flex items-center justify-center text-xs font-bold text-[#64748B]">
          Cargando actividad por hora...
        </div>
      ) : franjaVisible.length === 0 || totalDia === 0 ? (
        <div className="h-44 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] text-center p-4">
          <BarChart3 size={28} className="text-[#CBD5E1]" />
          <p className="mt-2 text-xs font-bold text-[#64748B]">
            Las barras por hora aparecerán automáticamente conforme se liquiden pagos hoy.
          </p>
        </div>
      ) : (
        <div className="pt-2">
          <div className="flex items-end gap-1.5 sm:gap-2 h-40">
            {franjaVisible.map((item) => {
              const pct = Math.max(6, Math.round((item.total / maxTotal) * 100));
              const esPico = item.total > 0 && item.hora === horaPico.hora;
              return (
                <div
                  key={item.hora}
                  className="group flex-1 flex flex-col items-center justify-end h-full min-w-0"
                  title={`${item.etiqueta}: ${formatearMoneda(item.total)}`}
                >
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        item.total === 0
                          ? "bg-[#E2E8F0]/70"
                          : esPico
                          ? "bg-[#F97316] shadow-xs"
                          : "bg-[#0F2744]/85 group-hover:bg-[#F97316]"
                      }`}
                      style={{ height: item.total === 0 ? "6%" : `${pct}%` }}
                    />
                  </div>
                  <span className="mt-1.5 font-mono text-[9px] sm:text-[10px] font-bold text-[#64748B] truncate">
                    {String(item.hora).padStart(2, "0")}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
