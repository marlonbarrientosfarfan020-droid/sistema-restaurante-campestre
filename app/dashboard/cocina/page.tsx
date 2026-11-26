"use client";

import React, { useMemo, useState } from "react";
import {
  ChefHat,
  CheckCircle2,
  Clock3,
  Flame,
  LoaderCircle,
  Printer,
  QrCode,
  RefreshCcw,
  UtensilsCrossed,
} from "lucide-react";
import { useCocina } from "@/hooks/useCocina";
import { usePrinter } from "@/hooks/usePrinter";
import { ThermalReceiptModal } from "@/components/impresion/ThermalReceiptModal";
import { formatearHora } from "@/lib/formatters";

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
    mensaje,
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

  const cantidadRecibidos = useMemo(
    () => pedidosCocina.filter((p) => p.estado === "RECIBIDO" || p.estado === "NUEVO").length,
    [pedidosCocina]
  );

  const cantidadPreparando = useMemo(
    () => pedidosCocina.filter((p) => p.estado === "PREPARANDO").length,
    [pedidosCocina]
  );

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-5 max-w-7xl mx-auto pb-16">
      {/* 1. Header Compacto de Cocina */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F2744] text-[#F97316] shrink-0 shadow-xs">
            <ChefHat size={22} />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#F97316]">
              SmartFast · Comandas KDS en Vivo
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-[#0F2744] tracking-tight">
                Cocina ({pedidosCocina.length})
              </h1>
              <span className="rounded-lg bg-sky-50 border border-sky-200 px-2 py-0.5 text-[11px] font-extrabold text-sky-700">
                {cantidadRecibidos} recibidos
              </span>
              <span className="rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-extrabold text-amber-700">
                {cantidadPreparando} en fuego
              </span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-slate-500">
              Inicia la preparación y marca los pedidos listos para notificar al mozo
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          {/* Selector de Orden */}
          <div className="flex rounded-xl bg-[#F4F7FB] border border-slate-200 p-1 text-xs font-extrabold">
            <button
              type="button"
              onClick={() => setOrden("ANTIGUO")}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${orden === "ANTIGUO"
                  ? "bg-[#0F2744] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#0F2744]"
                }`}
            >
              Más antiguos
            </button>
            <button
              type="button"
              onClick={() => setOrden("RECIENTE")}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${orden === "RECIENTE"
                  ? "bg-[#0F2744] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#0F2744]"
                }`}
            >
              Más recientes
            </button>
          </div>

          <button
            type="button"
            onClick={recargar}
            disabled={cargando}
            className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0F2744] px-4 text-xs font-extrabold text-white hover:bg-[#17365D] active:scale-95 transition cursor-pointer disabled:opacity-50 shadow-2xs"
          >
            <RefreshCcw
              size={15}
              className={cargando ? "animate-spin text-[#F97316]" : ""}
            />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>
      </div>

      {/* 2. Banners de Mensaje / Error */}
      {mensaje && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-800">
          {mensaje}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-800">
          {error}
        </div>
      )}

      {/* 3. Lista de Comandas */}
      {cargando && pedidosCocina.length === 0 ? (
        <div className="py-20 text-center">
          <LoaderCircle size={36} className="mx-auto animate-spin text-[#F97316]" />
          <p className="mt-3 text-xs font-bold text-slate-500">Cargando comandas...</p>
        </div>
      ) : pedidosCocina.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <UtensilsCrossed size={40} className="mx-auto text-slate-300" />
          <h2 className="mt-3 text-base sm:text-lg font-black text-[#0F2744]">
            No hay pedidos pendientes en cocina
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Los nuevos pedidos enviados desde salón o QR aparecerán aquí en tiempo real
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {pedidosCocina.map((pedido) => {
            const minutos = calcularMinutos(pedido.fechaPedido);
            const demorado = minutos >= 20;
            const esProcesando = procesandoId === pedido.id;
            const enPreparacion = pedido.estado === "PREPARANDO";

            return (
              <div
                key={pedido.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-2xs transition-all ${demorado
                    ? "border-rose-300 ring-2 ring-rose-500/10"
                    : enPreparacion
                      ? "border-amber-300 ring-1 ring-amber-400/25"
                      : "border-slate-200 hover:border-[#F97316]"
                  }`}
              >
                {/* Cabecera de la Comanda: Mesa + Hora + Estado + Tiempo transcurrido */}
                <div className="flex items-start justify-between border-b border-slate-100 pb-3 gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-base sm:text-lg font-black text-[#0F2744]">
                        Mesa {pedido.atencion.mesa.numero}
                      </span>
                      <span className="text-[10px] font-bold font-mono text-slate-600 bg-[#F4F7FB] border border-slate-200 px-2 py-0.5 rounded-md">
                        #{pedido.numero}
                      </span>
                      {pedido.origen === "CLIENTE_QR" && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 border border-purple-200 px-1.5 py-0.5 text-[10px] font-black text-purple-700">
                          <QrCode size={10} />
                          QR
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-bold text-slate-500 mt-0.5">
                      {pedido.atencion.mesa.nombre} · Atención #{pedido.atencion.codigo}
                    </p>
                    <span
                      className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider border ${enPreparacion
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : "bg-sky-50 text-sky-800 border-sky-200"
                        }`}
                    >
                      {enPreparacion ? "En preparación" : "Recibido"}
                    </span>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black border ${demorado
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]"
                        }`}
                    >
                      <Clock3 size={13} />
                      <span>{minutos} min</span>
                    </div>
                    <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                      {formatearHora(pedido.fechaPedido)}
                    </p>
                  </div>
                </div>

                {/* Lista de Platos y Cantidades */}
                <div className="my-3 space-y-2 flex-1">
                  {pedido.detalles.map((detalle) => (
                    <div
                      key={detalle.id}
                      className="rounded-xl bg-[#F4F7FB] border border-slate-200/70 p-2.5 text-xs"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#0F2744] text-[11px] font-black text-white">
                          {Number(detalle.cantidad)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-extrabold text-[#0F2744] text-xs sm:text-sm">
                            {detalle.producto.nombre}
                          </p>
                          {detalle.observacion && (
                            <p className="mt-1 rounded-md bg-[#FFF7ED] border border-[#FED7AA] px-2 py-1 text-[11px] font-bold text-[#C2410C]">
                              Nota: {detalle.observacion}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {pedido.observacion && (
                    <div className="rounded-xl border border-[#FED7AA] bg-[#FFF7ED] p-2.5 text-xs font-bold text-[#9A3412]">
                      <p className="text-[10px] uppercase font-black tracking-wider text-[#C2410C]">
                        Observación general:
                      </p>
                      <p className="mt-0.5">{pedido.observacion}</p>
                    </div>
                  )}
                </div>

                {/* Botones de Acción: Imprimir + Iniciar Preparación / Marcar Listo */}
                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={imprimiendo}
                    onClick={() => imprimirComandaCocina(pedido.id)}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0F2744] hover:bg-[#17365D] px-3 text-xs font-extrabold text-white shadow-2xs active:scale-95 transition cursor-pointer disabled:opacity-50"
                    title="Imprimir comanda física"
                  >
                    <Printer size={15} />
                    <span>NOTA</span>
                  </button>

                  {pedido.estado === "NUEVO" ? (
                    <button
                      type="button"
                      disabled={esProcesando}
                      onClick={() => cambiarEstado(pedido.id, "RECIBIDO")}
                      className="flex-1 flex h-10 items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 px-3.5 text-xs font-extrabold text-white active:scale-95 transition cursor-pointer disabled:opacity-50 shadow-sm"
                    >
                      {esProcesando ? (
                        <LoaderCircle size={14} className="animate-spin text-white" />
                      ) : (
                        <CheckCircle2 size={15} className="text-white" />
                      )}
                      <span>Recibir</span>
                    </button>
                  ) : !enPreparacion ? (
                    <button
                      type="button"
                      disabled={esProcesando}
                      onClick={() => cambiarEstado(pedido.id, "PREPARANDO")}
                      className="flex-1 flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] px-3.5 text-xs font-extrabold text-white active:scale-95 transition cursor-pointer disabled:opacity-50 shadow-sm"
                      title="Iniciar preparación del pedido"
                    >
                      {esProcesando ? (
                        <LoaderCircle size={14} className="animate-spin text-white" />
                      ) : (
                        <Flame size={15} className="text-white" />
                      )}
                      <span>Preparar</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={esProcesando}
                      onClick={() => cambiarEstado(pedido.id, "LISTO")}
                      className="flex-1 flex h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 text-xs font-extrabold text-white active:scale-95 transition cursor-pointer disabled:opacity-50 shadow-sm"
                      title="Marcar pedido como listo para entrega"
                    >
                      {esProcesando ? (
                        <LoaderCircle size={14} className="animate-spin text-white" />
                      ) : (
                        <CheckCircle2 size={15} className="text-white" />
                      )}
                      <span>Marcar Listo</span>
                    </button>
                  )}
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
