import { NextRequest, NextResponse } from "next/server";

import { AppError } from "@/lib/errors";
import { fail, ok } from "@/lib/response";
import { cajaService } from "@/services/caja.service";
import { exigirSesion } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
    ]);

    const metricas = await cajaService.obtenerMetricasDashboard(
      sesion.sucursalId
    );

    return NextResponse.json(
      ok(metricas, "Métricas del panel obtenidas correctamente.")
    );
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(fail(error.message), {
        status: error.status,
      });
    }

    console.error("Error obteniendo métricas del dashboard:", error);

    return NextResponse.json(
      fail("No se pudieron obtener las métricas del panel."),
      { status: 500 }
    );
  }
}
