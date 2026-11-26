import { NextRequest, NextResponse } from "next/server";

import { AppError } from "@/lib/errors";
import { fail, ok } from "@/lib/response";
import { comprobanteService } from "@/services/comprobante.service";
import { exigirSesion } from "@/lib/auth-guard";

export const runtime = "nodejs";

function manejarError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(fail(error.message), {
      status: error.status,
    });
  }

  console.error("Error en comprobantes:", error);

  const detalle =
    error instanceof Error ? error.message : "Error desconocido";

  return NextResponse.json(
    fail(
      process.env.NODE_ENV === "development"
        ? `Error procesando comprobantes: ${detalle}`
        : "Ocurrió un error interno procesando el comprobante."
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
    const id = searchParams.get("id");
    const tipo = searchParams.get("tipo") || undefined;

    if (id) {
      const nota = await comprobanteService.obtenerNotaVenta(
        id,
        sesion.sucursalId
      );

      return NextResponse.json(
        ok(nota, "Comprobante obtenido correctamente.")
      );
    }

    const comprobantes = await comprobanteService.listarNotasVenta(
      sesion.sucursalId,
      tipo
    );

    return NextResponse.json(
      ok(comprobantes, "Comprobantes obtenidos correctamente.")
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

    const nota = await comprobanteService.crearNotaVenta({
      atencionId: typeof body.atencionId === "string" ? body.atencionId : "",
      sucursalId: sesion.sucursalId,
      emitidoPorId: sesion.sub,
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
    });

    return NextResponse.json(
      ok(nota, `Nota de Venta ${nota.numero} generada correctamente.`),
      { status: 201 }
    );
  } catch (error) {
    return manejarError(error);
  }
}
