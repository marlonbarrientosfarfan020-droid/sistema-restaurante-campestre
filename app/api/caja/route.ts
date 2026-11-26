import { NextRequest, NextResponse } from "next/server";

import { AppError } from "@/lib/errors";
import { fail, ok } from "@/lib/response";
import { cajaService } from "@/services/caja.service";
import { exigirSesion } from "@/lib/auth-guard";

export const runtime = "nodejs";

function manejarError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(fail(error.message), {
      status: error.status,
    });
  }

  console.error("Error en caja:", error);

  const detalle =
    error instanceof Error ? error.message : "Error desconocido";

  return NextResponse.json(
    fail(
      process.env.NODE_ENV === "development"
        ? `Error procesando caja: ${detalle}`
        : "Ocurrió un error interno en caja."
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

    const { searchParams } = new URL(request.url);
    const atencionId = searchParams.get("atencionId");

    if (atencionId) {
      const cuenta = await cajaService.obtenerCuenta(
        atencionId,
        sesion.sucursalId
      );

      return NextResponse.json(ok(cuenta, "Cuenta obtenida correctamente."));
    }

    const cuentas = await cajaService.listarCuentasPendientes(
      sesion.sucursalId
    );

    return NextResponse.json(
      ok(cuentas, "Cuentas pendientes obtenidas correctamente.")
    );
  } catch (error) {
    return manejarError(error);
  }
}

export async function PATCH(request: NextRequest) {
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

    const actualizada = await cajaService.aplicarDescuento({
      atencionId: typeof body.atencionId === "string" ? body.atencionId : "",
      sucursalId: sesion.sucursalId,
      descuento: Number(body.descuento ?? 0),
      observacion:
        typeof body.observacion === "string" ? body.observacion : undefined,
    });

    return NextResponse.json(
      ok(actualizada, "Descuento aplicado correctamente a la cuenta.")
    );
  } catch (error) {
    return manejarError(error);
  }
}
