"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChefHat,
  CircleDollarSign,
  Clock,
  FolderTree,
  LoaderCircle,
  AlertTriangle,
  ReceiptText,
  RefreshCcw,
  ShoppingBag,
  ShoppingBasket,
  TrendingUp,
  Trophy,
  Users,
  UtensilsCrossed,
  WalletCards,
  ArrowRight,
  Sparkles,
  MapPin,
  Flame,
  CheckCircle2,
  CalendarDays,
  FileSpreadsheet,
  QrCode,
  Tag,
  ExternalLink,
} from "lucide-react";
import { useMesas } from "@/hooks/useMesas";
import { formatearMoneda } from "@/lib/formatters";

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
  const [errorMetricas, setErrorMetricas] = useState("");

  const [productos, setProductos] = useState<ProductoInventario[]>([]);
  const [cargandoProductos, setCargandoProductos] = useState(true);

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
      setErrorMetricas("");
      const res = await fetch("/api/dashboard/metricas", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Error al cargar métricas");
      }
      setMetricas(data.data);
    } catch (err) {
      setErrorMetricas(err instanceof Error ? err.message : "Error al cargar métricas");
    } finally {
      setCargandoMetricas(false);
    }
  };

  const cargarProductos = async () => {
    try {
      setCargandoProductos(true);
      const res = await fetch("/api/productos", { cache: "no-store" });
      const data = await res.json();
      if (data.success && data.data) {
        setProductos(data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCargandoProductos(false);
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

  // Saludo dinámico según la hora del día
  const saludo = useMemo(() => {
    const hora = new Date().getHours();
    if (hora < 12) return "Buenos días";
    if (hora < 19) return "Buenas tardes";
    return "Buenas noches";
  }, []);

  // Alertas de inventario crítico
  const productosBajoStock = useMemo(() => {
    return productos.filter(
      (p) =>
        p.activo &&
        p.controlaStock &&
        Number(p.stockActual) <= Number(p.stockMinimo)
    );
  }, [productos]);

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 max-w-7xl mx-auto pb-16">
      {/* ============================================================
          1. HEADER PRINCIPAL CON IDENTIDAD Y PERFIL
          ============================================================ */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border border-[#E2DDD5] bg-[#FFFFFF] p-4 sm:p-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5] p-1.5 flex items-center justify-center">
            <img
              src="/img/logo-chinka.png"
              alt="Chinka Chinka"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.2em] text-[#B8532F]">
                {sucursal?.nombre ?? "Restaurante Campestre"}
              </p>
            </div>
            <h1 className="font-serif text-xl sm:text-2xl font-black text-[#1E382B] tracking-tight">
              {saludo}
              {usuarioActivo?.nombres ? `, ${usuarioActivo.nombres.split(" ")[0]}` : ""}
            </h1>
            <p className="text-xs font-medium text-[#665E55]">
              Gestión gastronómica y atención en salón en tiempo real
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-center">
          {usuarioActivo?.rol && (
            <span className="rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] px-3 py-1.5 text-xs font-black uppercase text-[#1E382B] shadow-2xs">
              {usuarioActivo.rol}
            </span>
          )}

          <button
            type="button"
            onClick={handleRefresh}
            disabled={cargandoMetricas || cargandoMesas}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E2DDD5] bg-[#FAF8F5] px-3.5 text-xs font-bold text-[#1E382B] hover:bg-[#EBF3EE] hover:border-[#1E382B] active:scale-95 transition cursor-pointer disabled:opacity-50"
            title="Actualizar datos"
          >
            <RefreshCcw
              size={15}
              className={cargandoMetricas || cargandoMesas ? "animate-spin text-[#B8532F]" : ""}
            />
            <span className="hidden sm:inline">Actualizar</span>
          </button>
        </div>
      </div>

      {/* ============================================================
          2. HERO CAMPESTRE PANORÁMICO
          ============================================================ */}
      <div className="relative overflow-hidden rounded-3xl border border-[#E2DDD5] bg-[#1E382B] text-white shadow-lg">
        {/* Imagen de fondo con gradiente natural */}
        <div className="absolute inset-0 z-0">
          <img
            src="/img/hero-campestre.jpg"
            alt="Restaurante Campestre"
            className="w-full h-full object-cover object-center opacity-30 mix-blend-luminosity scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1E382B] via-[#1E382B]/90 to-[#2B1D16]/80" />
        </div>

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D69E2E]/20 border border-[#D69E2E]/40 px-3.5 py-1 text-[11px] font-black uppercase tracking-widest text-[#D69E2E]">
              <Sparkles size={13} />
              <span>Experiencia Gastronómica Peruana</span>
            </span>

            <h2 className="font-serif text-2xl sm:text-4xl font-black tracking-tight text-[#FFF9ED] leading-tight">
              ¿Qué deseas disfrutar hoy?
            </h2>

            <p className="text-xs sm:text-sm text-[#E2DDD5] leading-relaxed">
              Descubre nuestros sabores a la leña, pescados, carnes campestres y vive la auténtica experiencia Chinka Chinka.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/carta"
              target="_blank"
              className="flex items-center gap-2 rounded-2xl bg-[#D69E2E] hover:bg-[#B7821E] text-[#1C1917] px-5 py-3.5 text-xs sm:text-sm font-black tracking-wide shadow-md active:scale-95 transition"
            >
              <UtensilsCrossed size={16} />
              <span>Ver Carta Digital</span>
              <ExternalLink size={14} className="opacity-70" />
            </Link>

            <Link
              href="/dashboard/mozo"
              className="flex items-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white px-5 py-3.5 text-xs sm:text-sm font-bold active:scale-95 transition backdrop-blur-sm"
            >
              <Users size={16} />
              <span>Atención en Salón</span>
            </Link>
          </div>
        </div>

        {/* Detalle textil andino sutil */}
        <div className="peruvian-pattern-line" />
      </div>

      {/* ============================================================
          3. CUATRO MÉTRICAS OPERATIVAS CLAVE
          ============================================================ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        {/* Métrica 1: Mesas Ocupadas */}
        <div className="pos-touch-card rounded-2xl border border-[#E2DDD5] bg-[#FFFFFF] p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-[#665E55]">
              Mesas Ocupadas
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EBF3EE] text-[#1E382B]">
              <UtensilsCrossed size={16} />
            </div>
          </div>
          <p className="mt-3 font-serif text-2xl sm:text-3xl font-black text-[#1C1917] leading-none">
            {cargandoMesas ? "..." : mesasOcupadas}
            <span className="text-xs sm:text-sm font-sans font-normal text-[#665E55] ml-1.5">
              de {mesas.length}
            </span>
          </p>
          <div className="mt-3 flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#B8532F]" />
            <span className="text-[11px] font-bold text-[#665E55] truncate">
              {mesas.length - mesasOcupadas} libres
            </span>
          </div>
        </div>

        {/* Métrica 2: Atenciones Activas */}
        <div className="pos-touch-card rounded-2xl border border-[#E2DDD5] bg-[#FFFFFF] p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-[#665E55]">
              Atenciones Activas
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEF8E7] text-[#D69E2E]">
              <Users size={16} />
            </div>
          </div>
          <p className="mt-3 font-serif text-2xl sm:text-3xl font-black text-[#1C1917] leading-none">
            {cargandoMesas ? "..." : totalAtencionesAbiertas}
          </p>
          <div className="mt-3 flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-600" />
            <span className="text-[11px] font-bold text-emerald-800 truncate">
              Comensales en salón
            </span>
          </div>
        </div>

        {/* Métrica 3: Pedidos del Día */}
        <div className="pos-touch-card rounded-2xl border border-[#E2DDD5] bg-[#FFFFFF] p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-[#665E55]">
              Pedidos del Día
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FAF8F5] text-[#2B1D16]">
              <ReceiptText size={16} />
            </div>
          </div>
          <p className="mt-3 font-serif text-2xl sm:text-3xl font-black text-[#1C1917] leading-none">
            {cargandoMetricas ? "..." : metricas?.pedidosHoy ?? 0}
          </p>
          <div className="mt-3 flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#1E382B]" />
            <span className="text-[11px] font-bold text-[#665E55] truncate">
              {metricas?.atencionesPagadas ?? 0} cuentas liquidadas
            </span>
          </div>
        </div>

        {/* Métrica 4: Ventas Hoy */}
        <div className="pos-touch-card rounded-2xl border border-[#E2DDD5] bg-[#FFFFFF] p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-[#665E55]">
              Ventas de Hoy
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FDF2EE] text-[#B8532F]">
              <CircleDollarSign size={16} />
            </div>
          </div>
          <p className="mt-3 font-serif text-xl sm:text-2xl font-black text-[#1C1917] leading-none truncate">
            {cargandoMetricas ? "..." : formatearMoneda(metricas?.ventasHoy ?? 0)}
          </p>
          <div className="mt-3 flex items-center gap-1.5">
            <TrendingUp size={13} className="text-emerald-700 shrink-0" />
            <span className="text-[11px] font-bold text-emerald-800 truncate">
              Promedio: {formatearMoneda(metricas?.ticketPromedio ?? 0)}
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================
          4. ACCESOS RÁPIDOS TÁCTILES (GRID 10 MÓDULOS)
          ============================================================ */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-[#2B1D16]">
            Accesos Rápidos al Sistema
          </h2>
          <span className="text-[11px] font-bold text-[#665E55]">
            Módulos operativos y de gestión
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
          {[
            {
              href: "/carta",
              label: "Carta Digital",
              sub: "Menú público gourmet",
              icon: UtensilsCrossed,
              accent: "bg-[#1E382B] text-white",
              isExternal: true,
            },
            {
              href: "/dashboard/mozo",
              label: "Modo Mozo",
              sub: "Toma ágil de comandas",
              icon: Users,
              accent: "bg-[#B8532F] text-white",
            },
            {
              href: "/dashboard/mesas",
              label: "Mesas y Salón",
              sub: "Mapa y ocupación",
              icon: LayoutGridIcon,
              accent: "bg-[#EBF3EE] text-[#1E382B]",
            },
            {
              href: "/dashboard/pedidos",
              label: "Pedidos",
              sub: "Seguimiento en vivo",
              icon: ReceiptText,
              accent: "bg-[#FEF8E7] text-[#D69E2E]",
            },
            {
              href: "/dashboard/cocina",
              label: "Cocina",
              sub: "Comandas y notas",
              icon: ChefHat,
              accent: "bg-[#FDF2EE] text-[#B8532F]",
            },
            {
              href: "/dashboard/caja",
              label: "Caja y Cobros",
              sub: "Liquidación y arqueo",
              icon: CircleDollarSign,
              accent: "bg-[#1E382B] text-white",
            },
            {
              href: "/dashboard/productos",
              label: "Productos",
              sub: "Catálogo y precios",
              icon: ShoppingBasket,
              accent: "bg-[#FAF8F5] text-[#2B1D16]",
            },
            {
              href: "/dashboard/categorias",
              label: "Categorías",
              sub: "Familias del menú",
              icon: FolderTree,
              accent: "bg-[#FAF8F5] text-[#2B1D16]",
            },
            {
              href: "/dashboard/comprobantes",
              label: "Comprobantes",
              sub: "Boletas y facturas",
              icon: FileSpreadsheet,
              accent: "bg-[#FAF8F5] text-[#2B1D16]",
            },
            {
              href: "/carta#ubicacion",
              label: "Ubicación",
              sub: "Horarios y contacto",
              icon: MapPin,
              accent: "bg-[#FEF8E7] text-[#D69E2E]",
              isExternal: true,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                target={item.isExternal ? "_blank" : undefined}
                className="pos-touch-card group flex flex-col justify-between rounded-2xl border border-[#E2DDD5] bg-[#FFFFFF] p-4 hover:border-[#1E382B] transition-all duration-150"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl font-bold shadow-xs ${item.accent}`}
                  >
                    <Icon size={20} />
                  </div>
                  <ArrowRight
                    size={14}
                    className="text-[#E2DDD5] group-hover:text-[#1E382B] group-hover:translate-x-0.5 transition-all"
                  />
                </div>
                <div className="mt-3.5">
                  <p className="font-bold text-sm text-[#1C1917] leading-snug group-hover:text-[#1E382B] transition-colors">
                    {item.label}
                  </p>
                  <p className="text-[11px] font-medium text-[#665E55] mt-0.5 line-clamp-1">
                    {item.sub}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ============================================================
          5. SECCIONES DETALLADAS: PLATOS TOP + MÉTODOS DE PAGO
          ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
        {/* Platos Más Solicitados de Hoy */}
        <div className="rounded-3xl border border-[#E2DDD5] bg-[#FFFFFF] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2DDD5] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEF8E7] text-[#D69E2E]">
                <Trophy size={17} />
              </div>
              <div>
                <h3 className="font-serif text-base font-black text-[#1C1917]">
                  Platos Más Solicitados de Hoy
                </h3>
                <p className="text-[11px] text-[#665E55]">
                  Especialidades preferidas en salón
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/productos"
              className="text-xs font-bold text-[#1E382B] hover:text-[#B8532F] transition flex items-center gap-1"
            >
              <span>Ver Menú</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {cargandoMetricas ? (
            <div className="py-10 text-center text-xs font-bold text-[#665E55]">
              <LoaderCircle size={26} className="mx-auto animate-spin text-[#1E382B]" />
              <p className="mt-2.5">Cargando platos...</p>
            </div>
          ) : !metricas?.topProductos || metricas.topProductos.length === 0 ? (
            <div className="py-10 text-center text-xs font-bold text-[#665E55]">
              No hay pedidos registrados el día de hoy
            </div>
          ) : (
            <div className="space-y-2.5">
              {metricas.topProductos.slice(0, 5).map((prod, index) => (
                <div
                  key={prod.productoId}
                  className="flex items-center justify-between rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5]/60 px-3.5 py-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1E382B] text-[10px] font-black text-white">
                      {index + 1}
                    </span>
                    <span className="font-bold text-[#1C1917] truncate">
                      {prod.nombre}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="rounded-lg bg-[#FFFFFF] border border-[#E2DDD5] px-2.5 py-1 text-[11px] font-bold text-[#1E382B]">
                      {prod.cantidad} pedidos
                    </span>
                    <span className="font-serif font-black text-sm text-[#B8532F]">
                      {formatearMoneda(prod.total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Métodos de Pago Recaudados */}
        <div className="rounded-3xl border border-[#E2DDD5] bg-[#FFFFFF] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2DDD5] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EBF3EE] text-[#1E382B]">
                <WalletCards size={17} />
              </div>
              <div>
                <h3 className="font-serif text-base font-black text-[#1C1917]">
                  Cobros por Medio de Pago
                </h3>
                <p className="text-[11px] text-[#665E55]">
                  Distribución de recaudación en caja hoy
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/caja"
              className="text-xs font-bold text-[#1E382B] hover:text-[#B8532F] transition flex items-center gap-1"
            >
              <span>Ir a Caja</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {cargandoMetricas ? (
            <div className="py-10 text-center text-xs font-bold text-[#665E55]">
              <LoaderCircle size={26} className="mx-auto animate-spin text-[#1E382B]" />
              <p className="mt-2.5">Cargando métodos de pago...</p>
            </div>
          ) : !metricas?.metodosPago || metricas.metodosPago.length === 0 ? (
            <div className="py-10 text-center text-xs font-bold text-[#665E55]">
              No hay transacciones registradas hoy
            </div>
          ) : (
            <div className="space-y-2.5">
              {metricas.metodosPago.map((metodo) => (
                <div
                  key={metodo.metodo}
                  className="flex items-center justify-between rounded-2xl bg-[#FAF8F5] border border-[#E2DDD5]/60 px-3.5 py-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-black uppercase text-[#1C1917]">
                      {metodo.metodo}
                    </span>
                    <span className="text-[11px] font-medium text-[#665E55]">
                      ({metodo.operaciones} transacciones)
                    </span>
                  </div>
                  <span className="font-serif font-black text-sm text-[#1E382B]">
                    {formatearMoneda(metodo.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ============================================================
          6. ALERTA DE INVENTARIO Y STOCK BAJO
          ============================================================ */}
      {productosBajoStock.length > 0 && (
        <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-800" />
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-950">
                Alerta de Stock Crítico ({productosBajoStock.length} productos)
              </h3>
            </div>
            <Link
              href="/dashboard/productos"
              className="text-xs font-black text-amber-900 hover:underline"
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
                  <p className="font-bold text-[#1C1917] truncate">
                    {prod.nombre}
                  </p>
                  <p className="text-[10px] text-[#665E55]">
                    {prod.categoria.nombre}
                  </p>
                </div>
                <span className="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-lg shrink-0">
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

function LayoutGridIcon(props: { size?: number; className?: string }) {
  return (
    <svg
      width={props.size || 24}
      height={props.size || 24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={props.className}
    >
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </svg>
  );
}