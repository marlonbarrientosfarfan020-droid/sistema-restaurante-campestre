"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, LoaderCircle, Printer, QrCode, Sparkles } from "lucide-react";
import { toast } from "sonner";
import QRCode from "qrcode";
import { PosPageHeader } from "@/components/ui/PosPageHeader";
import { SmartEmptyState } from "@/components/ui/SmartUiPrimitives";

type Mesa = {
  id: string;
  numero: number;
  nombre: string;
  qrCode: string | null;
  zona: {
    id: string;
    nombre: string;
  };
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data?: T;
};

type MesaQR = Mesa & {
  qrImagen: string;
  url: string;
};

export default function MesasQRPage() {
  const [mesas, setMesas] = useState<MesaQR[]>([]);
  const [totalMesasActivas, setTotalMesasActivas] = useState(0);
  const [sucursalId, setSucursalId] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState("");

  const cargarMesas = useCallback(async () => {
    try {
      setCargando(true);
      setError("");

      const resSucursal = await fetch("/api/sucursales/principal", {
        method: "GET",
        cache: "no-store",
      });
      const sucursalData = (await resSucursal.json()) as ApiResponse<{ id: string }>;

      if (!resSucursal.ok || !sucursalData.success || !sucursalData.data?.id) {
        throw new Error(sucursalData.message || "No se pudo obtener la sucursal activa.");
      }

      const idSucursal = sucursalData.data.id;
      setSucursalId(idSucursal);

      const respuesta = await fetch(
        `/api/mesas?sucursalId=${encodeURIComponent(idSucursal)}`,
        { method: "GET", cache: "no-store" }
      );
      const resultado = (await respuesta.json()) as ApiResponse<Mesa[]>;

      if (!respuesta.ok || !resultado.success) {
        throw new Error(resultado.message || "No se pudieron cargar las mesas.");
      }

      const mesasApi = resultado.data ?? [];
      setTotalMesasActivas(mesasApi.length);

      const mesasConQr = await Promise.all(
        mesasApi
          .filter((mesa) => Boolean(mesa.qrCode))
          .map(async (mesa): Promise<MesaQR> => {
            const url = `${window.location.origin}/menu/${encodeURIComponent(mesa.qrCode!)}`;
            const qrImagen = await QRCode.toDataURL(url, {
              width: 500,
              margin: 2,
              color: {
                dark: "#0F2744",
                light: "#FFFFFF",
              },
              errorCorrectionLevel: "H",
            });
            return { ...mesa, qrImagen, url };
          })
      );

      setMesas(mesasConQr);
    } catch (errorDesconocido) {
      setError(
        errorDesconocido instanceof Error
          ? errorDesconocido.message
          : "Error cargando los códigos QR."
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarMesas();
  }, [cargarMesas]);

  async function generarQrsFaltantes() {
    if (!sucursalId || generando) return;
    try {
      setGenerando(true);
      const res = await fetch("/api/mesas/generar-qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sucursalId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Error al generar códigos QR.");
      }
      toast.success("Códigos QR generados", {
        description: json.message,
      });
      await cargarMesas();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error generando QR");
    } finally {
      setGenerando(false);
    }
  }

  function imprimirTodos() {
    window.print();
  }

  function imprimirMesa(mesa: MesaQR) {
    const ventana = window.open("", "_blank", "width=500,height=700");
    if (!ventana) return;

    ventana.document.write(`
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="UTF-8" />
          <title>SmartFast QR · ${mesa.nombre}</title>
          <style>
            * { box-sizing: border-box; }
            body {
              margin: 0;
              padding: 25px;
              font-family: Arial, Helvetica, sans-serif;
              background: white;
              color: #0f2744;
            }
            .tarjeta {
              width: 100%;
              max-width: 390px;
              margin: 0 auto;
              border: 3px solid #0f2744;
              border-radius: 24px;
              padding: 28px;
              text-align: center;
            }
            .marca {
              font-size: 11px;
              font-weight: 800;
              letter-spacing: 2px;
              text-transform: uppercase;
              color: #f97316;
            }
            h1 {
              margin: 6px 0 0;
              font-size: 30px;
              color: #0f2744;
            }
            .slogan {
              margin: 4px 0 20px;
              font-size: 13px;
              color: #64748b;
              font-weight: 700;
            }
            .qr {
              width: 260px;
              height: 260px;
              object-fit: contain;
            }
            .mesa {
              margin-top: 16px;
              font-size: 28px;
              font-weight: 900;
              color: #0f2744;
            }
            .zona {
              margin-top: 4px;
              font-size: 14px;
              font-weight: 700;
              color: #f97316;
            }
            .instruccion {
              margin-top: 18px;
              font-size: 15px;
              font-weight: 800;
            }
            .nota {
              margin-top: 8px;
              font-size: 12px;
              color: #475569;
            }
            @media print {
              @page { margin: 8mm; }
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="tarjeta">
            <div class="marca">AUTOSERVICIO INTELIGENTE</div>
            <h1>SmartFast</h1>
            <div class="slogan">Comida rápida e inteligente</div>
            <img src="${mesa.qrImagen}" class="qr" alt="QR ${mesa.nombre}" />
            <div class="mesa">${mesa.nombre}</div>
            <div class="zona">${mesa.zona.nombre}</div>
            <div class="instruccion">Escanea el QR para ver la carta y ordenar</div>
            <div class="nota">Tu mesa se identifica automáticamente sin esperas.</div>
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    ventana.document.close();
  }

  function descargarQR(mesa: MesaQR) {
    const enlace = document.createElement("a");
    enlace.href = mesa.qrImagen;
    enlace.download = `SMARTFAST-QR-${mesa.nombre.replaceAll(" ", "-").toUpperCase()}.png`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
  }

  if (cargando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F4F7FB]">
        <div className="text-center">
          <LoaderCircle size={46} className="mx-auto animate-spin text-[#F97316]" />
          <p className="mt-4 font-black text-[#0F2744]">Generando vista de códigos QR...</p>
        </div>
      </main>
    );
  }

  const faltanQrs = totalMesasActivas > mesas.length;

  return (
    <div className="min-h-screen bg-[#F4F7FB] p-3.5 sm:p-6 lg:p-8 space-y-5 max-w-7xl mx-auto pb-16">
      <div className="print:hidden space-y-5">
        <PosPageHeader
          tag="Autoservicio Inteligente SmartFast"
          title="Códigos QR de Mesas"
          subtitle="Imprime o descarga los rótulos QR para que los clientes ordenen desde su mesa al instante."
          icon={<QrCode size={22} />}
          backHref="/dashboard/mesas"
          backLabel="Volver a mesas"
          onRefresh={cargarMesas}
          refreshing={cargando}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {faltanQrs && (
                <button
                  type="button"
                  onClick={generarQrsFaltantes}
                  disabled={generando}
                  className="sf-btn-accent flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {generando ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <Sparkles size={15} />
                  )}
                  <span>
                    {generando
                      ? "Generando..."
                      : `Generar QR (${totalMesasActivas - mesas.length} pendientes)`}
                  </span>
                </button>
              )}

              {mesas.length > 0 && (
                <button
                  type="button"
                  onClick={imprimirTodos}
                  className="sf-btn-primary flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black cursor-pointer"
                >
                  <Printer size={15} />
                  <span>Imprimir todos</span>
                </button>
              )}
            </div>
          }
        />
      </div>

      {error && (
        <div className="print:hidden rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      {mesas.length > 0 ? (
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 print:grid-cols-2">
          {mesas.map((mesa) => (
            <article
              key={mesa.id}
              className="qr-tarjeta break-inside-avoid rounded-3xl border border-[#E2E8F0] bg-white p-5 text-center shadow-xs hover:border-[#F97316] transition print:rounded-none print:border-2 print:shadow-none"
            >
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#F97316]">
                Autoservicio QR
              </p>

              <h2 className="mt-1 text-2xl font-black text-[#0F2744]">
                Smart<span className="text-[#F97316]">Fast</span>
              </h2>

              <p className="mt-0.5 text-xs font-semibold text-[#64748B]">
                Comida rápida e inteligente
              </p>

              <div className="mx-auto mt-4 flex max-w-[240px] items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white p-3">
                <img
                  src={mesa.qrImagen}
                  alt={`QR ${mesa.nombre}`}
                  className="aspect-square w-full object-contain"
                />
              </div>

              <h3 className="mt-4 text-2xl font-black text-[#0F2744]">{mesa.nombre}</h3>
              <p className="mt-0.5 text-xs font-extrabold uppercase tracking-wider text-[#F97316]">
                {mesa.zona.nombre}
              </p>

              <p className="mt-3 text-xs font-bold text-[#334155]">
                Escanea para ver la carta y realizar tu pedido
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => descargarQR(mesa)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs font-black text-[#0F2744] hover:bg-[#EBF1F8] transition cursor-pointer"
                >
                  <Download size={15} />
                  <span>PNG</span>
                </button>

                <button
                  type="button"
                  onClick={() => imprimirMesa(mesa)}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0F2744] px-3 py-2.5 text-xs font-black text-white hover:bg-[#17365D] transition cursor-pointer"
                >
                  <Printer size={15} />
                  <span>Imprimir</span>
                </button>
              </div>

              <p className="mt-3 break-all font-mono text-[9px] text-[#94A3B8] print:hidden">
                {mesa.qrCode}
              </p>
            </article>
          ))}
        </section>
      ) : (
        !error && (
          <SmartEmptyState
            icon={<QrCode size={28} />}
            title="Aún no hay códigos QR generados"
            description={`Tienes ${totalMesasActivas} mesas activas listas para habilitar autoservicio QR.`}
            action={
              <button
                type="button"
                onClick={generarQrsFaltantes}
                disabled={generando || !sucursalId}
                className="sf-btn-accent inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-black cursor-pointer disabled:opacity-60"
              >
                {generando ? (
                  <LoaderCircle size={18} className="animate-spin" />
                ) : (
                  <QrCode size={18} />
                )}
                <span>Generar códigos QR ahora</span>
              </button>
            }
          />
        )
      )}

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }
          main {
            padding: 0 !important;
            background: white !important;
          }
          .qr-tarjeta {
            page-break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
}
