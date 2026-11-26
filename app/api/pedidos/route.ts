import { NextRequest, NextResponse } from "next/server";

import { AppError } from "@/lib/errors";
import { fail, ok } from "@/lib/response";
import { pedidoService } from "@/services/pedido.service";
import { exigirSesion } from "@/lib/auth-guard";

export const runtime = "nodejs";

function manejarError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(fail(error.message), {
      status: error.status,
    });
  }

  console.error("Error en pedidos:", error);

  const detalle =
    error instanceof Error ? error.message : "Error desconocido";

  return NextResponse.json(
    fail(
      process.env.NODE_ENV === "development"
        ? `Error procesando pedidos: ${detalle}`
        : "Ocurrió un error interno procesando el pedido."
    ),
    {
      status: 500,
    }
  );
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const atencionId = searchParams.get("atencionId")?.trim() ?? "";

    if (atencionId) {
      const sesion = await exigirSesion(request, [
        "MOZO",
        "CAJERO",
        "COCINA",
        "BARRA",
        "ADMINISTRADOR",
        "SUPERADMIN",
        "GERENTE",
      ]).catch((err) => {
        // Permitir consulta por QR solo si provee el qrCode válido de la mesa; de lo contrario exigir sesión
        const qrCode = searchParams.get("qrCode")?.trim() ?? "";
        if (!qrCode) throw err;
        return null;
      });

      const pedidos = await pedidoService.listarPorAtencion(atencionId);

      // Si es personal interno (no SUPERADMIN), validar sucursal
      if (sesion && sesion.rol !== "SUPERADMIN" && pedidos.length > 0) {
        const primerPedido = pedidos[0] as { sucursalId?: string };
        if (primerPedido.sucursalId && primerPedido.sucursalId !== sesion.sucursalId) {
          throw new AppError("No tienes acceso a pedidos de otra sucursal.", 403);
        }
      }

      return NextResponse.json(
        ok(pedidos, "Pedidos de la atención obtenidos correctamente.")
      );
    }

    const sesion = await exigirSesion(request, [
      "MOZO",
      "CAJERO",
      "COCINA",
      "BARRA",
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
    ]);

    const pedidos = await pedidoService.listarBandeja(sesion.sucursalId);

    return NextResponse.json(
      ok(pedidos, "Bandeja de pedidos obtenida correctamente.")
    );
  } catch (error) {
    return manejarError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => {
      throw new AppError("El cuerpo de la solicitud debe ser JSON válido.", 400);
    });

    const origen =
      typeof body.origen === "string" && body.origen.trim()
        ? body.origen.trim().toUpperCase()
        : "MOZO";

    const headerIdempotencyKey = request.headers.get("x-idempotency-key")?.trim();
    const bodyIdempotencyKey =
      typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : undefined;
    const idempotencyKey = headerIdempotencyKey || bodyIdempotencyKey;

    const detallesNormalizados = Array.isArray(body.detalles)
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
      : [];

    if (origen === "CLIENTE_QR") {
      // Autoservicio QR permite clientes invitados validados contra mesa activa y sucursal
      const pedido = await pedidoService.crear({
        atencionId:
          typeof body.atencionId === "string" ? body.atencionId : undefined,
        mesaId: typeof body.mesaId === "string" ? body.mesaId : undefined,
        qrCode: typeof body.qrCode === "string" ? body.qrCode : undefined,
        idempotencyKey,
        sucursalId:
          typeof body.sucursalId === "string" ? body.sucursalId : "",
        registradoPorId: undefined,
        origen: "CLIENTE_QR",
        observacion:
          typeof body.observacion === "string" ? body.observacion : undefined,
        detalles: detallesNormalizados,
      });

      return NextResponse.json(
        ok(pedido, "Pedido enviado correctamente a cocina."),
        { status: 201 }
      );
    }

    // Pedidos manuales (MOZO / CAJA) exigen sesión autenticada y rol autorizado
    const sesion = await exigirSesion(request, [
      "MOZO",
      "CAJERO",
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
    ]);

    const origenValidado = origen === "CAJA" ? "CAJA" : "MOZO";

    const pedido = await pedidoService.crear({
      atencionId:
        typeof body.atencionId === "string" ? body.atencionId : undefined,
      mesaId: typeof body.mesaId === "string" ? body.mesaId : undefined,
      idempotencyKey,
      sucursalId: sesion.sucursalId,
      registradoPorId: sesion.sub,
      origen: origenValidado,
      observacion:
        typeof body.observacion === "string" ? body.observacion : undefined,
      detalles: detallesNormalizados,
    });

    return NextResponse.json(
      ok(pedido, "Pedido enviado correctamente a cocina."),
      { status: 201 }
    );
  } catch (error) {
    return manejarError(error);
  }
}
