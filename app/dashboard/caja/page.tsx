"use client";

import React, { useMemo, useState } from "react";
import {
  CircleDollarSign,
  LoaderCircle,
  Lock,
  LockOpen,
  RefreshCcw,
  Scale,
  Search,
  WalletCards,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { useCaja, type CuentaCaja } from "@/hooks/useCaja";
import { usePrinter } from "@/hooks/usePrinter";
import { CuentasLista } from "@/components/caja/CuentasLista";
import { CuentaDetallePanel } from "@/components/caja/CuentaDetallePanel";
import {
  CobrarRapidoPanel,
  type TipoComprobanteCaja,
  type ComprobanteEmitidoData,
} from "@/components/caja/CobrarRapidoPanel";
import { ArqueoCajaModal } from "@/components/caja/ArqueoCajaModal";
import { ThermalReceiptModal } from "@/components/impresion/ThermalReceiptModal";
import { formatearMoneda } from "@/lib/formatters";

type TabCaja = "PENDIENTES" | "PAGADAS";

export default function CajaPage() {
  const {
    cuentas,
    cuentaSeleccionada,
    estadoCaja,
    cargando,
    procesando,
    mensaje,
    error,
    recargar,
    abrirCaja,
    cerrarCaja,
    aplicarDescuento,
    seleccionarCuenta,
    cobrarYEmitir,
    limpiarMensajes,
  } = useCaja();

  const {
    imprimiendo,
    imprimirComprobante,
    modalAbierto,
    cerrarModal,
    ultimoResultado,
  } = usePrinter();

  const [tabActual, setTabActual] = useState<TabCaja>("PENDIENTES");
  const [filtroTexto, setFiltroTexto] = useState("");
  const [fondoApertura, setFondoApertura] = useState("0");
  const [comprobanteEmitido, setComprobanteEmitido] =
    useState<ComprobanteEmitidoData | null>(null);
  const [arqueoModalAbierto, setArqueoModalAbierto] = useState(false);

  const cajaAbierta = Boolean(estadoCaja?.abierta);

  // Filtrado de cuentas por estado y texto de búsqueda
  const cuentasFiltradas = useMemo(() => {
    return cuentas.filter((c) => {
      const cumpleTab =
        tabActual === "PENDIENTES"
          ? c.estado === "ABIERTA" || c.estado === "SOLICITO_CUENTA"
          : c.estado === "PAGADA" || c.estado === "CERRADA";

      if (!cumpleTab) return false;

      if (!filtroTexto.trim()) return true;

      const termino = filtroTexto.toLowerCase();
      return (
        c.mesa.nombre.toLowerCase().includes(termino) ||
        c.mesa.zona.nombre.toLowerCase().includes(termino) ||
        c.codigo.toLowerCase().includes(termino)
      );
    });
  }, [cuentas, tabActual, filtroTexto]);

  const totalPendienteSuma = useMemo(() => {
    return cuentas
      .filter((c) => c.estado === "ABIERTA" || c.estado === "SOLICITO_CUENTA")
      .reduce((sum, c) => {
        const pagado = c.pagos.reduce((t, p) => t + p.monto, 0);
        return sum + Math.max(0, c.total - pagado);
      }, 0);
  }, [cuentas]);

  async function handleAbrirCaja(e: React.FormEvent) {
    e.preventDefault();
    const monto = Number(fondoApertura || 0);
    const okApertura = await abrirCaja(monto);
    if (okApertura) {
      toast.success("Turno de caja abierto", {
        description: `Fondo inicial registrado: ${formatearMoneda(monto)}.`,
      });
    }
  }

  async function handleSeleccionarCuenta(cuenta: CuentaCaja) {
    limpiarMensajes();
    seleccionarCuenta(cuenta.id);
    setComprobanteEmitido(null);

    if (cuenta.estado === "PAGADA" || cuenta.estado === "CERRADA") {
      try {
        const res = await fetch("/api/comprobantes", { cache: "no-store" });
        const data = await res.json();
        if (res.ok && data.success && Array.isArray(data.data)) {
          const encontrada = data.data.find(
            (
              n: ComprobanteEmitidoData & {
                atencionId?: string;
                atencion?: { id?: string };
              }
            ) => (n.atencionId || n.atencion?.id) === cuenta.id
          );
          if (encontrada) setComprobanteEmitido(encontrada);
        }
      } catch {
        // Fallback silencioso
      }
    }
  }

  async function handleCobrarYEmitir(datos: {
    atencionId: string;
    idempotencyKey?: string;
    metodo: "EFECTIVO" | "YAPE" | "PLIN" | "TARJETA";
    montoRecibido?: number;
    tipoComprobante: TipoComprobanteCaja;
    clienteDocumento?: string;
    clienteNombre?: string;
    clienteDireccion?: string;
    referencia?: string;
    observacion?: string;
  }) {
    try {
      const resultado = await cobrarYEmitir(datos);
      if (resultado?.comprobante) {
        setComprobanteEmitido(resultado.comprobante);

        const vueltoMsg =
          resultado.vuelto > 0
            ? ` • Vuelto: ${formatearMoneda(resultado.vuelto)}`
            : "";

        toast.success(`Mesa liquidada (${resultado.comprobante.numero})`, {
          description: `Pago registrado, comprobante emitido y mesa liberada${vueltoMsg}.`,
          duration: 5000,
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Error al procesar cobro";
      toast.error("Error al cobrar y emitir", { description: msg });
    }
  }

  async function handleReimprimirTicket(comprobanteId: string) {
    await imprimirComprobante(comprobanteId);
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 max-w-7xl mx-auto pb-16">
      {/* 1. Header Compacto de Caja */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F2744] text-[#F97316] shrink-0 shadow-xs">
            <CircleDollarSign size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#F97316]">
                SmartFast · Cobros y Facturación
              </span>
              {estadoCaja && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase border ${
                    cajaAbierta
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-amber-50 text-amber-800 border-amber-200"
                  }`}
                >
                  {cajaAbierta ? <LockOpen size={11} /> : <Lock size={11} />}
                  <span>
                    {cajaAbierta
                      ? `Caja Abierta · Gaveta ${formatearMoneda(
                          estadoCaja.sesion?.efectivoEnGaveta ?? 0
                        )}`
                      : "Caja Cerrada"}
                  </span>
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#0F2744] tracking-tight">
              Caja · Liquidación Rápida
            </h1>
            <p className="text-xs sm:text-sm font-medium text-slate-500">
              Pendiente por cobrar:{" "}
              <strong className="text-[#C2410C] font-black">
                {formatearMoneda(totalPendienteSuma)}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setArqueoModalAbierto(true)}
            className="flex h-10 items-center gap-2 rounded-xl border border-[#FED7AA] bg-[#FFF7ED] px-3.5 text-xs font-extrabold text-[#C2410C] hover:bg-[#FFEDD5] active:scale-95 transition cursor-pointer shadow-2xs"
            title="Arqueo y Cierre de Caja"
          >
            <Scale size={15} />
            <span>Arqueo / Cierre</span>
          </button>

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

      {/* Banner de Apertura de Caja cuando está cerrada */}
      {estadoCaja && !cajaAbierta && (
        <form
          onSubmit={handleAbrirCaja}
          className="rounded-2xl border border-[#FED7AA] bg-[#FFF7ED] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 shadow-2xs"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F97316] text-white">
              <Lock size={18} />
            </div>
            <div>
              <h2 className="text-sm font-black text-[#0F2744]">
                Apertura de Turno de Caja Requerida
              </h2>
              <p className="text-xs text-[#9A3412] font-medium mt-0.5">
                La caja se encuentra cerrada. Ingresa el fondo inicial de sencillo en gaveta para habilitar cobros y emisión de comprobantes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center rounded-xl border border-[#FDBA74] bg-white px-3 py-2">
              <span className="text-xs font-black text-slate-500 mr-1.5">S/</span>
              <input
                type="number"
                min="0"
                step="0.50"
                value={fondoApertura}
                onChange={(e) => setFondoApertura(e.target.value)}
                className="w-24 text-sm font-black text-[#0F2744] outline-none"
                placeholder="0.00"
              />
            </div>
            <button
              type="submit"
              disabled={procesando}
              className="rounded-xl bg-[#0F2744] hover:bg-[#17365D] px-4 py-2.5 text-xs font-black text-white transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {procesando ? "Abriendo..." : "Abrir Caja"}
            </button>
          </div>
        </form>
      )}

      {/* 2. Mensajes de Éxito / Error */}
      {mensaje && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-700 shrink-0" />
          <span>{mensaje}</span>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-900 flex items-center gap-2">
          <AlertCircle size={16} className="text-rose-700 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 3. Panel Principal: Lista Izquierda + Cobro Rápido Derecha */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Columna Izquierda: Tabs + Buscador + Lista de Cuentas */}
        <div className="lg:col-span-5 xl:col-span-5 space-y-3">
          {/* Tabs */}
          <div className="flex rounded-xl bg-white border border-slate-200 p-1 text-xs font-extrabold shadow-2xs">
            <button
              type="button"
              onClick={() => {
                setTabActual("PENDIENTES");
                limpiarMensajes();
              }}
              className={`flex-1 py-2 text-center rounded-lg transition cursor-pointer ${
                tabActual === "PENDIENTES"
                  ? "bg-[#0F2744] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#0F2744]"
              }`}
            >
              Por Cobrar (
              {
                cuentas.filter(
                  (c) =>
                    c.estado === "ABIERTA" || c.estado === "SOLICITO_CUENTA"
                ).length
              }
              )
            </button>
            <button
              type="button"
              onClick={() => {
                setTabActual("PAGADAS");
                limpiarMensajes();
              }}
              className={`flex-1 py-2 text-center rounded-lg transition cursor-pointer ${
                tabActual === "PAGADAS"
                  ? "bg-[#0F2744] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#0F2744]"
              }`}
            >
              Cerradas Hoy (
              {
                cuentas.filter(
                  (c) => c.estado === "PAGADA" || c.estado === "CERRADA"
                ).length
              }
              )
            </button>
          </div>

          {/* Buscador */}
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={filtroTexto}
              onChange={(e) => setFiltroTexto(e.target.value)}
              placeholder="Buscar mesa o código..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs font-bold text-[#0F2744] shadow-2xs outline-none placeholder:text-slate-400 focus:border-[#0F2744] transition"
            />
          </div>

          {/* Lista de Cuentas */}
          {cargando && cuentas.length === 0 ? (
            <div className="py-12 text-center">
              <LoaderCircle
                size={32}
                className="mx-auto animate-spin text-[#F97316]"
              />
              <p className="mt-2 text-xs font-bold text-slate-500">
                Cargando cuentas...
              </p>
            </div>
          ) : (
            <CuentasLista
              cuentas={cuentasFiltradas}
              cuentaSeleccionada={cuentaSeleccionada}
              onSeleccionarCuenta={handleSeleccionarCuenta}
            />
          )}
        </div>

        {/* Columna Derecha: Panel de Cobro Rápido o Detalle */}
        <div className="lg:col-span-7 xl:col-span-7">
          {cuentaSeleccionada ? (
            cuentaSeleccionada.estado === "PAGADA" ||
            cuentaSeleccionada.estado === "CERRADA" ? (
              <CuentaDetallePanel cuenta={cuentaSeleccionada} />
            ) : (
              <CobrarRapidoPanel
                cuenta={cuentaSeleccionada}
                cajaAbierta={cajaAbierta}
                procesando={procesando}
                comprobanteExistente={comprobanteEmitido}
                onCobrarYEmitir={handleCobrarYEmitir}
                onAplicarDescuento={aplicarDescuento}
                onReimprimirTicket={handleReimprimirTicket}
                imprimiendo={imprimiendo}
              />
            )
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-2">
              <WalletCards size={40} className="mx-auto text-slate-300" />
              <h3 className="text-base font-black text-[#0F2744]">
                Selecciona una mesa para liquidar
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Elige una cuenta de la lista para ingresar el método de pago, emitir boleta o factura y liberar la mesa en 1 solo paso.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Arqueo y Cierre de Caja */}
      <ArqueoCajaModal
        isOpen={arqueoModalAbierto}
        onClose={() => setArqueoModalAbierto(false)}
        onCerrarTurno={async (efectivoDeclarado) => {
          await cerrarCaja(efectivoDeclarado);
          toast.success("Turno de caja cerrado correctamente");
        }}
      />

      {/* Modal de Impresión Térmica */}
      <ThermalReceiptModal
        isOpen={modalAbierto}
        onClose={cerrarModal}
        ticketHtml={ultimoResultado?.ticketHtml || ""}
        titulo={ultimoResultado?.titulo || "Comprobante"}
        paperWidth={ultimoResultado?.paperWidth || "80mm"}
        networkPrinted={ultimoResultado?.networkPrinted}
        networkError={ultimoResultado?.error}
      />
    </div>
  );
}
