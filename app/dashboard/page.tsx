"use client";

import Link from "next/link";

import {
  BarChart3,
  Bell,
  Check,
  ChefHat,
  CircleDollarSign,
  Clock3,
  Copy,
  ExternalLink,
  FolderTree,
  Globe,
  LayoutDashboard,
  Menu,
  LoaderCircle,
  LogOut,
  PackageCheck,
  PackageMinus,
  PackageX,
  ReceiptText,
  Trophy,
  WalletCards,
  RefreshCcw,
  Settings,
  ShoppingBag,
  ShoppingBasket,
  Store,
  TrendingUp,
  UserCog,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";

import { toast } from "sonner";
import { PosBottomNav } from "@/components/ui/PosBottomNav";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useMesas,
} from "@/hooks/useMesas";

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

type SesionActual = {
  sub: string;
  sucursalId: string;
  nombres: string;
  apellidos: string;
  correo: string;
  rol:
    | "SUPERADMIN"
    | "ADMINISTRADOR"
    | "CAJERO"
    | "MOZO"
    | "COCINA"
    | "BARRA"
    | "GERENTE";
  exp: number;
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

function Tarjeta({
  titulo,
  valor,
  descripcion,
  icono,
}: {
  titulo: string;
  valor: string;
  descripcion: string;
  icono: React.ReactNode;
}) {
  return (
    <div className="rounded-[22px] border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-500">
            {titulo}
          </p>

          <p className="mt-1 text-2xl font-black text-slate-950 sm:mt-2 sm:text-3xl">
            {valor}
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
            {descripcion}
          </p>
        </div>

        <div className="rounded-xl bg-slate-950 p-2.5 text-white sm:rounded-2xl sm:p-3">
          {icono}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [
    sucursal,
    setSucursal,
  ] =
    useState<SucursalPrincipal | null>(
      null
    );

  const [
    cargandoSucursal,
    setCargandoSucursal,
  ] =
    useState(true);

  const [
    sesion,
    setSesion,
  ] =
    useState<SesionActual | null>(
      null
    );

  const [
    cargandoSesion,
    setCargandoSesion,
  ] =
    useState(true);

  const [
    cerrandoSesion,
    setCerrandoSesion,
  ] =
    useState(false);

  const [
    menuMovilAbierto,
    setMenuMovilAbierto,
  ] =
    useState(false);

  const [copiado, setCopiado] = useState(false);

  async function copiarLinkCarta(e?: React.MouseEvent) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    try {
      const url = `${window.location.origin}/carta`;
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      toast.success("¡Enlace de la carta copiado para compartir!", {
        description: url,
      });
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      toast.error("No se pudo copiar el enlace.");
    }
  }

  const [
    metricas,
    setMetricas,
  ] =
    useState<MetricasDashboard | null>(
      null
    );

  const [
    cargandoMetricas,
    setCargandoMetricas,
  ] =
    useState(true);

  const [
    errorMetricas,
    setErrorMetricas,
  ] =
    useState("");

  const [
    productos,
    setProductos,
  ] = useState<ProductoInventario[]>(
    []
  );

  const [
    cargandoProductos,
    setCargandoProductos,
  ] = useState(true);

  const [
    errorProductos,
    setErrorProductos,
  ] = useState("");

  const {
    mesas,
    cargando,
    mesasLibres,
    mesasOcupadas,
    mesasConCuentaSolicitada,
    totalAtencionesAbiertas,
    recargar,
  } = useMesas({
    sucursalId:
      sucursal?.id ?? null,
  });

  useEffect(() => {
    async function cargarSesionActual() {
      try {
        setCargandoSesion(true);

        const respuesta =
          await fetch(
            "/api/auth/me",
            {
              method: "GET",
              cache: "no-store",
            }
          );

        const resultado =
          (await respuesta.json()) as ApiResponse<SesionActual>;

        if (
          !respuesta.ok ||
          !resultado.success ||
          !resultado.data
        ) {
          window.location.href =
            "/login";

          return;
        }

        setSesion(
          resultado.data
        );
      } catch {
        window.location.href =
          "/login";
      } finally {
        setCargandoSesion(false);
      }
    }

    cargarSesionActual();
  }, []);

  useEffect(() => {
    async function cargarSucursal() {
      try {
        setCargandoSucursal(true);

        const respuesta =
          await fetch(
            "/api/sucursales/principal",
            {
              method: "GET",
              cache: "no-store",
            }
          );

        const resultado =
          (await respuesta.json()) as ApiResponse<SucursalPrincipal>;

        if (
          respuesta.ok &&
          resultado.success &&
          resultado.data
        ) {
          setSucursal(
            resultado.data
          );
        }
      } finally {
        setCargandoSucursal(false);
      }
    }

    cargarSucursal();
  }, []);

  useEffect(() => {
    async function cargarMetricas() {
      try {
        setCargandoMetricas(
          true
        );

        setErrorMetricas(
          ""
        );

        const respuesta =
          await fetch(
            "/api/dashboard/metricas",
            {
              method:
                "GET",
              cache:
                "no-store",
            }
          );

        const resultado =
          (await respuesta.json()) as ApiResponse<MetricasDashboard>;

        if (
          !respuesta.ok ||
          !resultado.success ||
          !resultado.data
        ) {
          throw new Error(
            resultado.message ||
              "No se pudieron cargar las métricas."
          );
        }

        setMetricas(
          resultado.data
        );
      } catch (
        errorDesconocido
      ) {
        setErrorMetricas(
          errorDesconocido instanceof Error
            ? errorDesconocido.message
            : "No se pudieron cargar las métricas."
        );
      } finally {
        setCargandoMetricas(
          false
        );
      }
    }

    cargarMetricas();

    const intervalo =
      window.setInterval(
        cargarMetricas,
        15000
      );

    return () => {
      window.clearInterval(
        intervalo
      );
    };
  }, []);

  useEffect(() => {
    async function cargarProductos() {
      try {
        setCargandoProductos(true);
        setErrorProductos("");

        const respuesta =
          await fetch(
            "/api/productos",
            {
              method: "GET",
              cache: "no-store",
            }
          );

        const resultado =
          (await respuesta.json()) as ApiResponse<
            ProductoInventario[]
          >;

        if (
          !respuesta.ok ||
          !resultado.success
        ) {
          throw new Error(
            resultado.message ||
              "No se pudieron cargar los productos."
          );
        }

        setProductos(
          resultado.data ?? []
        );
      } catch (
        errorDesconocido
      ) {
        setErrorProductos(
          errorDesconocido instanceof Error
            ? errorDesconocido.message
            : "No se pudo cargar el inventario."
        );
      } finally {
        setCargandoProductos(false);
      }
    }

    cargarProductos();

    const intervalo =
      window.setInterval(
        cargarProductos,
        10000
      );

    return () => {
      window.clearInterval(
        intervalo
      );
    };
  }, []);

  const consumoAbierto =
    useMemo(
      () =>
        mesas.reduce(
          (total, mesa) =>
            total +
            Number(
              mesa.atencionActual
                ?.total ?? 0
            ),
          0
        ),
      [
        mesas,
      ]
    );

  const pedidosPendientes =
    useMemo(
      () =>
        mesas.filter(
          (mesa) =>
            mesa.estado ===
            "PEDIDO_PENDIENTE"
        ).length,
      [
        mesas,
      ]
    );

  const productosActivos =
    useMemo(
      () =>
        productos.filter(
          (producto) =>
            producto.activo
        ),
      [
        productos,
      ]
    );

  const productosConStock =
    useMemo(
      () =>
        productosActivos.filter(
          (producto) =>
            producto.controlaStock
        ),
      [
        productosActivos,
      ]
    );

  const productosAgotados =
    useMemo(
      () =>
        productosConStock.filter(
          (producto) =>
            Number(
              producto.stockActual
            ) <= 0
        ),
      [
        productosConStock,
      ]
    );

  const productosStockBajo =
    useMemo(
      () =>
        productosConStock.filter(
          (producto) => {
            const actual =
              Number(
                producto.stockActual
              );

            const minimo =
              Number(
                producto.stockMinimo
              );

            return (
              actual > 0 &&
              actual <= minimo
            );
          }
        ),
      [
        productosConStock,
      ]
    );

  const productosStockNormal =
    productosConStock.length -
    productosAgotados.length -
    productosStockBajo.length;

  const requierenReposicion =
    useMemo(
      () =>
        [
          ...productosAgotados,
          ...productosStockBajo,
        ].sort(
          (a, b) =>
            Number(
              a.stockActual
            ) -
            Number(
              b.stockActual
            )
        ),
      [
        productosAgotados,
        productosStockBajo,
      ]
    );

  async function actualizarTodo() {
    recargar();

    try {
      const respuestaMetricas =
        await fetch(
          "/api/dashboard/metricas",
          {
            method:
              "GET",
            cache:
              "no-store",
          }
        );

      const resultadoMetricas =
        (await respuestaMetricas.json()) as ApiResponse<MetricasDashboard>;

      if (
        respuestaMetricas.ok &&
        resultadoMetricas.success &&
        resultadoMetricas.data
      ) {
        setMetricas(
          resultadoMetricas.data
        );
      }
    } catch {
      // La actualización del inventario continúa aunque falle la analítica.
    }

    try {
      setCargandoProductos(true);
      setErrorProductos("");

      const respuesta =
        await fetch(
          "/api/productos",
          {
            method: "GET",
            cache: "no-store",
          }
        );

      const resultado =
        (await respuesta.json()) as ApiResponse<
          ProductoInventario[]
        >;

      if (
        respuesta.ok &&
        resultado.success
      ) {
        setProductos(
          resultado.data ?? []
        );
      } else {
        setErrorProductos(
          resultado.message ||
            "No se pudo actualizar el inventario."
        );
      }
    } catch (
      errorDesconocido
    ) {
      setErrorProductos(
        errorDesconocido instanceof Error
          ? errorDesconocido.message
          : "No se pudo actualizar el inventario."
      );
    } finally {
      setCargandoProductos(false);
    }
  }

  const puedeAdministrar =
    sesion?.rol ===
      "SUPERADMIN" ||
    sesion?.rol ===
      "ADMINISTRADOR";

  async function cerrarSesion() {
    try {
      setCerrandoSesion(true);

      await fetch(
        "/api/auth/logout",
        {
          method: "POST",
        }
      );
    } finally {
      window.location.href =
        "/login";
    }
  }

  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-100 pb-24 lg:pb-0">
      <div className="flex min-h-screen">
        <aside className="hidden w-72 shrink-0 border-r border-slate-800 bg-slate-950 px-5 py-6 text-white lg:block">
          <div className="mb-10 flex items-center gap-3">
            <div className="rounded-2xl bg-amber-500 p-3 text-slate-950">
              <UtensilsCrossed
                size={26}
              />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Restaurante Campestre
              </p>

              <h1 className="text-xl font-black">
                Chinka Chinka
              </h1>

              <p className="mt-1 text-xs italic text-slate-400">
                Donde te pierdes con el buen sabor
              </p>
            </div>
          </div>

          <div className="mb-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Sesión actual
            </p>

            <p className="mt-2 truncate font-black text-white">
              {cargandoSesion
                ? "Cargando usuario..."
                : sesion
                  ? `${sesion.nombres} ${sesion.apellidos}`
                  : "Sin sesión"}
            </p>

            <p className="mt-1 text-xs font-bold text-amber-400">
              {sesion?.rol ?? ""}
            </p>

            {sesion?.correo && (
              <p className="mt-1 truncate text-xs text-slate-400">
                {sesion.correo}
              </p>
            )}
          </div>

          {/* Acceso y Compartición de la Carta Pública */}
          <div className="mb-4 flex items-center gap-1.5">
            <Link
              href="/carta"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-slate-900 px-3.5 py-2.5 text-xs font-black text-amber-300 transition hover:bg-amber-500/20 hover:border-amber-400 active:scale-95 shadow-sm"
              title="Abrir carta digital pública en nueva pestaña"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Globe size={16} className="text-amber-400 shrink-0" />
                <span className="truncate">Ver Carta Pública</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="rounded-full bg-amber-500/20 border border-amber-500/30 px-1.5 py-0.5 text-[9px] font-black uppercase text-amber-300 tracking-wider">
                  Web
                </span>
                <ExternalLink size={13} className="text-amber-400/80" />
              </div>
            </Link>

            <button
              type="button"
              onClick={copiarLinkCarta}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/25 hover:border-amber-400 transition active:scale-90 shadow-sm shrink-0"
              title="Copiar enlace directo de la carta para compartir"
              aria-label="Copiar link de la carta"
            >
              {copiado ? (
                <Check size={16} className="text-emerald-400" />
              ) : (
                <Copy size={16} className="text-amber-400" />
              )}
            </button>
          </div>

          <nav className="space-y-2">
            <Link
              href="/dashboard"
              className="flex w-full items-center gap-3 rounded-2xl bg-amber-500 px-4 py-3 font-bold text-slate-950"
            >
              <LayoutDashboard
                size={20}
              />
              Panel principal
            </Link>

            <Link
              href="/dashboard/mozo"
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-slate-300 transition hover:bg-slate-900"
            >
              <Users size={20} />
              Modo Mozo
            </Link>

            <Link
              href="/dashboard/mesas"
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-slate-300 transition hover:bg-slate-900"
            >
              <UtensilsCrossed
                size={20}
              />
              Mesas y atención
            </Link>
            {puedeAdministrar && (
  <Link
    href="/dashboard/mesas/administrar"
    className="ml-4 flex w-[calc(100%-1rem)] items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-400 transition hover:bg-slate-900 hover:text-white"
  >
    <Settings size={18} />
    Administrar mesas
  </Link>
)}

            <Link
              href="/dashboard/cocina"
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-slate-300 transition hover:bg-slate-900"
            >
              <ChefHat size={20} />
              Cocina
            </Link>

            <Link
              href="/dashboard/entregas"
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-slate-300 transition hover:bg-slate-900"
            >
              <ShoppingBag size={20} />
              Entregas
            </Link>

            <Link
              href="/dashboard/categorias"
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-slate-300 transition hover:bg-slate-900"
            >
              <FolderTree
                size={20}
              />
              Categorías
            </Link>

            <Link
              href="/dashboard/productos"
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-slate-300 transition hover:bg-slate-900"
            >
              <ShoppingBasket
                size={20}
              />
              Productos
            </Link>

            <Link
              href="/dashboard/pedidos"
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-slate-300 transition hover:bg-slate-900"
            >
              <ReceiptText
                size={20}
              />
              Pedidos
            </Link>

            <Link
              href="/dashboard/caja"
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-slate-300 transition hover:bg-slate-900"
            >
              <CircleDollarSign
                size={20}
              />
              Caja
            </Link>

            <Link
              href="/dashboard/comprobantes"
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-slate-300 transition hover:bg-slate-900"
            >
              <ReceiptText
                size={20}
              />
              Comprobantes
            </Link>

            {puedeAdministrar && (
              <>
                <div className="my-4 border-t border-slate-800" />

                <p className="px-4 pb-1 text-[10px] font-black uppercase tracking-[0.18em] text-slate-500">
                  Administración
                </p>

                <Link
                  href="/dashboard/configuracion/usuarios"
                  className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-slate-300 transition hover:bg-slate-900"
                >
                  <UserCog
                    size={20}
                  />
                  Usuarios
                </Link>

                <Link
                  href="/dashboard/configuracion"
                  className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-slate-300 transition hover:bg-slate-900"
                >
                  <Settings
                    size={20}
                  />
                  Configuración
                </Link>
              </>
            )}

            <div className="my-4 border-t border-slate-800" />

            <button
              type="button"
              onClick={
                cerrarSesion
              }
              disabled={
                cerrandoSesion
              }
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-red-300 transition hover:bg-red-950/40 disabled:opacity-50"
            >
              <LogOut
                size={20}
              />

              {cerrandoSesion
                ? "Cerrando..."
                : "Cerrar sesión"}
            </button>
          </nav>
        </aside>

        <section className="min-w-0 flex-1 p-3 sm:p-4 md:p-7">
          <div className="mx-auto max-w-[1600px] space-y-6">
            <header className="rounded-[26px] bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-5 text-white shadow-xl sm:p-6 md:rounded-3xl md:p-8">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.22em] text-blue-300 sm:text-xs md:text-sm">
                    Restaurante Chinka Chinka
                  </p>

                  <h2 className="mt-2 flex items-center gap-2 text-2xl font-black sm:text-3xl md:gap-3 md:text-4xl">
                    <BarChart3
                      size={38}
                    />
                    Panel principal
                  </h2>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300 sm:mt-3 sm:text-base">
                    Resumen operativo e inventario en tiempo real. Controla mesas, pedidos, consumo abierto y productos que necesitan reposición.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
                  <div className="rounded-2xl bg-white/10 px-4 py-3 sm:px-5">
                    <p className="text-xs text-slate-300">
                      Sucursal
                    </p>

                    <p className="font-black">
                      {cargandoSucursal
                        ? "Cargando..."
                        : sucursal?.nombre ??
                          "No disponible"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={
                      actualizarTodo
                    }
                    disabled={
                      cargando ||
                      cargandoProductos
                    }
                    className="flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-black text-slate-950 disabled:opacity-50 sm:px-5 sm:text-base"
                  >
                    <RefreshCcw
                      size={19}
                      className={
                        cargando ||
                        cargandoProductos
                          ? "animate-spin"
                          : ""
                      }
                    />
                    Actualizar
                  </button>
                </div>
              </div>
            </header>

            <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <Tarjeta
                titulo="Mesas ocupadas"
                valor={String(
                  mesasOcupadas
                )}
                descripcion={`${mesasLibres} mesas libres`}
                icono={
                  <Users
                    size={24}
                  />
                }
              />

              <Tarjeta
                titulo="Atenciones abiertas"
                valor={String(
                  totalAtencionesAbiertas
                )}
                descripcion="Atenciones activas ahora"
                icono={
                  <Store
                    size={24}
                  />
                }
              />

              <Tarjeta
                titulo="Pedidos pendientes"
                valor={String(
                  pedidosPendientes
                )}
                descripcion={`${mesasConCuentaSolicitada} cuenta(s) solicitada(s)`}
                icono={
                  <Bell
                    size={24}
                  />
                }
              />

              <Tarjeta
                titulo="Consumo abierto"
                valor={`S/ ${consumoAbierto.toFixed(
                  2
                )}`}
                descripcion="Consumo de atenciones aún abiertas"
                icono={
                  <CircleDollarSign
                    size={24}
                  />
                }
              />
            </section>

            <section className="space-y-5">
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
                <div>
                  <p className="text-sm font-black uppercase tracking-[0.18em] text-amber-600">
                    Inventario
                  </p>

                  <h3 className="mt-1 text-2xl font-black text-slate-950">
                    Estado del stock en tiempo real
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                    Productos con control de stock registrados en el catálogo.
                  </p>
                </div>

                <Link
                  href="/dashboard/productos"
                  className="inline-flex items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 font-black text-white transition hover:bg-slate-800"
                >
                  Ver catálogo
                </Link>
              </div>

              {errorProductos && (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 font-bold text-red-700">
                  {errorProductos}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                <div className="rounded-[22px] border border-emerald-200 bg-emerald-50 p-3 shadow-sm sm:rounded-3xl sm:p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-emerald-700">
                        Stock normal
                      </p>

                      <p className="mt-1 text-xl font-black text-emerald-700 sm:mt-2 sm:text-3xl">
                        {cargandoProductos
                          ? "..."
                          : productosStockNormal}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700">
                      <PackageCheck
                        size={25}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-[22px] border border-orange-200 bg-orange-50 p-3 shadow-sm sm:rounded-3xl sm:p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-orange-700">
                        Stock bajo
                      </p>

                      <p className="mt-1 text-xl font-black text-orange-700 sm:mt-2 sm:text-3xl">
                        {cargandoProductos
                          ? "..."
                          : productosStockBajo.length}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-orange-100 p-3 text-orange-700">
                      <PackageMinus
                        size={25}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-[22px] border border-red-200 bg-red-50 p-3 shadow-sm sm:rounded-3xl sm:p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-red-700">
                        Agotados
                      </p>

                      <p className="mt-1 text-xl font-black text-red-700 sm:mt-2 sm:text-3xl">
                        {cargandoProductos
                          ? "..."
                          : productosAgotados.length}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-red-100 p-3 text-red-700">
                      <PackageX
                        size={25}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-5 md:p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-black uppercase tracking-[0.18em] text-red-600">
                      Reposición
                    </p>

                    <h4 className="mt-1 text-xl font-black text-slate-950">
                      Productos que requieren atención
                    </h4>
                  </div>

                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-600">
                    {requierenReposicion.length} producto
                    {requierenReposicion.length === 1
                      ? ""
                      : "s"}
                  </span>
                </div>

                {cargandoProductos ? (
                  <div className="flex min-h-40 items-center justify-center">
                    <LoaderCircle
                      size={34}
                      className="animate-spin text-amber-500"
                    />
                  </div>
                ) : requierenReposicion.length === 0 ? (
                  <div className="mt-5 rounded-2xl border border-dashed border-emerald-200 bg-emerald-50 p-7 text-center">
                    <PackageCheck
                      size={38}
                      className="mx-auto text-emerald-600"
                    />

                    <p className="mt-3 font-black text-emerald-800">
                      Todo el inventario está en niveles normales.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {requierenReposicion
                      .slice(0, 9)
                      .map(
                        (producto) => {
                          const actual =
                            Number(
                              producto.stockActual
                            );

                          const minimo =
                            Number(
                              producto.stockMinimo
                            );

                          const agotado =
                            actual <= 0;

                          return (
                            <Link
                              key={
                                producto.id
                              }
                              href="/dashboard/productos"
                              className={`rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-md ${
                                agotado
                                  ? "border-red-200 bg-red-50"
                                  : "border-orange-200 bg-orange-50"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p
                                    className={`text-xs font-black uppercase tracking-wider ${
                                      agotado
                                        ? "text-red-600"
                                        : "text-orange-600"
                                    }`}
                                  >
                                    {agotado
                                      ? "Agotado"
                                      : "Stock bajo"}
                                  </p>

                                  <h5 className="mt-1 font-black text-slate-950">
                                    {producto.nombre}
                                  </h5>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {producto.categoria.nombre}
                                  </p>
                                </div>

                                {agotado ? (
                                  <PackageX
                                    size={22}
                                    className="shrink-0 text-red-600"
                                  />
                                ) : (
                                  <PackageMinus
                                    size={22}
                                    className="shrink-0 text-orange-600"
                                  />
                                )}
                              </div>

                              <div className="mt-4 flex items-end justify-between gap-3">
                                <div>
                                  <p className="text-xs font-bold text-slate-500">
                                    Stock actual
                                  </p>

                                  <p
                                    className={`text-2xl font-black ${
                                      agotado
                                        ? "text-red-700"
                                        : "text-orange-700"
                                    }`}
                                  >
                                    {actual}
                                  </p>
                                </div>

                                <div className="text-right">
                                  <p className="text-xs font-bold text-slate-500">
                                    Mínimo
                                  </p>

                                  <p className="font-black text-slate-700">
                                    {minimo}
                                  </p>
                                </div>
                              </div>
                            </Link>
                          );
                        }
                      )}
                  </div>
                )}
              </div>
            </section>

            <section className="grid gap-4 sm:gap-5 xl:grid-cols-3">
              <div className="xl:col-span-2 space-y-5">
                <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6">
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div>
                      <p className="text-sm font-black uppercase tracking-wider text-blue-600">
                        Analítica comercial
                      </p>

                      <h3 className="mt-1 text-2xl font-black text-slate-950">
                        Ventas de hoy en tiempo real
                      </h3>
                    </div>

                    <TrendingUp
                      size={32}
                      className="text-blue-600"
                    />
                  </div>

                  {errorMetricas && (
                    <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 font-bold text-red-700">
                      {errorMetricas}
                    </div>
                  )}

                  <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:gap-4 xl:grid-cols-4">
                    <div className="rounded-2xl bg-blue-50 p-3 sm:p-4">
                      <p className="text-xs font-black uppercase tracking-wider text-blue-700">
                        Ventas hoy
                      </p>

                      <p className="mt-1 text-xl font-black text-slate-950 sm:mt-2 sm:text-2xl">
                        {cargandoMetricas
                          ? "..."
                          : `S/ ${(metricas?.ventasHoy ?? 0).toFixed(2)}`}
                      </p>

                      <p className={`mt-1 text-xs font-black ${
                        (metricas?.variacionVsAyer ?? 0) >= 0
                          ? "text-emerald-600"
                          : "text-red-600"
                      }`}>
                        {(metricas?.variacionVsAyer ?? 0) >= 0
                          ? "+"
                          : ""}
                        {(metricas?.variacionVsAyer ?? 0).toFixed(2)}% vs ayer
                      </p>
                    </div>

                    <div className="rounded-2xl bg-amber-50 p-3 sm:p-4">
                      <p className="text-xs font-black uppercase tracking-wider text-amber-700">
                        Pedidos hoy
                      </p>

                      <p className="mt-1 text-xl font-black text-slate-950 sm:mt-2 sm:text-2xl">
                        {cargandoMetricas
                          ? "..."
                          : metricas?.pedidosHoy ?? 0}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Pedidos de cuentas pagadas
                      </p>
                    </div>

                    <div className="rounded-2xl bg-emerald-50 p-3 sm:p-4">
                      <p className="text-xs font-black uppercase tracking-wider text-emerald-700">
                        Ticket promedio
                      </p>

                      <p className="mt-1 text-xl font-black text-slate-950 sm:mt-2 sm:text-2xl">
                        {cargandoMetricas
                          ? "..."
                          : `S/ ${(metricas?.ticketPromedio ?? 0).toFixed(2)}`}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Por atención pagada
                      </p>
                    </div>

                    <div className="rounded-2xl bg-violet-50 p-3 sm:p-4">
                      <p className="text-xs font-black uppercase tracking-wider text-violet-700">
                        Mesas atendidas
                      </p>

                      <p className="mt-1 text-xl font-black text-slate-950 sm:mt-2 sm:text-2xl">
                        {cargandoMetricas
                          ? "..."
                          : metricas?.mesasAtendidas ?? 0}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Con pago registrado hoy
                      </p>
                    </div>
                  </div>

                  <div className="mt-7">
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <p className="font-black text-slate-950">
                          Ventas por hora
                        </p>

                        <p className="text-sm text-slate-500">
                          Monto cobrado en cada hora del día
                        </p>
                      </div>

                      <p className="text-sm font-black text-blue-600">
                        S/ {(metricas?.ventasHoy ?? 0).toFixed(2)}
                      </p>
                    </div>

                    <div className="mt-4 flex h-44 items-end gap-1 overflow-x-auto rounded-2xl bg-slate-50 p-3 sm:mt-5 sm:h-56 sm:p-4">
                      {(metricas?.ventasPorHora ?? []).map(
                        (punto) => {
                          const maximo =
                            Math.max(
                              1,
                              ...(
                                metricas?.ventasPorHora ??
                                []
                              ).map(
                                (item) =>
                                  item.total
                              )
                            );

                          const alto =
                            punto.total > 0
                              ? Math.max(
                                  8,
                                  (punto.total /
                                    maximo) *
                                    170
                                )
                              : 2;

                          return (
                            <div
                              key={punto.hora}
                              className="flex min-w-8 flex-1 flex-col items-center justify-end"
                              title={`${punto.etiqueta} · S/ ${punto.total.toFixed(2)}`}
                            >
                              <span className="mb-1 text-[9px] font-bold text-slate-500">
                                {punto.total > 0
                                  ? `S/${Math.round(punto.total)}`
                                  : ""}
                              </span>

                              <div
                                className="w-full max-w-7 rounded-t-lg bg-blue-600"
                                style={{
                                  height:
                                    `${alto}px`,
                                }}
                              />

                              <span className="mt-2 text-[9px] font-bold text-slate-400">
                                {String(
                                  punto.hora
                                ).padStart(
                                  2,
                                  "0"
                                )}
                              </span>
                            </div>
                          );
                        }
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
                  <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6">
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
                        <Trophy
                          size={24}
                        />
                      </div>

                      <div>
                        <p className="text-sm font-black uppercase tracking-wider text-amber-600">
                          Ranking
                        </p>

                        <h4 className="text-xl font-black text-slate-950">
                          Platos más vendidos
                        </h4>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-2.5 sm:mt-5 sm:space-y-0">
                      {(metricas?.topProductos ?? []).length === 0 ? (
                        <div className="rounded-2xl bg-slate-50 p-6 text-center text-sm font-bold text-slate-500">
                          Aún no hay ventas pagadas hoy.
                        </div>
                      ) : (
                        metricas?.topProductos.map(
                          (
                            producto,
                            indice
                          ) => (
                            <div
                              key={
                                producto.productoId
                              }
                              className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50 px-4 py-3"
                            >
                              <div className="flex items-center gap-3">
                                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950 text-sm font-black text-white">
                                  {indice + 1}
                                </span>

                                <div>
                                  <p className="font-black text-slate-950">
                                    {producto.nombre}
                                  </p>

                                  <p className="text-xs text-slate-500">
                                    S/ {producto.total.toFixed(2)}
                                  </p>
                                </div>
                              </div>

                              <span className="rounded-full bg-amber-100 px-3 py-1.5 text-sm font-black text-amber-800">
                                {producto.cantidad} und.
                              </span>
                            </div>
                          )
                        )
                      )}
                    </div>
                  </div>

                  <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6">
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700">
                        <WalletCards
                          size={24}
                        />
                      </div>

                      <div>
                        <p className="text-sm font-black uppercase tracking-wider text-emerald-600">
                          Cobros
                        </p>

                        <h4 className="text-xl font-black text-slate-950">
                          Métodos de pago
                        </h4>
                      </div>
                    </div>

                    <div className="mt-5 space-y-4">
                      {(metricas?.metodosPago ?? []).length === 0 ? (
                        <div className="rounded-2xl bg-slate-50 p-6 text-center text-sm font-bold text-slate-500">
                          Aún no hay pagos registrados hoy.
                        </div>
                      ) : (
                        metricas?.metodosPago.map(
                          (metodo) => {
                            const porcentaje =
                              (metricas?.ventasHoy ?? 0) > 0
                                ? (metodo.total /
                                    (metricas?.ventasHoy ?? 1)) *
                                  100
                                : 0;

                            return (
                              <div
                                key={
                                  metodo.metodo
                                }
                              >
                                <div className="flex items-center justify-between gap-4 text-sm">
                                  <span className="font-black text-slate-700">
                                    {metodo.metodo}
                                  </span>

                                  <span className="font-black text-slate-950">
                                    S/ {metodo.total.toFixed(2)}
                                  </span>
                                </div>

                                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-emerald-500"
                                    style={{
                                      width:
                                        `${Math.min(
                                          100,
                                          porcentaje
                                        )}%`,
                                    }}
                                  />
                                </div>

                                <p className="mt-1 text-right text-xs text-slate-400">
                                  {porcentaje.toFixed(1)}% · {metodo.operaciones} operación
                                  {metodo.operaciones === 1
                                    ? ""
                                    : "es"}
                                </p>
                              </div>
                            );
                          }
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-6">
                <p className="text-sm font-black uppercase tracking-wider text-amber-600">
                  Acceso rápido
                </p>

                <h3 className="mt-1 text-2xl font-black text-slate-950">
                  Operación
                </h3>

                <div className="mt-5 space-y-3">
                  <Link
                    href="/dashboard/mesas"
                    className="flex items-center justify-between rounded-2xl bg-amber-50 px-4 py-4 font-black text-amber-800 transition hover:bg-amber-100"
                  >
                    <span className="flex items-center gap-3">
                      <UtensilsCrossed
                        size={20}
                      />
                      Mesas y atención
                    </span>
                    →
                  </Link>
                  {sesion?.rol === "ADMINISTRADOR" && (
  <Link
    href="/dashboard/mesas/administrar"
    className="ml-4 flex w-[calc(100%-1rem)] items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-400 transition hover:bg-slate-900 hover:text-white"
  >
    <Settings size={18} />
    Administrar mesas
  </Link>
)}

                  <Link
                    href="/dashboard/cocina"
                    className="flex items-center justify-between rounded-2xl bg-orange-50 px-4 py-4 font-black text-orange-800 transition hover:bg-orange-100"
                  >
                    <span className="flex items-center gap-3">
                      <ChefHat
                        size={20}
                      />
                      Cocina
                    </span>
                    →
                  </Link>

                  <Link
                    href="/dashboard/caja"
                    className="flex items-center justify-between rounded-2xl bg-emerald-50 px-4 py-4 font-black text-emerald-800 transition hover:bg-emerald-100"
                  >
                    <span className="flex items-center gap-3">
                      <CircleDollarSign
                        size={20}
                      />
                      Caja
                    </span>
                    →
                  </Link>
                </div>

                <div className="mt-5 flex items-center gap-2 rounded-2xl bg-slate-100 p-4 text-sm font-bold text-slate-600">
                  <Clock3
                    size={18}
                  />
                  Datos operativos actuales
                </div>
              </div>
            </section>
          </div>
        </section>
      </div>
    
      {/* =====================================================
          NAVEGACIÓN MÓVIL COMPACTA
         ===================================================== */}
      <nav className="fixed bottom-0 left-0 right-0 z-[80] border-t border-slate-200 bg-white/95 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-10px_30px_rgba(15,23,42,0.10)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          <Link href="/dashboard" className="flex flex-col items-center justify-center rounded-2xl bg-slate-950 px-2 py-2 text-[10px] font-black text-white">
            <LayoutDashboard size={20} />
            Inicio
          </Link>
          <Link href="/dashboard/mesas" className="flex flex-col items-center justify-center rounded-2xl px-2 py-2 text-[10px] font-black text-slate-600">
            <UtensilsCrossed size={20} />
            Mesas
          </Link>
          <Link href="/dashboard/pedidos" className="flex flex-col items-center justify-center rounded-2xl px-2 py-2 text-[10px] font-black text-slate-600">
            <ReceiptText size={20} />
            Pedidos
          </Link>
          <button type="button" onClick={() => setMenuMovilAbierto(true)} className="flex flex-col items-center justify-center rounded-2xl px-2 py-2 text-[10px] font-black text-slate-600">
            <Menu size={20} />
            Más
          </button>
        </div>
      </nav>

      {menuMovilAbierto && (
        <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-sm lg:hidden">
          <button type="button" aria-label="Cerrar menú" onClick={() => setMenuMovilAbierto(false)} className="absolute inset-0" />
          <section className="absolute bottom-0 left-0 right-0 max-h-[88vh] overflow-y-auto rounded-t-[34px] bg-white p-4 shadow-2xl">
            <div className="mx-auto max-w-lg">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-600">Chinka Chinka</p>
                  <h3 className="mt-1 text-xl font-black text-slate-950">Menú rápido</h3>
                  <p className="mt-0.5 text-xs font-bold text-slate-500">{sesion?.nombres ?? ""} · {sesion?.rol ?? ""}</p>
                </div>
                <button type="button" onClick={() => setMenuMovilAbierto(false)} className="rounded-xl bg-slate-100 p-2.5">
                  <X size={20} />
                </button>
              </div>

              {/* Acceso a Carta Pública en Drawer Móvil */}
              <div className="mt-3 flex items-center gap-2">
                <Link
                  href="/carta"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuMovilAbierto(false)}
                  className="flex-1 flex items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs font-black text-amber-800 transition active:scale-95"
                >
                  <div className="flex items-center gap-2.5">
                    <Globe size={18} className="text-amber-600" />
                    <span>Ver Carta Pública</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[9px] font-black uppercase text-amber-800 tracking-wider">
                      Web
                    </span>
                    <ExternalLink size={15} className="text-amber-600" />
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={copiarLinkCarta}
                  className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 transition active:scale-95 shrink-0"
                  title="Copiar link de la carta"
                >
                  {copiado ? <Check size={18} className="text-emerald-600" /> : <Copy size={18} />}
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                {[
                  { href: "/dashboard/mozo", label: "Modo Mozo", sub: "Atención rápida", icon: <Users size={22} />, cls: "border-amber-200 bg-amber-50 text-amber-800" },
                  { href: "/dashboard/cocina", label: "Cocina", sub: "Preparación", icon: <ChefHat size={22} />, cls: "border-orange-200 bg-orange-50 text-orange-800" },
                  { href: "/dashboard/entregas", label: "Entregas", sub: "Pedidos listos", icon: <ShoppingBag size={22} />, cls: "border-violet-200 bg-violet-50 text-violet-800" },
                  { href: "/dashboard/caja", label: "Caja", sub: "Cobros", icon: <CircleDollarSign size={22} />, cls: "border-emerald-200 bg-emerald-50 text-emerald-800" },
                  { href: "/dashboard/productos", label: "Productos", sub: "Carta y stock", icon: <ShoppingBasket size={22} />, cls: "border-slate-200 bg-slate-50 text-slate-800" },
                  { href: "/dashboard/categorias", label: "Categorías", sub: "Organización", icon: <FolderTree size={22} />, cls: "border-slate-200 bg-slate-50 text-slate-800" },
                  { href: "/dashboard/comprobantes", label: "Comprobantes", sub: "Boletas y facturas", icon: <WalletCards size={22} />, cls: "border-slate-200 bg-slate-50 text-slate-800" },
                  { href: "/dashboard/pedidos", label: "Pedidos", sub: "Seguimiento", icon: <ReceiptText size={22} />, cls: "border-slate-200 bg-slate-50 text-slate-800" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuMovilAbierto(false)}
                    className={`rounded-2xl border p-4 active:scale-[0.98] ${item.cls}`}
                  >
                    {item.icon}
                    <p className="mt-3 font-black text-slate-950">{item.label}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{item.sub}</p>
                  </Link>
                ))}
              </div>

              {puedeAdministrar && (
                <div className="mt-5">
                  <p className="mb-3 text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Administración</p>
                  <div className="grid grid-cols-2 gap-3">
                    <Link href="/dashboard/configuracion/usuarios" onClick={() => setMenuMovilAbierto(false)} className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
                      <UserCog size={22} className="text-blue-700" />
                      <p className="mt-3 font-black">Usuarios</p>
                    </Link>
                    <Link href="/dashboard/configuracion" onClick={() => setMenuMovilAbierto(false)} className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
                      <Settings size={22} className="text-blue-700" />
                      <p className="mt-3 font-black">Configuración</p>
                    </Link>
                  </div>
                </div>
              )}

              <button type="button" onClick={cerrarSesion} disabled={cerrandoSesion} className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-red-50 px-4 py-4 font-black text-red-700 disabled:opacity-50">
                <LogOut size={19} />
                {cerrandoSesion ? "Cerrando..." : "Cerrar sesión"}
              </button>
            </div>
          </section>
        </div>
      )}

      <PosBottomNav />
    </main>
  );
}