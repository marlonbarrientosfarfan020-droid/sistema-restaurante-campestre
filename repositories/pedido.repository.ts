import {
  EstadoAtencion,
  EstadoDetallePedido,
  EstadoMesa,
  EstadoPedido,
  OrigenPedido,
} from "@/app/generated/prisma/client";

import { prisma } from "@/lib/prisma";

type DetalleValidado = {
  productoId: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  observacion?: string;
};

type CrearPedidoRepositorio = {
  sucursalId: string;
  atencionId?: string;
  mesaId?: string;
  qrCode?: string;
  registradoPorId?: string;
  numero: string;
  origen: OrigenPedido;
  observacion?: string;
  subtotal: number;
  detalles: DetalleValidado[];
};

const ESTADOS_COCINA: EstadoPedido[] = [
  EstadoPedido.NUEVO,
  EstadoPedido.RECIBIDO,
  EstadoPedido.PREPARANDO,
];

const ESTADOS_ACTIVOS_ATENCION: EstadoAtencion[] = [
  EstadoAtencion.ABIERTA,
];

function generarCodigoAtencionAuto() {
  const ahora = new Date();
  const fecha = [
    ahora.getFullYear(),
    String(ahora.getMonth() + 1).padStart(2, "0"),
    String(ahora.getDate()).padStart(2, "0"),
  ].join("");
  const hora = [
    String(ahora.getHours()).padStart(2, "0"),
    String(ahora.getMinutes()).padStart(2, "0"),
    String(ahora.getSeconds()).padStart(2, "0"),
  ].join("");
  const sufijo = crypto.randomUUID().replaceAll("-", "").slice(0, 5).toUpperCase();
  return `AT-${fecha}-${hora}-${sufijo}`;
}

function generarPinMesa() {
  const arreglo = new Uint32Array(1);
  crypto.getRandomValues(arreglo);
  return String(1000 + (arreglo[0] % 9000));
}

function generarTokenMesa() {
  return `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll("-", "");
}

export class PedidoRepository {
  obtenerAtencionActiva(atencionId: string, sucursalId: string) {
    return prisma.atencion.findFirst({
      where: {
        id: atencionId,
        sucursalId,
        estado: {
          in: ESTADOS_ACTIVOS_ATENCION,
        },
      },
      include: {
        mesa: {
          select: {
            id: true,
            numero: true,
            nombre: true,
            estado: true,
          },
        },
      },
    });
  }

  obtenerMesaParaPedidoQr(mesaId: string, sucursalId: string, qrCode?: string) {
    return prisma.mesa.findFirst({
      where: {
        id: mesaId,
        activa: true,
        ...(qrCode ? { qrCode } : {}),
        zona: {
          sucursalId,
        },
      },
      select: {
        id: true,
        numero: true,
        nombre: true,
        capacidad: true,
        estado: true,
        qrCode: true,
      },
    });
  }

  obtenerProductos(sucursalId: string, productoIds: string[]) {
    return prisma.producto.findMany({
      where: {
        id: {
          in: productoIds,
        },
        sucursalId,
        activo: true,
        disponible: true,
      },
      select: {
        id: true,
        codigo: true,
        nombre: true,
        precioVenta: true,
        tiempoPreparacion: true,
        controlaStock: true,
        stockActual: true,
        stockMinimo: true,
      },
    });
  }

  obtenerUltimoPedido(sucursalId: string) {
    return prisma.pedido.findFirst({
      where: {
        sucursalId,
        numero: {
          startsWith: "PED-",
        },
      },
      orderBy: {
        numero: "desc",
      },
      select: {
        numero: true,
      },
    });
  }

  async crear(datos: CrearPedidoRepositorio) {
    return prisma.$transaction(async (tx) => {
      let atencionIdFinal = datos.atencionId?.trim() || "";
      let mesaIdFinal = datos.mesaId?.trim() || "";

      // Si viene mesaId, bloqueamos la fila de Mesa primero (jerarquía global: Mesa -> Atencion)
      if (mesaIdFinal) {
        const mesasLocked = await tx.$queryRaw<
          Array<{ id: string; estado: string; activa: boolean; qrCode: string | null }>
        >`SELECT m."id", m."estado"::text AS "estado", m."activa", m."qrCode"
          FROM "Mesa" m
          INNER JOIN "Zona" z ON z."id" = m."zonaId"
          WHERE m."id" = ${mesaIdFinal} AND z."sucursalId" = ${datos.sucursalId}
          FOR UPDATE`;

        const mesaLocked = mesasLocked[0];
        if (!mesaLocked || !mesaLocked.activa) {
          throw new Error("MESA_NO_DISPONIBLE");
        }

        if (datos.qrCode && mesaLocked.qrCode !== datos.qrCode) {
          throw new Error("QR_MESA_INVALIDO");
        }

        if (mesaLocked.estado === EstadoMesa.LIMPIEZA) {
          throw new Error("MESA_EN_LIMPIEZA");
        }
      }

      if (atencionIdFinal) {
        // Bloquear fila de Atención para evitar modificaciones incompatibles simultáneas
        const atencionesLocked = await tx.$queryRaw<
          Array<{ id: string; mesaId: string; sucursalId: string; estado: string }>
        >`SELECT "id", "mesaId", "sucursalId", "estado"::text AS "estado"
          FROM "Atencion"
          WHERE "id" = ${atencionIdFinal}
          FOR UPDATE`;

        const atencionLocked = atencionesLocked[0];
        if (!atencionLocked || atencionLocked.sucursalId !== datos.sucursalId) {
          throw new Error("ATENCION_NO_DISPONIBLE");
        }

        if (mesaIdFinal && atencionLocked.mesaId !== mesaIdFinal) {
          throw new Error("ATENCION_MESA_INCORRECTA");
        }

        if (atencionLocked.estado !== EstadoAtencion.ABIERTA) {
          throw new Error("ATENCION_NO_DISPONIBLE");
        }

        mesaIdFinal = atencionLocked.mesaId;
      } else if (datos.origen === OrigenPedido.CLIENTE_QR && mesaIdFinal) {
        // Buscar si ya existe una atención activa en esta mesa (con Mesa ya bloqueada FOR UPDATE)
        const atencionActiva = await tx.atencion.findFirst({
          where: {
            mesaId: mesaIdFinal,
            sucursalId: datos.sucursalId,
            estado: {
              in: [
                EstadoAtencion.ABIERTA,
                EstadoAtencion.SOLICITO_CUENTA,
                EstadoAtencion.PAGADA,
              ],
            },
          },
          orderBy: {
            fechaApertura: "desc",
          },
          select: {
            id: true,
            estado: true,
          },
        });

        if (atencionActiva) {
          if (atencionActiva.estado !== EstadoAtencion.ABIERTA) {
            throw new Error("ATENCION_CUENTA_SOLICITADA");
          }

          await tx.$queryRaw`SELECT "id" FROM "Atencion" WHERE "id" = ${atencionActiva.id} FOR UPDATE`;
          atencionIdFinal = atencionActiva.id;
        } else {
          const nuevaAtencion = await tx.atencion.create({
            data: {
              sucursalId: datos.sucursalId,
              mesaId: mesaIdFinal,
              codigo: generarCodigoAtencionAuto(),
              estado: EstadoAtencion.ABIERTA,
              cantidadPersonas: 1,
              codigoAccesoMesa: generarPinMesa(),
              tokenAccesoMesa: generarTokenMesa(),
              observacion: "Atención abierta automáticamente desde Carta QR",
              subtotal: 0,
              descuento: 0,
              total: 0,
            },
            select: {
              id: true,
            },
          });
          atencionIdFinal = nuevaAtencion.id;
        }
      } else {
        throw new Error("ATENCION_NO_DISPONIBLE");
      }

      // Validar disponibilidad y descontar stock de forma atómica (agrupado por producto y línea)
      for (const detalle of datos.detalles) {
        const producto = await tx.producto.findFirst({
          where: {
            id: detalle.productoId,
            sucursalId: datos.sucursalId,
            activo: true,
            disponible: true,
          },
          select: {
            id: true,
            nombre: true,
            controlaStock: true,
            stockActual: true,
          },
        });

        if (!producto) {
          throw new Error(`PRODUCTO_NO_DISPONIBLE|${detalle.productoId}`);
        }

        if (!producto.controlaStock) {
          continue;
        }

        const actualizado = await tx.producto.updateMany({
          where: {
            id: producto.id,
            sucursalId: datos.sucursalId,
            activo: true,
            disponible: true,
            controlaStock: true,
            stockActual: {
              gte: detalle.cantidad,
            },
          },
          data: {
            stockActual: {
              decrement: detalle.cantidad,
            },
          },
        });

        if (actualizado.count !== 1) {
          const estadoActual = await tx.producto.findUnique({
            where: { id: producto.id },
            select: { nombre: true, stockActual: true },
          });

          throw new Error(
            `STOCK_INSUFICIENTE|${estadoActual?.nombre ?? producto.nombre}|${
              detalle.cantidad
            }|${Number(estadoActual?.stockActual ?? 0)}`
          );
        }

        const stockDespues = await tx.producto.findUnique({
          where: { id: producto.id },
          select: { stockActual: true },
        });

        if (stockDespues && Number(stockDespues.stockActual) <= 0) {
          await tx.producto.update({
            where: { id: producto.id },
            data: { disponible: false },
          });
        }
      }

      const ahora = new Date();
      const pedido = await tx.pedido.create({
        data: {
          sucursalId: datos.sucursalId,
          atencionId: atencionIdFinal,
          registradoPorId: datos.registradoPorId,
          numero: datos.numero,
          origen: datos.origen,
          estado: EstadoPedido.RECIBIDO,
          fechaRecibido: ahora,
          observacion: datos.observacion,
          subtotal: datos.subtotal,
          detalles: {
            create: datos.detalles.map((detalle) => ({
              productoId: detalle.productoId,
              cantidad: detalle.cantidad,
              precioUnitario: detalle.precioUnitario,
              subtotal: detalle.subtotal,
              estado: EstadoDetallePedido.NUEVO,
              observacion: detalle.observacion,
            })),
          },
        },
        include: {
          atencion: {
            select: {
              id: true,
              codigo: true,
              mesa: {
                select: {
                  id: true,
                  numero: true,
                  nombre: true,
                },
              },
            },
          },
          detalles: {
            include: {
              producto: {
                select: {
                  id: true,
                  codigo: true,
                  nombre: true,
                  imagenUrl: true,
                  tiempoPreparacion: true,
                },
              },
            },
          },
        },
      });

      const atencionPrevia = await tx.atencion.findUnique({
        where: { id: atencionIdFinal },
        select: { subtotal: true, descuento: true },
      });

      const nuevoSubtotal =
        Math.round((Number(atencionPrevia?.subtotal ?? 0) + datos.subtotal) * 100) / 100;
      const descuentoActual = Number(atencionPrevia?.descuento ?? 0);
      const nuevoTotal = Math.max(
        0,
        Math.round((nuevoSubtotal - descuentoActual) * 100) / 100
      );

      await tx.atencion.update({
        where: { id: atencionIdFinal },
        data: {
          subtotal: nuevoSubtotal,
          total: nuevoTotal,
        },
      });

      await tx.mesa.update({
        where: { id: mesaIdFinal },
        data: {
          estado: EstadoMesa.PEDIDO_PENDIENTE,
        },
      });

      return pedido;
    });
  }

  listarBandeja(sucursalId?: string) {
    return prisma.pedido.findMany({
      where: sucursalId ? { sucursalId } : undefined,
      include: {
        atencion: {
          select: {
            id: true,
            codigo: true,
            estado: true,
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
          },
        },
        registradoPor: {
          select: {
            id: true,
            nombres: true,
            apellidos: true,
          },
        },
        entregadoPor: {
          select: {
            id: true,
            nombres: true,
            apellidos: true,
          },
        },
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
                tiempoPreparacion: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },
      },
      orderBy: {
        fechaPedido: "desc",
      },
      take: 200,
    });
  }

  listarPorAtencion(atencionId: string) {
    return prisma.pedido.findMany({
      where: {
        atencionId,
      },
      include: {
        atencion: {
          select: {
            id: true,
            codigo: true,
            mesa: {
              select: {
                id: true,
                numero: true,
                nombre: true,
              },
            },
          },
        },
        detalles: {
          include: {
            producto: {
              select: {
                id: true,
                codigo: true,
                nombre: true,
                precioVenta: true,
                imagenUrl: true,
                tiempoPreparacion: true,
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
    });
  }

  listarParaCocina(sucursalId?: string) {
    return prisma.pedido.findMany({
      where: {
        ...(sucursalId ? { sucursalId } : {}),
        estado: {
          in: ESTADOS_COCINA,
        },
      },
      include: {
        atencion: {
          select: {
            id: true,
            codigo: true,
            mesa: {
              select: {
                id: true,
                numero: true,
                nombre: true,
              },
            },
          },
        },
        registradoPor: {
          select: {
            id: true,
            nombres: true,
            apellidos: true,
          },
        },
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
                tiempoPreparacion: true,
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
    });
  }

  listarParaEntrega(sucursalId?: string) {
    return prisma.pedido.findMany({
      where: {
        ...(sucursalId ? { sucursalId } : {}),
        estado: {
          in: [EstadoPedido.LISTO, EstadoPedido.EN_ENTREGA],
        },
      },
      include: {
        atencion: {
          select: {
            id: true,
            codigo: true,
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
          },
        },
        registradoPor: {
          select: {
            id: true,
            nombres: true,
            apellidos: true,
          },
        },
        entregadoPor: {
          select: {
            id: true,
            nombres: true,
            apellidos: true,
          },
        },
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
                tiempoPreparacion: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },
      },
      orderBy: [{ estado: "asc" }, { fechaListo: "asc" }],
    });
  }

  async actualizarEstado(
    pedidoId: string,
    nuevoEstado: EstadoPedido,
    usuarioId?: string,
    sucursalId?: string
  ) {
    return prisma.$transaction(async (tx) => {
      // Bloquear fila de Pedido para evitar transiciones concurrentes o doble devolución de stock
      const pedidosLocked = await tx.$queryRaw<
        Array<{ id: string; sucursalId: string }>
      >`SELECT "id", "sucursalId" FROM "Pedido" WHERE "id" = ${pedidoId} FOR UPDATE`;

      if (!pedidosLocked[0]) {
        throw new Error("PEDIDO_NO_EXISTE");
      }

      if (sucursalId && pedidosLocked[0].sucursalId !== sucursalId) {
        throw new Error("PEDIDO_NO_EXISTE");
      }

      const pedido = await tx.pedido.findUnique({
        where: { id: pedidoId },
        select: {
          id: true,
          estado: true,
          subtotal: true,
          atencionId: true,
          detalles: {
            where: {
              estado: {
                not: EstadoDetallePedido.ANULADO,
              },
            },
            select: {
              cantidad: true,
              productoId: true,
              producto: {
                select: {
                  id: true,
                  nombre: true,
                  activo: true,
                  disponible: true,
                  controlaStock: true,
                  stockActual: true,
                },
              },
            },
          },
          atencion: {
            select: {
              estado: true,
              mesaId: true,
            },
          },
        },
      });

      if (!pedido) {
        throw new Error("PEDIDO_NO_EXISTE");
      }

      const transicionesValidas: Record<EstadoPedido, EstadoPedido[]> = {
        PENDIENTE_CONFIRMACION: [EstadoPedido.RECIBIDO, EstadoPedido.ANULADO],
        NUEVO: [EstadoPedido.RECIBIDO, EstadoPedido.ANULADO],
        RECIBIDO: [EstadoPedido.PREPARANDO, EstadoPedido.ANULADO],
        PREPARANDO: [EstadoPedido.LISTO, EstadoPedido.ANULADO],
        LISTO: [
          EstadoPedido.EN_ENTREGA,
          EstadoPedido.ENTREGADO,
          EstadoPedido.ANULADO,
        ],
        EN_ENTREGA: [EstadoPedido.ENTREGADO, EstadoPedido.ANULADO],
        ENTREGADO: [],
        ANULADO: [],
      };

      const estadosPermitidos = transicionesValidas[pedido.estado];

      if (!estadosPermitidos.includes(nuevoEstado)) {
        throw new Error("TRANSICION_ESTADO_INVALIDA");
      }

      if (
        nuevoEstado === EstadoPedido.RECIBIDO &&
        (pedido.estado === EstadoPedido.PENDIENTE_CONFIRMACION ||
          pedido.estado === EstadoPedido.NUEVO)
      ) {
        for (const detalle of pedido.detalles) {
          const producto = detalle.producto;

          if (!producto.activo || !producto.disponible) {
            throw new Error(`PRODUCTO_NO_DISPONIBLE|${producto.nombre}`);
          }

          if (!producto.controlaStock) {
            continue;
          }

          const cantidad = Number(detalle.cantidad);

          const actualizado = await tx.producto.updateMany({
            where: {
              id: producto.id,
              activo: true,
              disponible: true,
              controlaStock: true,
              stockActual: {
                gte: cantidad,
              },
            },
            data: {
              stockActual: {
                decrement: cantidad,
              },
            },
          });

          if (actualizado.count !== 1) {
            const estadoActual = await tx.producto.findUnique({
              where: { id: producto.id },
              select: { nombre: true, stockActual: true },
            });

            throw new Error(
              `STOCK_INSUFICIENTE|${estadoActual?.nombre ?? producto.nombre}|${cantidad}|${Number(
                estadoActual?.stockActual ?? 0
              )}`
            );
          }

          const stockDespues = await tx.producto.findUnique({
            where: { id: producto.id },
            select: { stockActual: true },
          });

          if (stockDespues && Number(stockDespues.stockActual) <= 0) {
            await tx.producto.update({
              where: { id: producto.id },
              data: { disponible: false },
            });
          }
        }
      }

      const estadosConStockDescontado: EstadoPedido[] = [
        EstadoPedido.RECIBIDO,
        EstadoPedido.PREPARANDO,
        EstadoPedido.LISTO,
        EstadoPedido.EN_ENTREGA,
      ];

      if (
        nuevoEstado === EstadoPedido.ANULADO &&
        estadosConStockDescontado.includes(pedido.estado)
      ) {
        for (const detalle of pedido.detalles) {
          const producto = detalle.producto;
          if (!producto.controlaStock) continue;

          const cantidad = Number(detalle.cantidad);
          const stockAntes = Number(producto.stockActual);

          await tx.producto.update({
            where: { id: producto.id },
            data: {
              stockActual: { increment: cantidad },
              disponible:
                producto.activo && !producto.disponible && stockAntes <= 0
                  ? true
                  : producto.disponible,
            },
          });
        }
      }

      if (nuevoEstado === EstadoPedido.ANULADO) {
        // Bloquear Atención al recalcular subtotal/total
        await tx.$queryRaw`SELECT "id" FROM "Atencion" WHERE "id" = ${pedido.atencionId} FOR UPDATE`;
        const montoAnulado = Number(pedido.subtotal ?? 0);
        if (montoAnulado > 0 && estadosConStockDescontado.includes(pedido.estado)) {
          const atencionActual = await tx.atencion.findUnique({
            where: { id: pedido.atencionId },
            select: { subtotal: true, descuento: true },
          });

          if (atencionActual) {
            const nuevoSubtotal = Math.max(
              0,
              Math.round((Number(atencionActual.subtotal) - montoAnulado) * 100) / 100
            );
            const descuentoActual = Number(atencionActual.descuento ?? 0);
            const nuevoTotal = Math.max(
              0,
              Math.round((nuevoSubtotal - descuentoActual) * 100) / 100
            );

            await tx.atencion.update({
              where: { id: pedido.atencionId },
              data: {
                subtotal: nuevoSubtotal,
                total: nuevoTotal,
              },
            });
          }
        }
      }

      const ahora = new Date();
      const datosPedido: {
        estado: EstadoPedido;
        fechaRecibido?: Date;
        fechaPreparacion?: Date;
        fechaListo?: Date;
        fechaEntrega?: Date;
        recibidoPorId?: string;
        entregadoPorId?: string;
      } = {
        estado: nuevoEstado,
      };

      if (nuevoEstado === EstadoPedido.RECIBIDO) {
        datosPedido.fechaRecibido = ahora;
        if (usuarioId) datosPedido.recibidoPorId = usuarioId;
      }

      if (nuevoEstado === EstadoPedido.PREPARANDO) {
        datosPedido.fechaPreparacion = ahora;
      }

      if (nuevoEstado === EstadoPedido.LISTO) {
        datosPedido.fechaListo = ahora;
      }

      if (nuevoEstado === EstadoPedido.EN_ENTREGA && usuarioId) {
        datosPedido.entregadoPorId = usuarioId;
      }

      if (nuevoEstado === EstadoPedido.ENTREGADO) {
        datosPedido.fechaEntrega = ahora;
        if (usuarioId) datosPedido.entregadoPorId = usuarioId;
      }

      await tx.pedido.update({
        where: { id: pedidoId },
        data: datosPedido,
      });

      if (nuevoEstado === EstadoPedido.PREPARANDO) {
        await tx.detallePedido.updateMany({
          where: {
            pedidoId,
            estado: { not: EstadoDetallePedido.ANULADO },
          },
          data: {
            estado: EstadoDetallePedido.PREPARANDO,
            fechaPreparacion: ahora,
          },
        });
      }

      if (nuevoEstado === EstadoPedido.LISTO) {
        await tx.detallePedido.updateMany({
          where: {
            pedidoId,
            estado: { not: EstadoDetallePedido.ANULADO },
          },
          data: {
            estado: EstadoDetallePedido.LISTO,
            fechaListo: ahora,
          },
        });
      }

      if (nuevoEstado === EstadoPedido.ENTREGADO) {
        await tx.detallePedido.updateMany({
          where: {
            pedidoId,
            estado: { not: EstadoDetallePedido.ANULADO },
          },
          data: {
            estado: EstadoDetallePedido.ENTREGADO,
            fechaEntrega: ahora,
          },
        });
      }

      if (nuevoEstado === EstadoPedido.ANULADO) {
        await tx.detallePedido.updateMany({
          where: { pedidoId },
          data: { estado: EstadoDetallePedido.ANULADO },
        });
      }

      // Actualizar estado de la mesa solamente si la atención sigue ABIERTA
      if (pedido.atencion.estado === EstadoAtencion.ABIERTA) {
        if (nuevoEstado === EstadoPedido.LISTO) {
          await tx.mesa.update({
            where: { id: pedido.atencion.mesaId },
            data: { estado: EstadoMesa.PEDIDO_PENDIENTE },
          });
        } else if (
          nuevoEstado === EstadoPedido.ENTREGADO ||
          nuevoEstado === EstadoPedido.ANULADO
        ) {
          const pedidosEnCurso = await tx.pedido.count({
            where: {
              atencionId: pedido.atencionId,
              estado: {
                in: [
                  EstadoPedido.PENDIENTE_CONFIRMACION,
                  EstadoPedido.NUEVO,
                  EstadoPedido.RECIBIDO,
                  EstadoPedido.PREPARANDO,
                  EstadoPedido.LISTO,
                  EstadoPedido.EN_ENTREGA,
                ],
              },
            },
          });

          if (pedidosEnCurso === 0) {
            await tx.mesa.update({
              where: { id: pedido.atencion.mesaId },
              data: { estado: EstadoMesa.CONSUMIENDO },
            });
          }
        }
      }

      const pedidoActualizado = await tx.pedido.findUnique({
        where: { id: pedidoId },
        include: {
          atencion: {
            select: {
              id: true,
              codigo: true,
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
            },
          },
          registradoPor: {
            select: {
              id: true,
              nombres: true,
              apellidos: true,
            },
          },
          entregadoPor: {
            select: {
              id: true,
              nombres: true,
              apellidos: true,
            },
          },
          detalles: {
            include: {
              producto: {
                select: {
                  id: true,
                  codigo: true,
                  nombre: true,
                  imagenUrl: true,
                  tiempoPreparacion: true,
                },
              },
            },
            orderBy: {
              createdAt: "asc",
            },
          },
        },
      });

      if (!pedidoActualizado) {
        throw new Error("PEDIDO_NO_EXISTE");
      }

      return pedidoActualizado;
    });
  }
}

export const pedidoRepository = new PedidoRepository();
