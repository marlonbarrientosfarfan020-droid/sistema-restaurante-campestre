"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  ChefHat,
  CircleDollarSign,
  LoaderCircle,
  QrCode,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";

interface SmartFastQrPipelineProps {
  totalMesas: number;
  mesasConQr: number;
  productosDisponibles: number;
  pedidosHoy: number;
  sucursalId?: string | null;
  generandoQr?: boolean;
  onGenerarQrFaltantes?: () => void;
}

export function SmartFastQrPipeline({
  totalMesas,
  mesasConQr,
  productosDisponibles,
  pedidosHoy,
  generandoQr = false,
  onGenerarQrFaltantes,
}: SmartFastQrPipelineProps) {
  const mesasFaltantes = Math.max(0, totalMesas - mesasConQr);

  const etapas = [
    {
      paso: "01",
      titulo: "Escaneo QR en Mesa",
      detalle: `${mesasConQr}/${totalMesas} mesas con QR`,
      href: "/dashboard/mesas/qr",
      icon: QrCode,
      tone: "bg-[#0F2744] text-white",
    },
    {
      paso: "02",
      titulo: "Menú Digital",
      detalle: `${productosDisponibles} platos activos`,
      href: "/carta",
      external: true,
      icon: UtensilsCrossed,
      tone: "bg-[#F97316] text-white",
    },
    {
      paso: "03",
      titulo: "Ingreso & Confirmación",
      detalle: `${pedidosHoy} pedidos hoy`,
      href: "/dashboard/mozo/pedidos",
      icon: BellRing,
      tone: "bg-sky-600 text-white",
    },
    {
      paso: "04",
      titulo: "Cocina Ágil (KDS)",
      detalle: "Preparación en vivo",
      href: "/dashboard/cocina",
      icon: ChefHat,
      tone: "bg-amber-500 text-white",
    },
    {
      paso: "05",
      titulo: "Entrega y Cobro",
      detalle: "Liquidación 1-clic",
      href: "/dashboard/caja",
      icon: CircleDollarSign,
      tone: "bg-emerald-600 text-white",
    },
  ];

  return (
    <section className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#F1F5F9] pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F97316] border border-[#FED7AA]">
            <Sparkles size={19} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-[#0F2744] tracking-tight">
                Flujo Inteligente de Autoservicio QR
              </h2>
              <span className="rounded-full bg-[#EBF1F8] border border-[#C7D7EB] px-2.5 py-0.5 text-[10px] font-black uppercase text-[#0F2744]">
                Ecosistema SmartFast
              </span>
            </div>
            <p className="text-xs font-medium text-[#64748B] mt-0.5">
              Conecta la mesa del cliente directamente con cocina, entregas y caja reduciendo tiempos de espera.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {mesasFaltantes > 0 && onGenerarQrFaltantes && (
            <button
              type="button"
              onClick={onGenerarQrFaltantes}
              disabled={generandoQr}
              className="sf-btn-accent inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-black cursor-pointer disabled:opacity-60"
            >
              {generandoQr ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <QrCode size={14} />
              )}
              <span>
                {generandoQr
                  ? "Generando QRs..."
                  : `Habilitar QR (${mesasFaltantes} mesas)`}
              </span>
            </button>
          )}

          <Link
            href="/dashboard/mesas/qr"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-extrabold text-[#0F2744] hover:border-[#0F2744]/40 hover:bg-[#EBF1F8] transition"
          >
            <span>Gestionar QRs</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {/* Pipeline 5 Pasos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {etapas.map((etapa, idx) => {
          const Icon = etapa.icon;
          return (
            <Link
              key={etapa.paso}
              href={etapa.href}
              target={etapa.external ? "_blank" : undefined}
              className="pos-touch-card group relative flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 hover:bg-white hover:border-[#F97316]/60 transition"
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-2xs ${etapa.tone}`}
                >
                  <Icon size={17} />
                </div>
                <span className="font-mono text-[11px] font-black text-[#94A3B8] group-hover:text-[#F97316] transition">
                  PASO {etapa.paso}
                </span>
              </div>

              <div className="mt-3">
                <p className="text-xs font-black text-[#0F2744] group-hover:text-[#F97316] transition">
                  {etapa.titulo}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-[#64748B]">
                  {etapa.detalle}
                </p>
              </div>

              {idx < etapas.length - 1 && (
                <ArrowRight
                  size={13}
                  className="hidden lg:block absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 text-[#94A3B8] bg-white rounded-full p-0.5 border border-[#E2E8F0]"
                />
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
