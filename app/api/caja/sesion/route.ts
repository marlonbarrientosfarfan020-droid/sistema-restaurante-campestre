import { NextRequest, NextResponse } from "next/server";

import { AppError } from "@/lib/errors";
import { exigirSesion } from "@/lib/auth-guard";
import { fail, ok } from "@/lib/response";
import { cajaService } from "@/services/caja.service";

export const runtime = "nodejs";

function manejarError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(fail(error.message), { status: error.status });
  }

  console.error("Error en sesión de caja:", error);
  const detalle = error instanceof Error ? error.message : "Error desconocido";

  return NextResponse.json(
    fail(
      process.env.NODE_ENV === "development"
        ? `Error en sesión de caja: ${detalle}`
        : "Ocurrió un error gestionando el turno de caja."
    ),
    { status: 500 }
  );
}

export async function GET(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [
      "CAJERO",
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
    ]);

    const estado = await cajaService.obtenerEstadoSesion(sesion.sucursalId);

    return NextResponse.json(
      ok(estado, "Estado de caja obtenido correctamente.")
    );
  } catch (error) {
    return manejarError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [
      "CAJERO",
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
    ]);

    const body = await request.json().catch(() => {
      throw new AppError("Solicitud inválida.", 400);
    });

    const accion =
      typeof body.accion === "string"
        ? body.accion.trim().toUpperCase()
        : "ABRIR";

    if (accion === "ABRIR") {
      const abierta = await cajaService.abrirCaja({
        sucursalId: sesion.sucursalId,
        usuarioId: sesion.sub,
        montoInicial:
          body.montoInicial !== undefined &&
          body.montoInicial !== null &&
          body.montoInicial !== ""
            ? Number(body.montoInicial)
            : 0,
        observacion:
          typeof body.observacion === "string" ? body.observacion : undefined,
      });

      return NextResponse.json(
        ok(abierta, "Turno de caja abierto correctamente."),
        { status: 201 }
      );
    }

    if (accion === "CERRAR") {
      const cerrada = await cajaService.cerrarCaja({
        sucursalId: sesion.sucursalId,
        usuarioId: sesion.sub,
        efectivoDeclarado:
          body.efectivoDeclarado !== undefined &&
          body.efectivoDeclarado !== null &&
          body.efectivoDeclarado !== ""
            ? Number(body.efectivoDeclarado)
            : undefined,
        observacion:
          typeof body.observacion === "string" ? body.observacion : undefined,
      });

      return NextResponse.json(
        ok(cerrada, "Turno de caja cerrado correctamente.")
      );
    }

    return NextResponse.json(
      fail("La acción solicitada no es válida (usa ABRIR o CERRAR)."),
      { status: 400 }
    );
  } catch (error) {
    return manejarError(error);
  }
}
