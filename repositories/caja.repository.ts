import {
  EstadoAtencion,
  EstadoDetallePedido,
  EstadoMesa,
  EstadoPedido,
  EstadoSesionCaja,
  MetodoPago,
  TipoComprobante,
} from "@/app/generated/prisma/client";

import { prisma } from "@/lib/prisma";

type RegistrarPagoRepositorio = {
  atencionId: string;
  sucursalId?: string;
  usuarioId?: string;
  metodo: MetodoPago;
  monto: number;
  montoRecibido?: number;
  vuelto?: number;
  referencia?: string;
  observacion?: string;
};

type CobrarYEmitirRepositorio = {
  atencionId: string;
  sucursalId?: string;
  usuarioId?: string;
  metodo: MetodoPago;
  montoRecibido?: number;
  tipoComprobante: TipoComprobante;
  clienteDocumento?: string;
  clienteNombre?: string;
  clienteDireccion?: string;
  referencia?: string;
  observacion?: string;
};

function inicioDiaPeruUTC(fechaBase = new Date()) {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(fechaBase);

  const valor = (tipo: Intl.DateTimeFormatPartTypes) =>
    Number(partes.find((p) => p.type === tipo)?.value ?? 0);

  return new Date(
    Date.UTC(valor("year"), valor("month") - 1, valor("day"), 5, 0, 0, 0)
  );
}

export class CajaRepository {
  /*
   * =========================================================
   * SESIÓN DE CAJA (APERTURA / CONSULTA / CIERRE)
   * =========================================================
   */
  async obtenerSesionActiva(sucursalId: string) {
    return prisma.sesionCaja.findFirst({
      where: {
        sucursalId,
        estado: EstadoSesionCaja.ABIERTA,
      },
      include: {
        abiertaPor: {
          select: {
            id: true,
            nombres: true,
            apellidos: true,
            correo: true,
          },
        },
        pagos: {
          select: {
            id: true,
            metodo: true,
            monto: true,
          },
        },
      },
      orderBy: {
        fechaApertura: "desc",
      },
    });
  }

  async obtenerUltimaSesion(sucursalId: string) {
    return prisma.sesionCaja.findFirst({
      where: { sucursalId },
      include: {
        abiertaPor: {
          select: { id: true, nombres: true, apellidos: true, correo: true },
        },
        cerradaPor: {
          select: { id: true, nombres: true, apellidos: true, correo: true },
        },
      },
      orderBy: { fechaApertura: "desc" },
    });
  }

  async abrirSesionCaja(datos: {
    sucursalId: string;
    usuarioId: string;
    montoInicial: number;
    observacion?: string;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Sucursal" WHERE "id" = ${datos.sucursalId} FOR UPDATE`;

      const existente = await tx.sesionCaja.findFirst({
        where: {
          sucursalId: datos.sucursalId,
          estado: EstadoSesionCaja.ABIERTA,
        },
        select: { id: true },
      });

      if (existente) {
        throw new Error("CAJA_YA_ABIERTA");
      }

      return tx.sesionCaja.create({
        data: {
          sucursalId: datos.sucursalId,
          abiertaPorId: datos.usuarioId,
          estado: EstadoSesionCaja.ABIERTA,
          montoInicial: Math.round(datos.montoInicial * 100) / 100,
          observacion: datos.observacion,
        },
        include: {
          abiertaPor: {
            select: {
              id: true,
              nombres: true,
              apellidos: true,
              correo: true,
            },
          },
        },
      });
    });
  }

  async cerrarSesionCaja(datos: {
    sucursalId: string;
    usuarioId: string;
    efectivoDeclarado?: number;
    observacion?: string;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Sucursal" WHERE "id" = ${datos.sucursalId} FOR UPDATE`;

      const activa = await tx.sesionCaja.findFirst({
        where: {
          sucursalId: datos.sucursalId,
          estado: EstadoSesionCaja.ABIERTA,
        },
        include: {
          pagos: {
            select: {
              metodo: true,
              monto: true,
            },
          },
        },
        orderBy: {
          fechaApertura: "desc",
        },
      });

      if (!activa) {
        throw new Error("CAJA_YA_CERRADA");
      }

      let efectivoCobrado = 0;
      let totalVentas = 0;

      for (const p of activa.pagos) {
        const m = Number(p.monto);
        totalVentas += m;
        if (p.metodo === MetodoPago.EFECTIVO) {
          efectivoCobrado += m;
        }
      }

      totalVentas = Math.round(totalVentas * 100) / 100;
      const efectivoEsperado =
        Math.round((Number(activa.montoInicial) + efectivoCobrado) * 100) / 100;
      const declarado =
        datos.efectivoDeclarado !== undefined
          ? Math.round(datos.efectivoDeclarado * 100) / 100
          : efectivoEsperado;
      const diferencia = Math.round((declarado - efectivoEsperado) * 100) / 100;

      return tx.sesionCaja.update({
        where: { id: activa.id },
        data: {
          estado: EstadoSesionCaja.CERRADA,
          cerradaPorId: datos.usuarioId,
          efectivoEsperado,
          efectivoDeclarado: declarado,
          diferencia,
          totalVentas,
          observacion: datos.observacion ?? activa.observacion,
          fechaCierre: new Date(),
        },
        include: {
          abiertaPor: {
            select: { id: true, nombres: true, apellidos: true, correo: true },
          },
          cerradaPor: {
            select: { id: true, nombres: true, apellidos: true, correo: true },
          },
        },
      });
    });
  }

  /*
   * =========================================================
   * LISTAR CUENTAS DE CAJA
   * =========================================================
   */
  listarCuentasPendientes(sucursalId?: string) {
    const inicioHoy = inicioDiaPeruUTC();

    return prisma.atencion.findMany({
      where: {
        ...(sucursalId ? { sucursalId } : {}),
        OR: [
          {
            estado: {
              in: [
                EstadoAtencion.ABIERTA,
                EstadoAtencion.SOLICITO_CUENTA,
                EstadoAtencion.PAGADA,
              ],
            },
          },
          {
            estado: EstadoAtencion.CERRADA,
            fechaCierre: {
              gte: inicioHoy,
            },
          },
        ],
      },
      include: {
        mesa: {
          select: {
            id: true,
            numero: true,
            nombre: true,
            estado: true,
            zona: {
              select: {
                id: true,
                nombre: true,
              },
            },
          },
        },
        mozo: {
          select: {
            id: true,
            nombres: true,
            apellidos: true,
          },
        },
        pedidos: {
          where: {
            estado: {
              not: EstadoPedido.ANULADO,
            },
          },
          include: {
            detalles: {
              where: {
                estado: {
                  not: EstadoDetallePedido.ANULADO,
                },
              },
              include: {
                producto: {
                  select: {
                    id: true,
                    codigo: true,
                    nombre: true,
                    imagenUrl: true,
                  },
                },
              },
              orderBy: {
                createdAt: "asc",
              },
            },
          },
          orderBy: {
            fechaPedido: "asc",
          },
        },
        pagos: {
          orderBy: {
            fechaPago: "asc",
          },
        },
      },
      orderBy: [
        { fechaSolicitudCuenta: "asc" },
        { fechaApertura: "desc" },
      ],
    });
  }

  /*
   * =========================================================
   * OBTENER UNA CUENTA
   * =========================================================
   */
  obtenerCuenta(atencionId: string, sucursalId?: string) {
    return prisma.atencion.findFirst({
      where: {
        id: atencionId,
        ...(sucursalId ? { sucursalId } : {}),
      },
      include: {
        sucursal: {
          select: {
            id: true,
            nombre: true,
            empresa: {
              select: {
                id: true,
                nombre: true,
              },
            },
          },
        },
        mesa: {
          select: {
            id: true,
            numero: true,
            nombre: true,
            estado: true,
            zona: {
              select: {
                id: true,
                nombre: true,
              },
            },
          },
        },
        mozo: {
          select: {
            id: true,
            nombres: true,
            apellidos: true,
          },
        },
        pedidos: {
          where: {
            estado: {
              not: EstadoPedido.ANULADO,
            },
          },
          include: {
            detalles: {
              where: {
                estado: {
                  not: EstadoDetallePedido.ANULADO,
                },
              },
              include: {
                producto: {
                  select: {
                    id: true,
                    codigo: true,
                    nombre: true,
                    imagenUrl: true,
                  },
                },
              },
              orderBy: {
                createdAt: "asc",
              },
            },
          },
          orderBy: {
            fechaPedido: "asc",
          },
        },
        pagos: {
          orderBy: {
            fechaPago: "asc",
          },
        },
      },
    });
  }

  /*
   * =========================================================
   * APLICAR DESCUENTO AUTORIZADO
   * =========================================================
   */
  async aplicarDescuento(datos: {
    atencionId: string;
    sucursalId?: string;
    descuento: number;
    observacion?: string;
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Atencion" WHERE "id" = ${datos.atencionId} FOR UPDATE`;

      const atencion = await tx.atencion.findUnique({
        where: { id: datos.atencionId },
        include: {
          pedidos: {
            where: { estado: { not: EstadoPedido.ANULADO } },
            select: { subtotal: true },
          },
          pagos: {
            select: { monto: true },
          },
        },
      });

      if (!atencion || (datos.sucursalId && atencion.sucursalId !== datos.sucursalId)) {
        throw new Error("ATENCION_NO_EXISTE");
      }

      if (
        atencion.estado !== EstadoAtencion.ABIERTA &&
        atencion.estado !== EstadoAtencion.SOLICITO_CUENTA
      ) {
        throw new Error("ATENCION_YA_PAGADA");
      }

      const subtotalReal =
        Math.round(
          atencion.pedidos.reduce((acc, p) => acc + Number(p.subtotal), 0) * 100
        ) / 100;

      const descuentoRedondeado = Math.round(datos.descuento * 100) / 100;

      if (descuentoRedondeado < 0 || descuentoRedondeado >= subtotalReal) {
        throw new Error("DESCUENTO_INVALIDO");
      }

      const nuevoTotal =
        Math.round((subtotalReal - descuentoRedondeado) * 100) / 100;

      const pagadoPrevio =
        Math.round(
          atencion.pagos.reduce((acc, p) => acc + Number(p.monto), 0) * 100
        ) / 100;

      if (nuevoTotal < pagadoPrevio) {
        throw new Error("DESCUENTO_SUPERA_SALDO");
      }

      return tx.atencion.update({
        where: { id: atencion.id },
        data: {
          subtotal: subtotalReal,
          descuento: descuentoRedondeado,
          total: nuevoTotal,
          ...(datos.observacion ? { observacion: datos.observacion } : {}),
        },
      });
    });
  }

  /*
   * =========================================================
   * REGISTRAR PAGO ATÓMICO (CON BLOQUEO FOR UPDATE Y CAJA ABIERTA)
   * =========================================================
   */
  async registrarPago(datos: RegistrarPagoRepositorio) {
    return prisma.$transaction(async (tx) => {
      // 1. Bloqueo exclusivo de fila sobre Atención para impedir doble cobro concurrente
      await tx.$queryRaw`SELECT "id" FROM "Atencion" WHERE "id" = ${datos.atencionId} FOR UPDATE`;

      const atencion = await tx.atencion.findUnique({
        where: { id: datos.atencionId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          sucursalId: true,
          mesaId: true,
          subtotal: true,
          descuento: true,
          total: true,
          pedidos: {
            where: { estado: { not: EstadoPedido.ANULADO } },
            select: { id: true, estado: true, subtotal: true },
          },
          pagos: {
            select: { id: true, monto: true },
          },
        },
      });

      if (!atencion || (datos.sucursalId && atencion.sucursalId !== datos.sucursalId)) {
        throw new Error("ATENCION_NO_EXISTE");
      }

      // 2. Validar que la caja de la sucursal esté ABIERTA
      const sesionCaja = await tx.sesionCaja.findFirst({
        where: {
          sucursalId: atencion.sucursalId,
          estado: EstadoSesionCaja.ABIERTA,
        },
        select: { id: true },
      });

      if (!sesionCaja) {
        throw new Error("CAJA_CERRADA");
      }

      if (
        atencion.estado === EstadoAtencion.PAGADA ||
        atencion.estado === EstadoAtencion.CERRADA ||
        atencion.estado === EstadoAtencion.ANULADA
      ) {
        throw new Error("ATENCION_YA_PAGADA");
      }

      const tieneSinConfirmar = atencion.pedidos.some(
        (p) => p.estado === EstadoPedido.PENDIENTE_CONFIRMACION
      );
      if (tieneSinConfirmar) {
        throw new Error("PEDIDOS_SIN_CONFIRMAR");
      }

      const subtotalCalculado =
        Math.round(
          atencion.pedidos.reduce((acc, p) => acc + Number(p.subtotal), 0) * 100
        ) / 100;
      const descuentoAplicado = Number(atencion.descuento ?? 0);
      const totalAtencion = Math.max(
        0,
        Math.round((subtotalCalculado - descuentoAplicado) * 100) / 100
      );

      if (totalAtencion <= 0) {
        throw new Error("CUENTA_SIN_SALDO");
      }

      const totalPagadoAnterior =
        Math.round(
          atencion.pagos.reduce((acumulado, p) => acumulado + Number(p.monto), 0) * 100
        ) / 100;

      const saldoPendiente = Math.max(
        0,
        Math.round((totalAtencion - totalPagadoAnterior) * 100) / 100
      );

      if (saldoPendiente <= 0) {
        throw new Error("ATENCION_YA_PAGADA");
      }

      if (
        !Number.isFinite(datos.monto) ||
        datos.monto <= 0 ||
        Math.round(datos.monto * 100) > Math.round(saldoPendiente * 100)
      ) {
        throw new Error("MONTO_PAGO_INVALIDO");
      }

      const montoPago = Math.round(datos.monto * 100) / 100;

      const pago = await tx.pago.create({
        data: {
          sucursalId: atencion.sucursalId,
          atencionId: atencion.id,
          registradoPorId: datos.usuarioId,
          sesionCajaId: sesionCaja.id,
          metodo: datos.metodo,
          monto: montoPago,
          montoRecibido: datos.montoRecibido,
          vuelto: datos.vuelto,
          referencia: datos.referencia,
          observacion: datos.observacion,
        },
      });

      const totalPagadoNuevo =
        Math.round((totalPagadoAnterior + montoPago) * 100) / 100;
      const nuevoSaldo = Math.max(
        0,
        Math.round((totalAtencion - totalPagadoNuevo) * 100) / 100
      );
      const pagoCompleto = nuevoSaldo <= 0;

      const ahora = new Date();
      await tx.atencion.update({
        where: { id: atencion.id },
        data: {
          subtotal: subtotalCalculado,
          total: totalAtencion,
          ...(pagoCompleto
            ? {
                estado: EstadoAtencion.CERRADA,
                fechaPago: ahora,
                fechaCierre: ahora,
              }
            : {}),
        },
      });

      if (pagoCompleto) {
        await tx.mesa.update({
          where: { id: atencion.mesaId },
          data: { estado: EstadoMesa.LIBRE },
        });
      }

      return {
        pago,
        atencionId: atencion.id,
        codigo: atencion.codigo,
        totalAtencion,
        totalPagado: totalPagadoNuevo,
        saldoPendiente: nuevoSaldo,
        pagoCompleto,
        mesaLiberada: pagoCompleto,
      };
    });
  }

  /*
   * =========================================================
   * COBRAR Y EMITIR COMPROBANTE EN OPERACIÓN ATÓMICA UNIFICADA
   * =========================================================
   */
  async cobrarYEmitir(datos: CobrarYEmitirRepositorio) {
    return prisma.$transaction(async (tx) => {
      // 1. Bloquear fila de Atención (Jerarquía global: Atencion -> Sucursal)
      await tx.$queryRaw`SELECT "id" FROM "Atencion" WHERE "id" = ${datos.atencionId} FOR UPDATE`;

      const atencion = await tx.atencion.findUnique({
        where: { id: datos.atencionId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          sucursalId: true,
          mesaId: true,
          subtotal: true,
          descuento: true,
          total: true,
          pedidos: {
            where: { estado: { not: EstadoPedido.ANULADO } },
            select: { id: true, estado: true, subtotal: true },
          },
          pagos: {
            select: { id: true, monto: true },
          },
          comprobantes: {
            where: { tipo: datos.tipoComprobante },
            select: { id: true, numero: true },
          },
        },
      });

      if (!atencion || (datos.sucursalId && atencion.sucursalId !== datos.sucursalId)) {
        throw new Error("ATENCION_NO_EXISTE");
      }

      // 2. Bloquear Sucursal para verificar sesión de caja y correlativo único de comprobante
      await tx.$queryRaw`SELECT "id" FROM "Sucursal" WHERE "id" = ${atencion.sucursalId} FOR UPDATE`;

      const sesionCaja = await tx.sesionCaja.findFirst({
        where: {
          sucursalId: atencion.sucursalId,
          estado: EstadoSesionCaja.ABIERTA,
        },
        select: { id: true },
      });

      if (!sesionCaja) {
        throw new Error("CAJA_CERRADA");
      }

      if (atencion.estado === EstadoAtencion.CERRADA || atencion.estado === EstadoAtencion.ANULADA) {
        throw new Error("ATENCION_YA_CERRADA");
      }

      if (atencion.estado === EstadoAtencion.PAGADA) {
        throw new Error("ATENCION_YA_PAGADA");
      }

      const tieneSinConfirmar = atencion.pedidos.some(
        (p) => p.estado === EstadoPedido.PENDIENTE_CONFIRMACION
      );
      if (tieneSinConfirmar) {
        throw new Error("PEDIDOS_SIN_CONFIRMAR");
      }

      const subtotalCalculado =
        Math.round(
          atencion.pedidos.reduce((acc, p) => acc + Number(p.subtotal), 0) * 100
        ) / 100;
      const descuentoAplicado = Number(atencion.descuento ?? 0);
      const totalAtencion = Math.max(
        0,
        Math.round((subtotalCalculado - descuentoAplicado) * 100) / 100
      );

      if (totalAtencion <= 0) {
        throw new Error("CUENTA_SIN_SALDO");
      }

      const totalPagadoAnterior =
        Math.round(
          atencion.pagos.reduce((acumulado, p) => acumulado + Number(p.monto), 0) * 100
        ) / 100;

      const saldoPendiente = Math.max(
        0,
        Math.round((totalAtencion - totalPagadoAnterior) * 100) / 100
      );

      if (saldoPendiente <= 0) {
        throw new Error("ATENCION_YA_PAGADA");
      }

      // 3. Calcular Vuelto si es Efectivo
      let vuelto = 0;
      let montoRecibido = datos.montoRecibido;
      if (datos.metodo === MetodoPago.EFECTIVO) {
        montoRecibido = datos.montoRecibido ?? saldoPendiente;
        if (!Number.isFinite(montoRecibido) || montoRecibido < saldoPendiente) {
          throw new Error("EFECTIVO_INSUFICIENTE");
        }
        vuelto = Math.max(0, Math.round((montoRecibido - saldoPendiente) * 100) / 100);
      } else {
        montoRecibido = saldoPendiente;
        vuelto = 0;
      }

      // 4. Registrar Pago con trazabilidad de usuario y sesión de caja
      const pago = await tx.pago.create({
        data: {
          sucursalId: atencion.sucursalId,
          atencionId: atencion.id,
          registradoPorId: datos.usuarioId,
          sesionCajaId: sesionCaja.id,
          metodo: datos.metodo,
          monto: saldoPendiente,
          montoRecibido,
          vuelto,
          referencia: datos.referencia?.trim() || undefined,
          observacion: datos.observacion?.trim() || undefined,
        },
      });

      // 5. Generar Comprobante con correlativo serializado
      let serie = "B001";
      if (datos.tipoComprobante === TipoComprobante.FACTURA) {
        serie = "F001";
      } else if (datos.tipoComprobante === TipoComprobante.NOTA_VENTA) {
        serie = "NV01";
      }

      const ultimoComp = await tx.comprobante.findFirst({
        where: {
          sucursalId: atencion.sucursalId,
          tipo: datos.tipoComprobante,
          serie,
        },
        orderBy: { correlativo: "desc" },
        select: { correlativo: true },
      });

      const correlativo = (ultimoComp?.correlativo ?? 0) + 1;
      const numero = `${serie}-${String(correlativo).padStart(8, "0")}`;

      let subtotalComp = totalAtencion;
      let igvComp = 0;
      if (
        datos.tipoComprobante === TipoComprobante.BOLETA ||
        datos.tipoComprobante === TipoComprobante.FACTURA
      ) {
        subtotalComp = Math.round((totalAtencion / 1.18) * 100) / 100;
        igvComp = Math.round((totalAtencion - subtotalComp) * 100) / 100;
      }

      const comprobante = await tx.comprobante.create({
        data: {
          sucursalId: atencion.sucursalId,
          atencionId: atencion.id,
          emitidoPorId: datos.usuarioId,
          tipo: datos.tipoComprobante,
          serie,
          correlativo,
          numero,
          clienteDocumento: datos.clienteDocumento?.trim() || undefined,
          clienteNombre:
            datos.clienteNombre?.trim() ||
            (datos.tipoComprobante === TipoComprobante.BOLETA
              ? "Clientes Varios"
              : datos.tipoComprobante === TipoComprobante.NOTA_VENTA
              ? "Cliente General"
              : undefined),
          clienteDireccion: datos.clienteDireccion?.trim() || undefined,
          subtotal: subtotalComp,
          igv: igvComp,
          total: totalAtencion,
          emitido: true,
        },
      });

      // 6. Cerrar Atención y Liberar Mesa Atómicamente
      const ahora = new Date();
      await tx.atencion.update({
        where: { id: atencion.id },
        data: {
          subtotal: subtotalCalculado,
          total: totalAtencion,
          estado: EstadoAtencion.CERRADA,
          fechaPago: ahora,
          fechaCierre: ahora,
        },
      });

      await tx.mesa.update({
        where: { id: atencion.mesaId },
        data: {
          estado: EstadoMesa.LIBRE,
        },
      });

      return {
        pago,
        comprobante,
        atencionId: atencion.id,
        codigo: atencion.codigo,
        totalAtencion,
        vuelto,
        mesaLiberada: true,
      };
    });
  }

  /*
   * =========================================================
   * LIBERAR MESA (PROHÍBE LIBERAR ATENCIONES ABIERTAS CON SALDO)
   * =========================================================
   */
  async liberarMesa(atencionId: string, sucursalId?: string) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Atencion" WHERE "id" = ${atencionId} FOR UPDATE`;

      const atencion = await tx.atencion.findUnique({
        where: { id: atencionId },
        select: {
          id: true,
          codigo: true,
          sucursalId: true,
          estado: true,
          mesaId: true,
          total: true,
          pedidos: {
            where: { estado: { not: EstadoPedido.ANULADO } },
            select: { id: true, subtotal: true },
          },
          pagos: {
            select: { monto: true },
          },
        },
      });

      if (!atencion || (sucursalId && atencion.sucursalId !== sucursalId)) {
        throw new Error("ATENCION_NO_EXISTE");
      }

      if (atencion.estado === EstadoAtencion.CERRADA) {
        return {
          atencionId: atencion.id,
          codigo: atencion.codigo,
          mesaId: atencion.mesaId,
          liberada: true,
        };
      }

      const subtotalReal =
        Math.round(
          atencion.pedidos.reduce((acc, p) => acc + Number(p.subtotal), 0) * 100
        ) / 100;
      const totalPagado =
        Math.round(
          atencion.pagos.reduce((acc, p) => acc + Number(p.monto), 0) * 100
        ) / 100;
      const totalRequerido = Math.max(Number(atencion.total), subtotalReal);
      const saldoPendiente =
        Math.round((totalRequerido - totalPagado) * 100) / 100;

      // Prohibir liberar mesa si existe saldo pendiente o pedidos con consumo sin pagar
      if (
        atencion.estado !== EstadoAtencion.PAGADA &&
        (saldoPendiente > 0 || atencion.pedidos.length > 0)
      ) {
        throw new Error("ATENCION_NO_PAGADA");
      }

      await tx.atencion.update({
        where: { id: atencion.id },
        data: {
          estado: EstadoAtencion.CERRADA,
          fechaCierre: new Date(),
        },
      });

      await tx.mesa.update({
        where: { id: atencion.mesaId },
        data: {
          estado: EstadoMesa.LIBRE,
        },
      });

      return {
        atencionId: atencion.id,
        codigo: atencion.codigo,
        mesaId: atencion.mesaId,
        liberada: true,
      };
    });
  }

  /*
   * =========================================================
   * MÉTRICAS DEL PANEL PRINCIPAL (AISLADAS POR SUCURSAL)
   * =========================================================
   */
  async obtenerMetricasDashboard(
    inicioHoy: Date,
    finHoy: Date,
    inicioAyer: Date,
    sucursalId?: string
  ) {
    const filtroSucursal = sucursalId ? { sucursalId } : {};

    const [pagosHoy, pagosAyer, atencionesHoy, pedidosHoy, detallesHoy] =
      await Promise.all([
        prisma.pago.findMany({
          where: {
            ...filtroSucursal,
            fechaPago: {
              gte: inicioHoy,
              lt: finHoy,
            },
          },
          select: {
            atencionId: true,
            metodo: true,
            monto: true,
            fechaPago: true,
          },
          orderBy: {
            fechaPago: "asc",
          },
        }),

        prisma.pago.findMany({
          where: {
            ...filtroSucursal,
            fechaPago: {
              gte: inicioAyer,
              lt: inicioHoy,
            },
          },
          select: {
            monto: true,
          },
        }),

        prisma.atencion.findMany({
          where: {
            ...filtroSucursal,
            fechaPago: {
              gte: inicioHoy,
              lt: finHoy,
            },
            estado: {
              in: [EstadoAtencion.PAGADA, EstadoAtencion.CERRADA],
            },
          },
          select: {
            id: true,
            mesaId: true,
            total: true,
            fechaPago: true,
          },
        }),

        prisma.pedido.count({
          where: {
            ...filtroSucursal,
            estado: {
              not: EstadoPedido.ANULADO,
            },
            fechaPedido: {
              gte: inicioHoy,
              lt: finHoy,
            },
          },
        }),

        prisma.detallePedido.findMany({
          where: {
            estado: {
              not: EstadoDetallePedido.ANULADO,
            },
            pedido: {
              ...filtroSucursal,
              estado: {
                not: EstadoPedido.ANULADO,
              },
              atencion: {
                fechaPago: {
                  gte: inicioHoy,
                  lt: finHoy,
                },
              },
            },
          },
          select: {
            cantidad: true,
            subtotal: true,
            producto: {
              select: {
                id: true,
                nombre: true,
              },
            },
          },
        }),
      ]);

    return {
      pagosHoy,
      pagosAyer,
      atencionesHoy,
      pedidosHoy,
      detallesHoy,
    };
  }

  /*
   * =========================================================
   * ARQUEO Y CIERRE DE CAJA
   * =========================================================
   */
  async obtenerArqueo(inicio: Date, fin: Date, sucursalId?: string) {
    const wherePago: {
      fechaPago: { gte: Date; lte: Date };
      sucursalId?: string;
    } = {
      fechaPago: {
        gte: inicio,
        lte: fin,
      },
    };
    if (sucursalId) {
      wherePago.sucursalId = sucursalId;
    }

    const whereComp: {
      fechaEmision: { gte: Date; lte: Date };
      emitido: boolean;
      sucursalId?: string;
    } = {
      fechaEmision: {
        gte: inicio,
        lte: fin,
      },
      emitido: true,
    };
    if (sucursalId) {
      whereComp.sucursalId = sucursalId;
    }

    const [pagos, comprobantes, sesionActiva] = await Promise.all([
      prisma.pago.findMany({
        where: wherePago,
        include: {
          atencion: {
            select: {
              id: true,
              codigo: true,
              mesa: { select: { nombre: true } },
            },
          },
          registradoPor: {
            select: {
              nombres: true,
              apellidos: true,
            },
          },
        },
        orderBy: { fechaPago: "desc" },
      }),
      prisma.comprobante.findMany({
        where: whereComp,
        select: {
          id: true,
          tipo: true,
          numero: true,
          total: true,
          fechaEmision: true,
        },
        orderBy: { fechaEmision: "desc" },
      }),
      sucursalId
        ? prisma.sesionCaja.findFirst({
            where: { sucursalId, estado: EstadoSesionCaja.ABIERTA },
            select: {
              id: true,
              estado: true,
              montoInicial: true,
              fechaApertura: true,
            },
          })
        : Promise.resolve(null),
    ]);

    return { pagos, comprobantes, sesionActiva };
  }
}

export const cajaRepository = new CajaRepository();
