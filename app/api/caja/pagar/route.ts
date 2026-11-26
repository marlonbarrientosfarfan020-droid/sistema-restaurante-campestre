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

  console.error("Error registrando pago:", error);

  const detalle =
    error instanceof Error ? error.message : "Error desconocido";

  return NextResponse.json(
    fail(
      process.env.NODE_ENV === "development"
        ? `Error registrando pago: ${detalle}`
        : "Ocurrió un error registrando el pago."
    ),
    { status: 500 }
  );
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

    const headerKey = request.headers.get("x-idempotency-key")?.trim();
    const bodyKey =
      typeof body.idempotencyKey === "string"
        ? body.idempotencyKey.trim()
        : undefined;

    const resultado = await cajaService.registrarPago({
      atencionId: typeof body.atencionId === "string" ? body.atencionId : "",
      sucursalId: sesion.sucursalId,
      usuarioId: sesion.sub,
      idempotencyKey: headerKey || bodyKey,
      metodo: typeof body.metodo === "string" ? body.metodo : "",
      monto:
        body.monto === undefined || body.monto === null || body.monto === ""
          ? undefined
          : Number(body.monto),
      montoRecibido:
        body.montoRecibido === undefined ||
        body.montoRecibido === null ||
        body.montoRecibido === ""
          ? undefined
          : Number(body.montoRecibido),
      referencia:
        typeof body.referencia === "string" ? body.referencia : undefined,
      observacion:
        typeof body.observacion === "string" ? body.observacion : undefined,
    });

    return NextResponse.json(
      ok(
        resultado,
        resultado.pagoCompleto
          ? "Pago registrado correctamente. La cuenta quedó pagada."
          : "Pago parcial registrado correctamente."
      ),
      { status: 201 }
    );
  } catch (error) {
    return manejarError(error);
  }
}
