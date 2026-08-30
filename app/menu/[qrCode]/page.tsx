"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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

  // Estado del Carrito
  const [carrito, setCarrito] = useState<ItemCarritoQR[]>([]);
  const [observacionGeneral, setObservacionGeneral] = useState("");
  const [drawerCarritoAbierto, setDrawerCarritoAbierto] = useState(false);
  const [enviandoPedido, setEnviandoPedido] = useState(false);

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

  const cargarMenu = useCallback(async () => {
    if (!qrCode) return;
    try {
      setCargando(true);
      setError("");

      const res = await fetch(`/api/menu/${encodeURIComponent(qrCode)}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as ApiResponse<MenuData>;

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
    if (!mesaId) return;
    try {
      const res = await fetch(`/api/atenciones?mesaId=${mesaId}&activa=true`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        setAtencionId(data.data.id);
        if (Array.isArray(data.data.pedidos)) {
          setPedidosHistorial(data.data.pedidos);
        }
        if (data.data.estado === "SOLICITO_CUENTA") {
          setCuentaSolicitada(true);
        }
      }
    } catch {
      // Sincronización silenciosa
    }
  }, [mesaId]);

  useEffect(() => {
    cargarMenu();
  }, [cargarMenu]);

  useEffect(() => {
    if (mesaId) {
      cargarPedidosMesa();
      const intervalo = window.setInterval(cargarPedidosMesa, 15000);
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
    setCarrito((prev) => {
      const existente = prev.find((item) => item.producto.id === producto.id);
      if (existente) {
        return prev.map((item) =>
          item.producto.id === producto.id
            ? {
                ...item,
                cantidad: item.cantidad + cantidad,
                observacion: observacion || item.observacion,
              }
            : item
        );
      }
      return [...prev, { producto, cantidad, observacion }];
    });
    setMensajeExito(`¡${producto.nombre} agregado al pedido!`);
    setTimeout(() => setMensajeExito(""), 3000);
  }

  function handleIncrementar(productoId: string) {
    setCarrito((prev) =>
      prev.map((item) =>
        item.producto.id === productoId
          ? { ...item, cantidad: item.cantidad + 1 }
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

  // Enviar Pedido a Cocina (Ingreso Inmediato en RECIBIDO)
  async function handleEnviarPedido() {
    if (carrito.length === 0 || !menu) return;

    try {
      setEnviandoPedido(true);
      setError("");

      const payload = {
        sucursalId: menu.restaurante.sucursal.id,
        mesaId: menu.mesa.id,
        atencionId: atencionId || undefined,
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "No se pudo enviar el pedido a cocina.");
      }

      setCarrito([]);
      setObservacionGeneral("");
      setDrawerCarritoAbierto(false);
      setMensajeExito("¡Pedido enviado a cocina! Se está preparando.");
      setTimeout(() => setMensajeExito(""), 5000);
      await cargarPedidosMesa();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al enviar el pedido.");
    } finally {
      setEnviandoPedido(false);
    }
  }

  // Acciones Rápidas: Llamar Mozo / Pedir Cuenta
  async function handleLlamarMozo() {
    if (!menu) return;
    try {
      setLlamandoMozo(true);
      await fetch("/api/mozo/llamadas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mesaId: menu.mesa.id, tipo: "ATENCION" }),
      });
      setMozoLlamado(true);
      setMensajeExito("¡El mozo ha sido notificado y viene a tu mesa!");
      setTimeout(() => setMensajeExito(""), 4000);
    } catch {
      // Fallback
    } finally {
      setLlamandoMozo(false);
    }
  }

  async function handlePedirCuenta() {
    if (!atencionId) return;
    try {
      setSolicitandoCuenta(true);
      const res = await fetch(`/api/atenciones/${atencionId}/solicitar-cuenta`, {
        method: "POST",
      });
      if (res.ok) {
        setCuentaSolicitada(true);
        setMensajeExito("¡Cuenta solicitada! El personal de caja la preparará de inmediato.");
        setTimeout(() => setMensajeExito(""), 5000);
      }
    } catch {
      // Fallback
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
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white p-6 text-center">
        <LoaderCircle size={44} className="animate-spin text-emerald-500 mb-4" />
        <h2 className="text-2xl font-black">Cargando Menú Campestre...</h2>
        <p className="text-sm text-slate-400 mt-2">Preparando los mejores sabores para ti.</p>
      </div>
    );
  }

  if (error && !menu) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white p-6 text-center">
        <AlertCircle size={48} className="text-rose-500 mb-4" />
        <h2 className="text-2xl font-black">No se pudo cargar la mesa</h2>
        <p className="text-sm text-slate-400 mt-2 max-w-md">{error}</p>
        <button
          type="button"
          onClick={cargarMenu}
          className="mt-6 flex items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 font-bold text-white shadow-lg hover:bg-emerald-500 transition"
        >
          <RefreshCcw size={18} />
          <span>Intentar nuevamente</span>
        </button>
      </div>
    );
  }

  if (!menu) return null;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 pb-28">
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
        {/* Notificaciones */}
        {mensajeExito && (
          <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-500/20 p-3.5 border border-emerald-500/40 text-emerald-200 text-xs font-bold animate-in fade-in">
            <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
            <span>{mensajeExito}</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2.5 rounded-2xl bg-rose-500/20 p-3.5 border border-rose-500/40 text-rose-200 text-xs font-bold animate-in fade-in">
            <AlertCircle size={18} className="text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Buscador de Platos */}
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar platos, carnes, bebidas..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full rounded-2xl border border-slate-800 bg-slate-950/80 py-3 pl-11 pr-4 text-sm font-medium text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {/* Barra de Categorías Deslizable */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            type="button"
            onClick={() => setCategoriaSeleccionada("TODAS")}
            className={`rounded-2xl px-4 py-2.5 text-xs font-black whitespace-nowrap transition ${
              categoriaSeleccionada === "TODAS"
                ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20"
                : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
            }`}
          >
            Todas las Especialidades
          </button>
          {menu.categorias.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoriaSeleccionada(cat.id)}
              className={`rounded-2xl px-4 py-2.5 text-xs font-black whitespace-nowrap transition ${
                categoriaSeleccionada === cat.id
                  ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20"
                  : "bg-slate-800/80 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {cat.nombre}
            </button>
          ))}
        </div>

        {/* Cuadrícula de Platos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {productosFiltrados.map((producto) => (
            <article
              key={producto.id}
              className="rounded-3xl border border-slate-800/80 bg-slate-950/60 overflow-hidden flex flex-col hover:border-emerald-500/30 transition shadow-lg"
            >
              {/* Foto o Placeholder */}
              <div
                className="relative h-44 w-full bg-slate-900 cursor-pointer"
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
                  <div className="h-full w-full flex items-center justify-center text-slate-700">
                    <UtensilsCrossed size={36} />
                  </div>
                )}
                {producto.tiempoPreparacion > 0 && (
                  <span className="absolute bottom-2 left-2 rounded-full bg-slate-950/80 backdrop-blur-md px-2.5 py-1 text-[10px] font-black text-amber-300 flex items-center gap-1">
                    <Clock3 size={11} />
                    ~{producto.tiempoPreparacion} min
                  </span>
                )}
              </div>

              {/* Info */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3
                    className="font-black text-white text-base leading-snug cursor-pointer hover:text-emerald-400 transition"
                    onClick={() => setProductoModal(producto)}
                  >
                    {producto.nombre}
                  </h3>
                  {producto.descripcion && (
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {producto.descripcion}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                  <span className="text-lg font-black text-emerald-400">
                    {formatearMoneda(producto.precioVenta)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setProductoModal(producto)}
                    className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-black text-white shadow-md hover:bg-emerald-500 active:scale-95 transition"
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
            className="w-full flex items-center justify-between rounded-3xl bg-emerald-500 px-6 py-4 font-black text-slate-950 shadow-2xl shadow-emerald-500/30 hover:bg-emerald-400 active:scale-95 transition"
          >
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-slate-950 text-emerald-400 flex items-center justify-center text-sm font-black">
                {totalCantidadCarrito}
              </div>
              <span className="text-sm font-black">Ver Pedido Actual</span>
            </div>
            <span className="text-lg font-black">{formatearMoneda(totalPrecioCarrito)}</span>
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