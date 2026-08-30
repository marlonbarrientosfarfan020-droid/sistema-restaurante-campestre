"use client";

import { useState } from "react";
import {
  Banknote,
  CreditCard,
  QrCode,
  LoaderCircle,
} from "lucide-react";
import type { CuentaCaja } from "@/hooks/useCaja";
import { formatearMoneda } from "@/lib/formatters";

export type MetodoCaja =
  | "EFECTIVO"
  | "YAPE"
  | "PLIN"
  | "TARJETA";

const METODOS: Array<{
  id: MetodoCaja;
  nombre: string;
  descripcion: string;
  icono: React.ReactNode;
}> = [
  {
    id: "EFECTIVO",
    nombre: "Efectivo",
    descripcion: "Calcula vuelto automáticamente.",
    icono: <Banknote size={20} />,
  },
  {
    id: "YAPE",
    nombre: "Yape",
    descripcion: "Pago mediante Yape QR / número.",
    icono: <QrCode size={20} />,
  },
  {
    id: "PLIN",
    nombre: "Plin",
    descripcion: "Pago mediante Plin QR / número.",
    icono: <QrCode size={20} />,
  },
  {
    id: "TARJETA",
    nombre: "Tarjeta",
    descripcion: "Débito o crédito POS.",
    icono: <CreditCard size={20} />,
  },
];

interface CobroModalProps {
  cuenta: CuentaCaja;
  procesando: boolean;
  onRegistrarPago: (datos: {
    atencionId: string;
    metodo: MetodoCaja;
    monto?: number;
    montoRecibido?: number;
    referencia?: string;
    observacion?: string;
  }) => Promise<void>;
  onRegistrarPagoMixto?: (datos: {
    atencionId: string;
    pago1: { metodo: Exclude<MetodoCaja, "MIXTO">; monto: number; referencia?: string };
    pago2: { metodo: Exclude<MetodoCaja, "MIXTO">; monto: number; referencia?: string };
    observacion?: string;
  }) => Promise<void>;
}

export function CobroModal({
  cuenta,
  procesando,
  onRegistrarPago,
}: CobroModalProps) {
  const [metodo, setMetodo] = useState<MetodoCaja>("EFECTIVO");
  const [montoRecibido, setMontoRecibido] = useState("");
  const [referencia, setReferencia] = useState("");
  const [observacion, setObservacion] = useState("");

  const totalPagado = cuenta.pagos.reduce((total, pago) => total + pago.monto, 0);
  const saldoPendiente = Math.max(0, Math.round((cuenta.total - totalPagado) * 100) / 100);

  const numMontoRecibido = Number(montoRecibido) || 0;
  const vuelto = Math.max(0, Math.round((numMontoRecibido - saldoPendiente) * 100) / 100);
  const efectivoSuficiente = metodo !== "EFECTIVO" || numMontoRecibido >= saldoPendiente;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!efectivoSuficiente || procesando) return;

    await onRegistrarPago({
      atencionId: cuenta.id,
      metodo,
      monto: saldoPendiente,
      montoRecibido: metodo === "EFECTIVO" ? numMontoRecibido : undefined,
      referencia: referencia.trim() || undefined,
      observacion: observacion.trim() || undefined,
    });

    setMontoRecibido("");
    setReferencia("");
    setObservacion("");
  }

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-xl font-black text-slate-950">Cobrar Cuenta</h3>
      <p className="text-sm text-slate-500 mt-1">
        Saldo a liquidar: <strong className="text-slate-900">{formatearMoneda(saldoPendiente)}</strong>
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        <div>
          <label className="block text-xs font-black uppercase text-slate-500 mb-2">
            Método de Pago
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {METODOS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMetodo(item.id)}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition ${
                  metodo === item.id
                    ? "border-emerald-600 bg-emerald-50 text-emerald-950 shadow-sm"
                    : "border-slate-200 bg-white hover:border-slate-300 text-slate-700"
                }`}
              >
                {item.icono}
                <span className="text-xs font-black">{item.nombre}</span>
              </button>
            ))}
          </div>
        </div>

        {metodo === "EFECTIVO" && (
          <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-4">
            <div>
              <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                Monto Recibido en Efectivo (S/)
              </label>
              <input
                type="number"
                step="0.10"
                min={saldoPendiente}
                placeholder={String(saldoPendiente)}
                value={montoRecibido}
                onChange={(e) => setMontoRecibido(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                required
              />
            </div>

            <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-200">
              <span className="text-sm font-bold text-slate-600">Vuelto a entregar:</span>
              <span className="text-lg font-black text-emerald-600">
                {formatearMoneda(vuelto)}
              </span>
            </div>
          </div>
        )}

        {(metodo === "YAPE" || metodo === "PLIN" || metodo === "TARJETA") && (
          <div>
            <label className="block text-xs font-black uppercase text-slate-500 mb-1">
              Nº Operación / Referencia (Opcional)
            </label>
            <input
              type="text"
              placeholder="Ej. OP-48921"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-black uppercase text-slate-500 mb-1">
            Observación Interna (Opcional)
          </label>
          <input
            type="text"
            placeholder="Ej. Pago con propina o descuento acordado"
            value={observacion}
            onChange={(e) => setObservacion(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-900 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={procesando || !efectivoSuficiente}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-4 font-black text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-50"
        >
          {procesando ? (
            <>
              <LoaderCircle size={20} className="animate-spin" />
              <span>Procesando pago y liberando mesa...</span>
            </>
          ) : (
            <span>Completar Pago ({formatearMoneda(saldoPendiente)})</span>
          )}
        </button>
      </form>
    </div>
  );
}
