"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  LoaderCircle,
  ReceiptText,
  RefreshCcw,
  Search,
  UtensilsCrossed,
} from "lucide-react";
import { formatearMoneda } from "@/lib/formatters";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data?: T;
};

type SesionActual = {
  sub: string;
  sucursalId: string;
  nombres: string;
  apellidos: string;
  correo: string;
  rol: string;
};

type AtencionActual = {
  id: string;
  codigo: string;
  estado: string;
  cantidadPersonas: number;
  metodoPagoPrevisto: string | null;
  subtotal: string | number;
  descuento: string | number;
  total: string | number;
  fechaApertura: string;
  cantidadPedidos?: number;
};

type Mesa = {
  id: string;
  numero: number;
  nombre: string;
  capacidad: number;
  qrCode: string | null;
  estado: string;
  activa: boolean;
  zona: {
    id: string;
    nombre: string;
  };
  atencionActual: AtencionActual | null;
};

export default function ModoMozoPage() {
  const sucursalIdRef = useRef<string | null>(null);

  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [error, setError] = useState("");

  const [filtro, setFiltro] = useState<"TODAS" | "LIBRES" | "OCUPADAS" | "CUENTAS">("TODAS");
  const [zonaFiltro, setZonaFiltro] = useState<string>("TODAS");
  const [busqueda, setBusqueda] = useState("");

  const cargarMesas = useCallback(async (silencioso = false) => {
    try {
      if (!silencioso) setCargando(true);
      else setActualizando(true);
      setError("");

      let sucursalId = sucursalIdRef.current;
      if (!sucursalId) {
        const resSuc = await fetch("/api/sucursales/principal", { cache: "no-store" });
        const jsonSuc = (await resSuc.json()) as ApiResponse<{ id: string }>;
        if (!resSuc.ok || !jsonSuc.success || !jsonSuc.data?.id) {
          throw new Error(jsonSuc.message || "No se pudo identificar la sucursal principal");
        }
        sucursalId = jsonSuc.data.id;
        sucursalIdRef.current = sucursalId;
      }

      const res = await fetch(
        `/api/mesas?sucursalId=${encodeURIComponent(sucursalId)}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as ApiResponse<Mesa[]>;

      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || "Error al cargar mesas");
      }

      setMesas(json.data.filter((m) => m.activa));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar mesas");
    } finally {
      setCargando(false);
      setActualizando(false);
    }
  }, []);

  useEffect(() => {
    cargarMesas();
    const interval = setInterval(() => cargarMesas(true), 12000);
    return () => clearInterval(interval);
  }, [cargarMesas]);

  // Zonas únicas
  const zonas = useMemo(() => {
    const setZ = new Set<string>();
    mesas.forEach((m) => {
      if (m.zona?.nombre) setZ.add(m.zona.nombre);
    });
    return Array.from(setZ);
  }, [mesas]);

  // Contadores
  const mesasLibres = useMemo(
    () => mesas.filter((m) => !m.atencionActual || m.estado === "LIBRE").length,
    [mesas]
  );
  const mesasOcupadas = useMemo(
    () =>
      mesas.filter(
        (m) =>
          m.atencionActual &&
          m.estado !== "LIBRE" &&
          m.atencionActual.estado !== "SOLICITO_CUENTA"
      ).length,
    [mesas]
  );
  const mesasConCuenta = useMemo(
    () =>
      mesas.filter(
        (m) =>
          m.atencionActual?.estado === "SOLICITO_CUENTA" ||
          m.estado === "SOLICITO_CUENTA"
      ).length,
    [mesas]
  );

  // Filtrado
  const mesasFiltradas = useMemo(() => {
    return mesas.filter((m) => {
      const estaLibre = !m.atencionActual || m.estado === "LIBRE";
      const pideCuenta =
        m.atencionActual?.estado === "SOLICITO_CUENTA" ||
        m.estado === "SOLICITO_CUENTA";
      const estaOcupada = !estaLibre && !pideCuenta;

      if (filtro === "LIBRES" && !estaLibre) return false;
      if (filtro === "OCUPADAS" && !estaOcupada) return false;
      if (filtro === "CUENTAS" && !pideCuenta) return false;

      if (zonaFiltro !== "TODAS" && m.zona?.nombre !== zonaFiltro) return false;

      if (busqueda.trim()) {
        const query = busqueda.trim().toLowerCase();
        const coincideNum = String(m.numero).includes(query);
        const coincideNombre = m.nombre.toLowerCase().includes(query);
        const coincideZona = m.zona?.nombre.toLowerCase().includes(query);
        if (!coincideNum && !coincideNombre && !coincideZona) return false;
      }

      return true;
    });
  }, [mesas, filtro, zonaFiltro, busqueda]);

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-5 max-w-7xl mx-auto pb-16">
      {/* 1. Header Compacto de Modo Mozo */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
        <div>
          <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#F97316]">
            SmartFast · Operación de Salón
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-[#0F2744] tracking-tight">
            Modo Mozo · Mesas
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-500">
            Toca una mesa para abrir comanda, agregar platos o pedir cuenta
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/dashboard/mozo/pedidos"
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-xs font-extrabold text-[#0F2744] hover:border-[#F97316] hover:text-[#F97316] active:scale-95 transition"
          >
            <ReceiptText size={15} />
            <span>Pedidos QR</span>
          </Link>

          <button
            type="button"
            onClick={() => cargarMesas(false)}
            disabled={actualizando || cargando}
            className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0F2744] px-4 text-xs font-extrabold text-white hover:bg-[#17365D] active:scale-95 transition cursor-pointer disabled:opacity-50 shadow-2xs"
          >
            <RefreshCcw
              size={15}
              className={actualizando ? "animate-spin text-[#F97316]" : ""}
            />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* 2. Filtros de Estado Táctiles */}
      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <AlertCircle size={16} className="text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {(
          [
            { id: "TODAS", label: "Todas", total: mesas.length, badge: "text-[#0F2744]" },
            { id: "LIBRES", label: "Libres", total: mesasLibres, badge: "text-emerald-700" },
            { id: "OCUPADAS", label: "Ocupadas", total: mesasOcupadas, badge: "text-[#F97316]" },
            { id: "CUENTAS", label: "Cuentas", total: mesasConCuenta, badge: "text-sky-700" },
          ] as const
        ).map((f) => {
          const activo = filtro === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltro(f.id)}
              className={`flex flex-col items-center justify-center rounded-2xl border p-2.5 sm:p-3 transition-all active:scale-95 cursor-pointer ${
                activo
                  ? "border-[#F97316] bg-[#FFF7ED] text-[#0F2744] shadow-2xs ring-1 ring-[#F97316]"
                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
              }`}
            >
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wide">
                {f.label}
              </span>
              <span className={`text-lg sm:text-2xl font-black mt-0.5 ${f.badge}`}>
                {f.total}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. Buscador y Filtro por Zona */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por número de mesa o nombre..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs sm:text-sm font-bold text-[#0F2744] shadow-2xs outline-none placeholder:text-slate-400 focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/10 transition"
          />
        </div>

        {zonas.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setZonaFiltro("TODAS")}
              className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 transition cursor-pointer ${
                zonaFiltro === "TODAS"
                  ? "bg-[#0F2744] text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:border-[#F97316]"
              }`}
            >
              Todas las zonas
            </button>
            {zonas.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZonaFiltro(z)}
                className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 transition cursor-pointer ${
                  zonaFiltro === z
                    ? "bg-[#0F2744] text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:border-[#F97316]"
                }`}
              >
                {z}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4. Grid de Mesas */}
      {cargando ? (
        <div className="py-20 text-center">
          <LoaderCircle size={36} className="mx-auto animate-spin text-[#F97316]" />
          <p className="mt-3 text-xs font-bold text-slate-500">Cargando estado de mesas...</p>
        </div>
      ) : mesasFiltradas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <UtensilsCrossed size={36} className="mx-auto text-slate-300" />
          <p className="mt-3 text-sm font-black text-[#0F2744]">No se encontraron mesas</p>
          <p className="text-xs text-slate-500 mt-1">Prueba con otro filtro o término de búsqueda</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
          {mesasFiltradas.map((mesa) => {
            const estaLibre = !mesa.atencionActual || mesa.estado === "LIBRE";
            const pideCuenta =
              mesa.atencionActual?.estado === "SOLICITO_CUENTA" ||
              mesa.estado === "SOLICITO_CUENTA";
            const totalConsumo = mesa.atencionActual ? Number(mesa.atencionActual.total || 0) : 0;

            return (
              <Link
                key={mesa.id}
                href={`/dashboard/mozo/mesa/${mesa.id}`}
                className={`group flex flex-col justify-between rounded-2xl border p-3.5 sm:p-4 transition-all duration-150 active:scale-[0.97] shadow-2xs select-none ${
                  pideCuenta
                    ? "border-sky-300 bg-sky-50/70 hover:border-sky-500"
                    : !estaLibre
                    ? "border-[#F97316]/60 bg-[#FFF7ED]/70 hover:border-[#F97316] hover:shadow-xs"
                    : "border-slate-200 bg-white hover:border-[#0F2744] hover:shadow-xs"
                }`}
              >
                {/* Header de la tarjeta */}
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-black uppercase text-slate-400 truncate">
                    {mesa.zona?.nombre || "Salón"}
                  </span>

                  {pideCuenta ? (
                    <span className="rounded-md bg-sky-600 px-1.5 py-0.5 text-[9px] font-black uppercase text-white tracking-wider">
                      Cuenta
                    </span>
                  ) : !estaLibre ? (
                    <span className="rounded-md bg-[#F97316] px-1.5 py-0.5 text-[9px] font-black uppercase text-white tracking-wider">
                      Ocupada
                    </span>
                  ) : (
                    <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[9px] font-black uppercase text-white tracking-wider">
                      Libre
                    </span>
                  )}
                </div>

                {/* Número y Nombre de Mesa */}
                <div className="my-3 text-center">
                  <h3 className="text-xl sm:text-2xl font-black text-[#0F2744] tracking-tight leading-none">
                    Mesa {mesa.numero}
                  </h3>
                  {mesa.nombre && mesa.nombre !== `Mesa ${mesa.numero}` && (
                    <p className="text-[11px] font-bold text-slate-500 truncate mt-1">
                      {mesa.nombre}
                    </p>
                  )}
                </div>

                {/* Pie: Consumo o Capacidad */}
                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs">
                  {!estaLibre ? (
                    <>
                      <span className="text-[10px] font-bold text-slate-500">Consumo:</span>
                      <span className="font-black text-[#C2410C]">
                        {formatearMoneda(totalConsumo)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[10px] font-bold text-slate-500">Capacidad:</span>
                      <span className="font-bold text-[#0F2744]">
                        {mesa.capacidad} pers.
                      </span>
                    </>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}