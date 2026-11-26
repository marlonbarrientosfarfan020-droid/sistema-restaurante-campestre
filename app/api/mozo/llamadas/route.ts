import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, ok } from "@/lib/response";
import { exigirSesion } from "@/lib/auth-guard";
import { AppError } from "@/lib/errors";

export const runtime = "nodejs";

type LlamadaMesa = {
  id: string;
  mesaId: string;
  mesaNombre: string;
  mesaNumero: number;
  zonaNombre: string;
  sucursalId: string;
  tipo: string;
  creadaEn: string;
  atendida: boolean;
};

const globalLlamadas = globalThis as unknown as {
  __smartfastLlamadasMozo?: LlamadaMesa[];
};

const llamadasStore = globalLlamadas.__smartfastLlamadasMozo ?? [];
if (!globalLlamadas.__smartfastLlamadasMozo) {
  globalLlamadas.__smartfastLlamadasMozo = llamadasStore;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const mesaId = typeof body.mesaId === "string" ? body.mesaId.trim() : "";
    const qrCode = typeof body.qrCode === "string" ? body.qrCode.trim() : "";
    const tipo = typeof body.tipo === "string" && body.tipo.trim() ? body.tipo.trim().toUpperCase() : "ATENCION";

    if (!mesaId) {
      return NextResponse.json(fail("El identificador de la mesa es obligatorio."), { status: 400 });
    }

    const mesa = await prisma.mesa.findFirst({
      where: {
        id: mesaId,
        activa: true,
        ...(qrCode ? { qrCode } : {}),
      },
      select: {
        id: true,
        numero: true,
        nombre: true,
        zona: {
          select: {
            nombre: true,
            sucursalId: true,
          },
        },
      },
    });

    if (!mesa) {
      return NextResponse.json(fail("La mesa indicada no existe o no se encuentra activa."), {
        status: 404,
      });
    }

    // Evitar spam de llamadas repetidas en menos de 30s para la misma mesa
    const hace30s = Date.now() - 30_000;
    const reciente = llamadasStore.find(
      (l) => l.mesaId === mesa.id && !l.atendida && new Date(l.creadaEn).getTime() >= hace30s
    );

    if (reciente) {
      return NextResponse.json(ok(reciente, "El mozo ya fue notificado recientemente."));
    }

    const nueva: LlamadaMesa = {
      id: crypto.randomUUID(),
      mesaId: mesa.id,
      mesaNombre: mesa.nombre,
      mesaNumero: mesa.numero,
      zonaNombre: mesa.zona.nombre,
      sucursalId: mesa.zona.sucursalId,
      tipo,
      creadaEn: new Date().toISOString(),
      atendida: false,
    };

    llamadasStore.unshift(nueva);
    if (llamadasStore.length > 100) {
      llamadasStore.length = 100;
    }

    return NextResponse.json(
      ok(nueva, "El mozo ha sido notificado y se acercará a tu mesa."),
      { status: 201 }
    );
  } catch (error) {
    console.error("Error registrando llamada al mozo:", error);
    return NextResponse.json(fail("No se pudo enviar el aviso al mozo."), { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const sesion = await exigirSesion(request, [
      "MOZO",
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
    ]);

    const pendientes = llamadasStore.filter(
      (l) => l.sucursalId === sesion.sucursalId && !l.atendida
    );

    return NextResponse.json(ok(pendientes, "Llamadas pendientes obtenidas."));
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(fail(error.message), { status: error.status });
    }
    return NextResponse.json(fail("No se pudieron consultar las llamadas."), { status: 500 });
  }
}
