"use client";

import Link from "next/link";

import {
  ArrowLeft,
  CalendarDays,
  CircleDollarSign,
  Eye,
  LoaderCircle,
  Printer,
  ReceiptText,
  RefreshCcw,
  Search,
  Store,
  UserRound,
  X,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePrinter } from "@/hooks/usePrinter";
import { ThermalReceiptModal } from "@/components/impresion/ThermalReceiptModal";
import { PosPageHeader } from "@/components/ui/PosPageHeader";
import { PosBottomNav } from "@/components/ui/PosBottomNav";
import { formatearFecha, formatearMoneda } from "@/lib/formatters";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data?: T;
};

type NotaVentaResumen = {
  id: string;
  numero: string;
  serie: string;
  correlativo: number;
  tipo: "NOTA_VENTA";
  clienteDocumento: string | null;
  clienteNombre: string | null;
  clienteDireccion: string | null;
  subtotal: string | number;
  igv: string | number;
  total: string | number;
  emitido: boolean;
  fechaEmision: string;

  sucursal: {
    id: string;
    nombre: string;
    empresa: {
      id: string;
      nombre: string;
      ruc: string | null;
    };
  };

  atencion: {
    id: string;
    codigo: string;
    fechaPago: string | null;
    mesa: {
      id: string;
      numero: number;
      nombre: string;
      zona: {
        nombre: string;
      };
    };
  };
};

type NotaVentaDetalle = {
  id: string;
  numero: string;
  serie: string;
  correlativo: number;
  tipo: "NOTA_VENTA";
  clienteDocumento: string | null;
  clienteNombre: string | null;
  clienteDireccion: string | null;
  subtotal: string | number;
  igv: string | number;
  total: string | number;
  emitido: boolean;
  fechaEmision: string;

  sucursal: {
    id: string;
    nombre: string;
    empresa: {
      id: string;
      nombre: string;
      ruc: string | null;
      direccion: string | null;
      telefono: string | null;
      correo: string | null;
      logoUrl: string | null;
    };
  };

  atencion: {
    id: string;
    codigo: string;
    mesa: {
      id: string;
      numero: number;
      nombre: string;
      zona: {
        id: string;
        nombre: string;
      };
    };

    pedidos: Array<{
      id: string;
      numero: string;
      detalles: Array<{
        id: string;
        cantidad: string | number;
        precioUnitario: string | number;
        subtotal: string | number;
        producto: {
          id: string;
          codigo: string;
          nombre: string;
        };
      }>;
    }>;

    pagos: Array<{
      id: string;
      metodo: string;
      monto: string | number;
      montoRecibido: string | number | null;
      vuelto: string | number | null;
      referencia: string | null;
      observacion: string | null;
      fechaPago: string;
    }>;
  };
};

function dinero(
  valor: string | number | null | undefined
) {
  return formatearMoneda(valor);
}

function fechaPeru(
  fecha: string
) {
  return formatearFecha(fecha);
}

export default function ComprobantesPage() {
  const [
    notas,
    setNotas,
  ] =
    useState<NotaVentaResumen[]>(
      []
    );

  const [cargando, setCargando] =
    useState(true);

  const {
    imprimiendo,
    imprimirComprobante,
    modalAbierto,
    cerrarModal,
    ultimoResultado,
  } = usePrinter();

  const [
    error,
    setError,
  ] =
    useState("");

  const [
    busqueda,
    setBusqueda,
  ] =
    useState("");

  const [
    detalle,
    setDetalle,
  ] =
    useState<NotaVentaDetalle | null>(
      null
    );

  const [
    cargandoDetalle,
    setCargandoDetalle,
  ] =
    useState(false);

  const cargarNotas =
    useCallback(async () => {
      try {
        setCargando(true);
        setError("");

        const respuesta =
          await fetch(
            "/api/comprobantes",
            {
              method: "GET",
              cache: "no-store",
            }
          );

        const resultado =
          (await respuesta.json()) as ApiResponse<
            NotaVentaResumen[]
          >;

        if (
          !respuesta.ok ||
          !resultado.success
        ) {
          throw new Error(
            resultado.message ||
              "No se pudieron cargar las notas de venta."
          );
        }

        setNotas(
          resultado.data ?? []
        );
      } catch (
        errorDesconocido
      ) {
        setError(
          errorDesconocido instanceof Error
            ? errorDesconocido.message
            : "Error cargando notas de venta."
        );
      } finally {
        setCargando(false);
      }
    }, []);

  useEffect(() => {
    cargarNotas();
  }, [
    cargarNotas,
  ]);

  const notasFiltradas =
    useMemo(() => {
      const texto =
        busqueda
          .trim()
          .toLowerCase();

      if (!texto) {
        return notas;
      }

      return notas.filter(
        (nota) =>
          nota.numero
            .toLowerCase()
            .includes(texto) ||
          nota.atencion.codigo
            .toLowerCase()
            .includes(texto) ||
          nota.atencion.mesa.nombre
            .toLowerCase()
            .includes(texto) ||
          (
            nota.clienteNombre ??
            ""
          )
            .toLowerCase()
            .includes(texto) ||
          (
            nota.clienteDocumento ??
            ""
          )
            .toLowerCase()
            .includes(texto)
      );
    }, [
      notas,
      busqueda,
    ]);

  const totalEmitido =
    useMemo(
      () =>
        notas.reduce(
          (total, nota) =>
            total +
            Number(
              nota.total ?? 0
            ),
          0
        ),
      [
        notas,
      ]
    );

  async function abrirNota(
    id: string
  ) {
    try {
      setCargandoDetalle(
        true
      );

      setError("");

      const respuesta =
        await fetch(
          `/api/comprobantes?id=${encodeURIComponent(
            id
          )}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

      const resultado =
        (await respuesta.json()) as ApiResponse<NotaVentaDetalle>;

      if (
        !respuesta.ok ||
        !resultado.success ||
        !resultado.data
      ) {
        throw new Error(
          resultado.message ||
            "No se pudo abrir la nota de venta."
        );
      }

      setDetalle(
        resultado.data
      );
    } catch (
      errorDesconocido
    ) {
      setError(
        errorDesconocido instanceof Error
          ? errorDesconocido.message
          : "Error abriendo la nota de venta."
      );
    } finally {
      setCargandoDetalle(
        false
      );
    }
  }

  async function imprimirNota(
    nota: NotaVentaDetalle
  ) {
    try {
      await imprimirComprobante(nota.id);
    } catch {
      // Manejado por usePrinter
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 max-w-7xl mx-auto pb-16">
      <div className="space-y-5">
        <PosPageHeader
          title="Comprobantes y Ventas"
          subtitle="Consulta, revisa y reimprime Boletas, Facturas y Notas de Venta emitidas desde Caja SmartFast."
          icon={<ReceiptText size={24} />}
          backHref="/dashboard"
          backLabel="Volver al panel"
          onRefresh={cargarNotas}
          refreshing={cargando}
        />

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 font-bold text-xs text-rose-800">
            {error}
          </div>
        )}

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs">
            <p className="text-[11px] sm:text-xs font-bold text-slate-500">
              Comprobantes emitidos
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-black text-[#0F2744]">
              {notas.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs">
            <p className="text-[11px] sm:text-xs font-bold text-slate-500">
              Total facturado
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-black text-emerald-700">
              {dinero(totalEmitido)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs">
            <p className="text-[11px] sm:text-xs font-bold text-slate-500">
              Serie activa
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-black text-[#F97316]">
              NV01
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs md:p-6">
          <div className="relative">
            <Search
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={
                busqueda
              }
              onChange={(
                evento
              ) =>
                setBusqueda(
                  evento.target.value
                )
              }
              placeholder="Buscar por nota, atención, mesa, cliente o documento..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-3.5 pl-12 pr-4 text-sm text-[#0F2744] outline-none transition focus:border-[#0F2744] focus:bg-white"
            />
          </div>

          {cargando ? (
            <div className="flex min-h-80 items-center justify-center">
              <LoaderCircle
                size={42}
                className="animate-spin text-[#F97316]"
              />
            </div>
          ) : notasFiltradas.length ===
            0 ? (
            <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
              <ReceiptText
                size={50}
                className="mx-auto text-slate-300"
              />

              <h2 className="mt-4 text-xl font-black text-slate-800">
                No hay notas de venta
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Las notas aparecerán aquí después de generarlas desde Caja.
              </p>
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[1000px]">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs font-black uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-4">
                      Nota
                    </th>
                    <th className="px-4 py-4">
                      Mesa / Atención
                    </th>
                    <th className="px-4 py-4">
                      Cliente
                    </th>
                    <th className="px-4 py-4">
                      Fecha
                    </th>
                    <th className="px-4 py-4 text-right">
                      Total
                    </th>
                    <th className="px-4 py-4 text-right">
                      Acción
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {notasFiltradas.map(
                    (nota) => (
                      <tr
                        key={
                          nota.id
                        }
                        className="border-b border-slate-100 transition hover:bg-slate-50"
                      >
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-[#FFF7ED] border border-[#FED7AA] p-2.5 text-[#F97316]">
                              <ReceiptText
                                size={20}
                              />
                            </div>

                            <div>
                              <p className="font-black text-[#0F2744]">
                                {
                                  nota.numero
                                }
                              </p>

                              <p className="text-xs text-slate-500">
                                COMPROBANTE
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <p className="font-bold text-slate-900">
                            {
                              nota
                                .atencion
                                .mesa
                                .nombre
                            }
                          </p>

                          <p className="text-xs text-slate-500">
                            {
                              nota
                                .atencion
                                .codigo
                            }
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <p className="font-bold text-slate-800">
                            {nota.clienteNombre ??
                              "Cliente general"}
                          </p>

                          <p className="text-xs text-slate-500">
                            {nota.clienteDocumento ??
                              "Sin documento"}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <CalendarDays
                              size={16}
                            />

                            {fechaPeru(
                              nota.fechaEmision
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-4 text-right">
                          <p className="text-lg font-black text-emerald-700">
                            {dinero(
                              nota.total
                            )}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                abrirNota(
                                  nota.id
                                )
                              }
                              disabled={
                                cargandoDetalle
                              }
                              className="flex items-center gap-2 rounded-xl bg-[#0F2744] px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#17365D] disabled:opacity-50 cursor-pointer"
                            >
                              <Eye
                                size={17}
                              />
                              Ver
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {detalle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1A30]/75 p-4 backdrop-blur-sm">
          <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white border border-slate-200 shadow-2xl">
            <header className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-200 bg-[#0F2744] text-white p-5 md:p-6">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-[#FDBA74]">
                  SmartFast · Comprobante
                </p>

                <h2 className="mt-1 text-2xl font-black text-white">
                  {detalle.numero}
                </h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  setDetalle(null)
                }
                className="rounded-xl bg-white/10 p-3 text-slate-200 hover:bg-white/20 cursor-pointer"
              >
                <X
                  size={20}
                />
              </button>
            </header>

            <div className="p-5 md:p-7">
              <div className="text-center">
                <Store
                  size={34}
                  className="mx-auto text-[#F97316]"
                />

                <h3 className="mt-3 text-2xl font-black text-[#0F2744]">
                  {
                    detalle.sucursal
                      .empresa.nombre
                  }
                </h3>

                <p className="mt-1 text-sm font-bold text-slate-500">
                  COMPROBANTE DE VENTA
                </p>

                <p className="mt-2 text-xl font-black text-[#F97316]">
                  {detalle.numero}
                </p>
              </div>

              <div className="my-6 border-t border-dashed border-slate-300" />

              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Mesa
                  </p>

                  <p className="mt-1 font-black text-slate-950">
                    {
                      detalle.atencion
                        .mesa.nombre
                    }
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Atención
                  </p>

                  <p className="mt-1 font-black text-slate-950">
                    {
                      detalle.atencion
                        .codigo
                    }
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Cliente
                  </p>

                  <p className="mt-1 font-black text-slate-950">
                    {detalle.clienteNombre ??
                      "Cliente general"}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Documento
                  </p>

                  <p className="mt-1 font-black text-slate-950">
                    {detalle.clienteDocumento ??
                      "Sin documento"}
                  </p>
                </div>
              </div>

              <div className="my-6 border-t border-dashed border-slate-300" />

              <div className="space-y-3">
                {detalle.atencion.pedidos.flatMap(
                  (pedido) =>
                    pedido.detalles.map(
                      (item) => (
                        <div
                          key={
                            item.id
                          }
                          className="flex items-start justify-between gap-4 text-sm"
                        >
                          <div>
                            <p className="font-black text-slate-900">
                              {Number(
                                item.cantidad
                              )}{" "}
                              ×{" "}
                              {
                                item
                                  .producto
                                  .nombre
                              }
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {
                                item
                                  .producto
                                  .codigo
                              }
                            </p>
                          </div>

                          <p className="font-black text-slate-950">
                            {dinero(
                              item.subtotal
                            )}
                          </p>
                        </div>
                      )
                    )
                )}
              </div>

              <div className="my-6 border-t border-dashed border-slate-300" />

              <div className="flex items-center justify-between text-2xl font-black">
                <span>
                  TOTAL
                </span>

                <span className="text-emerald-700">
                  {dinero(
                    detalle.total
                  )}
                </span>
              </div>

              <div className="mt-6 rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center gap-3">
                  <CircleDollarSign
                    size={22}
                    className="text-emerald-600"
                  />

                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">
                      Método de pago
                    </p>

                    <p className="font-black text-slate-950">
                      {detalle.atencion.pagos.at(
                        -1
                      )?.metodo ?? "--"}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={imprimiendo}
                onClick={() =>
                  imprimirNota(
                    detalle
                  )
                }
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] px-5 py-4 font-black text-white shadow-md shadow-[#F97316]/25 transition hover:bg-[#EA580C] disabled:opacity-60 cursor-pointer"
              >
                {imprimiendo ? (
                  <>
                    <LoaderCircle size={20} className="animate-spin" />
                    Imprimiendo...
                  </>
                ) : (
                  <>
                    <Printer size={20} />
                    Imprimir Comprobante
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {cargandoDetalle &&
        !detalle && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/30">
            <LoaderCircle
              size={46}
              className="animate-spin text-white"
            />
          </div>
        )}

      <ThermalReceiptModal
        isOpen={modalAbierto}
        onClose={cerrarModal}
        ticketHtml={ultimoResultado?.ticketHtml || ""}
        titulo={ultimoResultado?.titulo || "Comprobante de Venta"}
        paperWidth={ultimoResultado?.paperWidth || "80mm"}
        networkPrinted={ultimoResultado?.networkPrinted}
        networkError={ultimoResultado?.error}
      />
    </div>
  );
}