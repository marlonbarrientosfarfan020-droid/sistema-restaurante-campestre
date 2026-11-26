"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Plus,
  RefreshCcw,
  Search,
  UtensilsCrossed,
} from "lucide-react";
import { MenuQrHeader } from "@/components/menu-qr/MenuQrHeader";
import {
  MenuQrCarritoDrawer,
  type ItemCarritoQR,
} from "@/components/menu-qr/MenuQrCarritoDrawer";
import {
  MenuQrHistorialModal,
  type PedidoHistorialQR,
} from "@/components/menu-qr/MenuQrHistorialModal";
import {
  MenuQrProductModal,
  type ProductoModalData,
} from "@/components/menu-qr/MenuQrProductModal";
import { formatearMoneda } from "@/lib/formatters";

type ProductoMenu = {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  precioVenta: number | string;
  imagenUrl: string | null;
  tiempoPreparacion: number;
};

type CategoriaMenu = {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  productos: ProductoMenu[];
};

type MenuData = {
  restaurante: {
    empresaId: string;
    nombre: string;
    logoUrl: string | null;
    sucursal: {
      id: string;
      nombre: string;
      direccion: string | null;
    };
  };
  mesa: {
    id: string;
    numero: number;
    nombre: string;
    capacidad: number;
    estado: string;
    qrCode: string | null;
    zona: {
      id: string;
      nombre: string;
    };
  };
  categorias: CategoriaMenu[];
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data?: T;
};

type AtencionQrRespuesta = {
  ocupada: boolean;
  autorizado: boolean;
  atencion: {
    id: string;
    codigo: string;
    estado: string;
    pedidos?: PedidoHistorialQR[];
  } | null;
};

async function leerRespuestaJson<T>(res: Response): Promise<ApiResponse<T>> {
  const texto = await res.text();
  try {
    return JSON.parse(texto) as ApiResponse<T>;
  } catch {
    throw new Error("El servidor devolvió una respuesta inesperada. Intenta nuevamente.");
  }
}

export default function MenuQrPage() {
  const params = useParams();
  const qrCode = Array.isArray(params?.qrCode)
    ? params.qrCode[0]
    : (params?.qrCode as string | undefined);

  const [menu, setMenu] = useState<MenuData | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string>("TODAS");
  const [busqueda, setBusqueda] = useState("");

  // Estado del Carrito (con persistencia ante recargas o cortes de red)
  const [carrito, setCarrito] = useState<ItemCarritoQR[]>([]);
  const [observacionGeneral, setObservacionGeneral] = useState("");
  const [carritoHidratado, setCarritoHidratado] = useState(false);
  const [drawerCarritoAbierto, setDrawerCarritoAbierto] = useState(false);
  const [enviandoPedido, setEnviandoPedido] = useState(false);

  // Protección síncrona contra doble clic e idempotencia ante reconexión
  const enviandoRef = useRef(false);
  const idempotencyKeyRef = useRef<string>("");

  // Estado del Modal de Producto
  const [productoModal, setProductoModal] = useState<ProductoModalData | null>(null);

  // Estado del Historial
  const [modalHistorialAbierto, setModalHistorialAbierto] = useState(false);
  const [pedidosHistorial, setPedidosHistorial] = useState<PedidoHistorialQR[]>([]);

  // Estado de Atención en Mesa
  const [atencionId, setAtencionId] = useState<string | null>(null);
  const [cuentaSolicitada, setCuentaSolicitada] = useState(false);
  const [mozoLlamado, setMozoLlamado] = useState(false);
  const [solicitandoCuenta, setSolicitandoCuenta] = useState(false);
  const [llamandoMozo, setLlamandoMozo] = useState(false);
  const [mensajeExito, setMensajeExito] = useState("");

  const storageKey = useMemo(
    () => (qrCode ? `smartfast_qr_cart_${qrCode}` : ""),
    [qrCode]
  );

  // Recuperar carrito guardado si la pantalla se recargó o hubo desconexión temporal
  useEffect(() => {
    if (typeof window === "undefined" || !storageKey) return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          items?: ItemCarritoQR[];
          observacionGeneral?: string;
        };
        if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
          setCarrito(parsed.items);
        }
        if (typeof parsed?.observacionGeneral === "string") {
          setObservacionGeneral(parsed.observacionGeneral);
        }
      }
    } catch {
      // Ignorar datos corruptos de localStorage
    } finally {
      setCarritoHidratado(true);
    }
  }, [storageKey]);

  // Guardar automáticamente cualquier cambio del carrito
  useEffect(() => {
    if (typeof window === "undefined" || !storageKey || !carritoHidratado) return;
    try {
      if (carrito.length > 0 || observacionGeneral.trim()) {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ items: carrito, observacionGeneral })
        );
      } else {
        window.localStorage.removeItem(storageKey);
      }
    } catch {
      // Ignorar cuota llena
    }
  }, [carrito, observacionGeneral, storageKey, carritoHidratado]);

  // Si el contenido del carrito cambia, rotamos la clave de idempotencia para el nuevo intento
  const firmaCarrito = useMemo(
    () =>
      JSON.stringify({
        obs: observacionGeneral.trim(),
        items: carrito.map((i) => ({
          id: i.producto.id,
          c: i.cantidad,
          o: i.observacion?.trim() || "",
        })),
      }),
    [carrito, observacionGeneral]
  );

  useEffect(() => {
    idempotencyKeyRef.current =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `qr-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }, [firmaCarrito]);

  const cargarMenu = useCallback(async () => {
    if (!qrCode) return;
    try {
      setCargando(true);
      setError("");

      const res = await fetch(`/api/menu/${encodeURIComponent(qrCode)}`, {
        cache: "no-store",
      });
      const data = await leerRespuestaJson<MenuData>(res);

      if (!res.ok || !data.success || !data.data) {
        throw new Error(data.message || "No se pudo cargar el menú.");
      }

      setMenu(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar el menú.");
    } finally {
      setCargando(false);
    }
  }, [qrCode]);

  const mesaId = menu?.mesa?.id;

  const cargarPedidosMesa = useCallback(async () => {
    if (!mesaId || !qrCode) return;
    try {
      const res = await fetch(
        `/api/atenciones?mesaId=${encodeURIComponent(mesaId)}&qrCode=${encodeURIComponent(qrCode)}`,
        { cache: "no-store" }
      );
      const data = await leerRespuestaJson<AtencionQrRespuesta>(res);
      if (res.ok && data.success && data.data) {
        const atencionActiva = data.data.atencion;
        if (atencionActiva) {
          setAtencionId(atencionActiva.id);
          setPedidosHistorial(
            Array.isArray(atencionActiva.pedidos) ? atencionActiva.pedidos : []
          );
          setCuentaSolicitada(atencionActiva.estado === "SOLICITO_CUENTA");
        } else {
          setAtencionId(null);
          setPedidosHistorial([]);
          setCuentaSolicitada(false);
        }
      }
    } catch {
      // Sincronización silenciosa en segundo plano
    }
  }, [mesaId, qrCode]);

  useEffect(() => {
    cargarMenu();
  }, [cargarMenu]);

  useEffect(() => {
    if (mesaId) {
      cargarPedidosMesa();
      const intervalo = window.setInterval(cargarPedidosMesa, 8000);
      return () => window.clearInterval(intervalo);
    }
  }, [mesaId, cargarPedidosMesa]);

  // Manejo del Carrito
  const totalCantidadCarrito = useMemo(() => {
    return carrito.reduce((sum, item) => sum + item.cantidad, 0);
  }, [carrito]);

  const totalPrecioCarrito = useMemo(() => {
    return carrito.reduce(
      (sum, item) => sum + Number(item.producto.precioVenta) * item.cantidad,
      0
    );
  }, [carrito]);

  function handleAgregarAlCarrito(
    producto: ProductoModalData,
    cantidad: number,
    observacion: string
  ) {
    if (!Number.isInteger(cantidad) || cantidad <= 0) return;
    setCarrito((prev) => {
      const existente = prev.find((item) => item.producto.id === producto.id);
      if (existente) {
        return prev.map((item) =>
          item.producto.id === producto.id
            ? {
                ...item,
                cantidad: Math.min(100, item.cantidad + cantidad),
                observacion: observacion || item.observacion,
              }
            : item
        );
      }
      return [...prev, { producto, cantidad: Math.min(100, cantidad), observacion }];
    });
    setMensajeExito(`¡${producto.nombre} agregado al pedido!`);
    setTimeout(() => setMensajeExito(""), 3000);
  }

  function handleIncrementar(productoId: string) {
    setCarrito((prev) =>
      prev.map((item) =>
        item.producto.id === productoId
          ? { ...item, cantidad: Math.min(100, item.cantidad + 1) }
          : item
      )
    );
  }

  function handleDecrementar(productoId: string) {
    setCarrito((prev) =>
      prev
        .map((item) =>
          item.producto.id === productoId
            ? { ...item, cantidad: item.cantidad - 1 }
            : item
        )
        .filter((item) => item.cantidad > 0)
    );
  }

  function handleRemover(productoId: string) {
    setCarrito((prev) => prev.filter((item) => item.producto.id !== productoId));
  }

  // Enviar Pedido a Cocina (Ingreso Inmediato en RECIBIDO con protección de doble clic e idempotencia)
  async function handleEnviarPedido() {
    if (carrito.length === 0 || !menu || enviandoRef.current || enviandoPedido) return;

    if (cuentaSolicitada) {
      setError(
        "La cuenta de esta mesa ya fue solicitada. Solicita apoyo al mozo si deseas agregar más productos."
      );
      return;
    }

    try {
      enviandoRef.current = true;
      setEnviandoPedido(true);
      setError("");

      const claveIntento =
        idempotencyKeyRef.current ||
        `qr-${menu.mesa.id}-${Date.now()}`;

      const payload = {
        sucursalId: menu.restaurante.sucursal.id,
        mesaId: menu.mesa.id,
        qrCode: qrCode || menu.mesa.qrCode || undefined,
        atencionId: atencionId || undefined,
        idempotencyKey: claveIntento,
        origen: "CLIENTE_QR",
        observacion: observacionGeneral.trim() || undefined,
        detalles: carrito.map((item) => ({
          productoId: item.producto.id,
          cantidad: item.cantidad,
          observacion: item.observacion || undefined,
        })),
      };

      const res = await fetch("/api/pedidos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Idempotency-Key": claveIntento,
        },
        body: JSON.stringify(payload),
      });

      const data = await leerRespuestaJson<{ id: string; numero: string; atencion?: { id: string } }>(res);
      if (!res.ok || !data.success) {
        // Refrescar catálogo si algún plato acaba de agotarse
        await cargarMenu();
        throw new Error(data.message || "No se pudo enviar el pedido a cocina.");
      }

      if (data.data?.atencion?.id) {
        setAtencionId(data.data.atencion.id);
      }

      setCarrito([]);
      setObservacionGeneral("");
      if (typeof window !== "undefined" && storageKey) {
        window.localStorage.removeItem(storageKey);
      }
      setDrawerCarritoAbierto(false);
      setMensajeExito(
        `¡Pedido ${data.data?.numero ? `#${data.data.numero} ` : ""}enviado a cocina! Puedes ver su estado en vivo.`
      );
      setTimeout(() => setMensajeExito(""), 5000);
      await cargarPedidosMesa();
    } catch (err) {
      // Ante error temporal de red o validación, el carrito permanece intacto
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo conectar con el servidor. Tu carrito sigue guardado para reintentar."
      );
    } finally {
      enviandoRef.current = false;
      setEnviandoPedido(false);
    }
  }

  // Acciones Rápidas: Llamar Mozo / Pedir Cuenta
  async function handleLlamarMozo() {
    if (!menu || llamandoMozo) return;
    try {
      setLlamandoMozo(true);
      setError("");
      const res = await fetch("/api/mozo/llamadas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mesaId: menu.mesa.id,
          qrCode: qrCode || menu.mesa.qrCode || undefined,
          tipo: "ATENCION",
        }),
      });
      const data = await leerRespuestaJson<unknown>(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || "No se pudo notificar al mozo.");
      }
      setMozoLlamado(true);
      setMensajeExito("¡El mozo ha sido notificado y viene a tu mesa!");
      setTimeout(() => setMensajeExito(""), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo notificar al mozo.");
    } finally {
      setLlamandoMozo(false);
    }
  }

  async function handlePedirCuenta() {
    if (solicitandoCuenta) return;
    if (!atencionId) {
      setError("Aún no tienes pedidos activos en la mesa para solicitar la cuenta.");
      return;
    }
    try {
      setSolicitandoCuenta(true);
      setError("");
      const res = await fetch(
        `/api/atenciones/${encodeURIComponent(atencionId)}/solicitar-cuenta`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }
      );
      const data = await leerRespuestaJson<unknown>(res);
      if (!res.ok || !data.success) {
        throw new Error(data.message || "No se pudo solicitar la cuenta.");
      }
      setCuentaSolicitada(true);
      setMensajeExito("¡Cuenta solicitada! El personal de caja la preparará de inmediato.");
      setTimeout(() => setMensajeExito(""), 5000);
      await cargarPedidosMesa();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo solicitar la cuenta.");
    } finally {
      setSolicitandoCuenta(false);
    }
  }

  // Filtrado de Productos
  const productosFiltrados = useMemo(() => {
    if (!menu) return [];

    let lista: ProductoMenu[] = [];
    if (categoriaSeleccionada === "TODAS") {
      lista = menu.categorias.flatMap((cat) => cat.productos);
    } else {
      const cat = menu.categorias.find((c) => c.id === categoriaSeleccionada);
      lista = cat ? cat.productos : [];
    }

    if (!busqueda.trim()) return lista;

    const term = busqueda.toLowerCase();
    return lista.filter(
      (p) =>
        p.nombre.toLowerCase().includes(term) ||
        (p.descripcion && p.descripcion.toLowerCase().includes(term))
    );
  }, [menu, categoriaSeleccionada, busqueda]);

  if (cargando && !menu) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0A1A30] text-white p-6 text-center">
        <div className="h-16 w-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mb-4">
          <LoaderCircle size={36} className="animate-spin text-[#F97316]" />
        </div>
        <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#FDBA74] mb-1">
          SmartFast · Autoservicio QR
        </span>
        <h2 className="text-2xl font-black tracking-tight">Cargando Carta Digital...</h2>
        <p className="text-sm text-slate-300 mt-2 max-w-xs">
          Preparando el menú inteligente de tu mesa al instante.
        </p>
      </div>
    );
  }

  if (error && !menu) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F7FB] text-[#0F2744] p-6 text-center">
        <div className="max-w-md w-full rounded-3xl bg-white border border-slate-200 p-8 shadow-sm">
          <AlertCircle size={48} className="text-rose-500 mx-auto mb-4" />
          <h2 className="text-2xl font-black">No se pudo cargar la mesa</h2>
          <p className="text-sm text-slate-500 mt-2">{error}</p>
          <button
            type="button"
            onClick={cargarMenu}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F97316] px-6 py-3 font-extrabold text-white shadow-md shadow-[#F97316]/25 hover:bg-[#EA580C] transition cursor-pointer"
          >
            <RefreshCcw size={18} />
            <span>Intentar nuevamente</span>
          </button>
        </div>
      </div>
    );
  }

  if (!menu) return null;

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-[#0F2744] pb-28">
      {/* Header Sticky */}
      <MenuQrHeader
        restauranteNombre={menu.restaurante.nombre}
        mesaNombre={menu.mesa.nombre}
        zonaNombre={menu.mesa.zona.nombre}
        capacidad={menu.mesa.capacidad}
        cuentaSolicitada={cuentaSolicitada}
        mozoLlamado={mozoLlamado}
        solicitandoCuenta={solicitandoCuenta}
        llamandoMozo={llamandoMozo}
        onLlamarMozo={handleLlamarMozo}
        onPedirCuenta={handlePedirCuenta}
        onVerHistorial={() => setModalHistorialAbierto(true)}
        cantidadPedidos={pedidosHistorial.length}
      />

      <div className="mx-auto max-w-5xl px-4 pt-4 space-y-4">
        {/* Guía interactiva de flujo rápido QR */}
        <section className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-extrabold text-[#0F2744]">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F97316] text-[11px] font-black text-white">
                1
              </span>
              <span>Elige tus platos</span>
            </div>
            <span className="text-slate-300 hidden sm:inline">→</span>
            <div
              className={`flex items-center gap-2 font-bold ${totalCantidadCarrito > 0 ? "text-[#F97316]" : "text-slate-500"
                }`}
            >
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black ${totalCantidadCarrito > 0
                  ? "bg-[#F97316] text-white"
                  : "bg-slate-100 text-slate-500"
                  }`}
              >
                2
              </span>
              <span>Envía directo a cocina</span>
            </div>
            <span className="text-slate-300 hidden sm:inline">→</span>
            <div
              className={`flex items-center gap-2 font-bold ${pedidosHistorial.length > 0 ? "text-emerald-600" : "text-slate-500"
                }`}
            >
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black ${pedidosHistorial.length > 0
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-100 text-slate-500"
                  }`}
              >
                3
              </span>
              <span>Disfruta en {menu.mesa.nombre}</span>
            </div>
          </div>
        </section>

        {/* Notificaciones */}
        {mensajeExito && (
          <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 p-3.5 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-2xs animate-in fade-in">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            <span>{mensajeExito}</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2.5 rounded-2xl bg-rose-50 p-3.5 border border-rose-200 text-rose-800 text-xs font-bold shadow-2xs animate-in fade-in">
            <AlertCircle size={18} className="text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Buscador de Platos */}
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar platos, combos, bebidas..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm font-medium text-[#0F2744] placeholder:text-slate-400 shadow-2xs focus:border-[#0F2744] focus:outline-none transition"
          />
        </div>

        {/* Barra de Categorías Deslizable */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            type="button"
            onClick={() => setCategoriaSeleccionada("TODAS")}
            className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold whitespace-nowrap transition cursor-pointer ${categoriaSeleccionada === "TODAS"
              ? "bg-[#0F2744] text-white shadow-md shadow-[#0F2744]/20"
              : "bg-white border border-slate-200 text-slate-600 hover:border-[#F97316] hover:text-[#0F2744]"
              }`}
          >
            Todas las Especialidades
          </button>
          {menu.categorias.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoriaSeleccionada(cat.id)}
              className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold whitespace-nowrap transition cursor-pointer ${categoriaSeleccionada === cat.id
                ? "bg-[#0F2744] text-white shadow-md shadow-[#0F2744]/20"
                : "bg-white border border-slate-200 text-slate-600 hover:border-[#F97316] hover:text-[#0F2744]"
                }`}
            >
              {cat.nombre}
            </button>
          ))}
        </div>

        {/* Cuadrícula de Platos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          {productosFiltrados.map((producto) => (
            <article
              key={producto.id}
              className="rounded-3xl border border-slate-200/90 bg-white overflow-hidden flex flex-col hover:border-[#F97316]/60 hover:shadow-lg transition shadow-xs"
            >
              {/* Foto o Placeholder */}
              <div
                className="relative h-44 w-full bg-[#0F2744]/5 cursor-pointer overflow-hidden"
                onClick={() => setProductoModal(producto)}
              >
                {producto.imagenUrl ? (
                  <Image
                    src={producto.imagenUrl}
                    alt={producto.nombre}
                    fill
                    className="object-cover transition-transform duration-300 hover:scale-105"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0F2744]/6 to-[#F97316]/8 text-[#0F2744]/40 gap-1.5">
                    <UtensilsCrossed size={34} className="text-[#F97316]/70" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">
                      SmartFast
                    </span>
                  </div>
                )}
                {producto.tiempoPreparacion > 0 && (
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[#0A1A30]/85 backdrop-blur-md px-2.5 py-1 text-[10px] font-extrabold text-[#FDBA74] flex items-center gap-1 shadow-sm">
                    <Clock3 size={11} />
                    ~{producto.tiempoPreparacion} min
                  </span>
                )}
              </div>

              {/* Info */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3
                    className="font-extrabold text-[#0F2744] text-base leading-snug cursor-pointer hover:text-[#F97316] transition"
                    onClick={() => setProductoModal(producto)}
                  >
                    {producto.nombre}
                  </h3>
                  {producto.descripcion && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {producto.descripcion}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-lg font-black text-[#0F2744]">
                    {formatearMoneda(producto.precioVenta)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setProductoModal(producto)}
                    disabled={cuentaSolicitada}
                    className="flex items-center gap-1.5 rounded-xl bg-[#F97316] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm shadow-[#F97316]/25 hover:bg-[#EA580C] active:scale-95 transition cursor-pointer disabled:opacity-50"
                  >
                    <Plus size={15} />
                    <span>Agregar</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Botón Flotante del Carrito */}
      {totalCantidadCarrito > 0 && (
        <div className="fixed bottom-5 inset-x-4 z-40 max-w-lg mx-auto animate-in slide-in-from-bottom duration-300">
          <button
            type="button"
            onClick={() => setDrawerCarritoAbierto(true)}
            className="w-full flex items-center justify-between rounded-2xl bg-[#0F2744] px-5 py-3.5 font-extrabold text-white shadow-2xl shadow-[#0A1A30]/40 border border-white/10 hover:bg-[#17365D] active:scale-[0.98] transition cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-xl bg-[#F97316] text-white flex items-center justify-center text-sm font-black shadow-sm">
                {totalCantidadCarrito}
              </div>
              <div className="text-left">
                <span className="block text-sm font-extrabold leading-tight">
                  Ver Pedido Actual
                </span>
                <span className="block text-[11px] font-medium text-slate-300">
                  Listo para enviar a cocina
                </span>
              </div>
            </div>
            <span className="text-lg font-black text-[#FDBA74]">
              {formatearMoneda(totalPrecioCarrito)}
            </span>
          </button>
        </div>
      )}

      {/* Drawer Carrito */}
      <MenuQrCarritoDrawer
        isOpen={drawerCarritoAbierto}
        onClose={() => setDrawerCarritoAbierto(false)}
        items={carrito}
        observacionGeneral={observacionGeneral}
        onObservacionGeneralChange={setObservacionGeneral}
        onIncrementar={handleIncrementar}
        onDecrementar={handleDecrementar}
        onRemover={handleRemover}
        onEnviarPedido={handleEnviarPedido}
        enviando={enviandoPedido}
      />

      {/* Modal Detalle de Plato */}
      <MenuQrProductModal
        producto={productoModal}
        onClose={() => setProductoModal(null)}
        onAgregarAlCarrito={handleAgregarAlCarrito}
      />

      {/* Modal Historial de la Mesa */}
      <MenuQrHistorialModal
        isOpen={modalHistorialAbierto}
        onClose={() => setModalHistorialAbierto(false)}
        pedidos={pedidosHistorial}
        mesaNombre={menu.mesa.nombre}
      />
    </div>
  );
}