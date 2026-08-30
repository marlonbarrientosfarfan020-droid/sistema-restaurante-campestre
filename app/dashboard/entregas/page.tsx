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
      className={`overflow-hidden rounded-3xl border-2 bg-white shadow-sm ${
        enEntrega
          ? "border-violet-300"
          : "border-emerald-300"
      }`}
    >
      <header
        className={`p-5 ${
          enEntrega
            ? "bg-violet-50"
            : "bg-emerald-50"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">
              {pedido.numero}
            </p>

            <h2 className="mt-1 text-3xl font-black text-slate-950">
              {
                pedido.atencion
                  .mesa.nombre
              }
            </h2>

            <p className="mt-1 text-sm font-bold text-slate-500">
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
                ? "bg-violet-600"
                : "bg-emerald-600"
            }`}
          >
            {enEntrega
              ? "En entrega"
              : "Listo"}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-white/80 px-4 py-3 font-bold text-slate-700">
          <Clock3 size={18} />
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
              className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 font-black text-amber-700">
                  {Number(
                    detalle.cantidad
                  )}
                </div>

                <div>
                  <p className="font-black text-slate-950">
                    {
                      detalle.producto
                        .nombre
                    }
                  </p>

                  {detalle.observacion && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">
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
          <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
            <p className="text-xs font-black uppercase text-orange-700">
              Observación general
            </p>

            <p className="mt-2 font-bold text-orange-800">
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
          className={`mt-2 flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 font-black text-white transition disabled:opacity-50 ${
            enEntrega
              ? "bg-emerald-600 hover:bg-emerald-500"
              : "bg-violet-600 hover:bg-violet-500"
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
    <div className="min-h-screen bg-[#F8F4EA] p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 max-w-7xl mx-auto pb-16">
      <div className="space-y-5">
        <PosPageHeader
          title="Entregas del Mozo"
          subtitle="Recoge en Cocina los pedidos listos y confirma cuando lleguen a la mesa."
          icon={<ShoppingBag size={26} />}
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
          <div className="rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-3.5 sm:p-4 shadow-2xs">
            <p className="text-[11px] sm:text-xs font-bold text-[#6B5E55]">
              Listos en Cocina
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-black text-emerald-800">
              {listos.length}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-3.5 sm:p-4 shadow-2xs">
            <p className="text-[11px] sm:text-xs font-bold text-[#6B5E55]">
              En camino a la mesa
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-black text-[#B8643B]">
              {enEntrega.length}
            </p>
          </div>
        </section>

        {cargando ? (
          <div className="flex min-h-64 items-center justify-center rounded-2xl bg-[#FFFDF9] border border-[#E8DAC2]">
            <LoaderCircle
              size={36}
              className="animate-spin text-[#B8643B]"
            />
          </div>
        ) : pedidos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DEC8A5] bg-[#FFFDF9] p-12 text-center">
            <UtensilsCrossed
              size={40}
              className="mx-auto text-[#DEC8A5]"
            />

            <h2 className="mt-3 text-lg font-black text-[#26211E]">
              No hay pedidos para entregar
            </h2>

            <p className="mt-1 text-xs text-[#746961]">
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