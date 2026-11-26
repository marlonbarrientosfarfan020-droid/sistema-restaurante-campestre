"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  ChefHat,
  CircleDollarSign,
  ExternalLink,
  FileSpreadsheet,
  FolderTree,
  LayoutGrid,
  LoaderCircle,
  QrCode,
  ReceiptText,
  RefreshCcw,
  Settings,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserCog,
  Users,
  UtensilsCrossed,
  WalletCards,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useMesas } from "@/hooks/useMesas";
import { formatearMoneda } from "@/lib/formatters";
import { SmartFastLogo } from "@/components/brand/SmartFastLogo";
import { SmartStatCard } from "@/components/ui/SmartUiPrimitives";
import { SmartFastQrPipeline } from "@/components/dashboard/SmartFastQrPipeline";
import { VentasPorHoraChart } from "@/components/dashboard/VentasPorHoraChart";

type SucursalPrincipal = {
  id: string;
  nombre: string;
  codigo: string;
  empresa: {
    nombre: string;
  };
};

type MetricasDashboard = {
  fecha: string;
  ventasHoy: number;
  ventasAyer: number;
  variacionVsAyer: number;
  pedidosHoy: number;
  atencionesPagadas: number;
  mesasAtendidas: number;
  ticketPromedio: number;
  ventasPorHora: Array<{
    hora: number;
    etiqueta: string;
    total: number;
  }>;
  metodosPago: Array<{
    metodo: string;
    total: number;
    operaciones: number;
  }>;
  topProductos: Array<{
    productoId: string;
    nombre: string;
    cantidad: number;
    total: number;
  }>;
};

type ProductoInventario = {
  id: string;
  nombre: string;
  controlaStock: boolean;
  stockActual: string;
  stockMinimo: string;
  disponible: boolean;
  activo: boolean;
  categoria: {
    id: string;
    codigo: string;
    nombre: string;
  };
};

export default function DashboardPage() {
  const [sucursal, setSucursal] = useState<SucursalPrincipal | null>(null);
  const [metricas, setMetricas] = useState<MetricasDashboard | null>(null);
  const [cargandoMetricas, setCargandoMetricas] = useState(true);
  const [generandoQr, setGenerandoQr] = useState(false);

  const [productos, setProductos] = useState<ProductoInventario[]>([]);

  const [usuarioActivo, setUsuarioActivo] = useState<{
    nombres: string;
    rol: string;
  } | null>(null);

  const {
    mesas,
    cargando: cargandoMesas,
    mesasOcupadas,
    totalAtencionesAbiertas,
    recargar: recargarMesas,
  } = useMesas({
    sucursalId: sucursal?.id ?? null,
  });

  const cargarSucursal = async () => {
    try {
      const res = await fetch("/api/sucursales/principal", { cache: "no-store" });
      const data = await res.json();
      if (data.success && data.data) {
        setSucursal(data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const cargarMetricas = async () => {
    try {
      setCargandoMetricas(true);
      const res = await fetch("/api/dashboard/metricas", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Error al cargar métricas");
      }
      setMetricas(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setCargandoMetricas(false);
    }
  };

  const cargarProductos = async () => {
    try {
      const res = await fetch("/api/productos", { cache: "no-store" });
      const data = await res.json();
      if (data.success && data.data) {
        setProductos(data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const cargarSesion = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      if (data.success && data.data) {
        setUsuarioActivo(data.data);
      }
    } catch {
      // Ignorar fallback
    }
  };

  useEffect(() => {
    cargarSucursal();
    cargarMetricas();
    cargarProductos();
    cargarSesion();

    const interval = setInterval(cargarMetricas, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    cargarMetricas();
    recargarMesas();
    cargarProductos();
  };

  const handleGenerarQrFaltantes = async () => {
    if (!sucursal?.id || generandoQr) return;
    try {
      setGenerandoQr(true);
      const res = await fetch("/api/mesas/generar-qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sucursalId: sucursal.id }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "No se pudieron generar los códigos QR.");
      }
      toast.success("Códigos QR SmartFast listos", {
        description: json.message,
      });
      await recargarMesas();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error generando QRs");
    } finally {
      setGenerandoQr(false);
    }
  };

  const saludo = useMemo(() => {
    const hora = new Date().getHours();
    if (hora < 12) return "Buenos días";
    if (hora < 19) return "Buenas tardes";
    return "Buenas noches";
  }, []);

  const productosBajoStock = useMemo(() => {
    return productos.filter(
      (p) =>
        p.activo &&
        p.controlaStock &&
        Number(p.stockActual) <= Number(p.stockMinimo)
    );
  }, [productos]);

  const productosDisponiblesCount = useMemo(
    () => productos.filter((p) => p.activo && p.disponible).length,
    [productos]
  );

  const mesasConQrCount = useMemo(
    () => mesas.filter((m) => Boolean(m.qrCode)).length,
    [mesas]
  );

  const ocupacionPorcentaje = useMemo(() => {
    if (mesas.length === 0) return 0;
    return Math.round((mesasOcupadas / mesas.length) * 100);
  }, [mesas.length, mesasOcupadas]);

  const totalCobrosHoy = useMemo(
    () => (metricas?.metodosPago ?? []).reduce((s, m) => s + m.total, 0),
    [metricas?.metodosPago]
  );

  const modulosAccesoRapido = [
    {
      href: "/dashboard/mozo",
      label: "Modo Mozo",
      sub: "Comandas rápidas en salón",
      icon: Users,
      accent: "bg-[#F97316] text-white",
    },
    {
      href: "/dashboard/mozo/pedidos",
      label: "Pedidos QR",
      sub: "Confirmar órdenes de mesa",
      icon: BellRing,
      accent: "bg-sky-600 text-white",
    },
    {
      href: "/dashboard/mesas",
      label: "Mesas y Zonas",
      sub: `${mesasOcupadas}/${mesas.length} ocupadas ahora`,
      icon: LayoutGrid,
      accent: "bg-[#0F2744] text-white",
    },
    {
      href: "/dashboard/cocina",
      label: "Cocina (KDS)",
      sub: "Monitor y comandas térmicas",
      icon: ChefHat,
      accent: "bg-amber-500 text-white",
    },
    {
      href: "/dashboard/entregas",
      label: "Entregas",
      sub: "Despacho ágil a mesas",
      icon: ShoppingBag,
      accent: "bg-violet-600 text-white",
    },
    {
      href: "/dashboard/caja",
      label: "Caja y Cobros",
      sub: "Liquidación 1-clic y arqueo",
      icon: CircleDollarSign,
      accent: "bg-emerald-600 text-white",
    },
    {
      href: "/dashboard/pedidos",
      label: "Centro Pedidos",
      sub: "Trazabilidad completa",
      icon: ReceiptText,
      accent: "bg-[#EBF1F8] text-[#0F2744]",
    },
    {
      href: "/dashboard/productos",
      label: "Productos & Stock",
      sub: `${productosDisponiblesCount} activos en carta`,
      icon: ShoppingBasket,
      accent: "bg-[#EBF1F8] text-[#0F2744]",
    },
    {
      href: "/dashboard/categorias",
      label: "Categorías",
      sub: "Familias de carta digital",
      icon: FolderTree,
      accent: "bg-[#EBF1F8] text-[#0F2744]",
    },
    {
      href: "/dashboard/comprobantes",
      label: "Comprobantes",
      sub: "Boletas, facturas y notas",
      icon: FileSpreadsheet,
      accent: "bg-[#EBF1F8] text-[#0F2744]",
    },
    {
      href: "/dashboard/mesas/qr",
      label: "Códigos QR",
      sub: "Imprimir rótulos de mesa",
      icon: QrCode,
      accent: "bg-[#FFF3EB] text-[#F97316]",
    },
    {
      href: "/dashboard/configuracion/usuarios",
      label: "Equipo y Roles",
      sub: "Accesos e impresoras",
      icon: UserCog,
      accent: "bg-[#FFF3EB] text-[#0F2744]",
    },
  ];

  const variacion = metricas?.variacionVsAyer ?? 0;

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto pb-16">
      {/* 1. HEADER EJECUTIVO SMARTFAST */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border border-[#E2E8F0] bg-white p-4 sm:p-6 shadow-xs">
        <div className="flex items-center gap-3.5 min-w-0">
          <SmartFastLogo size="md" tone="light" showWordmark={false} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Operación en Vivo
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#F97316] truncate">
                {sucursal?.nombre ?? "Sucursal Principal"}
              </span>
            </div>

            <h1 className="mt-1 text-xl sm:text-2xl font-black text-[#0F2744] tracking-tight truncate">
              {saludo}
              {usuarioActivo?.nombres ? `, ${usuarioActivo.nombres.split(" ")[0]}` : ""}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-[#64748B]">
              SmartFast · Comida rápida e inteligente — Control integral de salón, QR y ventas
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-end sm:self-center shrink-0">
          <Link
            href="/dashboard/configuracion"
            className="flex h-10 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-bold text-[#0F2744] hover:bg-[#EBF1F8] transition"
            title="Configuración e Impresoras"
          >
            <Settings size={15} />
            <span className="hidden md:inline">Ajustes</span>
          </Link>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={cargandoMetricas || cargandoMesas}
            className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0F2744] px-4 text-xs font-extrabold text-white hover:bg-[#17365D] active:scale-95 transition cursor-pointer disabled:opacity-50"
            title="Actualizar métricas"
          >
            <RefreshCcw
              size={14}
              className={cargandoMetricas || cargandoMesas ? "animate-spin text-[#F97316]" : ""}
            />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* 2. BANNER DE SOLUCIÓN SMARTFAST */}
      <div className="relative overflow-hidden rounded-3xl border border-[#17365D] bg-gradient-to-br from-[#0F2744] via-[#133258] to-[#0A1A30] text-white shadow-lg">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#F97316]/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 -bottom-24 h-64 w-64 rounded-full bg-sky-400/10 blur-3xl" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316]/20 border border-[#F97316]/40 px-3.5 py-1 text-[11px] font-black uppercase tracking-widest text-[#FDBA74]">
              <Zap size={13} className="text-[#F97316]" />
              <span>SmartFast · Comida Rápida e Inteligente</span>
            </span>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
              Atención sin fricción desde el QR hasta el cobro
            </h2>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
              Monitorea pedidos digitales de mesa, cocina en tiempo real y cobros instantáneos desde una sola consola unificada.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/dashboard/mozo"
              className="sf-btn-accent inline-flex items-center gap-2 rounded-2xl px-5 py-3.5 text-xs sm:text-sm font-black"
            >
              <Users size={16} />
              <span>Abrir Modo Mozo</span>
            </Link>

            <Link
              href="/carta"
              target="_blank"
              className="inline-flex items-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white px-5 py-3.5 text-xs sm:text-sm font-bold transition backdrop-blur-xs"
            >
              <UtensilsCrossed size={16} className="text-[#F97316]" />
              <span>Carta Digital</span>
              <ExternalLink size={14} className="opacity-70" />
            </Link>
          </div>
        </div>
        <div className="sf-brand-stripe" />
      </div>

      {/* 3. KPI PRINCIPALES (4 TARJETAS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        <SmartStatCard
          label="Ventas de Hoy"
          value={cargandoMetricas ? "..." : formatearMoneda(metricas?.ventasHoy ?? 0)}
          tone="orange"
          icon={<CircleDollarSign size={20} />}
          hint={`Ticket prom: ${formatearMoneda(metricas?.ticketPromedio ?? 0)}`}
          trend={
            !cargandoMetricas ? (
              <span
                className={`inline-flex items-center gap-0.5 font-extrabold ${
                  variacion >= 0 ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {variacion >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {variacion > 0 ? `+${variacion}%` : `${variacion}%`}
              </span>
            ) : null
          }
        />

        <SmartStatCard
          label="Pedidos del Día"
          value={cargandoMetricas ? "..." : metricas?.pedidosHoy ?? 0}
          tone="navy"
          icon={<ReceiptText size={20} />}
          hint={`${metricas?.atencionesPagadas ?? 0} cuentas liquidadas hoy`}
        />

        <SmartStatCard
          label="Atenciones Activas"
          value={cargandoMesas ? "..." : totalAtencionesAbiertas}
          tone="info"
          icon={<Users size={20} />}
          hint={`${metricas?.mesasAtendidas ?? 0} mesas atendidas hoy`}
        />

        <SmartStatCard
          label="Ocupación de Salón"
          value={
            cargandoMesas ? (
              "..."
            ) : (
              <span>
                {mesasOcupadas}
                <span className="text-sm font-bold text-[#64748B] ml-1.5">
                  / {mesas.length}
                </span>
              </span>
            )
          }
          tone="success"
          icon={<UtensilsCrossed size={20} />}
          hint={`${Math.max(0, mesas.length - mesasOcupadas)} mesas libres`}
          trend={
            <span className="font-black text-[#0F2744]">{ocupacionPorcentaje}%</span>
          }
        />
      </div>

      {/* 4. FLUJO INTELIGENTE QR SMARTFAST */}
      <SmartFastQrPipeline
        totalMesas={mesas.length}
        mesasConQr={mesasConQrCount}
        productosDisponibles={productosDisponiblesCount}
        pedidosHoy={metricas?.pedidosHoy ?? 0}
        sucursalId={sucursal?.id}
        generandoQr={generandoQr}
        onGenerarQrFaltantes={handleGenerarQrFaltantes}
      />

      {/* 5. ACCESOS RÁPIDOS A MÓDULOS */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black uppercase tracking-[0.15em] text-[#0F2744]">
              Módulos Operativos y de Gestión
            </h2>
          </div>
          <span className="text-xs font-bold text-[#64748B]">
            Acceso directo 1-clic
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {modulosAccesoRapido.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="pos-touch-card group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-3.5 hover:border-[#F97316]"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-2xs ${item.accent}`}
                  >
                    <Icon size={18} />
                  </div>
                  <ArrowRight
                    size={14}
                    className="text-[#CBD5E1] group-hover:text-[#F97316] group-hover:translate-x-0.5 transition-all"
                  />
                </div>
                <div className="mt-3">
                  <p className="font-extrabold text-xs sm:text-sm text-[#0F2744] leading-snug group-hover:text-[#F97316] transition-colors">
                    {item.label}
                  </p>
                  <p className="text-[11px] font-medium text-[#64748B] mt-0.5 line-clamp-1">
                    {item.sub}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 6. ACTIVIDAD POR HORA */}
      <VentasPorHoraChart
        datos={metricas?.ventasPorHora ?? []}
        cargando={cargandoMetricas}
      />

      {/* 7. PLATOS TOP + MÉTODOS DE PAGO */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
        <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F97316]">
                <Trophy size={18} />
              </div>
              <div>
                <h3 className="text-base font-black text-[#0F2744]">
                  Platos Más Solicitados de Hoy
                </h3>
                <p className="text-[11px] font-medium text-[#64748B]">
                  Ranking de demanda en tiempo real
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/productos"
              className="text-xs font-extrabold text-[#0F2744] hover:text-[#F97316] transition flex items-center gap-1"
            >
              <span>Ver Productos</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {cargandoMetricas ? (
            <div className="py-10 text-center text-xs font-bold text-[#64748B]">
              <LoaderCircle size={26} className="mx-auto animate-spin text-[#0F2744]" />
              <p className="mt-2.5">Cargando ranking...</p>
            </div>
          ) : !metricas?.topProductos || metricas.topProductos.length === 0 ? (
            <div className="py-10 text-center rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-[#64748B]">
              No hay pedidos registrados el día de hoy
            </div>
          ) : (
            <div className="space-y-2.5">
              {metricas.topProductos.slice(0, 5).map((prod, index) => (
                <div
                  key={prod.productoId}
                  className="flex items-center justify-between rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white ${
                        index === 0 ? "bg-[#F97316]" : "bg-[#0F2744]"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="font-extrabold text-[#0F172A] truncate">
                      {prod.nombre}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="rounded-lg bg-white border border-[#E2E8F0] px-2.5 py-1 text-[11px] font-bold text-[#0F2744]">
                      {prod.cantidad} uds
                    </span>
                    <span className="font-black text-sm text-[#F97316]">
                      {formatearMoneda(prod.total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF1F8] text-[#0F2744]">
                <WalletCards size={18} />
              </div>
              <div>
                <h3 className="text-base font-black text-[#0F2744]">
                  Cobros por Medio de Pago
                </h3>
                <p className="text-[11px] font-medium text-[#64748B]">
                  Distribución de recaudación en caja hoy
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/caja"
              className="text-xs font-extrabold text-[#0F2744] hover:text-[#F97316] transition flex items-center gap-1"
            >
              <span>Ir a Caja</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {cargandoMetricas ? (
            <div className="py-10 text-center text-xs font-bold text-[#64748B]">
              <LoaderCircle size={26} className="mx-auto animate-spin text-[#0F2744]" />
              <p className="mt-2.5">Cargando métodos de pago...</p>
            </div>
          ) : !metricas?.metodosPago || metricas.metodosPago.length === 0 ? (
            <div className="py-10 text-center rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-[#64748B]">
              No hay transacciones registradas hoy
            </div>
          ) : (
            <div className="space-y-3">
              {metricas.metodosPago.map((metodo) => {
                const pct =
                  totalCobrosHoy > 0
                    ? Math.round((metodo.total / totalCobrosHoy) * 100)
                    : 0;
                return (
                  <div
                    key={metodo.metodo}
                    className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-black uppercase text-[#0F2744]">
                          {metodo.metodo}
                        </span>
                        <span className="text-[11px] font-semibold text-[#64748B]">
                          ({metodo.operaciones} ops · {pct}%)
                        </span>
                      </div>
                      <span className="font-black text-sm text-[#0F2744]">
                        {formatearMoneda(metodo.total)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#F97316]"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 8. ALERTA DE INVENTARIO CRÍTICO */}
      {productosBajoStock.length > 0 && (
        <div className="rounded-3xl border border-amber-200 bg-amber-50/80 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-700" />
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-950">
                Alerta de Stock Crítico ({productosBajoStock.length} productos)
              </h3>
            </div>
            <Link
              href="/dashboard/productos"
              className="text-xs font-black text-[#0F2744] hover:text-[#F97316] transition"
            >
              Gestionar Stock →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {productosBajoStock.slice(0, 6).map((prod) => (
              <div
                key={prod.id}
                className="flex items-center justify-between rounded-2xl bg-white border border-amber-200 px-3.5 py-2.5 text-xs shadow-2xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#0F172A] truncate">{prod.nombre}</p>
                  <p className="text-[10px] text-[#64748B]">{prod.categoria.nombre}</p>
                </div>
                <span className="font-black text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg shrink-0">
                  Quedan {prod.stockActual}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
