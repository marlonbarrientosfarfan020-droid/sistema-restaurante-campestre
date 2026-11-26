"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  Minus,
  Plus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { usePrinter } from "@/hooks/usePrinter";
import { ThermalReceiptModal } from "@/components/impresion/ThermalReceiptModal";
import { PosConfirmModal } from "@/components/ui/PosConfirmModal";
import { MozoMesaHeader } from "@/components/mozo/MozoMesaHeader";
import {
  MozoProductGrid,
  type ProductoMozo,
} from "@/components/mozo/MozoProductGrid";
import {
  MozoCartBar,
  type ItemCarritoMozo,
} from "@/components/mozo/MozoCartBar";
import {
  MozoConsumoModal,
  type ConsolidadoItem,
} from "@/components/mozo/MozoConsumoModal";
import { MozoPedirCuentaModal } from "@/components/mozo/MozoPedirCuentaModal";
import {
  MozoPedidosHistorialModal,
  type PedidoHistorialItem,
} from "@/components/mozo/MozoPedidosHistorialModal";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data?: T;
};

type MesaDetalle = {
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
    sucursalId: string;
  };
  atencionActual: {
    id: string;
    codigo: string;
    estado: string;
    cantidadPersonas: number;
    metodoPagoPrevisto: string | null;
    subtotal: number | string;
    descuento: number | string;
    total: number | string;
    fechaApertura: string;
  } | null;
};

export default function MesaMozoPage() {
  const router = useRouter();
  const params = useParams<{ mesaId: string }>();
  const mesaId = params?.mesaId;

  // Estados de datos
  const [mesa, setMesa] = useState<MesaDetalle | null>(null);
  const [productos, setProductos] = useState<ProductoMozo[]>([]);
  const [pedidos, setPedidos] = useState<PedidoHistorialItem[]>([]);
  const [carrito, setCarrito] = useState<ItemCarritoMozo[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [cantidadPersonas, setCantidadPersonas] = useState(1);

  // Estados de control
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");
  const enviandoRef = useRef(false);
  const idempotencyKeyRef = useRef("");

  // Estados de Modales
  const [modalPedidos, setModalPedidos] = useState(false);
  const [modalConsumo, setModalConsumo] = useState(false);
  const [modalCuenta, setModalCuenta] = useState(false);
  const [modalConfirmarSalida, setModalConfirmarSalida] = useState(false);

  const draftKey = useMemo(() => (mesaId ? `pos_draft_cart_${mesaId}` : ""), [mesaId]);

  // Recuperar borrador de comanda si el mozo salió accidentalmente
  useEffect(() => {
    if (typeof window !== "undefined" && draftKey) {
      try {
        const guardado = sessionStorage.getItem(draftKey);
        if (guardado) {
          const parsed = JSON.parse(guardado);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCarrito(parsed);
          }
        }
      } catch {
        // Ignorar
      }
    }
  }, [draftKey]);

  // Persistir comanda en sessionStorage automáticamente
  useEffect(() => {
    if (typeof window !== "undefined" && draftKey) {
      try {
        if (carrito.length > 0) {
          sessionStorage.setItem(draftKey, JSON.stringify(carrito));
        } else {
          sessionStorage.removeItem(draftKey);
        }
      } catch {
        // Ignorar
      }
    }
  }, [carrito, draftKey]);

  function handleVolver() {
    if (carrito.length > 0) {
      setModalConfirmarSalida(true);
    } else {
      router.push("/dashboard/mozo");
    }
  }

  function handleConfirmarDescarteYVolver() {
    if (typeof window !== "undefined" && draftKey) {
      sessionStorage.removeItem(draftKey);
    }
    setCarrito([]);
    setModalConfirmarSalida(false);
    router.push("/dashboard/mozo");
  }

  const {
    imprimiendo,
    imprimirComandaCocina,
    imprimirComandaControl,
    imprimirPrecuenta,
    modalAbierto,
    cerrarModal,
    ultimoResultado,
  } = usePrinter();

  // Cargar información de la mesa
  const cargarMesa = useCallback(async () => {
    if (!mesaId) return null;
    const res = await fetch(`/api/mesas/${encodeURIComponent(mesaId)}`, {
      cache: "no-store",
    });
    const json = (await res.json()) as ApiResponse<MesaDetalle>;
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json.message || "No se pudo cargar la mesa.");
    }
    setMesa(json.data);
    return json.data;
  }, [mesaId]);

  // Cargar catálogo de productos de la sucursal
  const cargarProductos = useCallback(async (sucursalId: string) => {
    const res = await fetch(
      `/api/productos?sucursalId=${encodeURIComponent(sucursalId)}`,
      { cache: "no-store" }
    );
    const json = (await res.json()) as ApiResponse<ProductoMozo[]>;
    if (res.ok && json.success && json.data) {
      setProductos(json.data);
    }
  }, []);

  // Cargar historial de pedidos de la atención
  const cargarPedidos = useCallback(async (atencionId: string) => {
    const res = await fetch(
      `/api/pedidos?atencionId=${encodeURIComponent(atencionId)}`,
      { cache: "no-store" }
    );
    const json = (await res.json()) as ApiResponse<PedidoHistorialItem[]>;
    if (res.ok && json.success && json.data) {
      setPedidos(json.data);
    }
  }, []);

  // Sincronización general
  const sincronizar = useCallback(
    async (mostrarCarga = false) => {
      try {
        if (mostrarCarga) setCargando(true);
        const mesaActual = await cargarMesa();

        if (mesaActual?.zona?.sucursalId) {
          await cargarProductos(mesaActual.zona.sucursalId);
        }

        if (mesaActual?.atencionActual?.id) {
          await cargarPedidos(mesaActual.atencionActual.id);
        } else {
          setPedidos([]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al sincronizar.");
      } finally {
        setCargando(false);
      }
    },
    [cargarMesa, cargarProductos, cargarPedidos]
  );

  useEffect(() => {
    sincronizar(true);
    const intervalo = window.setInterval(() => sincronizar(false), 6000);
    return () => window.clearInterval(intervalo);
  }, [sincronizar]);

  // Consolidar consumo de la mesa
  const consumoConsolidado = useMemo(() => {
    const mapa = new Map<string, ConsolidadoItem>();

    pedidos
      .filter((p) => p.estado !== "ANULADO")
      .forEach((pedido) => {
        pedido.detalles.forEach((det) => {
          const key = det.producto.id;
          const cant = Number(det.cantidad);
          const sub = Number(det.subtotal);
          const precio = Number(det.precioUnitario);
          const obs = det.observacion?.trim();

          if (mapa.has(key)) {
            const item = mapa.get(key)!;
            item.cantidad += cant;
            item.subtotal += sub;
            if (obs && !item.observaciones.includes(obs)) {
              item.observaciones.push(obs);
            }
          } else {
            mapa.set(key, {
              productoId: key,
              nombre: det.producto.nombre,
              precioUnitario: precio,
              cantidad: cant,
              subtotal: sub,
              observaciones: obs ? [obs] : [],
            });
          }
        });
      });

    return Array.from(mapa.values());
  }, [pedidos]);

  // Contadores y validaciones
  const cantidadesEnCarrito = useMemo(() => {
    const map: Record<string, number> = {};
    carrito.forEach((item) => {
      map[item.producto.id] = item.cantidad;
    });
    return map;
  }, [carrito]);

  const cuentaSolicitada =
    mesa?.estado === "SOLICITO_CUENTA" ||
    mesa?.atencionActual?.estado === "SOLICITO_CUENTA";

  const puedePedir =
    Boolean(mesa?.atencionActual) && !cuentaSolicitada && mesa?.estado !== "PAGADA";

  const pedidosPendientesCocina = useMemo(() => {
    return pedidos.filter((p) => !["ENTREGADO", "ANULADO"].includes(p.estado))
      .length;
  }, [pedidos]);

  const pedidosListosEntrega = useMemo(() => {
    return pedidos.filter((p) => p.estado === "LISTO" || p.estado === "EN_ENTREGA");
  }, [pedidos]);

  const firmaCarritoMozo = useMemo(
    () =>
      JSON.stringify(
        carrito.map((i) => ({
          id: i.producto.id,
          c: i.cantidad,
          o: i.observacion?.trim() || "",
        }))
      ),
    [carrito]
  );

  useEffect(() => {
    idempotencyKeyRef.current =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `mozo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }, [firmaCarritoMozo]);

  // Filtrado de productos para el mozo
  const productosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return productos;
    return productos.filter(
      (p) =>
        p.nombre.toLowerCase().includes(texto) ||
        p.codigo.toLowerCase().includes(texto)
    );
  }, [productos, busqueda]);

  // Acciones del Carrito
  function handleAgregarProducto(producto: ProductoMozo) {
    if (!puedePedir) return;

    setCarrito((actual) => {
      const existe = actual.find((item) => item.producto.id === producto.id);
      if (existe) {
        return actual.map((item) =>
          item.producto.id === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }
      return [...actual, { producto, cantidad: 1, observacion: "" }];
    });
  }

  function handleCambiarCantidad(productoId: string, cantidad: number) {
    if (cantidad <= 0) {
      handleRemoverItem(productoId);
      return;
    }
    setCarrito((actual) =>
      actual.map((item) =>
        item.producto.id === productoId ? { ...item, cantidad } : item
      )
    );
  }

  function handleCambiarObservacion(productoId: string, observacion: string) {
    setCarrito((actual) =>
      actual.map((item) =>
        item.producto.id === productoId ? { ...item, observacion } : item
      )
    );
  }

  function handleRemoverItem(productoId: string) {
    setCarrito((actual) => actual.filter((i) => i.producto.id !== productoId));
  }

  // Acción: Abrir Mesa
  async function handleAbrirAtencion() {
    if (!mesa) return;
    try {
      setProcesando(true);
      setError("");

      const res = await fetch("/api/mozo/atenciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mesaId: mesa.id,
          cantidadPersonas: Math.max(
            1,
            Math.min(mesa.capacidad, Number(cantidadPersonas) || 1)
          ),
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "No se pudo abrir la mesa.");
      }

      toast.success("Mesa abierta", {
        description: `Mesa ${mesa.nombre} lista para tomar comandas.`,
      });
      await sincronizar(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error abriendo mesa.";
      setError(msg);
      toast.error("Error al abrir mesa", { description: msg });
    } finally {
      setProcesando(false);
    }
  }

  // Acción Principal: ENVIAR E IMPRIMIR (1 Solo Clic con protección de idempotencia)
  async function handleEnviarEImprimir() {
    if (
      !mesa?.atencionActual ||
      carrito.length === 0 ||
      !puedePedir ||
      procesando ||
      enviandoRef.current
    ) {
      return;
    }

    try {
      enviandoRef.current = true;
      setProcesando(true);
      setError("");

      const claveIntento =
        idempotencyKeyRef.current || `mozo-${mesa.atencionActual.id}-${Date.now()}`;

      const res = await fetch("/api/mozo/pedidos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Idempotency-Key": claveIntento,
        },
        body: JSON.stringify({
          atencionId: mesa.atencionActual.id,
          mesaId: mesa.id,
          idempotencyKey: claveIntento,
          detalles: carrito.map((item) => ({
            productoId: item.producto.id,
            cantidad: item.cantidad,
            observacion: item.observacion || undefined,
          })),
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || "No se pudo registrar el pedido.");
      }

      const nuevoPedido = json.data;
      if (typeof window !== "undefined" && draftKey) {
        sessionStorage.removeItem(draftKey);
      }
      setCarrito([]);
      setBusqueda("");

      toast.success("Pedido enviado e impresión iniciada", {
        description: `Comanda #${nuevoPedido.numero} registrada en Cocina e Impresoras térmicas.`,
        duration: 4500,
      });

      await sincronizar(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error enviando pedido.";
      setError(msg);
      toast.error("Error al enviar pedido", { description: msg });
    } finally {
      enviandoRef.current = false;
      setProcesando(false);
    }
  }

  async function handleConfirmarEntregaMesa(pedidoId: string) {
    if (procesando) return;
    try {
      setProcesando(true);
      setError("");
      const res = await fetch("/api/entregas", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pedidoId, estado: "ENTREGADO" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "No se pudo confirmar la entrega.");
      }
      toast.success("Pedido entregado en mesa");
      await sincronizar(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error confirmando entrega.";
      setError(msg);
      toast.error("Error al entregar", { description: msg });
    } finally {
      setProcesando(false);
    }
  }

  // Acción: Imprimir Pre-cuenta
  async function handleImprimirPrecuenta() {
    if (!mesa?.atencionActual?.id) return;
    try {
      await imprimirPrecuenta(mesa.atencionActual.id);
    } catch {
      // usePrinter maneja notificaciones
    }
  }

  // Acción: Pedir Cuenta a Caja
  async function handleSolicitarCuenta(metodoPago: string, observacion: string) {
    if (!mesa?.atencionActual?.id) return;
    try {
      setProcesando(true);
      setError("");

      const res = await fetch(
        `/api/atenciones/${encodeURIComponent(mesa.atencionActual.id)}/solicitar-cuenta`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            metodoPagoPrevisto: metodoPago,
            observacion: observacion || undefined,
          }),
        }
      );

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "No se pudo solicitar la cuenta.");
      }

      setModalCuenta(false);
      toast.success("Cuenta solicitada a Caja", {
        description: `Caja notificada para cobrar Mesa ${mesa.nombre} (${metodoPago}).`,
      });

      await sincronizar(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error al solicitar cuenta.";
      setError(msg);
      toast.error("Error al solicitar cuenta", { description: msg });
    } finally {
      setProcesando(false);
    }
  }

  // Reimpresión individual
  async function handleReimprimirCocina(pedidoId: string) {
    await imprimirComandaCocina(pedidoId);
  }

  async function handleReimprimirControl(pedidoId: string) {
    await imprimirComandaControl(pedidoId);
  }

  if (cargando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F4F7FB]">
        <div className="text-center">
          <LoaderCircle size={40} className="mx-auto animate-spin text-[#F97316]" />
          <p className="mt-3 text-xs font-bold text-slate-500">Cargando comanda...</p>
        </div>
      </main>
    );
  }

  if (!mesa) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F4F7FB] p-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm max-w-md">
          <AlertCircle size={36} className="mx-auto text-rose-600 mb-3" />
          <h2 className="text-lg font-black text-[#0F2744]">Mesa no disponible</h2>
          <p className="text-xs text-slate-500 mt-1">{error || "No se pudo cargar la mesa."}</p>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] pb-36">
      {/* Header Sticky */}
      <MozoMesaHeader
        mesaNombre={mesa.nombre}
        zonaNombre={mesa.zona.nombre}
        cantidadPersonas={mesa.atencionActual?.cantidadPersonas}
        cantidadPedidos={pedidos.length}
        totalConsumo={mesa.atencionActual?.total || 0}
        cuentaSolicitada={cuentaSolicitada}
        onVerPedidos={() => setModalPedidos(true)}
        onVerConsumo={() => setModalConsumo(true)}
        onPedirCuenta={() => setModalCuenta(true)}
        onVolver={handleVolver}
      />

      <div className="mx-auto max-w-6xl space-y-4 p-3 sm:p-4">
        {/* Banner de Errores */}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-800 flex items-center gap-2 animate-in fade-in">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Aviso rápido de pedidos listos en Cocina para esta mesa */}
        {pedidosListosEntrega.length > 0 && (
          <section className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 sm:p-4 shadow-2xs space-y-2.5">
            <p className="text-xs font-black uppercase tracking-wider text-emerald-800">
              Pedidos listos para entregar en esta mesa ({pedidosListosEntrega.length})
            </p>
            <div className="flex flex-col gap-2">
              {pedidosListosEntrega.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white border border-emerald-200 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-black text-[#0F2744] font-mono">
                      #{p.numero}
                    </span>
                    <span className="ml-2 text-slate-600 font-semibold">
                      {p.detalles.map((d) => `${Number(d.cantidad)}x ${d.producto.nombre}`).join(", ")}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={procesando}
                    onClick={() => handleConfirmarEntregaMesa(p.id)}
                    className="shrink-0 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-white transition cursor-pointer disabled:opacity-50"
                  >
                    Confirmar Entrega
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Mesa Libre: Pantalla de Apertura */}
        {!mesa.atencionActual ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
            <div className="mx-auto max-w-md text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF7ED] text-[#F97316] border border-[#FED7AA] mb-4">
                <Users size={30} />
              </div>

              <h2 className="text-xl font-black text-[#0F2744]">Mesa Libre</h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                Selecciona la cantidad de personas para abrir la atención
              </p>

              <div className="mx-auto mt-5 flex max-w-xs items-center justify-between rounded-xl bg-[#F4F7FB] border border-slate-200 p-2">
                <button
                  type="button"
                  onClick={() =>
                    setCantidadPersonas((act) => Math.max(1, act - 1))
                  }
                  className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-[#0F2744] border border-slate-200 shadow-2xs font-black hover:bg-slate-50 active:scale-95 cursor-pointer"
                >
                  <Minus size={18} />
                </button>

                <span className="text-2xl sm:text-3xl font-black text-[#0F2744]">
                  {cantidadPersonas}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setCantidadPersonas((act) =>
                      Math.min(mesa.capacidad, act + 1)
                    )
                  }
                  className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#0F2744] text-white font-black hover:bg-[#17365D] active:scale-95 cursor-pointer"
                >
                  <Plus size={18} />
                </button>
              </div>

              <p className="mt-2 text-xs font-bold text-slate-500">
                Capacidad: {mesa.capacidad} personas
              </p>

              <button
                type="button"
                onClick={handleAbrirAtencion}
                disabled={procesando}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] px-5 py-3.5 text-sm sm:text-base font-black text-white shadow-md shadow-[#F97316]/25 active:scale-95 transition disabled:opacity-50 cursor-pointer"
              >
                {procesando ? (
                  <LoaderCircle size={18} className="animate-spin text-white" />
                ) : (
                  <CheckCircle2 size={18} className="text-white" />
                )}
                <span>ABRIR Y TOMAR PEDIDO</span>
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Estado: Cuenta Solicitada */}
            {cuentaSolicitada ? (
              <section className="rounded-2xl border border-sky-300 bg-sky-50 p-6 text-center shadow-2xs">
                <CheckCircle2 size={36} className="mx-auto text-sky-700 mb-2" />
                <h2 className="text-base sm:text-lg font-black text-sky-950">
                  Cuenta Solicitada a Caja
                </h2>
                <p className="text-xs text-sky-800 mt-1 max-w-md mx-auto">
                  La caja está procesando el cobro de esta mesa. No se admiten nuevos pedidos.
                </p>
              </section>
            ) : (
              /* Catálogo de Productos */
              <MozoProductGrid
                productos={productosFiltrados}
                busqueda={busqueda}
                onBusquedaChange={setBusqueda}
                onAgregarProducto={handleAgregarProducto}
                cantidadesEnCarrito={cantidadesEnCarrito}
                deshabilitado={!puedePedir || procesando}
              />
            )}
          </>
        )}
      </div>

      {/* Barra Flotante Inferior de Pedido (Carrito + Enviar e Imprimir) */}
      <MozoCartBar
        carrito={carrito}
        consumoActualMesa={mesa.atencionActual?.total || 0}
        onCambiarCantidad={handleCambiarCantidad}
        onCambiarObservacion={handleCambiarObservacion}
        onRemoverItem={handleRemoverItem}
        onEnviarEImprimir={handleEnviarEImprimir}
        procesando={procesando}
      />

      {/* Modal 1: Consumo Acumulado y Pre-cuenta */}
      <MozoConsumoModal
        isOpen={modalConsumo}
        onClose={() => setModalConsumo(false)}
        mesaNombre={mesa.nombre}
        atencionCodigo={mesa.atencionActual?.codigo}
        items={consumoConsolidado}
        subtotal={mesa.atencionActual?.subtotal || 0}
        descuento={mesa.atencionActual?.descuento || 0}
        total={mesa.atencionActual?.total || 0}
        onImprimirPrecuenta={handleImprimirPrecuenta}
        imprimiendo={imprimiendo}
      />

      {/* Modal 2: Pedir Cuenta a Caja */}
      <MozoPedirCuentaModal
        isOpen={modalCuenta}
        onClose={() => setModalCuenta(false)}
        mesaNombre={mesa.nombre}
        totalPagar={mesa.atencionActual?.total || 0}
        cantidadPersonas={mesa.atencionActual?.cantidadPersonas}
        cantidadPedidos={pedidos.length}
        pedidosPendientesCocina={pedidosPendientesCocina}
        onSolicitarCuenta={handleSolicitarCuenta}
        procesando={procesando}
      />

      {/* Modal 3: Historial de Pedidos y Reimpresión */}
      <MozoPedidosHistorialModal
        isOpen={modalPedidos}
        onClose={() => setModalPedidos(false)}
        mesaNombre={mesa.nombre}
        zonaNombre={mesa.zona.nombre}
        pedidos={pedidos}
        totalMesa={mesa.atencionActual?.total || 0}
        onReimprimirCocina={handleReimprimirCocina}
        onReimprimirControl={handleReimprimirControl}
        imprimiendo={imprimiendo}
      />

      {/* Modal de Contingencia Térmica para Impresión por Navegador */}
      <ThermalReceiptModal
        isOpen={modalAbierto}
        onClose={cerrarModal}
        ticketHtml={ultimoResultado?.ticketHtml || ""}
        titulo={ultimoResultado?.titulo || "Ticket Térmico"}
        paperWidth={ultimoResultado?.paperWidth || "80mm"}
        networkPrinted={ultimoResultado?.networkPrinted}
        networkError={ultimoResultado?.error}
      />

      {/* Modal de Confirmación de Salida con Carrito No Enviado */}
      <PosConfirmModal
        isOpen={modalConfirmarSalida}
        title="¿Descartar comanda sin enviar?"
        description="Tienes platos en el carrito que aún no has enviado a Cocina ni impreso. Si sales ahora, se descartará el pedido de esta mesa."
        confirmText="Sí, salir y descartar"
        cancelText="Continuar comanda"
        isDestructive={true}
        onConfirm={handleConfirmarDescarteYVolver}
        onCancel={() => setModalConfirmarSalida(false)}
      />
    </div>
  );
}
