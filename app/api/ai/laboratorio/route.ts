import { NextRequest, NextResponse } from "next/server";
import { obtenerPartesFechaLima } from "@/lib/ai-date";
import { exigirSesion } from "@/lib/auth-guard";
import { AppError } from "@/lib/errors";
import {
  ejecutarLaboratorioExperimental,
  obtenerFechaReferenciaExperimentalDefault,
} from "@/lib/ml/laboratorio-experimental";
import { fail, ok } from "@/lib/response";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await exigirSesion(request, ["SUPERADMIN", "ADMINISTRADOR", "GERENTE"]);

    const diasParam = request.nextUrl.searchParams.get("dias");
    let diasSimulados = 90;

    if (diasParam !== null && diasParam.trim() !== "") {
      const parsed = Number(diasParam);
      if (!Number.isInteger(parsed) || parsed < 60 || parsed > 120) {
        return NextResponse.json(
          fail(
            "El parámetro experimental 'dias' debe ser un entero entre 60 y 120."
          ),
          { status: 400 }
        );
      }
      diasSimulados = parsed;
    }

    const referenciaParam = request.nextUrl.searchParams.get("referencia");
    let referencia = obtenerFechaReferenciaExperimentalDefault();

    if (referenciaParam !== null && referenciaParam.trim() !== "") {
      const fechaLimpia = referenciaParam.trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaLimpia)) {
        return NextResponse.json(
          fail(
            "El parámetro experimental 'referencia' debe tener formato YYYY-MM-DD."
          ),
          { status: 400 }
        );
      }

      const fechaParsed = new Date(`${fechaLimpia}T17:00:00-05:00`);
      if (
        Number.isNaN(fechaParsed.getTime()) ||
        obtenerPartesFechaLima(fechaParsed).fechaKey !== fechaLimpia
      ) {
        return NextResponse.json(
          fail(
            "El parámetro experimental 'referencia' no corresponde a una fecha calendario válida."
          ),
          { status: 400 }
        );
      }
      referencia = fechaParsed;
    }

    const resultado = ejecutarLaboratorioExperimental({
      diasSimulados,
      referencia,
    });

    return NextResponse.json(
      ok(
        resultado,
        "Experimento de Machine Learning ejecutado sobre datos simulados aislados."
      )
    );
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(fail(error.message), {
        status: error.status,
      });
    }

    console.error("Error ejecutando laboratorio experimental ML:", error);

    return NextResponse.json(
      fail("No se pudo ejecutar el laboratorio experimental de ML."),
      { status: 500 }
    );
  }
}
