import { NextRequest, NextResponse } from "next/server";
import { fail, ok } from "@/lib/response";
import { comprobanteService } from "@/services/comprobante.service";
import { exigirSesion } from "@/lib/auth-guard";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await exigirSesion(request, [
      "CAJERO",
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
      "MOZO",
    ]);

    const { searchParams } = new URL(request.url);
    const doc = searchParams.get("doc")?.trim() || "";

    if (!doc || doc.length < 8) {
      return NextResponse.json(fail("Documento inválido"), { status: 400 });
    }

    const cliente = await comprobanteService.buscarClientePorDocumento(doc);

    if (!cliente) {
      return NextResponse.json(fail("Cliente no encontrado en historial"), { status: 404 });
    }

    return NextResponse.json(ok(cliente, "Cliente encontrado con éxito."));
  } catch (error) {
    const detalle = error instanceof Error ? error.message : "Error al buscar cliente";
    return NextResponse.json(fail(detalle), { status: 500 });
  }
}
