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

  console.error("Error en arqueo de caja:", error);
  const detalle = error instanceof Error ? error.message : "Error desconocido";

  return NextResponse.json(
    fail(
      process.env.NODE_ENV === "development"
        ? `Error en arqueo: ${detalle}`
        : "Ocurrió un error al obtener el arqueo de caja."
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
    const fecha = searchParams.get("fecha") || undefined;

    const arqueo = await cajaService.obtenerArqueoCaja(sesion.sucursalId, fecha);

    return NextResponse.json(ok(arqueo, "Arqueo de caja obtenido con éxito."));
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

    const body = await request.json().catch(() => ({}));

    const efectivoDeclarado =
      body.efectivoDeclarado !== undefined && body.efectivoDeclarado !== null && body.efectivoDeclarado !== ""
        ? Number(body.efectivoDeclarado)
        : undefined;

    const fecha = typeof body.fecha === "string" ? body.fecha : undefined;

    const usuarioNombre = `${sesion.nombres} ${sesion.apellidos}`.trim() || sesion.correo;

    const resultado = await cajaService.imprimirCierreCaja({
      usuarioNombre,
      sucursalId: sesion.sucursalId,
      efectivoDeclarado,
      fecha,
    });

    return NextResponse.json(
      ok(
        resultado,
        `Ticket de Cierre de Caja generado e impreso con éxito en la ticketera de recepción.`
      )
    );
  } catch (error) {
    return manejarError(error);
  }
}
