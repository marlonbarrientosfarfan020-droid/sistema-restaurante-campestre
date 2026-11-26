import {
  NextRequest,
  NextResponse,
} from "next/server";

import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  verificarPassword,
} from "@/lib/password";
import {
  crearTokenSesion,
  rutaInicialPorRol,
  SESSION_COOKIE,
} from "@/lib/session";

export const runtime = "nodejs";

const JSON_HEADERS = {
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
};

function jsonError(message: string, status: number) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    {
      status,
      headers: JSON_HEADERS,
    }
  );
}

export async function POST(
  request: NextRequest
) {
  try {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return jsonError(
        "Solicitud inválida. Envía los datos en formato JSON.",
        400
      );
    }

    const rawIdentificador =
      typeof body?.identificador === "string"
        ? body.identificador
        : typeof body?.correo === "string"
          ? body.correo
          : typeof body?.email === "string"
            ? body.email
            : "";

    const identificador = rawIdentificador.trim().toLowerCase();

    const password =
      typeof body?.password === "string"
        ? body.password
        : "";

    if (!identificador || !password) {
      return jsonError("Ingresa tu correo o usuario y contraseña.", 400);
    }

    const usuario =
      await prisma.usuario.findFirst({
        where: {
          correo: {
            equals: identificador,
            mode: "insensitive",
          },
        },
        select: {
          id: true,
          sucursalId: true,
          nombres: true,
          apellidos: true,
          correo: true,
          password: true,
          rol: true,
          activo: true,
          sucursal: {
            select: {
              nombre: true,
              empresa: {
                select: {
                  nombre: true,
                },
              },
            },
          },
        },
      });

    if (!usuario || !usuario.activo) {
      return jsonError(
        "Credenciales incorrectas o usuario inactivo.",
        401
      );
    }

    const verificacion = verificarPassword(
      password,
      usuario.password
    );

    if (!verificacion.valido) {
      return jsonError("Credenciales incorrectas.", 401);
    }

    // Migra automáticamente contraseñas antiguas en texto plano sin exponerlas.
    if (verificacion.legado) {
      await prisma.usuario.update({
        where: {
          id: usuario.id,
        },
        data: {
          password:
            hashPassword(password),
        },
      });
    }

    const token = await crearTokenSesion({
      sub: usuario.id,
      sucursalId: usuario.sucursalId,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      correo: usuario.correo,
      rol: usuario.rol,
    });

    const redirectTo =
      rutaInicialPorRol(usuario.rol);

    const proto =
      request.headers.get("x-forwarded-proto") ??
      request.nextUrl.protocol.replace(":", "");
    const isHttps = proto === "https";

    const response = NextResponse.json(
      {
        success: true,
        message: "Bienvenido a SmartFast.",
        data: {
          usuario: {
            id: usuario.id,
            nombres: usuario.nombres,
            apellidos: usuario.apellidos,
            correo: usuario.correo,
            rol: usuario.rol,
            sucursalId: usuario.sucursalId,
            sucursal:
              usuario.sucursal.nombre,
            empresa:
              usuario.sucursal.empresa.nombre,
          },
          redirectTo,
        },
      },
      {
        status: 200,
        headers: JSON_HEADERS,
      }
    );

    response.cookies.set({
      name: SESSION_COOKIE,
      value: token,
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (error) {
    console.error("Error login:", error instanceof Error ? error.message : "Error desconocido");

    return jsonError(
      "No se pudo completar la autenticación en el servidor. Verifica la conexión con la base de datos.",
      500
    );
  }
}

export async function GET() {
  return jsonError("Método no permitido. Utiliza POST /api/auth/login.", 405);
}
