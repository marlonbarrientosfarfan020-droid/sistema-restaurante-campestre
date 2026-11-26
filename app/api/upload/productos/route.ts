import { NextRequest, NextResponse } from "next/server";
import { exigirSesion } from "@/lib/auth-guard";
import { AppError } from "@/lib/errors";
import { subirImagenProducto } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    await exigirSesion(request, [
      "ADMINISTRADOR",
      "SUPERADMIN",
      "GERENTE",
    ]);

    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        {
          ok: false,
          success: false,
          message:
            "Solicitud inválida. Debes enviar la imagen usando FormData.",
        },
        { status: 400 }
      );
    }

    const entrada =
      formData.get("archivo") ??
      formData.get("file") ??
      formData.get("imagen");

    if (!(entrada instanceof File)) {
      return NextResponse.json(
        {
          ok: false,
          success: false,
          message: "Debes seleccionar una imagen válida.",
        },
        { status: 400 }
      );
    }

    const resultado = await subirImagenProducto(entrada, {
      subcarpeta: "productos",
    });

    return NextResponse.json(
      {
        ok: true,
        success: true,
        message: "Imagen subida correctamente.",
        data: {
          url: resultado.url,
          pathname: resultado.pathname,
          provider: resultado.provider,
          mimeType: resultado.mimeType,
          size: resultado.size,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        {
          ok: false,
          success: false,
          message: error.message,
        },
        { status: error.status }
      );
    }

    console.error("Error subiendo imagen del producto:", error);

    return NextResponse.json(
      {
        ok: false,
        success: false,
        message: "No se pudo subir la imagen.",
      },
      { status: 500 }
    );
  }
}
