import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { fail, ok } from "@/lib/response";
import { SESSION_COOKIE, verificarTokenSesion } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const sesion = token ? await verificarTokenSesion(token) : null;

    const sucursal = await prisma.sucursal.findFirst({
      where: sesion?.sucursalId
        ? { id: sesion.sucursalId }
        : { codigo: "PRINCIPAL" },
      select: {
        id: true,
        nombre: true,
        codigo: true,
        empresa: {
          select: {
            nombre: true,
          },
        },
      },
    });

    if (!sucursal) {
      return NextResponse.json(
        fail("No se encontró la sucursal activa."),
        { status: 404 }
      );
    }

    return NextResponse.json(
      ok(sucursal, "Sucursal principal obtenida correctamente.")
    );
  } catch (error) {
    console.error("Error obteniendo sucursal principal:", error);
    return NextResponse.json(
      fail("No se pudo obtener la sucursal principal."),
      { status: 500 }
    );
  }
}
