"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Coins,
  CreditCard,
  FileCheck,
  FileText,
  LoaderCircle,
  Printer,
  QrCode,
  Receipt,
  Scale,
  TrendingUp,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatearFecha, formatearHora, formatearMoneda } from "@/lib/formatters";

export type ArqueoDatos = {
  fecha: string;
  cajaAbierta?: boolean;
  montoInicial?: number;
  efectivoEsperadoGaveta?: number;
  totalGeneral: number;
  totalEfectivo: number;
  totalYape: number;
  totalPlin: number;
  totalTarjeta: number;
  conteoPagos: number;
  cantidadAtenciones: number;
  cantidadBoletas: number;
  cantidadFacturas: number;
  cantidadNotasVenta: number;
  pagosRecientes: Array<{
    id: string;
    metodo: string;
    monto: number;
    fechaPago: string;
    mesaNombre: string;
    codigoAtencion: string;
  }>;
};

interface ArqueoCajaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCerrarTurno?: (efectivoDeclarado?: number) => Promise<void>;
}

export function ArqueoCajaModal({
  isOpen,
  onClose,
  onCerrarTurno,
}: ArqueoCajaModalProps) {
  const [cargando, setCargando] = useState(true);
  const [imprimiendo, setImprimiendo] = useState(false);
  const [cerrandoTurno, setCerrandoTurno] = useState(false);
  const [arqueo, setArqueo] = useState<ArqueoDatos | null>(null);
  const [error, setError] = useState("");

  // Modo de ingreso: Directo o Por Denominaciones
  const [modoConteo, setModoConteo] = useState<"DIRECTO" | "DENOMINACIONES">("DIRECTO");
  const [montoContadoDirecto, setMontoContadoDirecto] = useState("");

  // Desglose por billetes/monedas
  const [conteoBilletes, setConteoBilletes] = useState({
    b200: 0,
    b100: 0,
    b50: 0,
    b20: 0,
    b10: 0,
    m5: 0,
    m2: 0,
    m1: 0,
    m05: 0,
  });

  const totalCalculadoDenominaciones = useMemo(() => {
    return (
      conteoBilletes.b200 * 200 +
      conteoBilletes.b100 * 100 +
      conteoBilletes.b50 * 50 +
      conteoBilletes.b20 * 20 +
      conteoBilletes.b10 * 10 +
      conteoBilletes.m5 * 5 +
      conteoBilletes.m2 * 2 +
      conteoBilletes.m1 * 1 +
      conteoBilletes.m05 * 0.5
    );
  }, [conteoBilletes]);

  const efectivoDeclarado = useMemo(() => {
    if (modoConteo === "DENOMINACIONES") {
      return totalCalculadoDenominaciones;
    }
    return montoContadoDirecto !== "" ? Number(montoContadoDirecto) : undefined;
  }, [modoConteo, totalCalculadoDenominaciones, montoContadoDirecto]);

  const diferencia = useMemo(() => {
    if (efectivoDeclarado === undefined || !arqueo) return null;
    const esperado = arqueo.efectivoEsperadoGaveta ?? arqueo.totalEfectivo;
    return Math.round((efectivoDeclarado - esperado) * 100) / 100;
  }, [efectivoDeclarado, arqueo]);

  async function cargarArqueo() {
    try {
      setCargando(true);
      setError("");
      const res = await fetch("/api/caja/arqueo", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Error al cargar arqueo");
      }
      setArqueo(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar datos");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    if (isOpen) {
      cargarArqueo();
    }
  }, [isOpen]);

  async function handleImprimirCierre() {
    try {
      setImprimiendo(true);
      const res = await fetch("/api/caja/arqueo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          efectivoDeclarado: efectivoDeclarado !== undefined ? efectivoDeclarado : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Error al imprimir cierre");
      }

      toast.success("Cierre de Caja generado", {
        description: "El ticket oficial fue enviado a la ticketera de recepción.",
      });
    } catch (err) {
      toast.error("Error al imprimir cierre", {
        description: err instanceof Error ? err.message : "Error de impresión",
      });
    } finally {
      setImprimiendo(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-3xl bg-white shadow-2xl overflow-hidden border border-slate-200">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-slate-100 bg-slate-900 px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
              <Scale size={22} />
            </div>
            <div>
              <h2 className="text-xl font-black">Arqueo y Cierre de Caja</h2>
              <p className="text-xs font-medium text-slate-400">
                Cuadre en tiempo real, arqueo ciego e impresión de ticket oficial
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition"
          >
            <X size={18} />
          </button>
        </header>

        {/* Contenido con Scroll */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {cargando ? (
            <div className="py-16 text-center">
              <LoaderCircle size={36} className="mx-auto animate-spin text-emerald-600" />
              <p className="mt-3 text-sm font-bold text-slate-600">Calculando balance de caja...</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl bg-rose-50 p-4 text-sm font-bold text-rose-800 border border-rose-200 flex items-center gap-3">
              <AlertCircle size={20} className="text-rose-600" />
              <span>{error}</span>
            </div>
          ) : arqueo ? (
            <>
              {/* Resumen de Ventas del Turno */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                    Resumen de Ingresos del Día
                  </h3>
                  <span className="text-xs font-bold text-slate-400">
                    Fecha: <strong>{arqueo.fecha}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {/* Efectivo */}
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                    <div className="flex items-center gap-2 text-emerald-700">
                      <Banknote size={18} />
                      <span className="text-xs font-black uppercase">Efectivo</span>
                    </div>
                    <p className="mt-2 text-xl font-black text-emerald-950">
                      {formatearMoneda(arqueo.totalEfectivo)}
                    </p>
                  </div>

                  {/* Yape */}
                  <div className="rounded-2xl border border-purple-200 bg-purple-50/50 p-4">
                    <div className="flex items-center gap-2 text-purple-700">
                      <QrCode size={18} />
                      <span className="text-xs font-black uppercase">Yape</span>
                    </div>
                    <p className="mt-2 text-xl font-black text-purple-950">
                      {formatearMoneda(arqueo.totalYape)}
                    </p>
                  </div>

                  {/* Plin */}
                  <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4">
                    <div className="flex items-center gap-2 text-sky-700">
                      <QrCode size={18} />
                      <span className="text-xs font-black uppercase">Plin</span>
                    </div>
                    <p className="mt-2 text-xl font-black text-sky-950">
                      {formatearMoneda(arqueo.totalPlin)}
                    </p>
                  </div>

                  {/* Tarjeta */}
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
                    <div className="flex items-center gap-2 text-indigo-700">
                      <CreditCard size={18} />
                      <span className="text-xs font-black uppercase">Tarjeta POS</span>
                    </div>
                    <p className="mt-2 text-xl font-black text-indigo-950">
                      {formatearMoneda(arqueo.totalTarjeta)}
                    </p>
                  </div>
                </div>

                {/* Total General Banner */}
                <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#0F2744] p-4 text-white">
                  <div>
                    <span className="text-xs font-bold text-slate-300 uppercase">
                      Total General de Ventas
                    </span>
                    <p className="text-2xl font-black text-[#FDBA74]">
                      {formatearMoneda(arqueo.totalGeneral)}
                    </p>
                  </div>
                  <div className="flex gap-4 text-right text-xs text-slate-300">
                    <div>
                      <span className="block text-slate-400">Atenciones</span>
                      <strong className="text-white text-sm">{arqueo.cantidadAtenciones}</strong>
                    </div>
                    <div>
                      <span className="block text-slate-400">Boletas</span>
                      <strong className="text-white text-sm">{arqueo.cantidadBoletas}</strong>
                    </div>
                    <div>
                      <span className="block text-slate-400">Facturas</span>
                      <strong className="text-white text-sm">{arqueo.cantidadFacturas}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Módulo de Cuadre Ciego / Arqueo de Gaveta */}
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-black uppercase text-slate-900">
                      Arqueo de Efectivo Físico (Gaveta)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Ingresa el dinero en efectivo contado para verificar el cuadre exacto.
                    </p>
                  </div>

                  <div className="flex rounded-xl bg-slate-200 p-0.5 text-xs font-black">
                    <button
                      type="button"
                      onClick={() => setModoConteo("DIRECTO")}
                      className={`px-3 py-1 rounded-lg transition ${
                        modoConteo === "DIRECTO" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
                      }`}
                    >
                      Monto Total
                    </button>
                    <button
                      type="button"
                      onClick={() => setModoConteo("DENOMINACIONES")}
                      className={`px-3 py-1 rounded-lg transition ${
                        modoConteo === "DENOMINACIONES" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
                      }`}
                    >
                      Billetes / Monedas
                    </button>
                  </div>
                </div>

                {/* Input Directo */}
                {modoConteo === "DIRECTO" ? (
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase text-slate-600 block">
                      Total de Efectivo Contado en Gaveta (S/):
                    </label>
                    <input
                      type="number"
                      step="0.10"
                      placeholder="Ej: 450.00"
                      value={montoContadoDirecto}
                      onChange={(e) => setMontoContadoDirecto(e.target.value)}
                      className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 font-black text-slate-950 text-xl outline-none focus:border-emerald-600"
                    />
                  </div>
                ) : (
                  /* Desglose por Denominaciones */
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 text-xs">
                    {[
                      { key: "b200", label: "Billetes S/ 200", mult: 200 },
                      { key: "b100", label: "Billetes S/ 100", mult: 100 },
                      { key: "b50", label: "Billetes S/ 50", mult: 50 },
                      { key: "b20", label: "Billetes S/ 20", mult: 20 },
                      { key: "b10", label: "Billetes S/ 10", mult: 10 },
                      { key: "m5", label: "Monedas S/ 5", mult: 5 },
                      { key: "m2", label: "Monedas S/ 2", mult: 2 },
                      { key: "m1", label: "Monedas S/ 1", mult: 1 },
                      { key: "m05", label: "Monedas S/ 0.50", mult: 0.5 },
                    ].map((item) => (
                      <div key={item.key} className="rounded-xl border border-slate-200 bg-white p-2 text-center">
                        <span className="text-[10px] font-bold text-slate-500 block truncate">{item.label}</span>
                        <input
                          type="number"
                          min="0"
                          value={conteoBilletes[item.key as keyof typeof conteoBilletes] || ""}
                          onChange={(e) =>
                            setConteoBilletes((prev) => ({
                              ...prev,
                              [item.key]: Math.max(0, parseInt(e.target.value) || 0),
                            }))
                          }
                          className="w-full rounded-lg border border-slate-200 py-1 text-center font-black text-slate-900 outline-none focus:border-emerald-500 mt-1"
                          placeholder="0"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Resultado del Cuadre */}
                {efectivoDeclarado !== undefined && (
                  <div
                    className={`rounded-2xl p-4 border flex items-center justify-between ${
                      diferencia === 0
                        ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                        : diferencia! > 0
                        ? "bg-sky-50 border-sky-200 text-sky-950"
                        : "bg-rose-50 border-rose-200 text-rose-950"
                    }`}
                  >
                    <div>
                      <span className="text-xs font-bold uppercase block">
                        {diferencia === 0
                          ? "✓ Caja Cuadrada Exacta"
                          : diferencia! > 0
                          ? "Sobrante de Caja"
                          : "Faltante de Caja"}
                      </span>
                       <p className="text-xs opacity-75 mt-0.5">
                        Declarado: {formatearMoneda(efectivoDeclarado)} · Esperado en gaveta:{" "}
                        {formatearMoneda(arqueo.efectivoEsperadoGaveta ?? arqueo.totalEfectivo)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold uppercase block">Diferencia</span>
                      <strong className="text-xl font-black">
                        {diferencia! > 0 ? `+${formatearMoneda(diferencia!)}` : formatearMoneda(diferencia!)}
                      </strong>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>

        {/* Footer con Botones de Impresión y Cierre de Turno */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-xs font-black uppercase text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            Cerrar Ventana
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {onCerrarTurno && arqueo?.cajaAbierta && (
              <button
                type="button"
                disabled={cargando || cerrandoTurno}
                onClick={async () => {
                  try {
                    setCerrandoTurno(true);
                    await onCerrarTurno(efectivoDeclarado);
                    await cargarArqueo();
                  } catch {
                    // Manejado por padre
                  } finally {
                    setCerrandoTurno(false);
                  }
                }}
                className="rounded-2xl bg-[#0F2744] hover:bg-[#17365D] px-5 py-3 text-xs sm:text-sm font-black text-white transition active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {cerrandoTurno ? "Cerrando Turno..." : "CERRAR TURNO DE CAJA"}
              </button>
            )}

            <button
              type="button"
              disabled={cargando || imprimiendo || !arqueo}
              onClick={handleImprimirCierre}
              className="flex items-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 px-6 py-3 text-xs sm:text-sm font-black text-white shadow-lg shadow-emerald-600/20 transition active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {imprimiendo ? (
                <>
                  <LoaderCircle size={18} className="animate-spin text-white" />
                  <span>Imprimiendo Ticket...</span>
                </>
              ) : (
                <>
                  <Printer size={18} />
                  <span>IMPRIMIR CIERRE (X/Z)</span>
                </>
              )}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
