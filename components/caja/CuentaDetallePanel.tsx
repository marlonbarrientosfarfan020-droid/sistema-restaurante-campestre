"use client";

import type { CuentaCaja } from "@/hooks/useCaja";
import { formatearFecha, formatearHora, formatearMoneda } from "@/lib/formatters";

interface CuentaDetallePanelProps {
  cuenta: CuentaCaja;
}

export function CuentaDetallePanel({ cuenta }: CuentaDetallePanelProps) {
  const totalPagado = cuenta.pagos.reduce((total, pago) => total + pago.monto, 0);
  const saldoPendiente = Math.max(0, Math.round((cuenta.total - totalPagado) * 100) / 100);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F97316]">
              Cuenta seleccionada
            </p>
            <h2 className="mt-1 text-3xl sm:text-4xl font-black text-[#0F2744]">
              {cuenta.mesa.nombre}
            </h2>
            <p className="mt-2 text-slate-500">
              {cuenta.codigo} · {cuenta.mesa.zona.nombre}
            </p>
          </div>

          <div className="rounded-2xl bg-[#0F2744] px-6 py-5 text-white shadow-sm">
            <p className="text-sm font-bold text-slate-300">Saldo pendiente</p>
            <p className="mt-1 text-3xl sm:text-4xl font-black text-[#FDBA74]">
              {formatearMoneda(saldoPendiente)}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs md:p-6">
        <h3 className="text-xl font-black text-[#0F2744]">Detalle de consumo</h3>

        <div className="mt-5 space-y-5">
          {cuenta.pedidos.map((pedido) => (
            <article key={pedido.id} className="rounded-2xl border border-slate-200 overflow-hidden">
              <header className="flex items-center justify-between bg-[#F4F7FB] px-4 py-3 border-b border-slate-200">
                <div>
                  <p className="text-xs font-black uppercase text-[#F97316]">
                    {pedido.numero}
                  </p>
                  <p className="text-xs font-bold text-slate-500">
                    Estado: {pedido.estado} · Hora: {formatearHora(pedido.fechaPedido)}
                  </p>
                </div>
                <p className="font-black text-[#0F2744]">
                  {formatearMoneda(pedido.subtotal)}
                </p>
              </header>

              <div className="divide-y divide-slate-100">
                {pedido.detalles.map((detalle) => (
                  <div
                    key={detalle.id}
                    className="grid grid-cols-[45px_1fr_auto] gap-3 p-4 items-center"
                  >
                    <span className="font-black text-[#0F2744]">{detalle.cantidad}×</span>
                    <div>
                      <p className="font-bold text-[#0F2744]">{detalle.producto.nombre}</p>
                      {detalle.observacion && (
                        <p className="text-xs text-[#C2410C] mt-0.5">
                          Obs: {detalle.observacion}
                        </p>
                      )}
                    </div>
                    <p className="font-bold text-[#0F2744]">
                      {formatearMoneda(detalle.subtotal)}
                    </p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>

        {cuenta.pagos.length > 0 && (
          <div className="mt-8 border-t border-slate-200 pt-6">
            <h4 className="font-black text-slate-950 text-sm uppercase tracking-wider mb-3">
              Pagos Registrados
            </h4>
            <div className="space-y-2">
              {cuenta.pagos.map((pago) => (
                <div
                  key={pago.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 p-3 border border-slate-200 text-sm"
                >
                  <div>
                    <span className="font-bold text-slate-900">{pago.metodo}</span>
                    <span className="text-xs text-slate-500 ml-2">
                      {formatearFecha(pago.fechaPago)}
                    </span>
                    {pago.referencia && (
                      <span className="text-xs text-slate-500 ml-2">
                        Ref: {pago.referencia}
                      </span>
                    )}
                  </div>
                  <span className="font-black text-emerald-600">
                    {formatearMoneda(pago.monto)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
