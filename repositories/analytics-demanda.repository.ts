import {
  EstadoAtencion,
  EstadoPedido,
} from "@/app/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export const LIMITE_PEDIDOS_ANALITICA = 5000;
export const LIMITE_PAGOS_ANALITICA = 10000;

export class AnalyticsDemandaRepository {
  async obtenerDatosHistoricosDemanda(
    sucursalId: string,
    desdeUtc: Date,
    hastaUtc: Date
  ) {
    const sucursalLimpia = sucursalId?.trim();
    if (!sucursalLimpia) {
      throw new AppError("La sucursal es obligatoria para el análisis.", 400);
    }

    const filtroVentanaPedidos = {
      sucursalId: sucursalLimpia,
      fechaPedido: {
        gte: desdeUtc,
        lte: hastaUtc,
      },
    };

    const [
      resumenPedidosPorEstadoYOrigen,
      pedidosValidosRawDesc,
      pagosCobrados,
      resumenAtencionesPorEstado,
      atencionesSinPedidos,
      productosCatalogo,
    ] = await Promise.all([
      prisma.pedido.groupBy({
        by: ["estado", "origen"],
        where: filtroVentanaPedidos,
        _count: {
          _all: true,
        },
        _sum: {
          subtotal: true,
        },
      }),

      prisma.pedido.findMany({
        where: {
          ...filtroVentanaPedidos,
          estado: {
            not: EstadoPedido.ANULADO,
          },
          atencion: {
            estado: {
              not: EstadoAtencion.ANULADA,
            },
          },
        },
        orderBy: {
          fechaPedido: "desc",
        },
        take: LIMITE_PEDIDOS_ANALITICA + 1,
        select: {
          id: true,
          numero: true,
          origen: true,
          estado: true,
          subtotal: true,
          fechaPedido: true,
          fechaEntrega: true,
          atencion: {
            select: {
              id: true,
              estado: true,
              cantidadPersonas: true,
            },
          },
          detalles: {
            select: {
              id: true,
              productoId: true,
              cantidad: true,
              precioUnitario: true,
              subtotal: true,
              estado: true,
              producto: {
                select: {
                  id: true,
                  codigo: true,
                  nombre: true,
                  activo: true,
                  disponible: true,
                  controlaStock: true,
                  stockActual: true,
                  stockMinimo: true,
                  precioVenta: true,
                  categoria: {
                    select: {
                      id: true,
                      nombre: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),

      prisma.pago.findMany({
        where: {
          sucursalId: sucursalLimpia,
          fechaPago: {
            gte: desdeUtc,
            lte: hastaUtc,
          },
        },
        orderBy: {
          fechaPago: "asc",
        },
        take: LIMITE_PAGOS_ANALITICA,
        select: {
          id: true,
          atencionId: true,
          metodo: true,
          monto: true,
          fechaPago: true,
        },
      }),

      prisma.atencion.groupBy({
        by: ["estado"],
        where: {
          sucursalId: sucursalLimpia,
          fechaApertura: {
            gte: desdeUtc,
            lte: hastaUtc,
          },
        },
        _count: {
          _all: true,
        },
        _sum: {
          total: true,
        },
      }),

      prisma.atencion.count({
        where: {
          sucursalId: sucursalLimpia,
          fechaApertura: {
            gte: desdeUtc,
            lte: hastaUtc,
          },
          pedidos: {
            none: {},
          },
        },
      }),

      prisma.producto.findMany({
        where: {
          sucursalId: sucursalLimpia,
        },
        orderBy: {
          nombre: "asc",
        },
        select: {
          id: true,
          codigo: true,
          nombre: true,
          activo: true,
          disponible: true,
          controlaStock: true,
          stockActual: true,
          stockMinimo: true,
          precioVenta: true,
          categoria: {
            select: {
              id: true,
              nombre: true,
            },
          },
        },
      }),
    ]);

    const registrosTruncadosPorLimite =
      pedidosValidosRawDesc.length > LIMITE_PEDIDOS_ANALITICA;

    const pedidosNoAnulados = (
      registrosTruncadosPorLimite
        ? pedidosValidosRawDesc.slice(0, LIMITE_PEDIDOS_ANALITICA)
        : pedidosValidosRawDesc
    ).reverse();

    return {
      resumenPedidosPorEstadoYOrigen,
      pedidosNoAnulados,
      pagosCobrados,
      resumenAtencionesPorEstado,
      atencionesSinPedidos,
      productosCatalogo,
      registrosTruncadosPorLimite,
      limiteRegistrosConsulta: LIMITE_PEDIDOS_ANALITICA,
    };
  }
}

export const analyticsDemandaRepository = new AnalyticsDemandaRepository();
