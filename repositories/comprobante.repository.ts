import {
  EstadoAtencion,
  TipoComprobante,
} from "@/app/generated/prisma/client";

import { prisma } from "@/lib/prisma";

type CrearNotaVentaRepositorio = {
  atencionId: string;
  sucursalId?: string;
  emitidoPorId?: string;
  clienteDocumento?: string;
  clienteNombre?: string;
  clienteDireccion?: string;
};

export class ComprobanteRepository {
  async crearNotaVenta(datos: CrearNotaVentaRepositorio) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Atencion" WHERE "id" = ${datos.atencionId} FOR UPDATE`;

      const atencion = await tx.atencion.findUnique({
        where: { id: datos.atencionId },
        select: {
          id: true,
          sucursalId: true,
          estado: true,
          subtotal: true,
          descuento: true,
          total: true,
          pagos: {
            select: { monto: true },
          },
          comprobantes: {
            where: { tipo: TipoComprobante.NOTA_VENTA },
            select: { id: true, numero: true },
          },
        },
      });

      if (
        !atencion ||
        (datos.sucursalId && atencion.sucursalId !== datos.sucursalId)
      ) {
        throw new Error("ATENCION_NO_EXISTE");
      }

      const estadosValidosNotaVenta: EstadoAtencion[] = [
        EstadoAtencion.PAGADA,
        EstadoAtencion.CERRADA,
      ];

      const totalPagado =
        Math.round(
          atencion.pagos.reduce((acc, p) => acc + Number(p.monto), 0) * 100
        ) / 100;

      if (
        !estadosValidosNotaVenta.includes(atencion.estado) ||
        totalPagado < Math.round(Number(atencion.total) * 100) / 100
      ) {
        throw new Error("ATENCION_NO_PAGADA");
      }

      if (atencion.comprobantes.length > 0) {
        throw new Error(
          `NOTA_VENTA_YA_EXISTE|${atencion.comprobantes[0].numero}`
        );
      }

      await tx.$queryRaw`SELECT "id" FROM "Sucursal" WHERE "id" = ${atencion.sucursalId} FOR UPDATE`;

      const serie = "NV01";
      const ultima = await tx.comprobante.findFirst({
        where: {
          sucursalId: atencion.sucursalId,
          tipo: TipoComprobante.NOTA_VENTA,
          serie,
        },
        orderBy: { correlativo: "desc" },
        select: { correlativo: true },
      });

      const correlativo = (ultima?.correlativo ?? 0) + 1;
      const numero = `${serie}-${String(correlativo).padStart(8, "0")}`;

      return tx.comprobante.create({
        data: {
          sucursalId: atencion.sucursalId,
          atencionId: atencion.id,
          emitidoPorId: datos.emitidoPorId,
          tipo: TipoComprobante.NOTA_VENTA,
          serie,
          correlativo,
          numero,
          clienteDocumento: datos.clienteDocumento,
          clienteNombre: datos.clienteNombre || "Cliente General",
          clienteDireccion: datos.clienteDireccion,
          subtotal: atencion.total,
          igv: 0,
          total: atencion.total,
          emitido: true,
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
                  ruc: true,
                  direccion: true,
                  telefono: true,
                  correo: true,
                  logoUrl: true,
                },
              },
            },
          },
          atencion: {
            include: {
              mesa: {
                select: {
                  id: true,
                  numero: true,
                  nombre: true,
                  zona: {
                    select: {
                      id: true,
                      nombre: true,
                    },
                  },
                },
              },
              pedidos: {
                where: { estado: { not: "ANULADO" } },
                include: {
                  detalles: {
                    where: { estado: { not: "ANULADO" } },
                    include: {
                      producto: {
                        select: { id: true, codigo: true, nombre: true },
                      },
                    },
                    orderBy: { createdAt: "asc" },
                  },
                },
                orderBy: { fechaPedido: "asc" },
              },
              pagos: {
                orderBy: { fechaPago: "asc" },
              },
            },
          },
        },
      });
    });
  }

  listarNotasVenta(sucursalId?: string, tipo?: TipoComprobante) {
    return prisma.comprobante.findMany({
      where: {
        ...(sucursalId ? { sucursalId } : {}),
        ...(tipo ? { tipo } : {}),
        emitido: true,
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
                ruc: true,
              },
            },
          },
        },
        atencion: {
          select: {
            id: true,
            codigo: true,
            fechaPago: true,
            mesa: {
              select: {
                id: true,
                numero: true,
                nombre: true,
                zona: {
                  select: {
                    nombre: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        fechaEmision: "desc",
      },
    });
  }

  obtenerNotaVenta(id: string, sucursalId?: string) {
    return prisma.comprobante.findFirst({
      where: {
        id,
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
                ruc: true,
                direccion: true,
                telefono: true,
                correo: true,
                logoUrl: true,
              },
            },
          },
        },
        atencion: {
          include: {
            mesa: {
              select: {
                id: true,
                numero: true,
                nombre: true,
                zona: {
                  select: {
                    id: true,
                    nombre: true,
                  },
                },
              },
            },
            pedidos: {
              where: { estado: { not: "ANULADO" } },
              include: {
                detalles: {
                  where: { estado: { not: "ANULADO" } },
                  include: {
                    producto: {
                      select: { id: true, codigo: true, nombre: true },
                    },
                  },
                  orderBy: { createdAt: "asc" },
                },
              },
              orderBy: { fechaPedido: "asc" },
            },
            pagos: {
              orderBy: { fechaPago: "asc" },
            },
          },
        },
      },
    });
  }
}

export const comprobanteRepository = new ComprobanteRepository();
