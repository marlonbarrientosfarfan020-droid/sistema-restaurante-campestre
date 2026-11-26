import {
  MetodoPago,
  TipoComprobante,
} from "@/app/generated/prisma/client";

import { AppError } from "@/lib/errors";
import { ejecutarConIdempotencia } from "@/lib/idempotency";
import { cajaRepository } from "@/repositories/caja.repository";
import { printerService } from "@/services/printer.service";

type RegistrarPagoDTO = {
  atencionId: string;
  sucursalId?: string;
  usuarioId?: string;
  idempotencyKey?: string;
  metodo: string;
  monto?: number;
  montoRecibido?: number;
  referencia?: string;
  observacion?: string;
};

export type CobrarYEmitirDTO = {
  atencionId: string;
  sucursalId?: string;
  usuarioId?: string;
  idempotencyKey?: string;
  metodo: string;
  montoRecibido?: number;
  tipoComprobante?: "BOLETA" | "FACTURA" | "NOTA_VENTA";
  clienteDocumento?: string;
  clienteNombre?: string;
  clienteDireccion?: string;
  referencia?: string;
  observacion?: string;
};

function mapearErrorCaja(error: unknown): never {
  if (error instanceof AppError) throw error;

  if (error instanceof Error) {
    switch (error.message) {
      case "ATENCION_NO_EXISTE":
        throw new AppError("La atención no fue encontrada.", 404);
      case "CAJA_CERRADA":
        throw new AppError(
          "La caja se encuentra cerrada. Debes realizar la Apertura de Caja antes de registrar cobros.",
          409
        );
      case "CAJA_YA_ABIERTA":
        throw new AppError("Ya existe un turno de caja abierto en esta sucursal.", 409);
      case "CAJA_YA_CERRADA":
        throw new AppError("No existe un turno de caja abierto para cerrar.", 409);
      case "ATENCION_YA_PAGADA":
      case "ATENCION_YA_CERRADA":
        throw new AppError(
          "Esta atención ya ha sido pagada o cerrada previamente.",
          409
        );
      case "PEDIDOS_SIN_CONFIRMAR":
        throw new AppError(
          "Existen pedidos pendientes de confirmar en esta atención.",
          409
        );
      case "CUENTA_SIN_SALDO":
        throw new AppError(
          "La cuenta no tiene consumos pendientes de cobro.",
          400
        );
      case "MONTO_PAGO_INVALIDO":
        throw new AppError(
          "El monto ingresado no es válido o supera el saldo pendiente.",
          400
        );
      case "EFECTIVO_INSUFICIENTE":
        throw new AppError(
          "El monto en efectivo recibido es menor al saldo de la cuenta.",
          400
        );
      case "DESCUENTO_INVALIDO":
        throw new AppError(
          "El descuento debe ser mayor o igual a 0 y menor al subtotal de la cuenta.",
          400
        );
      case "DESCUENTO_SUPERA_SALDO":
        throw new AppError(
          "El descuento no puede dejar el total por debajo de los pagos ya abonados.",
          409
        );
      case "ATENCION_NO_PAGADA":
        throw new AppError(
          "No se puede liberar la mesa mientras la atención tenga saldo pendiente de pago.",
          409
        );
    }
  }

  throw error;
}

export class CajaService {
  async obtenerEstadoSesion(sucursalId: string) {
    if (!sucursalId?.trim()) {
      throw new AppError("La sucursal es obligatoria.", 400);
    }

    const activa = await cajaRepository.obtenerSesionActiva(sucursalId);
    if (activa) {
      const totalEfectivoCobrado =
        Math.round(
          activa.pagos
            .filter((p) => p.metodo === "EFECTIVO")
            .reduce((acc, p) => acc + Number(p.monto), 0) * 100
        ) / 100;
      const totalCobrado =
        Math.round(
          activa.pagos.reduce((acc, p) => acc + Number(p.monto), 0) * 100
        ) / 100;

      return {
        abierta: true,
        sesion: {
          id: activa.id,
          estado: activa.estado,
          montoInicial: Number(activa.montoInicial),
          totalEfectivoCobrado,
          efectivoEnGaveta:
            Math.round((Number(activa.montoInicial) + totalEfectivoCobrado) * 100) / 100,
          totalCobrado,
          operaciones: activa.pagos.length,
          fechaApertura: activa.fechaApertura.toISOString(),
          abiertaPor: activa.abiertaPor,
        },
      };
    }

    const ultima = await cajaRepository.obtenerUltimaSesion(sucursalId);
    return {
      abierta: false,
      sesion: null,
      ultimaSesion: ultima
        ? {
            id: ultima.id,
            estado: ultima.estado,
            montoInicial: Number(ultima.montoInicial),
            efectivoEsperado:
              ultima.efectivoEsperado !== null ? Number(ultima.efectivoEsperado) : null,
            efectivoDeclarado:
              ultima.efectivoDeclarado !== null ? Number(ultima.efectivoDeclarado) : null,
            diferencia: ultima.diferencia !== null ? Number(ultima.diferencia) : null,
            totalVentas: ultima.totalVentas !== null ? Number(ultima.totalVentas) : null,
            fechaApertura: ultima.fechaApertura.toISOString(),
            fechaCierre: ultima.fechaCierre?.toISOString() ?? null,
          }
        : null,
    };
  }

  async abrirCaja(datos: {
    sucursalId: string;
    usuarioId: string;
    montoInicial?: number;
    observacion?: string;
  }) {
    const monto = Number(datos.montoInicial ?? 0);
    if (!Number.isFinite(monto) || monto < 0 || monto > 1_000_000) {
      throw new AppError("El monto inicial de apertura no es válido.", 400);
    }

    try {
      const sesion = await cajaRepository.abrirSesionCaja({
        sucursalId: datos.sucursalId,
        usuarioId: datos.usuarioId,
        montoInicial: monto,
        observacion: datos.observacion?.trim() || undefined,
      });

      return {
        id: sesion.id,
        estado: sesion.estado,
        montoInicial: Number(sesion.montoInicial),
        fechaApertura: sesion.fechaApertura.toISOString(),
        abiertaPor: sesion.abiertaPor,
      };
    } catch (error) {
      mapearErrorCaja(error);
    }
  }

  async cerrarCaja(datos: {
    sucursalId: string;
    usuarioId: string;
    efectivoDeclarado?: number;
    observacion?: string;
  }) {
    if (
      datos.efectivoDeclarado !== undefined &&
      (!Number.isFinite(datos.efectivoDeclarado) || datos.efectivoDeclarado < 0)
    ) {
      throw new AppError("El monto de efectivo declarado no es válido.", 400);
    }

    try {
      const cerrada = await cajaRepository.cerrarSesionCaja({
        sucursalId: datos.sucursalId,
        usuarioId: datos.usuarioId,
        efectivoDeclarado: datos.efectivoDeclarado,
        observacion: datos.observacion?.trim() || undefined,
      });

      return {
        id: cerrada.id,
        estado: cerrada.estado,
        montoInicial: Number(cerrada.montoInicial),
        efectivoEsperado: Number(cerrada.efectivoEsperado ?? 0),
        efectivoDeclarado: Number(cerrada.efectivoDeclarado ?? 0),
        diferencia: Number(cerrada.diferencia ?? 0),
        totalVentas: Number(cerrada.totalVentas ?? 0),
        fechaApertura: cerrada.fechaApertura.toISOString(),
        fechaCierre: cerrada.fechaCierre?.toISOString() ?? null,
      };
    } catch (error) {
      mapearErrorCaja(error);
    }
  }

  async aplicarDescuento(datos: {
    atencionId: string;
    sucursalId?: string;
    descuento: number;
    observacion?: string;
  }) {
    const id = datos.atencionId?.trim();
    if (!id) {
      throw new AppError("La atención es obligatoria.", 400);
    }
    if (!Number.isFinite(datos.descuento) || datos.descuento < 0) {
      throw new AppError("El descuento debe ser un importe mayor o igual a cero.", 400);
    }

    try {
      const actualizada = await cajaRepository.aplicarDescuento({
        atencionId: id,
        sucursalId: datos.sucursalId,
        descuento: datos.descuento,
        observacion: datos.observacion?.trim() || undefined,
      });

      return {
        id: actualizada.id,
        subtotal: Number(actualizada.subtotal),
        descuento: Number(actualizada.descuento),
        total: Number(actualizada.total),
      };
    } catch (error) {
      mapearErrorCaja(error);
    }
  }

  async listarCuentasPendientes(sucursalId?: string) {
    const cuentas = await cajaRepository.listarCuentasPendientes(sucursalId);

    return cuentas.map((cuenta) => ({
      id: cuenta.id,
      codigo: cuenta.codigo,
      estado: cuenta.estado,
      subtotal: Number(cuenta.subtotal),
      descuento: Number(cuenta.descuento),
      total: Number(cuenta.total),
      metodoPagoPrevisto: cuenta.metodoPagoPrevisto,
      fechaApertura: cuenta.fechaApertura.toISOString(),
      fechaSolicitudCuenta:
        cuenta.fechaSolicitudCuenta?.toISOString() ?? null,
      mesa: cuenta.mesa,
      mozo: cuenta.mozo,
      pedidos: cuenta.pedidos.map((pedido) => ({
        id: pedido.id,
        numero: pedido.numero,
        estado: pedido.estado,
        subtotal: Number(pedido.subtotal),
        fechaPedido: pedido.fechaPedido.toISOString(),
        detalles: pedido.detalles.map((detalle) => ({
          id: detalle.id,
          cantidad: Number(detalle.cantidad),
          precioUnitario: Number(detalle.precioUnitario),
          subtotal: Number(detalle.subtotal),
          observacion: detalle.observacion,
          producto: detalle.producto,
        })),
      })),
      pagos: cuenta.pagos.map((pago) => ({
        id: pago.id,
        metodo: pago.metodo,
        monto: Number(pago.monto),
        montoRecibido:
          pago.montoRecibido === null ? null : Number(pago.montoRecibido),
        vuelto: pago.vuelto === null ? null : Number(pago.vuelto),
        referencia: pago.referencia,
        fechaPago: pago.fechaPago.toISOString(),
      })),
    }));
  }

  async obtenerCuenta(atencionId: string, sucursalId?: string) {
    const id = atencionId?.trim();
    if (!id) {
      throw new AppError("La atención es obligatoria.", 400);
    }

    const cuenta = await cajaRepository.obtenerCuenta(id, sucursalId);
    if (!cuenta) {
      throw new AppError("La cuenta no fue encontrada.", 404);
    }

    return {
      id: cuenta.id,
      codigo: cuenta.codigo,
      estado: cuenta.estado,
      subtotal: Number(cuenta.subtotal),
      descuento: Number(cuenta.descuento),
      total: Number(cuenta.total),
      metodoPagoPrevisto: cuenta.metodoPagoPrevisto,
      fechaApertura: cuenta.fechaApertura.toISOString(),
      fechaSolicitudCuenta:
        cuenta.fechaSolicitudCuenta?.toISOString() ?? null,
      fechaPago: cuenta.fechaPago?.toISOString() ?? null,
      sucursal: cuenta.sucursal,
      mesa: cuenta.mesa,
      mozo: cuenta.mozo,
      pedidos: cuenta.pedidos.map((pedido) => ({
        id: pedido.id,
        numero: pedido.numero,
        estado: pedido.estado,
        subtotal: Number(pedido.subtotal),
        fechaPedido: pedido.fechaPedido.toISOString(),
        detalles: pedido.detalles.map((detalle) => ({
          id: detalle.id,
          cantidad: Number(detalle.cantidad),
          precioUnitario: Number(detalle.precioUnitario),
          subtotal: Number(detalle.subtotal),
          observacion: detalle.observacion,
          producto: detalle.producto,
        })),
      })),
      pagos: cuenta.pagos.map((pago) => ({
        id: pago.id,
        metodo: pago.metodo,
        monto: Number(pago.monto),
        montoRecibido:
          pago.montoRecibido === null ? null : Number(pago.montoRecibido),
        vuelto: pago.vuelto === null ? null : Number(pago.vuelto),
        referencia: pago.referencia,
        observacion: pago.observacion,
        fechaPago: pago.fechaPago.toISOString(),
      })),
    };
  }

  async registrarPago(datos: RegistrarPagoDTO) {
    const atencionId = datos.atencionId?.trim();
    const metodo = datos.metodo?.trim().toUpperCase();

    if (!atencionId) {
      throw new AppError("La atención es obligatoria.", 400);
    }

    if (!["EFECTIVO", "YAPE", "PLIN", "TARJETA", "MIXTO"].includes(metodo)) {
      throw new AppError("El método de pago no es válido.", 400);
    }

    if (metodo === "MIXTO") {
      throw new AppError(
        "Para pagos divididos registra cada tramo con su método individual (ej. Efectivo y luego Yape).",
        400
      );
    }

    const { data } = await ejecutarConIdempotencia(
      `caja:pagar:${atencionId}`,
      datos.idempotencyKey,
      async () => {
        const cuenta = await cajaRepository.obtenerCuenta(
          atencionId,
          datos.sucursalId
        );
        if (!cuenta) {
          throw new AppError("La atención no fue encontrada.", 404);
        }

        const totalCuenta = Number(cuenta.total);
        if (!Number.isFinite(totalCuenta) || totalCuenta <= 0) {
          throw new AppError(
            "La cuenta no tiene un total válido para cobrar.",
            400
          );
        }

        const totalPagado = cuenta.pagos.reduce(
          (total, pago) => total + Number(pago.monto),
          0
        );
        const saldoPendiente =
          Math.round((totalCuenta - totalPagado) * 100) / 100;

        if (saldoPendiente <= 0) {
          throw new AppError("La cuenta ya se encuentra pagada.", 409);
        }

        const monto =
          datos.monto === undefined ? saldoPendiente : Number(datos.monto);

        if (!Number.isFinite(monto) || monto <= 0) {
          throw new AppError(
            "El monto del pago debe ser mayor que cero.",
            400
          );
        }

        if (Math.round(monto * 100) > Math.round(saldoPendiente * 100)) {
          throw new AppError(
            `El monto no puede superar el saldo pendiente de S/ ${saldoPendiente.toFixed(
              2
            )}.`,
            400
          );
        }

        let montoRecibido: number | undefined;
        let vuelto: number | undefined;

        if (metodo === "EFECTIVO") {
          montoRecibido =
            datos.montoRecibido !== undefined
              ? Number(datos.montoRecibido)
              : monto;

          if (!Number.isFinite(montoRecibido) || montoRecibido < monto) {
            throw new AppError(
              `El monto recibido debe ser igual o mayor a S/ ${monto.toFixed(
                2
              )}.`,
              400
            );
          }

          vuelto = Math.round((montoRecibido - monto) * 100) / 100;
        } else {
          montoRecibido = undefined;
          vuelto = 0;
        }

        try {
          return await cajaRepository.registrarPago({
            atencionId,
            sucursalId: datos.sucursalId,
            usuarioId: datos.usuarioId,
            metodo: MetodoPago[metodo as keyof typeof MetodoPago],
            monto,
            montoRecibido,
            vuelto,
            referencia: datos.referencia?.trim() || undefined,
            observacion: datos.observacion?.trim() || undefined,
          });
        } catch (error) {
          mapearErrorCaja(error);
        }
      }
    );

    return data;
  }

  async cobrarYEmitir(datos: CobrarYEmitirDTO) {
    const atencionId = datos.atencionId?.trim();
    const metodo = datos.metodo?.trim().toUpperCase();
    const tipoComprobante =
      datos.tipoComprobante?.trim().toUpperCase() || "BOLETA";

    if (!atencionId) {
      throw new AppError("La atención es obligatoria.", 400);
    }

    if (!["EFECTIVO", "YAPE", "PLIN", "TARJETA"].includes(metodo)) {
      throw new AppError("El método de pago no es válido.", 400);
    }

    if (!["BOLETA", "FACTURA", "NOTA_VENTA"].includes(tipoComprobante)) {
      throw new AppError("El tipo de comprobante no es válido.", 400);
    }

    const doc = datos.clienteDocumento?.trim() || "";
    const nom = datos.clienteNombre?.trim() || "";
    const dir = datos.clienteDireccion?.trim() || "";

    if (tipoComprobante === "FACTURA") {
      if (!/^\d{11}$/.test(doc)) {
        throw new AppError(
          "Para Factura debes ingresar un RUC válido de 11 dígitos.",
          400
        );
      }
      if (!nom) {
        throw new AppError(
          "La razón social es obligatoria para emitir Factura.",
          400
        );
      }
      if (!dir) {
        throw new AppError(
          "La dirección fiscal es obligatoria para emitir Factura.",
          400
        );
      }
    }

    if (tipoComprobante === "BOLETA" && doc && !/^\d{8}$/.test(doc)) {
      throw new AppError(
        "Si ingresas documento para Boleta, debe ser un DNI válido de 8 dígitos.",
        400
      );
    }

    const { data } = await ejecutarConIdempotencia(
      `caja:cobrarYEmitir:${atencionId}`,
      datos.idempotencyKey,
      async () => {
        try {
          const resultado = await cajaRepository.cobrarYEmitir({
            atencionId,
            sucursalId: datos.sucursalId,
            usuarioId: datos.usuarioId,
            metodo: MetodoPago[metodo as keyof typeof MetodoPago],
            montoRecibido:
              datos.montoRecibido !== undefined
                ? Number(datos.montoRecibido)
                : undefined,
            tipoComprobante:
              TipoComprobante[tipoComprobante as keyof typeof TipoComprobante],
            clienteDocumento: doc || undefined,
            clienteNombre:
              nom || (tipoComprobante === "BOLETA" ? "Clientes Varios" : undefined),
            clienteDireccion: dir || undefined,
            referencia: datos.referencia?.trim() || undefined,
            observacion: datos.observacion?.trim() || undefined,
          });

          printerService
            .imprimirComprobante(resultado.comprobante.id)
            .catch((err) => {
              console.warn(
                "[AutoPrint Comprobante] Error al enviar ticket térmico:",
                err
              );
            });

          return resultado;
        } catch (error) {
          mapearErrorCaja(error);
        }
      }
    );

    return data;
  }

  async liberarMesa(atencionId: string, sucursalId?: string) {
    const id = atencionId?.trim();
    if (!id) {
      throw new AppError("La atención es obligatoria.", 400);
    }

    try {
      return await cajaRepository.liberarMesa(id, sucursalId);
    } catch (error) {
      mapearErrorCaja(error);
    }
  }

  async obtenerMetricasDashboard(sucursalId?: string) {
    const ahora = new Date();
    const partes = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Lima",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(ahora);

    const valor = (tipo: Intl.DateTimeFormatPartTypes) =>
      Number(partes.find((parte) => parte.type === tipo)?.value ?? 0);

    const inicioHoy = new Date(
      Date.UTC(valor("year"), valor("month") - 1, valor("day"), 5, 0, 0, 0)
    );
    const finHoy = new Date(inicioHoy.getTime() + 24 * 60 * 60 * 1000);
    const inicioAyer = new Date(inicioHoy.getTime() - 24 * 60 * 60 * 1000);

    const datos = await cajaRepository.obtenerMetricasDashboard(
      inicioHoy,
      finHoy,
      inicioAyer,
      sucursalId
    );

    const ventasHoy =
      Math.round(
        datos.pagosHoy.reduce((total, pago) => total + Number(pago.monto), 0) *
          100
      ) / 100;

    const ventasAyer =
      Math.round(
        datos.pagosAyer.reduce((total, pago) => total + Number(pago.monto), 0) *
          100
      ) / 100;

    const atencionesPagadas = datos.atencionesHoy.length;
    const ticketPromedio =
      atencionesPagadas > 0
        ? Math.round((ventasHoy / atencionesPagadas) * 100) / 100
        : 0;

    const mesasAtendidas = new Set(
      datos.atencionesHoy.map((atencion) => atencion.mesaId)
    ).size;

    const variacionVsAyer =
      ventasAyer > 0
        ? Math.round(((ventasHoy - ventasAyer) / ventasAyer) * 10000) / 100
        : ventasHoy > 0
        ? 100
        : 0;

    const ventasPorHora = Array.from({ length: 24 }, (_, hora) => ({
      hora,
      etiqueta: `${String(hora).padStart(2, "0")}:00`,
      total: 0,
    }));

    for (const pago of datos.pagosHoy) {
      const horaPeru = Number(
        new Intl.DateTimeFormat("en-US", {
          timeZone: "America/Lima",
          hour: "2-digit",
          hourCycle: "h23",
        }).format(pago.fechaPago)
      );

      if (Number.isInteger(horaPeru) && ventasPorHora[horaPeru]) {
        ventasPorHora[horaPeru].total =
          Math.round(
            (ventasPorHora[horaPeru].total + Number(pago.monto)) * 100
          ) / 100;
      }
    }

    const metodos = new Map<
      string,
      { metodo: string; total: number; operaciones: number }
    >();

    for (const pago of datos.pagosHoy) {
      const actual = metodos.get(pago.metodo) ?? {
        metodo: pago.metodo,
        total: 0,
        operaciones: 0,
      };
      actual.total = Math.round((actual.total + Number(pago.monto)) * 100) / 100;
      actual.operaciones += 1;
      metodos.set(pago.metodo, actual);
    }

    const metodosPago = Array.from(metodos.values()).sort(
      (a, b) => b.total - a.total
    );

    const productos = new Map<
      string,
      { productoId: string; nombre: string; cantidad: number; total: number }
    >();

    for (const detalle of datos.detallesHoy) {
      const actual = productos.get(detalle.producto.id) ?? {
        productoId: detalle.producto.id,
        nombre: detalle.producto.nombre,
        cantidad: 0,
        total: 0,
      };
      actual.cantidad += Number(detalle.cantidad);
      actual.total =
        Math.round((actual.total + Number(detalle.subtotal)) * 100) / 100;
      productos.set(detalle.producto.id, actual);
    }

    const topProductos = Array.from(productos.values())
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 5);

    return {
      fecha: inicioHoy.toISOString(),
      ventasHoy,
      ventasAyer,
      variacionVsAyer,
      pedidosHoy: datos.pedidosHoy,
      atencionesPagadas,
      mesasAtendidas,
      ticketPromedio,
      ventasPorHora,
      metodosPago,
      topProductos,
    };
  }

  async obtenerArqueoCaja(sucursalId?: string, fechaTexto?: string) {
    const baseFecha = fechaTexto
      ? new Date(`${fechaTexto}T12:00:00`)
      : new Date();
    const inicio = new Date(baseFecha);
    inicio.setHours(0, 0, 0, 0);
    const fin = new Date(baseFecha);
    fin.setHours(23, 59, 59, 999);

    const { pagos, comprobantes, sesionActiva } =
      await cajaRepository.obtenerArqueo(inicio, fin, sucursalId);

    let totalEfectivo = 0;
    let totalYape = 0;
    let totalPlin = 0;
    let totalTarjeta = 0;

    for (const p of pagos) {
      const monto = Number(p.monto);
      if (p.metodo === "EFECTIVO") totalEfectivo += monto;
      else if (p.metodo === "YAPE") totalYape += monto;
      else if (p.metodo === "PLIN") totalPlin += monto;
      else if (p.metodo === "TARJETA") totalTarjeta += monto;
    }

    const montoInicial = sesionActiva ? Number(sesionActiva.montoInicial) : 0;
    const totalEfectivoRedondeado = Math.round(totalEfectivo * 100) / 100;
    const efectivoEsperadoGaveta =
      Math.round((montoInicial + totalEfectivoRedondeado) * 100) / 100;

    const totalGeneral =
      Math.round((totalEfectivo + totalYape + totalPlin + totalTarjeta) * 100) /
      100;
    const atencionesUnicas = new Set(pagos.map((p) => p.atencionId));

    const cantidadBoletas = comprobantes.filter((c) => c.tipo === "BOLETA").length;
    const cantidadFacturas = comprobantes.filter((c) => c.tipo === "FACTURA").length;
    const cantidadNotasVenta = comprobantes.filter(
      (c) => c.tipo === "NOTA_VENTA"
    ).length;

    return {
      fecha: inicio.toISOString().split("T")[0],
      cajaAbierta: Boolean(sesionActiva),
      montoInicial,
      efectivoEsperadoGaveta,
      totalGeneral,
      totalEfectivo: totalEfectivoRedondeado,
      totalYape: Math.round(totalYape * 100) / 100,
      totalPlin: Math.round(totalPlin * 100) / 100,
      totalTarjeta: Math.round(totalTarjeta * 100) / 100,
      conteoPagos: pagos.length,
      cantidadAtenciones: atencionesUnicas.size,
      cantidadBoletas,
      cantidadFacturas,
      cantidadNotasVenta,
      pagosRecientes: pagos.slice(0, 8).map((p) => ({
        id: p.id,
        metodo: p.metodo,
        monto: Number(p.monto),
        fechaPago: p.fechaPago.toISOString(),
        mesaNombre: p.atencion.mesa.nombre,
        codigoAtencion: p.atencion.codigo,
        cajero: p.registradoPor
          ? `${p.registradoPor.nombres} ${p.registradoPor.apellidos}`.trim()
          : null,
      })),
    };
  }

  async imprimirCierreCaja(datos: {
    usuarioNombre: string;
    sucursalId?: string;
    efectivoDeclarado?: number;
    fecha?: string;
  }) {
    const arqueo = await this.obtenerArqueoCaja(datos.sucursalId, datos.fecha);

    let diferencia: number | undefined = undefined;
    if (datos.efectivoDeclarado !== undefined) {
      diferencia =
        Math.round(
          (datos.efectivoDeclarado - arqueo.efectivoEsperadoGaveta) * 100
        ) / 100;
    }

    const resultadoImpresion = await printerService.imprimirCierreCaja({
      fecha: arqueo.fecha,
      usuarioNombre: datos.usuarioNombre,
      totalGeneral: arqueo.totalGeneral,
      totalEfectivo: arqueo.totalEfectivo,
      totalYape: arqueo.totalYape,
      totalPlin: arqueo.totalPlin,
      totalTarjeta: arqueo.totalTarjeta,
      efectivoDeclarado: datos.efectivoDeclarado,
      diferencia,
      cantidadAtenciones: arqueo.cantidadAtenciones,
      cantidadBoletas: arqueo.cantidadBoletas,
      cantidadFacturas: arqueo.cantidadFacturas,
      cantidadNotasVenta: arqueo.cantidadNotasVenta,
      sucursalId: datos.sucursalId,
    });

    return {
      arqueo,
      diferencia,
      impresion: resultadoImpresion,
    };
  }
}

export const cajaService = new CajaService();
