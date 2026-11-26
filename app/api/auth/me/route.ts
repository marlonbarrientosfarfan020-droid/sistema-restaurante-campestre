import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  SESSION_COOKIE,
  verificarTokenSesion,
} from "@/lib/session";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest
) {
  try {
    const token = request.cookies.get(
      SESSION_COOKIE
    )?.value;

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "No autenticado.",
        },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const sesion =
      await verificarTokenSesion(token);

    if (!sesion) {
      return NextResponse.json(
        {
          success: false,
          message: "Sesión inválida o vencida.",
        },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Sesión activa.",
        data: sesion,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Error verificando sesión:", error);

    return NextResponse.json(
      {
        success: false,
        message: "No se pudo verificar la sesión actual.",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
