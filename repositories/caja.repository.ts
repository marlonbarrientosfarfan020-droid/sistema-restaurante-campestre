import {
  EstadoAtencion,
  EstadoDetallePedido,
  EstadoMesa,
  EstadoPedido,
  MetodoPago,
  TipoComprobante,
} from "@/app/generated/prisma/client";

import { prisma } from "@/lib/prisma";

type RegistrarPagoRepositorio = {
  atencionId: string;
  metodo: MetodoPago;
  monto: number;
  montoRecibido?: number;
  vuelto?: number;
  referencia?: string;
  observacion?: string;
};

type CobrarYEmitirRepositorio = {
  atencionId: string;
  metodo: MetodoPago;
  montoRecibido?: number;
  tipoComprobante: TipoComprobante;
  clienteDocumento?: string;
  clienteNombre?: string;
  clienteDireccion?: string;
  referencia?: string;
  observacion?: string;
};

export class CajaRepository {
  /*
   * =========================================================
   * LISTAR CUENTAS DE CAJA
   * =========================================================
   *
   * Importante:
   * - SOLICITO_CUENTA = todavía falta cobrar.
   * - PAGADA = ya se cobró, pero todavía falta liberar mesa.
   *
   * CERRADA ya no aparece en Caja.
   */
  listarCuentasPendientes() {
    return prisma.atencion.findMany({
      where: {
        estado: {
          in: [
            EstadoAtencion.SOLICITO_CUENTA,
            EstadoAtencion.PAGADA,
          ],
        },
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

      /*
       * Primero mostramos las cuentas
       * que llevan más tiempo esperando.
       */
      orderBy: {
        fechaSolicitudCuenta: "asc",
      },
    });
  }

  /*
   * =========================================================
   * OBTENER UNA CUENTA
   * =========================================================
   */
  obtenerCuenta(atencionId: string) {
    return prisma.atencion.findUnique({
      where: {
        id: atencionId,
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
   * REGISTRAR PAGO
   * =========================================================
   */
  async registrarPago(
    datos: RegistrarPagoRepositorio
  ) {
    return prisma.$transaction(
      async (tx) => {
        const atencion =
          await tx.atencion.findUnique({
            where: {
              id: datos.atencionId,
            },

            select: {
              id: true,
              codigo: true,
              estado: true,
              sucursalId: true,
              mesaId: true,
              total: true,

              pagos: {
                select: {
                  id: true,
                  monto: true,
                },
              },
            },
          });

        if (!atencion) {
          throw new Error(
            "ATENCION_NO_EXISTE"
          );
        }

        /*
         * No permitimos cobrar nuevamente
         * una atención ya pagada/cerrada.
         */
        if (
          atencion.estado ===
            EstadoAtencion.PAGADA ||
          atencion.estado ===
            EstadoAtencion.CERRADA
        ) {
          throw new Error(
            "ATENCION_YA_PAGADA"
          );
        }

        /*
         * Solo se puede cobrar cuando
         * el cliente solicitó la cuenta.
         */
        if (
          atencion.estado !==
          EstadoAtencion.SOLICITO_CUENTA
        ) {
          throw new Error(
            "ATENCION_NO_SOLICITO_CUENTA"
          );
        }

        const totalAtencion =
          Number(atencion.total);

        const totalPagadoAnterior =
          atencion.pagos.reduce(
            (acumulado, pago) =>
              acumulado +
              Number(pago.monto),
            0
          );

        const saldoPendiente =
          Math.max(
            0,
            Math.round(
              (totalAtencion -
                totalPagadoAnterior) *
                100
            ) / 100
          );

        if (
          saldoPendiente <= 0
        ) {
          throw new Error(
            "ATENCION_YA_PAGADA"
          );
        }

        if (
          !Number.isFinite(
            datos.monto
          ) ||
          datos.monto <= 0 ||
          datos.monto >
            saldoPendiente
        ) {
          throw new Error(
            "MONTO_PAGO_INVALIDO"
          );
        }

        /*
         * Guardamos el pago.
         */
        const pago =
          await tx.pago.create({
            data: {
              sucursalId:
                atencion.sucursalId,

              atencionId:
                atencion.id,

              metodo:
                datos.metodo,

              monto:
                datos.monto,

              montoRecibido:
                datos.montoRecibido,

              vuelto:
                datos.vuelto,

              referencia:
                datos.referencia,

              observacion:
                datos.observacion,
            },
          });

        const totalPagadoNuevo =
          Math.round(
            (totalPagadoAnterior +
              datos.monto) *
              100
          ) / 100;

        const nuevoSaldo =
          Math.max(
            0,
            Math.round(
              (totalAtencion -
                totalPagadoNuevo) *
                100
            ) / 100
          );

        const pagoCompleto =
          nuevoSaldo <= 0;

        /*
         * Si terminó de pagar:
         *
         * Atención -> CERRADA
         * Mesa     -> LIBRE
         *
         * Automatización: Al cancelar el total de la cuenta,
         * la mesa se libera automáticamente y la atención queda
         * cerrada para permitir la rotación inmediata de mesas.
         */
        if (pagoCompleto) {
          await tx.atencion.update({
            where: {
              id: atencion.id,
            },

            data: {
              estado:
                EstadoAtencion.CERRADA,

              fechaPago:
                new Date(),

              fechaCierre:
                new Date(),
            },
          });

          await tx.mesa.update({
            where: {
              id: atencion.mesaId,
            },

            data: {
              estado:
                EstadoMesa.LIBRE,
            },
          });
        }

        return {
          pago,

          atencionId:
            atencion.id,

          codigo:
            atencion.codigo,

          totalAtencion,

          totalPagado:
            totalPagadoNuevo,

          saldoPendiente:
            nuevoSaldo,

          pagoCompleto,
          mesaLiberada: pagoCompleto,
        };
      }
    );
  }

  /*
   * =========================================================
   * COBRAR Y EMITIR COMPROBANTE EN OPERACIÓN ATÓMICA UNIFICADA
   * =========================================================
   */
  async cobrarYEmitir(datos: CobrarYEmitirRepositorio) {
    return prisma.$transaction(async (tx) => {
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
          pagos: {
            select: {
              id: true,
              monto: true,
            },
          },
          comprobantes: {
            where: { tipo: datos.tipoComprobante },
            select: { id: true, numero: true },
          },
        },
      });

      if (!atencion) {
        throw new Error("ATENCION_NO_EXISTE");
      }

      if (atencion.estado === EstadoAtencion.CERRADA) {
        throw new Error("ATENCION_YA_CERRADA");
      }

      const totalAtencion = Number(atencion.total);
      const totalPagadoAnterior = atencion.pagos.reduce(
        (acumulado, p) => acumulado + Number(p.monto),
        0
      );

      const saldoPendiente = Math.max(
        0,
        Math.round((totalAtencion - totalPagadoAnterior) * 100) / 100
      );

      if (saldoPendiente <= 0) {
        throw new Error("ATENCION_YA_PAGADA");
      }

      // 1. Calcular Vuelto si es Efectivo
      let vuelto = 0;
      let montoRecibido = datos.montoRecibido;
      if (datos.metodo === MetodoPago.EFECTIVO) {
        montoRecibido = datos.montoRecibido ?? saldoPendiente;
        if (montoRecibido < saldoPendiente) {
          throw new Error("EFECTIVO_INSUFICIENTE");
        }
        vuelto = Math.max(0, Math.round((montoRecibido - saldoPendiente) * 100) / 100);
      } else {
        montoRecibido = saldoPendiente;
        vuelto = 0;
      }

      // 2. Registrar Pago
      const pago = await tx.pago.create({
        data: {
          sucursalId: atencion.sucursalId,
          atencionId: atencion.id,
          metodo: datos.metodo,
          monto: saldoPendiente,
          montoRecibido,
          vuelto,
          referencia: datos.referencia?.trim() || undefined,
          observacion: datos.observacion?.trim() || undefined,
        },
      });

      // 3. Generar Comprobante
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

      let subtotalCalc = atencion.subtotal;
      let igvCalc = 0;
      if (
        datos.tipoComprobante === TipoComprobante.BOLETA ||
        datos.tipoComprobante === TipoComprobante.FACTURA
      ) {
        const totalNum = Number(atencion.total);
        const subtotalNum = Math.round((totalNum / 1.18) * 100) / 100;
        const igvNum = Math.round((totalNum - subtotalNum) * 100) / 100;
        subtotalCalc = subtotalNum as unknown as typeof atencion.subtotal;
        igvCalc = igvNum;
      }

      const comprobante = await tx.comprobante.create({
        data: {
          sucursalId: atencion.sucursalId,
          atencionId: atencion.id,
          tipo: datos.tipoComprobante,
          serie,
          correlativo,
          numero,
          clienteDocumento: datos.clienteDocumento?.trim() || undefined,
          clienteNombre:
            datos.clienteNombre?.trim() ||
            (datos.tipoComprobante === TipoComprobante.BOLETA ? "Clientes Varios" : undefined),
          clienteDireccion: datos.clienteDireccion?.trim() || undefined,
          subtotal: subtotalCalc,
          igv: igvCalc,
          total: atencion.total,
          emitido: true,
        },
      });

      // 4. Actualizar Atención y Liberar Mesa Atómicamente
      const ahora = new Date();
      await tx.atencion.update({
        where: { id: atencion.id },
        data: {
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
   * LIBERAR MESA
   * =========================================================
   *
   * Cierra la atención y libera la mesa de forma segura.
   */
  async liberarMesa(
    atencionId: string
  ) {
    return prisma.$transaction(
      async (tx) => {
        const atencion =
          await tx.atencion.findUnique({
            where: {
              id: atencionId,
            },

            select: {
              id: true,
              codigo: true,
              estado: true,
              mesaId: true,
            },
          });

        if (!atencion) {
          throw new Error(
            "ATENCION_NO_EXISTE"
          );
        }

        // Si ya fue cerrada/liberada automáticamente al pagar
        if (atencion.estado === EstadoAtencion.CERRADA) {
          return {
            atencionId:
              atencion.id,

            codigo:
              atencion.codigo,

            mesaId:
              atencion.mesaId,

            liberada: true,
          };
        }

        /*
         * Cerramos la atención.
         */
        await tx.atencion.update({
          where: {
            id: atencion.id,
          },

          data: {
            estado:
              EstadoAtencion.CERRADA,

            fechaCierre:
              new Date(),
          },
        });

        /*
         * La mesa vuelve a quedar
         * disponible.
         */
        await tx.mesa.update({
          where: {
            id: atencion.mesaId,
          },

          data: {
            estado:
              EstadoMesa.LIBRE,
          },
        });

        return {
          atencionId:
            atencion.id,

          codigo:
            atencion.codigo,

          mesaId:
            atencion.mesaId,

          liberada: true,
        };
      }
    );
  }

  /*
   * =========================================================
   * MÉTRICAS DEL PANEL PRINCIPAL
   * =========================================================
   */
  async obtenerMetricasDashboard(
    inicioHoy: Date,
    finHoy: Date,
    inicioAyer: Date
  ) {
    const [
      pagosHoy,
      pagosAyer,
      atencionesHoy,
      pedidosHoy,
      detallesHoy,
    ] = await Promise.all([
      prisma.pago.findMany({
        where: {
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
          fechaPago: {
            gte: inicioHoy,
            lt: finHoy,
          },
          estado: {
            in: [
              EstadoAtencion.PAGADA,
              EstadoAtencion.CERRADA,
            ],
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
      }),

      prisma.detallePedido.findMany({
        where: {
          estado: {
            not: EstadoDetallePedido.ANULADO,
          },
          pedido: {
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
    const wherePago: { fechaPago: { gte: Date; lte: Date }; sucursalId?: string } = {
      fechaPago: {
        gte: inicio,
        lte: fin,
      },
    };
    if (sucursalId) {
      wherePago.sucursalId = sucursalId;
    }

    const whereComp: { fechaEmision: { gte: Date; lte: Date }; emitido: boolean; sucursalId?: string } = {
      fechaEmision: {
        gte: inicio,
        lte: fin,
      },
      emitido: true,
    };
    if (sucursalId) {
      whereComp.sucursalId = sucursalId;
    }

    const [pagos, comprobantes] = await Promise.all([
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
    ]);

    return { pagos, comprobantes };
  }
}

export const cajaRepository =
  new CajaRepository();