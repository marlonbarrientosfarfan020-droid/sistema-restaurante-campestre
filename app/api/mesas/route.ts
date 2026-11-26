import { NextRequest, NextResponse } from "next/server";

import { AppError } from "@/lib/errors";
import { exigirSesion } from "@/lib/auth-guard";
import { fail, ok } from "@/lib/response";
import { mesaService } from "@/services/mesa.service";

export const runtime = "nodejs";

function manejarError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(fail(error.message), {
      status: error.status,
    });
  }

  console.error("Error en mesas:", error);

  const detalle =
    error instanceof Error ? error.message : "Error desconocido";

  return NextResponse.json(
    fail(
      process.env.NODE_ENV === "development"
        ? `Error procesando las mesas: ${detalle}`
        : "Ocurrió un error interno procesando las mesas."
    ),
    { status: 500 }
  );
}

export async function GET(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [
      "MOZO",
      "CAJERO",
      "COCINA",
      "BARRA",
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
    ]);

    const { searchParams } = new URL(request.url);
    const sucursalQuery = searchParams.get("sucursalId")?.trim() ?? "";

    const sucursalId =
      sesion.rol === "SUPERADMIN" && sucursalQuery
        ? sucursalQuery
        : sesion.sucursalId;

    const mesas = await mesaService.listar(sucursalId);

    return NextResponse.json(ok(mesas, "Mesas obtenidas correctamente."));
  } catch (error) {
    return manejarError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [
      "MOZO",
      "CAJERO",
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
    ]);

    const body = await request.json().catch(() => {
      throw new AppError("Solicitud inválida.", 400);
    });

    const atencion = await mesaService.abrirAtencion({
      mesaId: typeof body.mesaId === "string" ? body.mesaId.trim() : "",
      sucursalId: sesion.sucursalId,
      mozoId: sesion.sub,
      cantidadPersonas: Number(body.cantidadPersonas ?? 1),
      metodoPagoPrevisto: body.metodoPagoPrevisto,
      observacion:
        typeof body.observacion === "string"
          ? body.observacion.trim()
          : undefined,
    });

    return NextResponse.json(
      ok(atencion, "Mesa ocupada y atención abierta correctamente."),
      { status: 201 }
    );
  } catch (error) {
    return manejarError(error);
  }
}
