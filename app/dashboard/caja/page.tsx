"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CircleDollarSign,
  LoaderCircle,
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
    cargando,
    procesando,
    mensaje,
    error,
    recargar,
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
  const [comprobanteEmitido, setComprobanteEmitido] = useState<ComprobanteEmitidoData | null>(null);
  const [arqueoModalAbierto, setArqueoModalAbierto] = useState(false);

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
            (n: ComprobanteEmitidoData & { atencionId?: string }) => n.atencionId === cuenta.id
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
      const msg = err instanceof Error ? err.message : "Error al procesar cobro";
      toast.error("Error al cobrar y emitir", { description: msg });
    }
  }

  async function handleReimprimirTicket(comprobanteId: string) {
    await imprimirComprobante(comprobanteId);
  }

  return (
    <div className="min-h-screen bg-[#F8F4EA] p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 max-w-7xl mx-auto pb-16">
      {/* 1. Header Compacto de Caja */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4E7CF] text-[#5D4037] border border-[#DEC8A5] shrink-0">
            <CircleDollarSign size={22} />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#B8643B]">
              Cobros y Facturación
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-[#26211E] tracking-tight">
              Caja • Liquidación Rápida
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#6B5E55]">
              Pendiente por cobrar:{" "}
              <strong className="text-[#B8643B] font-black">
                {formatearMoneda(totalPendienteSuma)}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setArqueoModalAbierto(true)}
            className="flex h-10 items-center gap-2 rounded-xl border border-[#DEC8A5] bg-[#FFF8E7] px-3.5 text-xs font-black text-[#5D4037] hover:bg-[#F4E7CF] active:scale-95 transition cursor-pointer shadow-2xs"
            title="Arqueo y Cierre de Caja"
          >
            <Scale size={15} />
            <span>Arqueo de Caja</span>
          </button>

          <button
            type="button"
            onClick={recargar}
            disabled={cargando}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#DEC8A5] bg-[#F4E7CF] px-4 text-xs font-black text-[#35251F] hover:bg-[#DEC8A5] active:scale-95 transition cursor-pointer disabled:opacity-50 shadow-2xs"
          >
            <RefreshCcw
              size={15}
              className={cargando ? "animate-spin text-[#B8643B]" : ""}
            />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>
      </div>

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
          <div className="flex rounded-xl bg-[#F4E7CF] border border-[#DEC8A5] p-1 text-xs font-black">
            <button
              type="button"
              onClick={() => {
                setTabActual("PENDIENTES");
                limpiarMensajes();
              }}
              className={`flex-1 py-2 text-center rounded-lg transition ${
                tabActual === "PENDIENTES"
                  ? "bg-[#35251F] text-[#FFF8E7] shadow-2xs"
                  : "text-[#5D4037] hover:text-[#26211E]"
              }`}
            >
              Por Cobrar (
              {
                cuentas.filter(
                  (c) => c.estado === "ABIERTA" || c.estado === "SOLICITO_CUENTA"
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
              className={`flex-1 py-2 text-center rounded-lg transition ${
                tabActual === "PAGADAS"
                  ? "bg-[#35251F] text-[#FFF8E7] shadow-2xs"
                  : "text-[#5D4037] hover:text-[#26211E]"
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
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#746961] pointer-events-none"
            />
            <input
              type="text"
              value={filtroTexto}
              onChange={(e) => setFiltroTexto(e.target.value)}
              placeholder="Buscar mesa o código..."
              className="w-full rounded-xl border border-[#E8DAC2] bg-[#FFFDF9] py-2.5 pl-10 pr-4 text-xs font-bold text-[#26211E] shadow-2xs outline-none placeholder:text-[#94867D] focus:border-[#B8643B] transition"
            />
          </div>

          {/* Lista de Cuentas */}
          {cargando && cuentas.length === 0 ? (
            <div className="py-12 text-center">
              <LoaderCircle size={32} className="mx-auto animate-spin text-[#B8643B]" />
              <p className="mt-2 text-xs font-bold text-[#746961]">Cargando cuentas...</p>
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
              <CuentaDetallePanel
                cuenta={cuentaSeleccionada}
              />
            ) : (
              <CobrarRapidoPanel
                cuenta={cuentaSeleccionada}
                procesando={procesando}
                comprobanteExistente={comprobanteEmitido}
                onCobrarYEmitir={handleCobrarYEmitir}
                onReimprimirTicket={handleReimprimirTicket}
                imprimiendo={imprimiendo}
              />
            )
          ) : (
            <div className="rounded-2xl border border-dashed border-[#DEC8A5] bg-[#FFFDF9] p-12 text-center space-y-2">
              <WalletCards size={40} className="mx-auto text-[#DEC8A5]" />
              <h3 className="text-base font-black text-[#26211E]">
                Selecciona una mesa para liquidar
              </h3>
              <p className="text-xs text-[#746961] max-w-sm mx-auto">
                Elige una cuenta de la lista para ingresar el método de pago, emitir boleta o factura y liberar la mesa en 1 solo paso.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Arqueo de Caja */}
      <ArqueoCajaModal
        isOpen={arqueoModalAbierto}
        onClose={() => setArqueoModalAbierto(false)}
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