import { NextRequest, NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { fail, ok } from "@/lib/response";
import { cajaService } from "@/services/caja.service";
import { exigirSesion } from "@/lib/auth-guard";

export const runtime = "nodejs";

function manejarError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(fail(error.message), { status: error.status });
  }

  console.error("Error en cobrar-y-emitir:", error);
  const detalle = error instanceof Error ? error.message : "Error desconocido";

  return NextResponse.json(
    fail(
      process.env.NODE_ENV === "development"
        ? `Error en cobrar-y-emitir: ${detalle}`
        : "Ocurrió un error al procesar el cobro y emisión."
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

    const resultado = await cajaService.cobrarYEmitir({
      atencionId: typeof body.atencionId === "string" ? body.atencionId : "",
      sucursalId: sesion.sucursalId,
      usuarioId: sesion.sub,
      idempotencyKey: headerKey || bodyKey,
      metodo: typeof body.metodo === "string" ? body.metodo : "",
      montoRecibido:
        body.montoRecibido !== undefined &&
          body.montoRecibido !== null &&
          body.montoRecibido !== ""
          ? Number(body.montoRecibido)
          : undefined,
      tipoComprobante:
        typeof body.tipoComprobante === "string"
          ? (body.tipoComprobante as "BOLETA" | "FACTURA" | "NOTA_VENTA")
          : "BOLETA",
      clienteDocumento:
        typeof body.clienteDocumento === "string"
          ? body.clienteDocumento
          : undefined,
      clienteNombre:
        typeof body.clienteNombre === "string" ? body.clienteNombre : undefined,
      clienteDireccion:
        typeof body.clienteDireccion === "string"
          ? body.clienteDireccion
          : undefined,
      referencia:
        typeof body.referencia === "string" ? body.referencia : undefined,
      observacion:
        typeof body.observacion === "string" ? body.observacion : undefined,
    });

    return NextResponse.json(
      ok(
        resultado,
        `Cobro registrado con éxito. Comprobante ${resultado.comprobante.numero} emitido y mesa liberada.`
      )
    );
  } catch (error) {
    return manejarError(error);
  }
}
