/**
 * Utilidades centralizadas para formateo de moneda, fechas y horas
 * optimizadas para la localización de Perú (es-PE / America/Lima).
 */

export function formatearMoneda(
  valor: number | string | null | undefined
): string {
  const numero = Number(valor ?? 0);
  if (Number.isNaN(numero)) {
    return "S/ 0.00";
  }

  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numero);
}

export function formatearHora(
  fecha: Date | string | null | undefined
): string {
  if (!fecha) {
    return "--:--";
  }

  try {
    const d = typeof fecha === "string" ? new Date(fecha) : fecha;
    return new Intl.DateTimeFormat("es-PE", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "America/Lima",
    }).format(d);
  } catch {
    return "--:--";
  }
}

export function formatearFecha(
  fecha: Date | string | null | undefined
): string {
  if (!fecha) {
    return "--/--/----";
  }

  try {
    const d = typeof fecha === "string" ? new Date(fecha) : fecha;
    return new Intl.DateTimeFormat("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "America/Lima",
    }).format(d);
  } catch {
    return "--/--/----";
  }
}

export function formatearFechaHora(
  fecha: Date | string | null | undefined
): string {
  if (!fecha) {
    return "--/--/---- --:--";
  }

  try {
    const d = typeof fecha === "string" ? new Date(fecha) : fecha;
    return `${formatearFecha(d)} ${formatearHora(d)}`;
  } catch {
    return "--/--/---- --:--";
  }
}
