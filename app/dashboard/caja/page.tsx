"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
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
import { PosBottomNav } from "@/components/ui/PosBottomNav";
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
    <div className="min-h-screen bg-slate-100 p-4 pb-28 md:p-8 lg:pb-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Cabecera Principal */}
        <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <ArrowLeft size={20} />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <CircleDollarSign className="text-emerald-600" size={28} />
                <h1 className="text-3xl font-black text-slate-950">Módulo de Caja</h1>
              </div>
              <p className="text-sm font-medium text-slate-500 mt-0.5">
                Cobranza 1-clic, emisión de comprobantes y liberación automática
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block rounded-2xl bg-white px-5 py-2.5 border border-slate-200 shadow-sm text-right">
              <span className="text-xs font-bold text-slate-400 uppercase">Por Cobrar en Salón</span>
              <p className="text-lg font-black text-slate-900">{formatearMoneda(totalPendienteSuma)}</p>
            </div>

            <button
              type="button"
              onClick={() => setArqueoModalAbierto(true)}
              className="flex items-center gap-2 rounded-2xl bg-slate-900 hover:bg-slate-800 px-4 py-3 font-bold text-white shadow-sm transition active:scale-95 cursor-pointer"
            >
              <Scale size={18} className="text-emerald-400" />
              <span>Arqueo / Cierre</span>
            </button>

            <button
              type="button"
              onClick={() => recargar()}
              disabled={cargando}
              className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCcw size={18} className={cargando ? "animate-spin" : ""} />
              <span>Actualizar</span>
            </button>
          </div>
        </header>

        {/* Notificaciones globales */}
        {mensaje && (
          <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 border border-emerald-200 text-emerald-900">
            <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
            <p className="font-bold text-sm">{mensaje}</p>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 rounded-2xl bg-rose-50 p-4 border border-rose-200 text-rose-900">
            <AlertCircle size={20} className="text-rose-600 shrink-0" />
            <p className="font-bold text-sm">{error}</p>
          </div>
        )}

        {/* Layout Principal: Lista de Cuentas a la Izquierda, Detalle y Cobro a la Derecha */}
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          {/* Panel Izquierdo: Buscador, Pestañas y Lista */}
          <aside className="space-y-4">
            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
              {/* Buscador */}
              <div className="relative">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar mesa o zona..."
                  value={filtroTexto}
                  onChange={(e) => setFiltroTexto(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Tabs Pendientes / Pagadas */}
              <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setTabActual("PENDIENTES")}
                  className={`rounded-xl py-2 text-xs font-black uppercase transition ${
                    tabActual === "PENDIENTES"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Por Cobrar
                </button>
                <button
                  type="button"
                  onClick={() => setTabActual("PAGADAS")}
                  className={`rounded-xl py-2 text-xs font-black uppercase transition ${
                    tabActual === "PAGADAS"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Historial / Pagadas
                </button>
              </div>
            </div>

            {/* Listado de Mesas */}
            {cargando && cuentas.length === 0 ? (
              <div className="rounded-3xl bg-white p-12 text-center border border-slate-200">
                <LoaderCircle size={32} className="mx-auto animate-spin text-emerald-600" />
                <p className="mt-3 text-sm font-bold text-slate-500">Cargando cuentas...</p>
              </div>
            ) : (
              <CuentasLista
                cuentas={cuentasFiltradas}
                cuentaSeleccionada={cuentaSeleccionada}
                onSeleccionarCuenta={handleSeleccionarCuenta}
              />
            )}
          </aside>

          {/* Panel Derecho: Detalle de Cuenta Seleccionada y Opciones de Cobro */}
          <main>
            {!cuentaSeleccionada ? (
              <div className="flex min-h-[500px] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
                <WalletCards size={64} className="text-slate-300 mb-4" />
                <h3 className="text-2xl font-black text-slate-900">Selecciona una Mesa</h3>
                <p className="text-slate-500 max-w-sm mt-1">
                  Haz clic en cualquier mesa de la lista izquierda para liquidar la cuenta y emitir comprobante.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
                  {/* Detalle de Platos */}
                  <CuentaDetallePanel cuenta={cuentaSeleccionada} />

                  {/* Formulario Unificado de Cobro y Comprobante 1-Clic */}
                  <div>
                    <CobrarRapidoPanel
                      cuenta={cuentaSeleccionada}
                      procesando={procesando}
                      comprobanteExistente={comprobanteEmitido}
                      onCobrarYEmitir={handleCobrarYEmitir}
                      onReimprimirTicket={handleReimprimirTicket}
                      imprimiendo={imprimiendo}
                    />
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Modal de Arqueo y Cierre de Caja */}
      <ArqueoCajaModal
        isOpen={arqueoModalAbierto}
        onClose={() => setArqueoModalAbierto(false)}
      />

      {/* Modal de Contingencia Térmica para Impresión por Navegador */}
      <ThermalReceiptModal
        isOpen={modalAbierto}
        onClose={cerrarModal}
        ticketHtml={ultimoResultado?.ticketHtml || ""}
        titulo={ultimoResultado?.titulo || "Comprobante Térmico"}
        paperWidth={ultimoResultado?.paperWidth || "80mm"}
        networkPrinted={ultimoResultado?.networkPrinted}
        networkError={ultimoResultado?.error}
      />

      <PosBottomNav />
    </div>
  );
}