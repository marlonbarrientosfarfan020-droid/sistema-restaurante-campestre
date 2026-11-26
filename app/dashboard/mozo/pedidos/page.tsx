"use client";

import Link from "next/link";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  ReceiptText,
  RefreshCcw,
  Smartphone,
  Volume2,
  VolumeX,
} from "lucide-react";

import {
  usePedidosMozo,
} from "@/hooks/usePedidosMozo";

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

function formatearPago(
  metodo:
    | string
    | null
) {
  if (!metodo) {
    return "No indicado";
  }

  const mapa: Record<
    string,
    string
  > = {
    EFECTIVO: "Efectivo",
    YAPE: "Yape",
    PLIN: "Plin",
    TARJETA: "Tarjeta",
    MIXTO: "Mixto",
  };

  return mapa[metodo] ?? metodo;
}


function reproducirAlertaPedido() {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (
        window as typeof window & {
          webkitAudioContext?: typeof AudioContext;
        }
      ).webkitAudioContext;

    if (!AudioContextClass) {
      return;
    }

    const contexto =
      new AudioContextClass();

    const ahora =
      contexto.currentTime;

    const ganancia =
      contexto.createGain();

    ganancia.gain.setValueAtTime(
      0.0001,
      ahora
    );

    ganancia.gain.exponentialRampToValueAtTime(
      0.22,
      ahora + 0.02
    );

    ganancia.gain.exponentialRampToValueAtTime(
      0.0001,
      ahora + 0.48
    );

    ganancia.connect(
      contexto.destination
    );

    [880, 1174].forEach(
      (frecuencia, indice) => {
        const oscilador =
          contexto.createOscillator();

        oscilador.type =
          "sine";

        oscilador.frequency.setValueAtTime(
          frecuencia,
          ahora +
          indice * 0.16
        );

        oscilador.connect(
          ganancia
        );

        oscilador.start(
          ahora +
          indice * 0.16
        );

        oscilador.stop(
          ahora +
          indice * 0.16 +
          0.22
        );
      }
    );

    window.setTimeout(
      () => {
        contexto.close().catch(
          () => undefined
        );
      },
      900
    );
  } catch {
    // El sonido es una mejora visual/operativa;
    // nunca debe bloquear el flujo del pedido.
  }
}

export default function PedidosMozoPage() {
  const {
    pedidos,
    cargando,
    procesandoId,
    mensaje,
    error,
    recargar,
    confirmarPedido,
  } = usePedidosMozo();

  const idsConocidosRef =
    useRef<Set<string> | null>(
      null
    );

  const [
    sonidoActivo,
    setSonidoActivo,
  ] =
    useState(false);

  const [
    nuevosIds,
    setNuevosIds,
  ] =
    useState<Set<string>>(
      new Set()
    );

  const [
    avisoNuevo,
    setAvisoNuevo,
  ] =
    useState("");

  useEffect(() => {
    const guardado =
      window.localStorage.getItem(
        "smartfast_mozo_sonido"
      ) ??
      window.localStorage.getItem(
        "chinka_mozo_sonido"
      );

    setSonidoActivo(
      guardado === "1"
    );
  }, []);

  useEffect(() => {
    if (cargando) {
      return;
    }

    const idsActuales =
      new Set(
        pedidos.map(
          (pedido) =>
            pedido.id
        )
      );

    /*
     * Primera carga:
     * tomamos los pedidos existentes como conocidos.
     * No hacemos sonar toda la bandeja al abrir.
     */
    if (
      idsConocidosRef.current ===
      null
    ) {
      idsConocidosRef.current =
        idsActuales;

      return;
    }

    const idsNuevos =
      pedidos
        .filter(
          (pedido) =>
            !idsConocidosRef.current?.has(
              pedido.id
            )
        )
        .map(
          (pedido) =>
            pedido.id
        );

    if (
      idsNuevos.length >
      0
    ) {
      setNuevosIds(
        new Set(
          idsNuevos
        )
      );

      const pedidoMasNuevo =
        pedidos.find(
          (pedido) =>
            idsNuevos.includes(
              pedido.id
            )
        );

      setAvisoNuevo(
        pedidoMasNuevo
          ? `Nuevo pedido QR · ${pedidoMasNuevo.atencion.mesa.nombre}`
          : "Llegó un nuevo pedido QR."
      );

      if (sonidoActivo) {
        reproducirAlertaPedido();
      }

      document.title =
        `(${idsNuevos.length}) Nuevo pedido QR · SmartFast`;
    }

    idsConocidosRef.current =
      idsActuales;
  }, [
    pedidos,
    cargando,
    sonidoActivo,
  ]);

  useEffect(() => {
    if (
      nuevosIds.size ===
      0
    ) {
      document.title =
        "Pedidos QR · SmartFast";
    }
  }, [
    nuevosIds,
  ]);

  function alternarSonido() {
    const nuevoEstado =
      !sonidoActivo;

    setSonidoActivo(
      nuevoEstado
    );

    window.localStorage.setItem(
      "smartfast_mozo_sonido",
      nuevoEstado
        ? "1"
        : "0"
    );

    if (nuevoEstado) {
      reproducirAlertaPedido();
    }
  }

  async function confirmarPedidoConAviso(
    pedidoId: string
  ) {
    const correcto =
      await confirmarPedido(
        pedidoId
      );

    if (correcto) {
      setNuevosIds(
        (actuales) => {
          const siguiente =
            new Set(
              actuales
            );

          siguiente.delete(
            pedidoId
          );

          return siguiente;
        }
      );
    }

    return correcto;
  }

  return (
    <main className="min-h-screen bg-[#F4F7FB] p-4 md:p-7 pb-20">
      <div className="mx-auto max-w-[1500px] space-y-6">
        <header className="rounded-3xl bg-gradient-to-r from-[#0A1A30] via-[#0F2744] to-[#17365D] p-6 text-white shadow-xl border border-white/10 md:p-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#FDBA74]">
                SmartFast · Autoservicio QR en Salón
              </p>

              <h1 className="mt-2 flex items-center gap-3 text-2xl sm:text-3xl font-black md:text-4xl tracking-tight">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F97316] text-white shadow-md">
                  <BellRing size={24} />
                </span>
                Pedidos QR
              </h1>

              <p className="mt-2.5 text-sm text-slate-300">
                Órdenes enviadas desde la carta QR de cada mesa pendientes de validación.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/dashboard/mozo"
                className="flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white transition hover:bg-white/20 active:scale-95"
              >
                <ArrowLeft
                  size={17}
                />
                Mis Mesas
              </Link>

              <button
                type="button"
                onClick={
                  alternarSonido
                }
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-extrabold transition cursor-pointer ${sonidoActivo
                  ? "bg-[#F97316] text-white hover:bg-[#EA580C] shadow-md shadow-[#F97316]/25"
                  : "bg-white/10 border border-white/15 text-white hover:bg-white/20"
                  }`}
                title={
                  sonidoActivo
                    ? "Desactivar sonido"
                    : "Activar sonido"
                }
              >
                {sonidoActivo ? (
                  <Volume2
                    size={17}
                  />
                ) : (
                  <VolumeX
                    size={17}
                  />
                )}

                {sonidoActivo
                  ? "Sonido activo"
                  : "Activar sonido"}
              </button>

              <button
                type="button"
                onClick={
                  recargar
                }
                className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#0F2744] hover:bg-slate-100 transition cursor-pointer"
              >
                <RefreshCcw
                  size={17}
                />
                Actualizar
              </button>
            </div>
          </div>
        </header>

        {avisoNuevo && (
          <section className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-[#F97316]/50 bg-[#FFF7ED] px-5 py-4 shadow-sm sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-[#F97316] p-3 text-white shadow-sm">
                <BellRing
                  size={22}
                />
              </div>

              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-[#C2410C]">
                  Nuevo pedido QR
                </p>

                <p className="mt-1 text-lg font-black text-[#0F2744]">
                  {avisoNuevo}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setAvisoNuevo("");
                setNuevosIds(
                  new Set()
                );
                document.title =
                  "Pedidos QR · SmartFast";
              }}
              className="rounded-xl bg-white border border-[#FED7AA] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#C2410C] shadow-2xs hover:bg-[#FFF7ED] cursor-pointer"
            >
              Marcar como visto
            </button>
          </section>
        )}

        {(mensaje || error) && (
          <div
            className={`flex items-center gap-3 rounded-2xl border px-5 py-4 font-bold ${mensaje
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
              }`}
          >
            {mensaje ? (
              <CheckCircle2
                size={21}
              />
            ) : (
              <AlertCircle
                size={21}
              />
            )}

            {mensaje || error}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Pendientes de confirmar
              </p>

              <div className="mt-1 flex items-center gap-3">
                <p className="text-4xl font-black text-[#0F2744]">
                  {pedidos.length}
                </p>

                {nuevosIds.size > 0 && (
                  <span className="animate-pulse rounded-full bg-[#F97316] px-3 py-1 text-xs font-black text-white">
                    {nuevosIds.size} nuevo
                    {nuevosIds.size === 1
                      ? ""
                      : "s"}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] p-4 text-[#F97316]">
              <Smartphone
                size={28}
              />
            </div>
          </div>
        </section>

        {cargando ? (
          <div className="flex min-h-96 items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <LoaderCircle
              size={42}
              className="animate-spin text-[#F97316]"
            />
          </div>
        ) : pedidos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
            <CheckCircle2
              size={52}
              className="mx-auto text-emerald-500"
            />

            <h2 className="mt-4 text-2xl font-black text-[#0F2744]">
              Todo atendido
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              No hay pedidos QR pendientes de confirmación.
            </p>
          </div>
        ) : (
          <section className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
            {pedidos.map(
              (pedido) => (
                <article
                  key={
                    pedido.id
                  }
                  className={`overflow-hidden rounded-2xl border-2 bg-white shadow-sm transition ${nuevosIds.has(
                    pedido.id
                  )
                    ? "border-[#F97316] ring-4 ring-[#F97316]/15"
                    : "border-slate-200"
                    }`}
                >
                  <header className="bg-[#0F2744] p-5 text-white">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#FDBA74]">
                          Pedido QR
                        </p>

                        <h2 className="mt-1 text-2xl sm:text-3xl font-black text-white">
                          {
                            pedido.atencion
                              .mesa.nombre
                          }
                        </h2>

                        <p className="mt-1 font-bold text-xs text-slate-300 font-mono">
                          {pedido.numero}
                          {" · "}
                          {
                            pedido.atencion
                              .codigo
                          }
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-black text-white ${
                          pedido.estado === "LISTO" || pedido.estado === "EN_ENTREGA"
                            ? "bg-emerald-500"
                            : pedido.estado === "PREPARANDO"
                            ? "bg-amber-500"
                            : "bg-[#F97316]"
                        }`}
                      >
                        {pedido.estado.replaceAll("_", " ")}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-2 text-xs font-bold text-slate-300">
                      <Clock3
                        size={15}
                        className="text-[#FDBA74]"
                      />

                      Hace{" "}
                      {minutosDesde(
                        pedido.fechaPedido
                      )}{" "}
                      min
                    </div>
                  </header>

                  <div className="space-y-4 p-5">
                    {pedido.detalles.map(
                      (detalle) => (
                        <div
                          key={
                            detalle.id
                          }
                          className="flex justify-between gap-4 rounded-xl bg-[#F4F7FB] border border-slate-200/70 p-3.5"
                        >
                          <div>
                            <p className="font-extrabold text-[#0F2744] text-sm">
                              {
                                detalle.cantidad
                              }
                              ×{" "}
                              {
                                detalle.producto
                                  .nombre
                              }
                            </p>

                            {detalle.observacion && (
                              <p className="mt-1 text-xs font-bold text-[#C2410C]">
                                {
                                  detalle.observacion
                                }
                              </p>
                            )}
                          </div>

                          <p className="font-black text-[#0F2744] text-sm">
                            S/{" "}
                            {Number(detalle.subtotal).toFixed(
                              2
                            )}
                          </p>
                        </div>
                      )
                    )}

                    <div className="rounded-xl bg-[#0A1A30] p-4 text-white">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-300">
                          Total pedido
                        </span>

                        <span className="text-2xl font-black text-[#FDBA74]">
                          S/{" "}
                          {Number(pedido.subtotal).toFixed(
                            2
                          )}
                        </span>
                      </div>

                      <div className="mt-3 flex justify-between border-t border-white/10 pt-3 text-xs">
                        <span className="text-slate-400">
                          Pago previsto
                        </span>

                        <span className="font-extrabold text-white">
                          {formatearPago(
                            pedido.atencion
                              .metodoPagoPrevisto
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href={`/dashboard/mozo/mesa/${pedido.atencion.mesa.id}`}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs sm:text-sm font-extrabold text-[#0F2744] hover:bg-slate-100 transition"
                      >
                        Ir a Mesa
                      </Link>
                      <Link
                        href={`/dashboard/ticket/${pedido.atencion.id}`}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs sm:text-sm font-extrabold text-[#0F2744] hover:bg-slate-100 transition"
                      >
                        <ReceiptText size={16} />
                        Ver cuenta
                      </Link>
                    </div>

                    {pedido.estado === "PENDIENTE_CONFIRMACION" ||
                    pedido.estado === "LISTO" ||
                    pedido.estado === "EN_ENTREGA" ? (
                      <button
                        type="button"
                        onClick={() => confirmarPedidoConAviso(pedido.id)}
                        disabled={procesandoId === pedido.id}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-4 font-black text-white transition hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                      >
                        {procesandoId === pedido.id ? (
                          <>
                            <LoaderCircle size={20} className="animate-spin" />
                            Procesando...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={20} />
                            {pedido.estado === "PENDIENTE_CONFIRMACION"
                              ? "CONFIRMAR PEDIDO"
                              : "ENTREGAR EN MESA"}
                          </>
                        )}
                      </button>
                    ) : (
                      <div className="flex w-full items-center justify-center gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-5 py-3.5 text-xs sm:text-sm font-black text-sky-800">
                        <Clock3 size={18} />
                        <span>
                          {pedido.estado === "PREPARANDO"
                            ? "Preparándose en Cocina"
                            : "En cola de Cocina (Recibido)"}
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              )
            )}
          </section>
        )}
      </div>
    </main>
  );
}