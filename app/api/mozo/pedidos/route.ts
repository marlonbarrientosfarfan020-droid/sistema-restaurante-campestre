import { NextRequest, NextResponse } from "next/server";

import {
  EstadoAtencion,
  EstadoDetallePedido,
  EstadoPedido,
  OrigenPedido,
} from "@/app/generated/prisma/client";

import { AppError } from "@/lib/errors";
import { exigirSesion } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { fail, ok } from "@/lib/response";
import { pedidoService } from "@/services/pedido.service";

export const runtime = "nodejs";

const ROLES_MOZO = [
  "MOZO",
  "SUPERADMIN",
  "ADMINISTRADOR",
  "GERENTE",
] as const;

function manejarError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(fail(error.message), {
      status: error.status,
    });
  }

  console.error("Error en pedidos del mozo:", error);

  return NextResponse.json(
    fail(
      process.env.NODE_ENV === "development" && error instanceof Error
        ? error.message
        : "Ocurrió un error procesando los pedidos del mozo."
    ),
    { status: 500 }
  );
}

/**
 * GET /api/mozo/pedidos
 * Devuelve todos los pedidos QR activos de las mesas abiertas de la sucursal
 * (tanto pendientes de confirmar como en cocina o listos para entregar),
 * permitiendo al mozo supervisar en tiempo real el autoservicio QR.
 */
export async function GET(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [...ROLES_MOZO]);

    const pedidos = await prisma.pedido.findMany({
      where: {
        sucursalId: sesion.sucursalId,
        origen: OrigenPedido.CLIENTE_QR,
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
        atencion: {
          estado: {
            in: [EstadoAtencion.ABIERTA, EstadoAtencion.SOLICITO_CUENTA],
          },
        },
      },
      include: {
        atencion: {
          select: {
            id: true,
            codigo: true,
            metodoPagoPrevisto: true,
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
    });

    const data = pedidos.map((pedido) => ({
      id: pedido.id,
      numero: pedido.numero,
      estado: pedido.estado,
      origen: pedido.origen,
      observacion: pedido.observacion,
      subtotal: Number(pedido.subtotal),
      fechaPedido: pedido.fechaPedido.toISOString(),
      atencion: {
        id: pedido.atencion.id,
        codigo: pedido.atencion.codigo,
        metodoPagoPrevisto: pedido.atencion.metodoPagoPrevisto,
        mesa: pedido.atencion.mesa,
      },
      detalles: pedido.detalles.map((detalle) => ({
        id: detalle.id,
        cantidad: Number(detalle.cantidad),
        precioUnitario: Number(detalle.precioUnitario),
        subtotal: Number(detalle.subtotal),
        observacion: detalle.observacion,
        producto: detalle.producto,
      })),
    }));

    return NextResponse.json(
      ok(data, "Pedidos QR activos obtenidos correctamente.")
    );
  } catch (error) {
    return manejarError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [...ROLES_MOZO]);

    const body = await request.json().catch(() => {
      throw new AppError("El cuerpo de la solicitud debe ser JSON válido.", 400);
    });

    const atencionId =
      typeof body.atencionId === "string" ? body.atencionId.trim() : "";

    if (!atencionId) {
      return NextResponse.json(fail("La atención es obligatoria."), {
        status: 400,
      });
    }

    const headerKey = request.headers.get("x-idempotency-key")?.trim();
    const bodyKey =
      typeof body.idempotencyKey === "string"
        ? body.idempotencyKey.trim()
        : undefined;

    const pedido = await pedidoService.crear({
      atencionId,
      mesaId: typeof body.mesaId === "string" ? body.mesaId.trim() : undefined,
      idempotencyKey: headerKey || bodyKey,
      sucursalId: sesion.sucursalId,
      registradoPorId: sesion.sub,
      origen: "MOZO",
      observacion:
        typeof body.observacion === "string" ? body.observacion : undefined,
      detalles: Array.isArray(body.detalles)
        ? body.detalles.map(
            (detalle: {
              productoId?: string;
              cantidad?: number;
              observacion?: string;
            }) => ({
              productoId:
                typeof detalle.productoId === "string" ? detalle.productoId : "",
              cantidad: Number(detalle.cantidad ?? 0),
              observacion:
                typeof detalle.observacion === "string"
                  ? detalle.observacion
                  : undefined,
            })
          )
        : [],
    });

    return NextResponse.json(
      ok(pedido, "Pedido enviado correctamente a Cocina."),
      { status: 201 }
    );
  } catch (error) {
    return manejarError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [...ROLES_MOZO]);

    const body = await request.json().catch(() => {
      throw new AppError("Solicitud inválida.", 400);
    });

    const pedidoId = typeof body.id === "string" ? body.id.trim() : "";
    const accionEstado =
      typeof body.estado === "string" ? body.estado.trim().toUpperCase() : "";

    if (!pedidoId) {
      return NextResponse.json(fail("El pedido es obligatorio."), {
        status: 400,
      });
    }

    const pedido = await prisma.pedido.findFirst({
      where: {
        id: pedidoId,
        sucursalId: sesion.sucursalId,
      },
      select: {
        id: true,
        estado: true,
        origen: true,
      },
    });

    if (!pedido) {
      return NextResponse.json(fail("El pedido no fue encontrado."), {
        status: 404,
      });
    }

    // Permitir entrega directa cuando el pedido está LISTO o EN_ENTREGA
    if (
      accionEstado === "ENTREGADO" ||
      pedido.estado === EstadoPedido.LISTO ||
      pedido.estado === EstadoPedido.EN_ENTREGA
    ) {
      const entregado = await pedidoService.cambiarEstadoEntrega(
        pedidoId,
        "ENTREGADO",
        sesion.sub,
        sesion.sucursalId
      );
      return NextResponse.json(
        ok(entregado, "Pedido marcado como entregado en mesa.")
      );
    }

    if (pedido.origen !== OrigenPedido.CLIENTE_QR) {
      return NextResponse.json(
        fail("Este pedido no corresponde a un pedido QR."),
        { status: 409 }
      );
    }

    if (pedido.estado !== EstadoPedido.PENDIENTE_CONFIRMACION) {
      return NextResponse.json(
        fail("Este pedido ya fue confirmado y enviado a Cocina."),
        { status: 409 }
      );
    }

    const actualizado = await pedidoService.cambiarEstadoCocina(
      pedidoId,
      "RECIBIDO",
      sesion.sub,
      sesion.sucursalId
    );

    return NextResponse.json(
      ok(actualizado, "Pedido confirmado. Ya fue enviado a Cocina.")
    );
  } catch (error) {
    return manejarError(error);
  }
}
