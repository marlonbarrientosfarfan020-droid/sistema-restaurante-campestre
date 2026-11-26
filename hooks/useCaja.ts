"use client";

import { useCallback, useEffect, useState } from "react";

export type MetodoPago = "EFECTIVO" | "YAPE" | "PLIN" | "TARJETA" | "MIXTO";

export type EstadoSesionCajaDTO = {
  abierta: boolean;
  sesion: {
    id: string;
    estado: string;
    montoInicial: number;
    totalEfectivoCobrado: number;
    efectivoEnGaveta: number;
    totalCobrado: number;
    operaciones: number;
    fechaApertura: string;
    abiertaPor: {
      id: string;
      nombres: string;
      apellidos: string;
      correo: string;
    };
  } | null;
};

export type CuentaCaja = {
  id: string;
  codigo: string;
  estado: string;
  subtotal: number;
  descuento: number;
  total: number;
  metodoPagoPrevisto: MetodoPago | null;
  fechaApertura: string;
  fechaSolicitudCuenta: string | null;

  mesa: {
    id: string;
    numero: number;
    nombre: string;
    zona: {
      id: string;
      nombre: string;
    };
  };

  mozo: {
    id: string;
    nombres: string;
    apellidos: string;
  } | null;

  pedidos: Array<{
    id: string;
    numero: string;
    estado: string;
    subtotal: number;
    fechaPedido: string;
    detalles: Array<{
      id: string;
      cantidad: number;
      precioUnitario: number;
      subtotal: number;
      observacion: string | null;
      producto: {
        id: string;
        codigo: string;
        nombre: string;
        imagenUrl: string | null;
      };
    }>;
  }>;

  pagos: Array<{
    id: string;
    metodo: MetodoPago;
    monto: number;
    montoRecibido: number | null;
    vuelto: number | null;
    referencia: string | null;
    fechaPago: string;
  }>;
};

type ResultadoPago = {
  atencionId: string;
  codigo: string;
  totalAtencion: number;
  totalPagado: number;
  saldoPendiente: number;
  pagoCompleto: boolean;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data?: T;
};

type RegistrarPagoDatos = {
  atencionId: string;
  idempotencyKey?: string;
  metodo: "EFECTIVO" | "YAPE" | "PLIN" | "TARJETA";
  monto?: number;
  montoRecibido?: number;
  referencia?: string;
  observacion?: string;
};

export function useCaja() {
  const [cuentas, setCuentas] = useState<CuentaCaja[]>([]);
  const [cuentaSeleccionada, setCuentaSeleccionada] =
    useState<CuentaCaja | null>(null);
  const [estadoCaja, setEstadoCaja] = useState<EstadoSesionCajaDTO | null>(
    null
  );
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");

  const cargarEstadoCaja = useCallback(async () => {
    try {
      const res = await fetch("/api/caja/sesion", {
        method: "GET",
        cache: "no-store",
      });
      const json = (await res.json()) as ApiResponse<EstadoSesionCajaDTO>;
      if (res.ok && json.success && json.data) {
        setEstadoCaja(json.data);
      }
    } catch {
      // Sincronización silenciosa
    }
  }, []);

  const cargarCuentas = useCallback(
    async (silencioso = false) => {
      try {
        if (!silencioso) setCargando(true);
        setError("");

        const [respuesta] = await Promise.all([
          fetch("/api/caja", {
            method: "GET",
            cache: "no-store",
          }),
          cargarEstadoCaja(),
        ]);

        const resultado = (await respuesta.json()) as ApiResponse<CuentaCaja[]>;

        if (!respuesta.ok || !resultado.success) {
          throw new Error(
            resultado.message || "No se pudieron cargar las cuentas."
          );
        }

        const nuevasCuentas = resultado.data ?? [];
        setCuentas(nuevasCuentas);

        setCuentaSeleccionada((actual) => {
          if (!actual) {
            const primeraPendiente = nuevasCuentas.find(
              (c) => c.estado === "SOLICITO_CUENTA" || c.estado === "ABIERTA"
            );
            return primeraPendiente ?? nuevasCuentas[0] ?? null;
          }

          return (
            nuevasCuentas.find((cuenta) => cuenta.id === actual.id) ??
            nuevasCuentas[0] ??
            null
          );
        });
      } catch (errorDesconocido) {
        if (!silencioso) {
          setError(
            errorDesconocido instanceof Error
              ? errorDesconocido.message
              : "Ocurrió un error cargando Caja."
          );
        }
      } finally {
        setCargando(false);
      }
    },
    [cargarEstadoCaja]
  );

  useEffect(() => {
    cargarCuentas(false);
    const intervalo = window.setInterval(() => cargarCuentas(true), 8000);
    return () => window.clearInterval(intervalo);
  }, [cargarCuentas]);

  async function abrirCaja(montoInicial: number, observacion?: string) {
    try {
      setProcesando(true);
      setMensaje("");
      setError("");

      const res = await fetch("/api/caja/sesion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "ABRIR",
          montoInicial,
          observacion,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "No se pudo abrir la caja.");
      }

      setMensaje(json.message);
      await cargarEstadoCaja();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al abrir la caja.");
      return false;
    } finally {
      setProcesando(false);
    }
  }

  async function cerrarCaja(efectivoDeclarado?: number, observacion?: string) {
    try {
      setProcesando(true);
      setMensaje("");
      setError("");

      const res = await fetch("/api/caja/sesion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "CERRAR",
          efectivoDeclarado,
          observacion,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "No se pudo cerrar la caja.");
      }

      setMensaje(json.message);
      await cargarEstadoCaja();
      return json.data;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cerrar la caja.");
      throw err;
    } finally {
      setProcesando(false);
    }
  }

  async function aplicarDescuento(
    atencionId: string,
    descuento: number,
    observacion?: string
  ) {
    try {
      setProcesando(true);
      setMensaje("");
      setError("");

      const res = await fetch("/api/caja", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ atencionId, descuento, observacion }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "No se pudo aplicar el descuento.");
      }

      setMensaje(json.message);
      await seleccionarCuenta(atencionId);
      await cargarCuentas(true);
      return true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al aplicar descuento."
      );
      return false;
    } finally {
      setProcesando(false);
    }
  }

  async function seleccionarCuenta(atencionId: string) {
    try {
      setError("");

      const respuesta = await fetch(
        `/api/caja?atencionId=${encodeURIComponent(atencionId)}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const resultado = (await respuesta.json()) as ApiResponse<CuentaCaja>;

      if (!respuesta.ok || !resultado.success || !resultado.data) {
        throw new Error(resultado.message || "No se pudo cargar la cuenta.");
      }

      setCuentaSeleccionada(resultado.data);
      return resultado.data;
    } catch (errorDesconocido) {
      setError(
        errorDesconocido instanceof Error
          ? errorDesconocido.message
          : "No se pudo cargar la cuenta."
      );
      return null;
    }
  }

  async function registrarPago(datos: RegistrarPagoDatos) {
    try {
      setProcesando(true);
      setMensaje("");
      setError("");

      const respuesta = await fetch("/api/caja/pagar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(datos.idempotencyKey
            ? { "X-Idempotency-Key": datos.idempotencyKey }
            : {}),
        },
        body: JSON.stringify(datos),
      });

      const resultado = (await respuesta.json()) as ApiResponse<ResultadoPago>;

      if (!respuesta.ok || !resultado.success || !resultado.data) {
        throw new Error(resultado.message || "No se pudo registrar el pago.");
      }

      setMensaje(resultado.message);
      await seleccionarCuenta(datos.atencionId);
      await cargarCuentas(true);
      return resultado.data;
    } catch (errorDesconocido) {
      setError(
        errorDesconocido instanceof Error
          ? errorDesconocido.message
          : "Ocurrió un error registrando el pago."
      );
      return null;
    } finally {
      setProcesando(false);
    }
  }

  async function liberarMesa(atencionId: string) {
    try {
      setProcesando(true);
      setMensaje("");
      setError("");

      const respuesta = await fetch("/api/caja/liberar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ atencionId }),
      });

      const resultado = (await respuesta.json()) as ApiResponse<unknown>;

      if (!respuesta.ok || !resultado.success) {
        throw new Error(resultado.message || "No se pudo liberar la mesa.");
      }

      setMensaje(resultado.message);
      setCuentaSeleccionada(null);
      await cargarCuentas(true);
      return true;
    } catch (errorDesconocido) {
      setError(
        errorDesconocido instanceof Error
          ? errorDesconocido.message
          : "Ocurrió un error liberando la mesa."
      );
      return false;
    } finally {
      setProcesando(false);
    }
  }

  async function cobrarYEmitir(datos: {
    atencionId: string;
    idempotencyKey?: string;
    metodo: "EFECTIVO" | "YAPE" | "PLIN" | "TARJETA";
    montoRecibido?: number;
    tipoComprobante?: "BOLETA" | "FACTURA" | "NOTA_VENTA";
    clienteDocumento?: string;
    clienteNombre?: string;
    clienteDireccion?: string;
    referencia?: string;
    observacion?: string;
  }) {
    try {
      setProcesando(true);
      setMensaje("");
      setError("");

      const respuesta = await fetch("/api/caja/cobrar-y-emitir", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(datos.idempotencyKey
            ? { "X-Idempotency-Key": datos.idempotencyKey }
            : {}),
        },
        body: JSON.stringify(datos),
      });

      const resultado = await respuesta.json();
      if (!respuesta.ok || !resultado.success) {
        throw new Error(resultado.message || "Error al procesar el cobro.");
      }

      setMensaje(resultado.message);
      await cargarCuentas(true);
      return resultado.data;
    } catch (errorDesconocido) {
      const msg =
        errorDesconocido instanceof Error
          ? errorDesconocido.message
          : "Error al procesar el cobro y emisión.";
      setError(msg);
      throw errorDesconocido;
    } finally {
      setProcesando(false);
    }
  }

  return {
    cuentas,
    cuentaSeleccionada,
    estadoCaja,
    cargando,
    procesando,
    mensaje,
    error,
    recargar: () => cargarCuentas(false),
    recargarSesionCaja: cargarEstadoCaja,
    abrirCaja,
    cerrarCaja,
    aplicarDescuento,
    seleccionarCuenta,
    registrarPago,
    cobrarYEmitir,
    liberarMesa,
    limpiarMensajes() {
      setMensaje("");
      setError("");
    },
  };
}
