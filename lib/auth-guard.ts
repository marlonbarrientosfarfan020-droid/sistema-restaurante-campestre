import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { AppError } from "@/lib/errors";
import {
  RolSesion,
  SESSION_COOKIE,
  SesionUsuario,
  verificarTokenSesion,
} from "@/lib/session";

/**
 * Verifica la sesión activa del usuario desde cookies o encabezado Authorization.
 * Si la sesión no es válida o no cumple con los roles requeridos, lanza AppError(401 o 403).
 */
export async function exigirSesion(
  request?: NextRequest,
  rolesPermitidos?: RolSesion[]
): Promise<SesionUsuario> {
  let token: string | undefined;

  if (request) {
    token = request.cookies.get(SESSION_COOKIE)?.value;

    if (!token) {
      const authHeader = request.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.substring(7).trim();
      }
    }
  }

  if (!token) {
    try {
      const cookieStore = await cookies();
      token = cookieStore.get(SESSION_COOKIE)?.value;
    } catch {
      // Si cookies() no está disponible en este contexto, continúa con token undefined
    }
  }

  if (!token) {
    throw new AppError("No autorizado. Sesión no encontrada o expirada.", 401);
  }

  const sesion = await verificarTokenSesion(token);

  if (!sesion) {
    throw new AppError("Sesión no válida o expirada. Inicia sesión nuevamente.", 401);
  }

  if (rolesPermitidos && rolesPermitidos.length > 0) {
    if (!rolesPermitidos.includes(sesion.rol)) {
      throw new AppError("Acceso denegado. Permisos insuficientes para esta operación.", 403);
    }
  }

  return sesion;
}
