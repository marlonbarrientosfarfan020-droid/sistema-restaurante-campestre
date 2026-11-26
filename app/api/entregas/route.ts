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

  console.error("Error en entregas:", error);

  const detalle =
    error instanceof Error ? error.message : "Error desconocido";

  return NextResponse.json(
    fail(
      process.env.NODE_ENV === "development"
        ? `Error procesando entregas: ${detalle}`
        : "Ocurrió un error interno procesando las entregas."
    ),
    {
      status: 500,
    }
  );
}

export async function GET(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [
      "MOZO",
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
      "COCINA",
    ]);

    const pedidos = await pedidoService.listarParaEntrega(sesion.sucursalId);

    return NextResponse.json(
      ok(pedidos, "Pedidos para entrega obtenidos correctamente.")
    );
  } catch (error) {
    return manejarError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [
      "MOZO",
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
    ]);

    const body = await request.json().catch(() => {
      throw new AppError("Solicitud inválida.", 400);
    });

    const pedido = await pedidoService.cambiarEstadoEntrega(
      typeof body.id === "string" ? body.id : "",
      typeof body.estado === "string" ? body.estado : "",
      sesion.sub,
      sesion.sucursalId
    );

    return NextResponse.json(
      ok(
        pedido,
        body.estado === "ENTREGADO"
          ? "Pedido entregado correctamente."
          : "Pedido recogido para su entrega."
      )
    );
  } catch (error) {
    return manejarError(error);
  }
}
