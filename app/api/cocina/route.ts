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

  console.error("Error en cocina:", error);

  const detalle =
    error instanceof Error ? error.message : "Error desconocido";

  return NextResponse.json(
    fail(
      process.env.NODE_ENV === "development"
        ? `Error procesando cocina: ${detalle}`
        : "Ocurrió un error interno en cocina."
    ),
    {
      status: 500,
    }
  );
}

export async function GET(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [
      "COCINA",
      "BARRA",
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
      "MOZO",
    ]);

    const pedidos = await pedidoService.listarParaCocina(sesion.sucursalId);

    return NextResponse.json(
      ok(pedidos, "Pedidos de cocina obtenidos correctamente.")
    );
  } catch (error) {
    return manejarError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json().catch(() => {
      throw new AppError("Solicitud inválida.", 400);
    });

    const pedidoId = typeof body.id === "string" ? body.id.trim() : "";
    const estadoSolicitado =
      typeof body.estado === "string" ? body.estado.trim().toUpperCase() : "";

    // PREPARANDO y LISTO son exclusivos de Cocina/Barra/Dirección; RECIBIDO y ANULADO también admiten Mozo
    const rolesPermitidos =
      estadoSolicitado === "PREPARANDO" || estadoSolicitado === "LISTO"
        ? (["COCINA", "BARRA", "ADMINISTRADOR", "SUPERADMIN", "GERENTE"] as const)
        : ([
            "COCINA",
            "BARRA",
            "ADMINISTRADOR",
            "SUPERADMIN",
            "GERENTE",
            "MOZO",
          ] as const);

    const sesion = await exigirSesion(request, [...rolesPermitidos]);

    const pedido = await pedidoService.cambiarEstadoCocina(
      pedidoId,
      estadoSolicitado,
      sesion.sub,
      sesion.sucursalId
    );

    return NextResponse.json(
      ok(pedido, "Estado del pedido actualizado correctamente.")
    );
  } catch (error) {
    return manejarError(error);
  }
}
