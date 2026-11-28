import { NextRequest, NextResponse } from "next/server";
import { exigirSesion } from "@/lib/auth-guard";
import { AppError } from "@/lib/errors";
import { fail, ok } from "@/lib/response";
import { demandaAiService } from "@/services/demanda-ai.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [
      "SUPERADMIN",
      "ADMINISTRADOR",
      "GERENTE",
    ]);

    const diasParam = request.nextUrl.searchParams.get("dias");
    let diasVentana = 180;

    if (diasParam !== null && diasParam.trim() !== "") {
      const parsed = Number(diasParam);
      if (!Number.isInteger(parsed) || parsed < 7 || parsed > 365) {
        return NextResponse.json(
          fail("El parámetro 'dias' debe ser un entero entre 7 y 365."),
          { status: 400 }
        );
      }
      diasVentana = parsed;
    }

    const resultado = await demandaAiService.analizarDemanda(
      sesion.sucursalId,
      { diasVentana }
    );

    return NextResponse.json(
      ok(resultado, "Diagnóstico SmartFast AI obtenido correctamente.")
    );
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(fail(error.message), {
        status: error.status,
      });
    }

    console.error("Error ejecutando SmartFast AI demanda:", error);

    return NextResponse.json(
      fail("No se pudo generar el análisis de demanda."),
      { status: 500 }
    );
  }
}
