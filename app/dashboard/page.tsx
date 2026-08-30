"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChefHat,
  CircleDollarSign,
  Clock3,
  FolderTree,
  LoaderCircle,
  PackageCheck,
  PackageX,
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

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data?: T;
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

  useEffect(() => {
    cargarSucursal();
    cargarMetricas();
    cargarProductos();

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
    <div className="p-3.5 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 max-w-7xl mx-auto pb-12">
      {/* 1. Header Compacto del Panel */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#B8643B]">
              {sucursal ? sucursal.nombre : "Sucursal Principal"}
            </p>
          </div>
          <h1 className="mt-0.5 text-xl sm:text-2xl font-black text-[#26211E] tracking-tight">
            {saludo}
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#6B5E55]">
            Resumen operativo y estado del restaurante en tiempo real
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={cargandoMetricas || cargandoMesas}
          className="flex h-10 items-center justify-center gap-2 self-start sm:self-auto rounded-xl border border-[#DEC8A5] bg-[#F4E7CF] px-4 text-xs font-black text-[#35251F] hover:bg-[#DEC8A5] active:scale-95 transition cursor-pointer disabled:opacity-50 shadow-2xs"
          title="Actualizar métricas"
        >
          <RefreshCcw
            size={15}
            className={cargandoMetricas || cargandoMesas ? "animate-spin text-[#B8643B]" : ""}
          />
          <span>Actualizar</span>
        </button>
      </div>

      {/* 2. Cuatro Métricas Compactas (2 columnas en celular, 4 en desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Métrica 1: Mesas Ocupadas */}
        <div className="rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-3.5 sm:p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-[#6B5E55]">
              Mesas Ocupadas
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4E7CF] text-[#5D4037]">
              <UtensilsCrossed size={16} />
            </div>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-black text-[#26211E] leading-none">
            {cargandoMesas ? "..." : mesasOcupadas}
            <span className="text-xs sm:text-sm font-bold text-[#746961] ml-1.5 font-normal">
              de {mesas.length}
            </span>
          </p>
          <div className="mt-2.5 flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#B8643B]" />
            <span className="text-[11px] font-bold text-[#746961] truncate">
              {mesas.length - mesasOcupadas} libres
            </span>
          </div>
        </div>

        {/* Métrica 2: Atenciones Abiertas */}
        <div className="rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-3.5 sm:p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-[#6B5E55]">
              Atenciones Activas
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF8E7] border border-[#DEC8A5] text-[#B8643B]">
              <Users size={16} />
            </div>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-black text-[#26211E] leading-none">
            {cargandoMesas ? "..." : totalAtencionesAbiertas}
          </p>
          <div className="mt-2.5 flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-600" />
            <span className="text-[11px] font-bold text-emerald-800 truncate">
              En salón
            </span>
          </div>
        </div>

        {/* Métrica 3: Pedidos de Hoy */}
        <div className="rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-3.5 sm:p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-[#6B5E55]">
              Pedidos del Día
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4E7CF] text-[#5D4037]">
              <ReceiptText size={16} />
            </div>
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-black text-[#26211E] leading-none">
            {cargandoMetricas ? "..." : metricas?.pedidosHoy ?? 0}
          </p>
          <div className="mt-2.5 flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-sky-600" />
            <span className="text-[11px] font-bold text-[#746961] truncate">
              {metricas?.atencionesPagadas ?? 0} cerrados
            </span>
          </div>
        </div>

        {/* Métrica 4: Ventas Hoy */}
        <div className="rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-3.5 sm:p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-[#6B5E55]">
              Ventas Hoy
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDEEE7] text-[#B8643B]">
              <CircleDollarSign size={16} />
            </div>
          </div>
          <p className="mt-2 text-xl sm:text-2xl md:text-3xl font-black text-[#26211E] leading-none truncate">
            {cargandoMetricas ? "..." : formatearMoneda(metricas?.ventasHoy ?? 0)}
          </p>
          <div className="mt-2.5 flex items-center gap-1.5">
            <TrendingUp size={13} className="text-emerald-700 shrink-0" />
            <span className="text-[11px] font-bold text-emerald-800 truncate">
              Ticket: {formatearMoneda(metricas?.ticketPromedio ?? 0)}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Accesos Operativos Rápidos */}
      <div className="space-y-3">
        <h2 className="text-xs font-black uppercase tracking-[0.16em] text-[#6B5E55]">
          Operación Principal
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {[
            {
              href: "/dashboard/mozo",
              label: "Modo Mozo",
              sub: "Toma de comandas",
              icon: Users,
              accent: "bg-[#B8643B] text-white",
            },
            {
              href: "/dashboard/mesas",
              label: "Mesas",
              sub: "Plano y salón",
              icon: UtensilsCrossed,
              accent: "bg-[#F4E7CF] text-[#35251F]",
            },
            {
              href: "/dashboard/pedidos",
              label: "Pedidos",
              sub: "Seguimiento",
              icon: ReceiptText,
              accent: "bg-[#F4E7CF] text-[#35251F]",
            },
            {
              href: "/dashboard/cocina",
              label: "Cocina",
              sub: "Comandas",
              icon: ChefHat,
              accent: "bg-[#F4E7CF] text-[#35251F]",
            },
            {
              href: "/dashboard/entregas",
              label: "Entregas",
              sub: "Listos para mozo",
              icon: ShoppingBag,
              accent: "bg-[#F4E7CF] text-[#35251F]",
            },
            {
              href: "/dashboard/caja",
              label: "Caja",
              sub: "Cobros y cierres",
              icon: CircleDollarSign,
              accent: "bg-[#F4E7CF] text-[#35251F]",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col justify-between rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-3.5 sm:p-4 hover:border-[#B8643B] hover:shadow-xs transition-all duration-150 active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl font-bold shadow-2xs ${item.accent}`}
                  >
                    <Icon size={18} />
                  </div>
                  <ArrowRight
                    size={14}
                    className="text-[#DEC8A5] group-hover:text-[#B8643B] group-hover:translate-x-0.5 transition-all"
                  />
                </div>
                <div className="mt-3">
                  <p className="font-black text-sm text-[#26211E] leading-snug group-hover:text-[#B8643B] transition-colors">
                    {item.label}
                  </p>
                  <p className="text-[11px] font-medium text-[#746961] mt-0.5 line-clamp-1">
                    {item.sub}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* 4. Resumen Operativo: Platos Más Pedidos + Métodos de Pago */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Platos más pedidos */}
        <div className="rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#E8DAC2] pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFF8E7] border border-[#DEC8A5] text-[#B8643B]">
                <Trophy size={15} />
              </div>
              <h3 className="text-sm font-black text-[#26211E]">
                Platos Más Pedidos de Hoy
              </h3>
            </div>
            <Link
              href="/dashboard/productos"
              className="text-[11px] font-black text-[#B8643B] hover:underline"
            >
              Ver Carta →
            </Link>
          </div>

          {cargandoMetricas ? (
            <div className="py-8 text-center text-xs font-bold text-[#746961]">
              <LoaderCircle size={24} className="mx-auto animate-spin text-[#B8643B]" />
              <p className="mt-2">Cargando platos...</p>
            </div>
          ) : !metricas?.topProductos || metricas.topProductos.length === 0 ? (
            <div className="py-8 text-center text-xs font-bold text-[#746961]">
              No hay pedidos registrados el día de hoy
            </div>
          ) : (
            <div className="space-y-2">
              {metricas.topProductos.slice(0, 5).map((prod, index) => (
                <div
                  key={prod.productoId}
                  className="flex items-center justify-between rounded-xl bg-[#F8F4EA] px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#DEC8A5] text-[10px] font-black text-[#35251F]">
                      {index + 1}
                    </span>
                    <span className="font-bold text-[#26211E] truncate">
                      {prod.nombre}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="rounded-md bg-[#FFFDF9] border border-[#DEC8A5] px-2 py-0.5 text-[11px] font-black text-[#5D4037]">
                      {prod.cantidad} vendidos
                    </span>
                    <span className="font-black text-[#26211E]">
                      {formatearMoneda(prod.total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Métodos de Pago */}
        <div className="rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#E8DAC2] pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F4E7CF] text-[#35251F]">
                <WalletCards size={15} />
              </div>
              <h3 className="text-sm font-black text-[#26211E]">
                Cobros por Método de Pago
              </h3>
            </div>
            <Link
              href="/dashboard/caja"
              className="text-[11px] font-black text-[#B8643B] hover:underline"
            >
              Ir a Caja →
            </Link>
          </div>

          {cargandoMetricas ? (
            <div className="py-8 text-center text-xs font-bold text-[#746961]">
              <LoaderCircle size={24} className="mx-auto animate-spin text-[#B8643B]" />
              <p className="mt-2">Cargando métodos...</p>
            </div>
          ) : !metricas?.metodosPago || metricas.metodosPago.length === 0 ? (
            <div className="py-8 text-center text-xs font-bold text-[#746961]">
              Sin cobros registrados hoy
            </div>
          ) : (
            <div className="space-y-2">
              {metricas.metodosPago.map((m) => (
                <div
                  key={m.metodo}
                  className="flex items-center justify-between rounded-xl bg-[#F8F4EA] px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold uppercase text-[#26211E]">
                      {m.metodo}
                    </span>
                    <span className="text-[11px] text-[#746961]">
                      ({m.operaciones} {m.operaciones === 1 ? "cobro" : "cobros"})
                    </span>
                  </div>
                  <span className="font-black text-[#26211E]">
                    {formatearMoneda(m.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 5. Alerta de Stock Bajo (Si aplica) */}
      {productosBajoStock.length > 0 && (
        <div className="rounded-2xl border border-amber-300/80 bg-[#FEF3C7] p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-900">
              <PackageX size={18} className="text-amber-800 shrink-0" />
              <h3 className="text-xs sm:text-sm font-black">
                Atención: {productosBajoStock.length} productos con stock bajo o agotado
              </h3>
            </div>
            <Link
              href="/dashboard/productos"
              className="text-[11px] font-black text-amber-900 hover:underline shrink-0"
            >
              Gestionar Stock →
            </Link>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {productosBajoStock.slice(0, 6).map((p) => (
              <span
                key={p.id}
                className="rounded-lg bg-[#FFFDF9] border border-amber-300 px-2.5 py-1 text-[11px] font-bold text-amber-950"
              >
                {p.nombre}: {Number(p.stockActual)} rest.
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}