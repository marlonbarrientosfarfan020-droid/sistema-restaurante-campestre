"use client";

import Link from "next/link";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  PackageCheck,
  RefreshCcw,
  Route,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";

import { useEntregas } from "@/hooks/useEntregas";
import { PosPageHeader } from "@/components/ui/PosPageHeader";
import { PosBottomNav } from "@/components/ui/PosBottomNav";

import type {
  PedidoResumen,
} from "@/types/pedido";

function minutosDesde(
  fecha: string
) {
  return Math.max(
    0,
    Math.floor(
      (Date.now() -
        new Date(fecha).getTime()) /
        60000
    )
  );
}

function PedidoEntregaCard({
  pedido,
  procesando,
  onCambiarEstado,
}: {
  pedido: PedidoResumen;
  procesando: boolean;
  onCambiarEstado: (
    pedidoId: string,
    estado:
      | "EN_ENTREGA"
      | "ENTREGADO"
  ) => Promise<boolean>;
}) {
  const enEntrega =
    pedido.estado === "EN_ENTREGA";

  return (
    <article
      className={`overflow-hidden rounded-2xl border-2 bg-white shadow-2xs ${
        enEntrega
          ? "border-[#F97316]"
          : "border-emerald-300"
      }`}
    >
      <header
        className={`p-5 ${
          enEntrega
            ? "bg-[#FFF7ED]"
            : "bg-emerald-50"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black font-mono uppercase tracking-[0.18em] text-slate-500">
              #{pedido.numero}
            </p>

            <h2 className="mt-1 text-2xl sm:text-3xl font-black text-[#0F2744]">
              {
                pedido.atencion
                  .mesa.nombre
              }
            </h2>

            <p className="mt-1 text-xs sm:text-sm font-bold text-slate-500">
              Atención{" "}
              {
                pedido.atencion
                  .codigo
              }
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1.5 text-xs font-black text-white ${
              enEntrega
                ? "bg-[#F97316]"
                : "bg-emerald-600"
            }`}
          >
            {enEntrega
              ? "En entrega"
              : "Listo"}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/90 border border-slate-200/70 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#0F2744]">
          <Clock3 size={16} className="text-[#F97316]" />
          Hace{" "}
          {minutosDesde(
            pedido.fechaPedido
          )}{" "}
          min
        </div>
      </header>

      <div className="space-y-3 p-5">
        {pedido.detalles.map(
          (detalle) => (
            <div
              key={detalle.id}
              className="rounded-xl border border-slate-200 bg-[#F4F7FB] p-3.5"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F2744] font-black text-white">
                  {Number(
                    detalle.cantidad
                  )}
                </div>

                <div>
                  <p className="font-extrabold text-[#0F2744]">
                    {
                      detalle.producto
                        .nombre
                    }
                  </p>

                  {detalle.observacion && (
                    <p className="mt-1.5 rounded-lg bg-[#FFF7ED] border border-[#FED7AA] px-2.5 py-1.5 text-xs font-bold text-[#C2410C]">
                      {
                        detalle.observacion
                      }
                    </p>
                  )}
                </div>
              </div>
            </div>
          )
        )}

        {pedido.observacion && (
          <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-3.5">
            <p className="text-[11px] font-black uppercase text-[#C2410C]">
              Observación general
            </p>

            <p className="mt-1 text-xs font-bold text-[#9A3412]">
              {pedido.observacion}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() =>
            onCambiarEstado(
              pedido.id,
              enEntrega
                ? "ENTREGADO"
                : "EN_ENTREGA"
            )
          }
          disabled={procesando}
          className={`mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-extrabold text-white transition disabled:opacity-50 cursor-pointer ${
            enEntrega
              ? "bg-emerald-600 hover:bg-emerald-500"
              : "bg-[#0F2744] hover:bg-[#17365D]"
          }`}
        >
          {procesando ? (
            <>
              <LoaderCircle
                size={20}
                className="animate-spin"
              />
              Procesando...
            </>
          ) : enEntrega ? (
            <>
              <CheckCircle2 size={20} />
              Entregado en mesa
            </>
          ) : (
            <>
              <Route size={20} />
              Recoger de cocina
            </>
          )}
        </button>
      </div>
    </article>
  );
}

export default function EntregasPage() {
  const {
    pedidos,
    cargando,
    procesandoId,
    mensaje,
    error,
    recargar,
    cambiarEstado,
  } = useEntregas();

  const listos =
    pedidos.filter(
      (pedido) =>
        pedido.estado === "LISTO"
    );

  const enEntrega =
    pedidos.filter(
      (pedido) =>
        pedido.estado ===
        "EN_ENTREGA"
    );

  return (
    <div className="min-h-screen bg-[#F4F7FB] p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 max-w-7xl mx-auto pb-16">
      <div className="space-y-5">
        <PosPageHeader
          title="Entregas del Mozo"
          subtitle="Recoge en Cocina los pedidos listos y confirma cuando lleguen a la mesa."
          icon={<ShoppingBag size={24} />}
          backHref="/dashboard"
          backLabel="Volver al panel"
          onRefresh={recargar}
          refreshing={cargando}
        />

        {(mensaje || error) && (
          <div
            className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-bold ${
              mensaje
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            {mensaje ? (
              <CheckCircle2 size={18} className="text-emerald-700 shrink-0" />
            ) : (
              <AlertCircle size={18} className="text-rose-700 shrink-0" />
            )}

            <span>{mensaje || error}</span>
          </div>
        )}

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
              Listos en Cocina
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-black text-emerald-700">
              {listos.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
              En camino a la mesa
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-black text-[#F97316]">
              {enEntrega.length}
            </p>
          </div>
        </section>

        {cargando ? (
          <div className="flex min-h-64 items-center justify-center rounded-2xl bg-white border border-slate-200">
            <LoaderCircle
              size={36}
              className="animate-spin text-[#F97316]"
            />
          </div>
        ) : pedidos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <UtensilsCrossed
              size={40}
              className="mx-auto text-slate-300"
            />

            <h2 className="mt-3 text-lg font-black text-[#0F2744]">
              No hay pedidos para entregar
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Los pedidos marcados como listos en Cocina aparecerán aquí.
            </p>
          </div>
        ) : (
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pedidos.map(
              (pedido) => (
                <PedidoEntregaCard
                  key={pedido.id}
                  pedido={pedido}
                  procesando={
                    procesandoId ===
                    pedido.id
                  }
                  onCambiarEstado={
                    cambiarEstado
                  }
                />
              )
            )}
          </section>
        )}
      </div>
    </div>
  );
}