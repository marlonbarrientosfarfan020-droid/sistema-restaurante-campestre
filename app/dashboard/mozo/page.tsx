"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock3,
  LoaderCircle,
  ReceiptText,
  RefreshCcw,
  Search,
  Users,
  UtensilsCrossed,
  WalletCards,
  ArrowRight,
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
  const router = useRouter();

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

      const res = await fetch("/api/mesas", { cache: "no-store" });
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs">
        <div>
          <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#B8643B]">
            Operación de Salón
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-[#26211E] tracking-tight">
            Modo Mozo • Mesas
          </h1>
          <p className="text-xs sm:text-sm font-medium text-[#6B5E55]">
            Toca una mesa para abrir comanda, agregar platos o pedir cuenta
          </p>
        </div>

        <button
          type="button"
          onClick={() => cargarMesas(false)}
          disabled={actualizando || cargando}
          className="flex h-10 items-center justify-center gap-2 self-start sm:self-auto rounded-xl border border-[#DEC8A5] bg-[#F4E7CF] px-4 text-xs font-black text-[#35251F] hover:bg-[#DEC8A5] active:scale-95 transition cursor-pointer disabled:opacity-50 shadow-2xs"
        >
          <RefreshCcw
            size={15}
            className={actualizando ? "animate-spin text-[#B8643B]" : ""}
          />
          <span>Actualizar</span>
        </button>
      </div>

      {/* 2. Filtros de Estado Táctiles */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {[
          { id: "TODAS", label: "Todas", total: mesas.length, badge: "text-[#5D4037]" },
          { id: "LIBRES", label: "Libres", total: mesasLibres, badge: "text-emerald-800" },
          { id: "OCUPADAS", label: "Ocupadas", total: mesasOcupadas, badge: "text-[#B8643B]" },
          { id: "CUENTAS", label: "Cuentas", total: mesasConCuenta, badge: "text-sky-800" },
        ].map((f) => {
          const activo = filtro === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltro(f.id as any)}
              className={`flex flex-col items-center justify-center rounded-2xl border p-2.5 sm:p-3 transition-all active:scale-95 cursor-pointer ${
                activo
                  ? "border-[#B8643B] bg-[#FFF8E7] text-[#26211E] shadow-2xs ring-1 ring-[#B8643B]"
                  : "border-[#E8DAC2] bg-[#FFFDF9] text-[#746961] hover:bg-[#F4E7CF]"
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
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#746961] pointer-events-none"
          />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por número de mesa o nombre..."
            className="w-full rounded-xl border border-[#E8DAC2] bg-[#FFFDF9] py-2.5 pl-10 pr-4 text-xs sm:text-sm font-bold text-[#26211E] shadow-2xs outline-none placeholder:text-[#94867D] focus:border-[#B8643B] focus:ring-2 focus:ring-[#B8643B]/20 transition"
          />
        </div>

        {zonas.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setZonaFiltro("TODAS")}
              className={`px-3 py-2 rounded-xl text-xs font-black shrink-0 transition ${
                zonaFiltro === "TODAS"
                  ? "bg-[#35251F] text-[#FFF8E7]"
                  : "bg-[#FFFDF9] border border-[#E8DAC2] text-[#5D4037] hover:bg-[#F4E7CF]"
              }`}
            >
              Todas las zonas
            </button>
            {zonas.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZonaFiltro(z)}
                className={`px-3 py-2 rounded-xl text-xs font-black shrink-0 transition ${
                  zonaFiltro === z
                    ? "bg-[#35251F] text-[#FFF8E7]"
                    : "bg-[#FFFDF9] border border-[#E8DAC2] text-[#5D4037] hover:bg-[#F4E7CF]"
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
          <LoaderCircle size={36} className="mx-auto animate-spin text-[#B8643B]" />
          <p className="mt-3 text-xs font-bold text-[#746961]">Cargando estado de mesas...</p>
        </div>
      ) : mesasFiltradas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DEC8A5] bg-[#FFFDF9] p-12 text-center">
          <UtensilsCrossed size={36} className="mx-auto text-[#DEC8A5]" />
          <p className="mt-3 text-sm font-black text-[#26211E]">No se encontraron mesas</p>
          <p className="text-xs text-[#746961] mt-1">Prueba con otro filtro o término de búsqueda</p>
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
                    ? "border-sky-400 bg-sky-50/70 hover:border-sky-500"
                    : !estaLibre
                    ? "border-[#B8643B] bg-[#FFF8E7]/90 hover:shadow-xs"
                    : "border-[#E8DAC2] bg-[#FFFDF9] hover:border-[#B8643B]"
                }`}
              >
                {/* Header de la tarjeta */}
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-black uppercase text-[#746961] truncate">
                    {mesa.zona?.nombre || "Salón"}
                  </span>

                  {pideCuenta ? (
                    <span className="rounded-md bg-sky-600 px-1.5 py-0.5 text-[9px] font-black uppercase text-white tracking-wider">
                      Cuenta
                    </span>
                  ) : !estaLibre ? (
                    <span className="rounded-md bg-[#B8643B] px-1.5 py-0.5 text-[9px] font-black uppercase text-white tracking-wider">
                      Ocupada
                    </span>
                  ) : (
                    <span className="rounded-md bg-emerald-700 px-1.5 py-0.5 text-[9px] font-black uppercase text-white tracking-wider">
                      Libre
                    </span>
                  )}
                </div>

                {/* Número y Nombre de Mesa */}
                <div className="my-3 text-center">
                  <h3 className="text-xl sm:text-2xl font-black text-[#26211E] tracking-tight leading-none">
                    Mesa {mesa.numero}
                  </h3>
                  {mesa.nombre && mesa.nombre !== `Mesa ${mesa.numero}` && (
                    <p className="text-[11px] font-bold text-[#746961] truncate mt-1">
                      {mesa.nombre}
                    </p>
                  )}
                </div>

                {/* Pie: Consumo o Capacidad */}
                <div className="pt-2 border-t border-[#E8DAC2]/80 flex items-center justify-between text-xs">
                  {!estaLibre ? (
                    <>
                      <span className="text-[10px] font-bold text-[#746961]">Consumo:</span>
                      <span className="font-black text-[#B8643B]">
                        {formatearMoneda(totalConsumo)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[10px] font-bold text-[#746961]">Capacidad:</span>
                      <span className="font-bold text-[#26211E]">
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