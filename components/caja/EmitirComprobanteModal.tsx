"use client";

import { useState } from "react";
import {
  FilePlus2,
  Printer,
  LoaderCircle,
  ReceiptText,
} from "lucide-react";
import type { CuentaCaja } from "@/hooks/useCaja";
import { usePrinter } from "@/hooks/usePrinter";
import { ThermalReceiptModal } from "@/components/impresion/ThermalReceiptModal";
import { formatearFecha, formatearMoneda } from "@/lib/formatters";

export type TipoComprobanteCaja = "NOTA_VENTA" | "BOLETA" | "FACTURA";

export type NotaVentaCaja = {
  id: string;
  tipo?: TipoComprobanteCaja;
  numero: string;
  atencionId: string;
  total: string | number;
  fechaEmision: string;
};

interface EmitirComprobanteModalProps {
  cuenta: CuentaCaja;
  notaVentaExistente: NotaVentaCaja | null;
  onNotaVentaGenerada: (nota: NotaVentaCaja) => void;
}

export function EmitirComprobanteModal({
  cuenta,
  notaVentaExistente,
  onNotaVentaGenerada,
}: EmitirComprobanteModalProps) {
  const [tipo, setTipo] = useState<TipoComprobanteCaja>("NOTA_VENTA");
  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteDocumento, setClienteDocumento] = useState("");
  const [clienteDireccion, setClienteDireccion] = useState("");
  const [generando, setGenerando] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [mostrarForm, setMostrarForm] = useState(false);

  const { imprimirComprobante, modalAbierto, ultimoResultado, cerrarModal } = usePrinter();

  async function handleEmitir(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (tipo === "FACTURA") {
      if (!/^\d{11}$/.test(clienteDocumento.trim())) {
        setErrorMsg("Para Factura ingresa un RUC válido de 11 dígitos.");
        return;
      }
      if (!clienteNombre.trim()) {
        setErrorMsg("La razón social es obligatoria para Factura.");
        return;
      }
      if (!clienteDireccion.trim()) {
        setErrorMsg("La dirección fiscal es obligatoria para Factura.");
        return;
      }
    }

    if (tipo === "BOLETA" && clienteDocumento.trim() && !/^\d{8}$/.test(clienteDocumento.trim())) {
      setErrorMsg("Si registras DNI para Boleta, debe tener 8 dígitos.");
      return;
    }

    try {
      setGenerando(true);
      const res = await fetch("/api/comprobantes/emitir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          atencionId: cuenta.id,
          tipo,
          clienteNombre: clienteNombre.trim() || undefined,
          clienteDocumento: clienteDocumento.trim() || undefined,
          clienteDireccion: clienteDireccion.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Error al generar comprobante.");
      }

      onNotaVentaGenerada(data.data);
      setMostrarForm(false);
      setClienteNombre("");
      setClienteDocumento("");
      setClienteDireccion("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error al emitir comprobante.");
    } finally {
      setGenerando(false);
    }
  }

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ReceiptText className="text-emerald-600" size={24} />
          <h3 className="text-xl font-black text-slate-950">Comprobante de Pago</h3>
        </div>
      </div>

      {notaVentaExistente ? (
        <div className="mt-4 rounded-2xl bg-emerald-50 p-4 border border-emerald-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase text-emerald-800">
                {notaVentaExistente.tipo ?? "COMPROBANTE"} EMITIDO
              </p>
              <h4 className="text-2xl font-black text-emerald-950 mt-1">
                {notaVentaExistente.numero}
              </h4>
              <p className="text-xs text-emerald-700 mt-1">
                Fecha: {formatearFecha(notaVentaExistente.fechaEmision)} · Total: {formatearMoneda(notaVentaExistente.total)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => imprimirComprobante(notaVentaExistente.id)}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 font-bold text-white shadow-md hover:bg-emerald-700 transition"
            >
              <Printer size={18} />
              <span>Imprimir Ticket</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          {!mostrarForm ? (
            <button
              type="button"
              onClick={() => setMostrarForm(true)}
              className="w-full flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-4 font-bold text-emerald-700 hover:bg-emerald-50 transition"
            >
              <FilePlus2 size={20} />
              <span>Emitir Nota de Venta, Boleta o Factura</span>
            </button>
          ) : (
            <form onSubmit={handleEmitir} className="space-y-4 rounded-2xl bg-slate-50 p-4 border border-slate-200">
              {errorMsg && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-700 border border-rose-200">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-black uppercase text-slate-500 mb-1.5">
                  Tipo de Comprobante
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["NOTA_VENTA", "BOLETA", "FACTURA"] as TipoComprobanteCaja[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTipo(t)}
                      className={`rounded-xl py-2 px-3 text-xs font-black uppercase transition ${
                        tipo === t
                          ? "bg-slate-900 text-white shadow-sm"
                          : "bg-white text-slate-700 border border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {t.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>

              {tipo === "FACTURA" && (
                <>
                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                      RUC (11 dígitos) *
                    </label>
                    <input
                      type="text"
                      maxLength={11}
                      placeholder="20123456789"
                      value={clienteDocumento}
                      onChange={(e) => setClienteDocumento(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                      Razón Social *
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Inversiones Gastronómicas S.A.C."
                      value={clienteNombre}
                      onChange={(e) => setClienteNombre(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                      Dirección Fiscal *
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Av. Principal 123, Lunahuaná"
                      value={clienteDireccion}
                      onChange={(e) => setClienteDireccion(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
                      required
                    />
                  </div>
                </>
              )}

              {tipo === "BOLETA" && (
                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    DNI del Cliente (Opcional - 8 dígitos)
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    placeholder="72849102"
                    value={clienteDocumento}
                    onChange={(e) => setClienteDocumento(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMostrarForm(false)}
                  className="flex-1 rounded-xl bg-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-300 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={generando}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white hover:bg-emerald-700 transition disabled:opacity-50"
                >
                  {generando ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <span>Emitir Comprobante</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Modal térmico para impresión local */}
      {modalAbierto && ultimoResultado && (
        <ThermalReceiptModal
          isOpen={modalAbierto}
          titulo={ultimoResultado.titulo}
          ticketHtml={ultimoResultado.ticketHtml}
          paperWidth={ultimoResultado.paperWidth}
          networkPrinted={ultimoResultado.networkPrinted}
          networkError={ultimoResultado.error}
          onClose={cerrarModal}
        />
      )}
    </div>
  );
}
