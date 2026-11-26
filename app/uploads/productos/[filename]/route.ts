import { readFile } from "node:fs/promises";
import { NextRequest, NextResponse } from "next/server";
import {
  detectarFormatoImagenPorBytes,
  obtenerMimeTypePorNombre,
  resolverRutaArchivoProductoPorNombre,
} from "@/lib/storage";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{
    filename: string;
  }>;
};

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { filename } = await context.params;
    const rutaArchivo = resolverRutaArchivoProductoPorNombre(filename);

    if (!rutaArchivo) {
      return NextResponse.json(
        {
          ok: false,
          success: false,
          message: "Imagen no encontrada.",
        },
        { status: 404 }
      );
    }

    const buffer = await readFile(rutaArchivo);
    const formatoDetectado = detectarFormatoImagenPorBytes(buffer);
    const mimeType =
      formatoDetectado?.mimeType ?? obtenerMimeTypePorNombre(filename);

    if (!mimeType || !formatoDetectado) {
      return NextResponse.json(
        {
          ok: false,
          success: false,
          message: "Archivo de imagen no válido.",
        },
        { status: 404 }
      );
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return NextResponse.json(
        {
          ok: false,
          success: false,
          message: "Imagen no encontrada.",
        },
        { status: 404 }
      );
    }

    console.error("Error sirviendo imagen local de producto:", error);
    return NextResponse.json(
      {
        ok: false,
        success: false,
        message: "No se pudo cargar la imagen.",
      },
      { status: 500 }
    );
  }
}
