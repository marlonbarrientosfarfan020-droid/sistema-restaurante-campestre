"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Banknote,
  CreditCard,
  FileCheck,
  FileText,
  LoaderCircle,
  Printer,
  QrCode,
  Receipt,
  Zap,
} from "lucide-react";
import type { CuentaCaja } from "@/hooks/useCaja";
import { formatearFecha, formatearMoneda } from "@/lib/formatters";

export type TipoComprobanteCaja = "BOLETA" | "FACTURA" | "NOTA_VENTA";

export type ComprobanteEmitidoData = {
  id: string;
  tipo?: string;
  numero: string;
  total: string | number;
  fechaEmision: string;
};

interface CobrarRapidoPanelProps {
  cuenta: CuentaCaja;
  cajaAbierta?: boolean;
  procesando: boolean;
  comprobanteExistente: ComprobanteEmitidoData | null;
  onCobrarYEmitir: (datos: {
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
  }) => Promise<void>;
  onAplicarDescuento?: (
    atencionId: string,
    descuento: number,
    observacion?: string
  ) => Promise<boolean>;
  onReimprimirTicket: (comprobanteId: string) => Promise<void>;
  imprimiendo: boolean;
}

const METODOS = [
  { id: "EFECTIVO" as const, nombre: "Efectivo", icono: <Banknote size={20} /> },
  { id: "YAPE" as const, nombre: "Yape", icono: <QrCode size={20} /> },
  { id: "PLIN" as const, nombre: "Plin", icono: <QrCode size={20} /> },
  { id: "TARJETA" as const, nombre: "Tarjeta POS", icono: <CreditCard size={20} /> },
];

export function CobrarRapidoPanel({
  cuenta,
  cajaAbierta = true,
  procesando,
  comprobanteExistente,
  onCobrarYEmitir,
  onAplicarDescuento,
  onReimprimirTicket,
  imprimiendo,
}: CobrarRapidoPanelProps) {
  const [metodo, setMetodo] = useState<"EFECTIVO" | "YAPE" | "PLIN" | "TARJETA">("EFECTIVO");
  const [montoRecibido, setMontoRecibido] = useState<string>("");
  const [tipoComprobante, setTipoComprobante] = useState<TipoComprobanteCaja>("BOLETA");

  // Datos Cliente
  const [clienteDocumento, setClienteDocumento] = useState("");
  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteDireccion, setClienteDireccion] = useState("");
  const [referencia, setReferencia] = useState("");
  const [errorLocal, setErrorLocal] = useState("");
  const [buscandoCliente, setBuscandoCliente] = useState(false);
  const [clienteEncontrado, setClienteEncontrado] = useState(false);

  const enviandoRef = useRef(false);
  const idempotencyKeyRef = useRef("");
  const [descuentoInput, setDescuentoInput] = useState("");
  const [mostrarDescuento, setMostrarDescuento] = useState(false);

  const totalPagado = cuenta.pagos.reduce((total, pago) => total + pago.monto, 0);
  const saldoPendiente = Math.max(0, Math.round((cuenta.total - totalPagado) * 100) / 100);

  useEffect(() => {
    idempotencyKeyRef.current =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `cobro-${cuenta.id}-${Date.now()}`;
    setDescuentoInput(cuenta.descuento > 0 ? String(cuenta.descuento) : "");
  }, [cuenta.id, cuenta.total, cuenta.descuento, metodo, tipoComprobante]);

  // Inicializar método con lo anunciado por el mozo si existe
  useEffect(() => {
    if (cuenta.metodoPagoPrevisto && ["EFECTIVO", "YAPE", "PLIN", "TARJETA"].includes(cuenta.metodoPagoPrevisto)) {
      setMetodo(cuenta.metodoPagoPrevisto as "EFECTIVO" | "YAPE" | "PLIN" | "TARJETA");
    }
  }, [cuenta.id, cuenta.metodoPagoPrevisto]);

  // Autocompletado inteligente de cliente por RUC o DNI
  useEffect(() => {
    const doc = clienteDocumento.trim();
    if (doc.length === 8 || doc.length === 11) {
      let cancelado = false;
      setBuscandoCliente(true);
      fetch(`/api/clientes/consulta?doc=${doc}`)
        .then((res) => res.json())
        .then((data) => {
          if (!cancelado && data.success && data.data) {
            setClienteNombre(data.data.nombre || "");
            if (data.data.direccion) {
              setClienteDireccion(data.data.direccion);
            }
            setClienteEncontrado(true);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelado) setBuscandoCliente(false);
        });
      return () => {
        cancelado = true;
      };
    } else {
      setClienteEncontrado(false);
    }
  }, [clienteDocumento]);

  // Cálculos de Efectivo y Vuelto
  const numMontoRecibido = Number(montoRecibido) || saldoPendiente;
  const vuelto = Math.max(0, Math.round((numMontoRecibido - saldoPendiente) * 100) / 100);
  const efectivoSuficiente = metodo !== "EFECTIVO" || numMontoRecibido >= saldoPendiente;

  // Chips sugeridos de billetes (ej: para S/ 73 -> Exacto 73, 80, 100, 200)
  const chipsBilletes = useMemo(() => {
    const chips: number[] = [saldoPendiente];
    const proximos = [10, 20, 50, 100, 200];
    for (const valor of proximos) {
      if (valor > saldoPendiente && !chips.includes(valor)) {
        chips.push(valor);
      }
    }
    return chips.slice(0, 4);
  }, [saldoPendiente]);

  async function handleEjecutarCobro(e: React.FormEvent) {
    e.preventDefault();
    if (procesando || enviandoRef.current || !efectivoSuficiente) return;
    setErrorLocal("");

    if (tipoComprobante === "FACTURA") {
      if (!/^\d{11}$/.test(clienteDocumento.trim())) {
        setErrorLocal("Para Factura debes ingresar un RUC de 11 dígitos.");
        return;
      }
      if (!clienteNombre.trim()) {
        setErrorLocal("Ingresa la Razón Social para la Factura.");
        return;
      }
      if (!clienteDireccion.trim()) {
        setErrorLocal("Ingresa la Dirección Fiscal para la Factura.");
        return;
      }
    }

    if (tipoComprobante === "BOLETA" && clienteDocumento.trim() && !/^\d{8}$/.test(clienteDocumento.trim())) {
      setErrorLocal("El DNI de la boleta debe tener 8 dígitos.");
      return;
    }

    try {
      enviandoRef.current = true;
      await onCobrarYEmitir({
        atencionId: cuenta.id,
        idempotencyKey: idempotencyKeyRef.current || undefined,
        metodo,
        montoRecibido: metodo === "EFECTIVO" ? (montoRecibido ? Number(montoRecibido) : saldoPendiente) : undefined,
        tipoComprobante,
        clienteDocumento: clienteDocumento.trim() || undefined,
        clienteNombre: clienteNombre.trim() || (tipoComprobante === "BOLETA" ? "Clientes Varios" : undefined),
        clienteDireccion: clienteDireccion.trim() || undefined,
        referencia: referencia.trim() || undefined,
      });
    } finally {
      enviandoRef.current = false;
    }
  }

  // Si ya tiene un comprobante emitido o está cerrada
  if (comprobanteExistente || cuenta.estado === "CERRADA" || cuenta.estado === "PAGADA") {
    return (
      <div className="rounded-3xl border border-emerald-300 bg-emerald-50/70 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
            <FileCheck size={26} />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-emerald-800">
              Cuenta Liquidada y Mesa Libre
            </p>
            <h3 className="text-2xl font-black text-emerald-950 mt-0.5">
              {comprobanteExistente?.numero || "COMPROBANTE EMITIDO"}
            </h3>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-4 border border-emerald-200 space-y-2 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Total Cobrado:</span>
            <strong className="text-slate-950">{formatearMoneda(cuenta.total)}</strong>
          </div>
          {comprobanteExistente?.fechaEmision && (
            <div className="flex justify-between text-slate-500 text-xs">
              <span>Fecha / Hora:</span>
              <span>{formatearFecha(comprobanteExistente.fechaEmision)}</span>
            </div>
          )}
        </div>

        {comprobanteExistente && (
          <button
            type="button"
            disabled={imprimiendo}
            onClick={() => onReimprimirTicket(comprobanteExistente.id)}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 py-3.5 px-5 font-black text-white shadow-lg shadow-emerald-600/20 transition active:scale-95 disabled:opacity-50 text-sm cursor-pointer"
          >
            {imprimiendo ? (
              <LoaderCircle size={18} className="animate-spin text-white" />
            ) : (
              <Printer size={18} className="text-white" />
            )}
            <span>Reimprimir Ticket Térmico</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
      {/* Encabezado */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-[#F97316]">
            SmartFast · Liquidación 1-Clic
          </span>
          <h3 className="text-xl font-black text-[#0F2744]">
            Cobrar y Emitir · {cuenta.mesa.nombre}
          </h3>
          <p className="text-[11px] font-bold text-slate-500 mt-0.5">
            Subtotal: {formatearMoneda(cuenta.subtotal)}
            {cuenta.descuento > 0 && (
              <span className="text-emerald-700 ml-2">
                · Descuento: -{formatearMoneda(cuenta.descuento)}
              </span>
            )}
          </p>
        </div>
        <div className="text-right">
          <span className="text-xs font-bold text-slate-400">Total a Pagar</span>
          <p className="text-2xl font-black text-[#0F2744] leading-tight">
            {formatearMoneda(saldoPendiente)}
          </p>
          {onAplicarDescuento && (
            <button
              type="button"
              onClick={() => setMostrarDescuento((v) => !v)}
              className="mt-1 text-[11px] font-extrabold text-[#F97316] hover:underline cursor-pointer"
            >
              {mostrarDescuento ? "Ocultar descuento" : "Descuento autorizado"}
            </button>
          )}
        </div>
      </div>

      {mostrarDescuento && onAplicarDescuento && (
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 flex items-center gap-2">
          <span className="text-xs font-extrabold text-slate-600">Descuento S/</span>
          <input
            type="number"
            min="0"
            step="0.50"
            value={descuentoInput}
            onChange={(e) => setDescuentoInput(e.target.value)}
            placeholder="0.00"
            className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-black text-[#0F2744] outline-none"
          />
          <button
            type="button"
            disabled={procesando}
            onClick={() =>
              onAplicarDescuento(cuenta.id, Number(descuentoInput || 0))
            }
            className="rounded-lg bg-[#0F2744] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#17365D] cursor-pointer disabled:opacity-50"
          >
            Aplicar
          </button>
        </div>
      )}

      {errorLocal && (
        <div className="rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700 border border-rose-200">
          {errorLocal}
        </div>
      )}

      <form onSubmit={handleEjecutarCobro} className="space-y-5">
        {/* 1. Selector de Tipo de Comprobante */}
        <div>
          <label className="block text-xs font-black uppercase text-slate-500 mb-2">
            1. Tipo de Comprobante
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setTipoComprobante("BOLETA")}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                tipoComprobante === "BOLETA"
                  ? "border-[#0F2744] bg-[#0F2744] text-white shadow-sm"
                  : "border-slate-200 bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Receipt size={15} />
              <span>Boleta</span>
            </button>

            <button
              type="button"
              onClick={() => setTipoComprobante("FACTURA")}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                tipoComprobante === "FACTURA"
                  ? "border-[#0F2744] bg-[#0F2744] text-white shadow-sm"
                  : "border-slate-200 bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
              }`}
            >
              <FileText size={15} />
              <span>Factura RUC</span>
            </button>

            <button
              type="button"
              onClick={() => setTipoComprobante("NOTA_VENTA")}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                tipoComprobante === "NOTA_VENTA"
                  ? "border-[#0F2744] bg-[#0F2744] text-white shadow-sm"
                  : "border-slate-200 bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
              }`}
            >
              <FileCheck size={15} />
              <span>Nota Venta</span>
            </button>
          </div>
        </div>

        {/* Datos Factura si aplica */}
        {tipoComprobante === "FACTURA" && (
          <div className="rounded-2xl bg-[#FFF7ED] p-4 border border-[#FED7AA] space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black text-amber-900 uppercase">Datos Fiscales SUNAT</p>
              {buscandoCliente && (
                <span className="text-[11px] font-bold text-amber-700 flex items-center gap-1">
                  <LoaderCircle size={12} className="animate-spin" /> Buscando...
                </span>
              )}
              {clienteEncontrado && !buscandoCliente && (
                <span className="text-[11px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                  ⚡ Datos Autocompletados
                </span>
              )}
            </div>

            <input
              type="text"
              placeholder="RUC (11 dígitos)*"
              value={clienteDocumento}
              onChange={(e) => setClienteDocumento(e.target.value)}
              className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 outline-none focus:border-amber-600"
              maxLength={11}
              required
            />
            <input
              type="text"
              placeholder="Razón Social / Empresa*"
              value={clienteNombre}
              onChange={(e) => setClienteNombre(e.target.value)}
              className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 outline-none focus:border-amber-600"
              required
            />
            <input
              type="text"
              placeholder="Dirección Fiscal*"
              value={clienteDireccion}
              onChange={(e) => setClienteDireccion(e.target.value)}
              className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 outline-none focus:border-amber-600"
              required
            />
          </div>
        )}

        {/* 2. Selector de Método de Pago */}
        <div>
          <label className="block text-xs font-black uppercase text-slate-500 mb-2">
            2. Método de Pago
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {METODOS.map((item) => {
              const seleccionado = metodo === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMetodo(item.id);
                    setMontoRecibido("");
                  }}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-center transition cursor-pointer active:scale-95 ${
                    seleccionado
                      ? "border-emerald-600 bg-emerald-50 text-emerald-950 shadow-sm ring-2 ring-emerald-500/20"
                      : "border-slate-200 bg-slate-50 hover:bg-white text-slate-700"
                  }`}
                >
                  <span className={seleccionado ? "text-emerald-700" : "text-slate-500"}>
                    {item.icono}
                  </span>
                  <span className="text-xs font-black">{item.nombre}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Cálculo de Efectivo y Vuelto */}
        {metodo === "EFECTIVO" && (
          <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase text-slate-600">
                Monto Recibido
              </label>
              <span className="text-xs font-bold text-slate-400">
                Total: <strong>{formatearMoneda(saldoPendiente)}</strong>
              </span>
            </div>

            {/* Chips rápidos de billetes */}
            <div className="flex flex-wrap gap-1.5">
              {chipsBilletes.map((valor) => {
                const esExacto = valor === saldoPendiente;
                const activo = Number(montoRecibido) === valor || (!montoRecibido && esExacto);
                return (
                  <button
                    key={valor}
                    type="button"
                    onClick={() => setMontoRecibido(String(valor))}
                    className={`rounded-xl px-3 py-1.5 text-xs font-black transition active:scale-95 cursor-pointer ${
                      activo
                        ? "bg-[#0F2744] text-white shadow-sm"
                        : "bg-white text-[#0F2744] border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {esExacto ? `Exacto (${formatearMoneda(valor)})` : formatearMoneda(valor)}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span className="text-sm font-black text-slate-500">S/</span>
              <input
                type="number"
                step="0.10"
                placeholder={String(saldoPendiente)}
                value={montoRecibido}
                onChange={(e) => setMontoRecibido(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-black text-slate-900 focus:border-emerald-500 focus:outline-none text-base"
              />
            </div>

            {/* Vuelto Destacado */}
            <div className="flex items-center justify-between rounded-xl bg-emerald-100/70 p-3 text-emerald-950">
              <span className="text-xs font-black uppercase">Vuelto a Entregar:</span>
              <span className="text-xl font-black text-emerald-700">
                {formatearMoneda(vuelto)}
              </span>
            </div>
          </div>
        )}

        {/* Referencia si es Yape/Plin/Tarjeta */}
        {metodo !== "EFECTIVO" && (
          <div className="space-y-1.5">
            <label className="text-xs font-black uppercase text-slate-500 block">
              Nº Operación / Referencia (Opcional):
            </label>
            <input
              type="text"
              placeholder="Ej: Operación 489201"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-900 outline-none focus:border-emerald-500"
            />
          </div>
        )}

        {/* BOTÓN PRINCIPAL 1-CLIC */}
        <button
          type="submit"
          disabled={procesando || !efectivoSuficiente || !cajaAbierta}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 py-4 px-6 font-black text-white shadow-xl shadow-emerald-600/25 transition active:scale-95 disabled:opacity-50 text-base cursor-pointer"
        >
          {procesando ? (
            <>
              <LoaderCircle size={20} className="animate-spin text-white" />
              <span>Cobrando, emitiendo e imprimiendo...</span>
            </>
          ) : !cajaAbierta ? (
            <span>ABRE UN TURNO DE CAJA PARA COBRAR</span>
          ) : (
            <>
              <Zap size={20} className="text-amber-300 fill-amber-300" />
              <span>COBRAR, EMITIR E IMPRIMIR ({formatearMoneda(saldoPendiente)})</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
