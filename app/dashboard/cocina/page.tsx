"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChefHat,
  CheckCircle2,
  Clock3,
  Flame,
  LoaderCircle,
  PackageCheck,
  Printer,
  RefreshCcw,
  UtensilsCrossed,
  ArrowRight,
} from "lucide-react";
import { useCocina } from "@/hooks/useCocina";
import { usePrinter } from "@/hooks/usePrinter";
import { ThermalReceiptModal } from "@/components/impresion/ThermalReceiptModal";
import { formatearHora } from "@/lib/formatters";
import type { PedidoResumen } from "@/types/pedido";

function calcularMinutos(fechaPedido: string) {
  const inicio = new Date(fechaPedido).getTime();
  const diferencia = Math.max(0, Date.now() - inicio);
  return Math.floor(diferencia / 60000);
}

export default function CocinaPage() {
  const {
    pedidos,
    cargando,
    error,
    procesandoId,
    cambiarEstado,
    recargar,
  } = useCocina();

  const {
    imprimirComandaCocina,
    imprimiendo,
    ultimoResultado,
    modalAbierto,
    cerrarModal,
  } = usePrinter();

  const [orden, setOrden] = useState<"RECIENTE" | "ANTIGUO">("ANTIGUO");

  // Filtrar pedidos operativos para cocina (RECIBIDO, PREPARANDO, NUEVO)
  const pedidosCocina = useMemo(() => {
    const lista = pedidos.filter(
      (p) =>
        p.estado === "RECIBIDO" ||
        p.estado === "PREPARANDO" ||
        p.estado === "NUEVO"
    );

    return lista.sort((a, b) => {
      const timeA = new Date(a.fechaPedido).getTime();
      const timeB = new Date(b.fechaPedido).getTime();
      return orden === "ANTIGUO" ? timeA - timeB : timeB - timeA;
    });
  }, [pedidos, orden]);

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-5 max-w-7xl mx-auto pb-16">
      {/* 1. Header Compacto de Cocina */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4E7CF] text-[#5D4037] border border-[#DEC8A5] shrink-0">
            <ChefHat size={22} />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#B8643B]">
              Comandas Activas
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-[#26211E] tracking-tight">
              Cocina ({pedidosCocina.length})
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#6B5E55]">
              Visualiza los platos solicitados e imprime la comanda
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {/* Selector de Orden */}
          <div className="flex rounded-xl bg-[#F4E7CF] border border-[#DEC8A5] p-1 text-xs font-black">
            <button
              type="button"
              onClick={() => setOrden("ANTIGUO")}
              className={`px-3 py-1.5 rounded-lg transition ${
                orden === "ANTIGUO"
                  ? "bg-[#35251F] text-[#FFF8E7] shadow-2xs"
                  : "text-[#5D4037] hover:text-[#26211E]"
              }`}
            >
              Más antiguos
            </button>
            <button
              type="button"
              onClick={() => setOrden("RECIENTE")}
              className={`px-3 py-1.5 rounded-lg transition ${
                orden === "RECIENTE"
                  ? "bg-[#35251F] text-[#FFF8E7] shadow-2xs"
                  : "text-[#5D4037] hover:text-[#26211E]"
              }`}
            >
              Más recientes
            </button>
          </div>

          <button
            type="button"
            onClick={recargar}
            disabled={cargando}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#DEC8A5] bg-[#FFF8E7] px-4 text-xs font-black text-[#5D4037] hover:bg-[#F4E7CF] active:scale-95 transition cursor-pointer disabled:opacity-50 shadow-2xs"
          >
            <RefreshCcw
              size={15}
              className={cargando ? "animate-spin text-[#B8643B]" : ""}
            />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>
      </div>

      {/* 2. Banner de Error */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-800">
          {error}
        </div>
      )}

      {/* 3. Lista de Comandas Simplificada */}
      {cargando && pedidosCocina.length === 0 ? (
        <div className="py-20 text-center">
          <LoaderCircle size={36} className="mx-auto animate-spin text-[#B8643B]" />
          <p className="mt-3 text-xs font-bold text-[#746961]">Cargando comandas...</p>
        </div>
      ) : pedidosCocina.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DEC8A5] bg-[#FFFDF9] p-12 text-center">
          <UtensilsCrossed size={40} className="mx-auto text-[#DEC8A5]" />
          <h2 className="mt-3 text-base sm:text-lg font-black text-[#26211E]">
            No hay pedidos pendientes en cocina
          </h2>
          <p className="text-xs text-[#746961] mt-1">
            Los nuevos pedidos enviados por los mozos aparecerán aquí en tiempo real
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {pedidosCocina.map((pedido) => {
            const minutos = calcularMinutos(pedido.fechaPedido);
            const demorado = minutos >= 20;
            const esProcesando = procesandoId === pedido.id;

            return (
              <div
                key={pedido.id}
                className={`flex flex-col justify-between rounded-2xl border bg-[#FFFDF9] p-4 shadow-2xs transition-all ${
                  demorado
                    ? "border-rose-300 bg-rose-50/20"
                    : "border-[#E8DAC2] hover:border-[#B8643B]"
                }`}
              >
                {/* Cabecera de la Comanda: Mesa + Hora + Tiempo transcurrido */}
                <div className="flex items-center justify-between border-b border-[#E8DAC2] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base sm:text-lg font-black text-[#26211E]">
                        Mesa {pedido.atencion.mesa.numero}
                      </span>
                      <span className="text-[10px] font-bold text-[#746961] bg-[#F4E7CF] px-2 py-0.5 rounded-md">
                        #{pedido.numero}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-[#746961] mt-0.5">
                      {pedido.atencion.mesa.nombre} • Atención #{pedido.atencion.codigo}
                    </p>
                  </div>

                  <div className="text-right">
                    <div
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black ${
                        demorado
                          ? "bg-rose-100 text-rose-800 border border-rose-300"
                          : "bg-[#FFF8E7] text-[#5D4037] border border-[#DEC8A5]"
                      }`}
                    >
                      <Clock3 size={13} />
                      <span>{minutos} min</span>
                    </div>
                    <p className="text-[10px] font-bold text-[#746961] mt-0.5">
                      {formatearHora(pedido.fechaPedido)}
                    </p>
                  </div>
                </div>

                {/* Lista de Platos y Cantidades */}
                <div className="my-3 space-y-2 flex-1">
                  {pedido.detalles.map((detalle) => (
                    <div
                      key={detalle.id}
                      className="rounded-xl bg-[#F8F4EA] border border-[#E8DAC2]/80 p-2.5 text-xs"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#B8643B] text-[11px] font-black text-white">
                          {Number(detalle.cantidad)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-black text-[#26211E] text-xs sm:text-sm">
                            {detalle.producto.nombre}
                          </p>
                          {detalle.observacion && (
                            <p className="mt-1 rounded-md bg-[#FEF3C7] border border-amber-300 px-2 py-1 text-[11px] font-bold text-amber-950">
                              Nota: {detalle.observacion}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {pedido.observacion && (
                    <div className="rounded-xl border border-amber-300 bg-[#FEF3C7] p-2.5 text-xs font-bold text-amber-950">
                      <p className="text-[10px] uppercase font-black tracking-wider text-amber-900">
                        Observación general:
                      </p>
                      <p className="mt-0.5 text-amber-950">{pedido.observacion}</p>
                    </div>
                  )}
                </div>

                {/* Botones de Acción: [ IMPRIMIR NOTA ] + Marcar Listo */}
                <div className="pt-3 border-t border-[#E8DAC2] flex items-center gap-2">
                  <button
                    type="button"
                    disabled={imprimiendo}
                    onClick={() => imprimirComandaCocina(pedido.id)}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#B8643B] hover:bg-[#9E4F28] py-2.5 px-3 text-xs font-black text-white shadow-2xs active:scale-95 transition cursor-pointer disabled:opacity-50"
                    title="Imprimir comanda física"
                  >
                    <Printer size={15} />
                    <span>IMPRIMIR NOTA</span>
                  </button>

                  <button
                    type="button"
                    disabled={esProcesando}
                    onClick={() => cambiarEstado(pedido.id, "LISTO")}
                    className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-emerald-600/60 bg-emerald-50 hover:bg-emerald-100 px-3 text-xs font-black text-emerald-800 active:scale-95 transition cursor-pointer disabled:opacity-50 shrink-0"
                    title="Marcar pedido como listo para entrega"
                  >
                    {esProcesando ? (
                      <LoaderCircle size={14} className="animate-spin text-emerald-700" />
                    ) : (
                      <CheckCircle2 size={15} className="text-emerald-700" />
                    )}
                    <span className="hidden sm:inline">Listo</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Contingencia Térmica */}
      <ThermalReceiptModal
        isOpen={modalAbierto}
        onClose={cerrarModal}
        ticketHtml={ultimoResultado?.ticketHtml || ""}
        titulo={ultimoResultado?.titulo || "Comanda de Cocina"}
        paperWidth={ultimoResultado?.paperWidth || "80mm"}
        networkPrinted={ultimoResultado?.networkPrinted}
        networkError={ultimoResultado?.error}
      />
    </div>
  );
}