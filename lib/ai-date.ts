export const ZONA_HORARIA_PERU = "America/Lima";

const MS_POR_HORA = 60 * 60 * 1000;
const MS_POR_DIA = 24 * MS_POR_HORA;
// Peru maintains UTC-5 year-round (no daylight saving transitions).
const DESFASE_LIMA_UTC_HORAS = 5;

const NOMBRES_DIA_CORTOS = [
  "",
  "Lun",
  "Mar",
  "Mié",
  "Jue",
  "Vie",
  "Sáb",
  "Dom",
] as const;

const NOMBRES_DIA_LARGOS = [
  "",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
] as const;

export type FranjaHorariaId =
  | "MADRUGADA"
  | "MANANA"
  | "ALMUERZO"
  | "TARDE"
  | "NOCHE";

export type PartesFechaLima = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  fechaKey: string;
  diaSemanaIso: number; // 1 = Lunes ... 7 = Domingo
  diaCorto: string;
  diaLargo: string;
  franjaId: FranjaHorariaId;
  franjaEtiqueta: string;
};

const limaFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA_HORARIA_PERU,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export function obtenerFranjaHorariaLima(horaLima: number): {
  id: FranjaHorariaId;
  etiqueta: string;
} {
  if (horaLima >= 0 && horaLima < 6) {
    return { id: "MADRUGADA", etiqueta: "Madrugada (00:00-05:59)" };
  }
  if (horaLima >= 6 && horaLima < 12) {
    return { id: "MANANA", etiqueta: "Mañana (06:00-11:59)" };
  }
  if (horaLima >= 12 && horaLima < 16) {
    return { id: "ALMUERZO", etiqueta: "Almuerzo (12:00-15:59)" };
  }
  if (horaLima >= 16 && horaLima < 19) {
    return { id: "TARDE", etiqueta: "Tarde (16:00-18:59)" };
  }
  return { id: "NOCHE", etiqueta: "Noche (19:00-23:59)" };
}

export function obtenerDiaSemanaIsoDesdeFechaKey(fechaKey: string): number {
  const [y, m, d] = fechaKey.split("-").map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return utcDay === 0 ? 7 : utcDay;
}

export function obtenerNombreDiaIso(diaSemanaIso: number): {
  corto: string;
  largo: string;
} {
  return {
    corto: NOMBRES_DIA_CORTOS[diaSemanaIso] ?? "",
    largo: NOMBRES_DIA_LARGOS[diaSemanaIso] ?? "",
  };
}

export function obtenerPartesFechaLima(fecha: Date): PartesFechaLima {
  const partes = limaFormatter.formatToParts(fecha);
  const obtener = (tipo: Intl.DateTimeFormatPartTypes) =>
    Number(partes.find((p) => p.type === tipo)?.value ?? 0);

  const year = obtener("year");
  const month = obtener("month");
  const day = obtener("day");
  const hour = obtener("hour") % 24;
  const minute = obtener("minute");
  const second = obtener("second");

  const fechaKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
    2,
    "0"
  )}`;
  const diaSemanaIso = obtenerDiaSemanaIsoDesdeFechaKey(fechaKey);
  const { corto, largo } = obtenerNombreDiaIso(diaSemanaIso);
  const franja = obtenerFranjaHorariaLima(hour);

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    fechaKey,
    diaSemanaIso,
    diaCorto: corto,
    diaLargo: largo,
    franjaId: franja.id,
    franjaEtiqueta: franja.etiqueta,
  };
}

export function formatearFechaHoraLima(fecha: Date): string {
  const p = obtenerPartesFechaLima(fecha);
  return `${p.fechaKey} ${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(
    2,
    "0"
  )}:${String(p.second).padStart(2, "0")}`;
}

export function inicioDiaLimaEnUtc(fechaKey: string): Date {
  const [y, m, d] = fechaKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, DESFASE_LIMA_UTC_HORAS, 0, 0, 0));
}

export function finDiaLimaEnUtc(fechaKey: string): Date {
  return new Date(inicioDiaLimaEnUtc(fechaKey).getTime() + MS_POR_DIA - 1);
}

export function desplazarFechaKeyLima(fechaKey: string, deltaDias: number): string {
  const [y, m, d] = fechaKey.split("-").map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d) + deltaDias * MS_POR_DIA);
  return shifted.toISOString().slice(0, 10);
}

export function calcularDiasCalendarioInclusive(
  fechaInicioKey: string,
  fechaFinKey: string
): number {
  const [y1, m1, d1] = fechaInicioKey.split("-").map(Number);
  const [y2, m2, d2] = fechaFinKey.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.max(1, Math.round((t2 - t1) / MS_POR_DIA) + 1);
}

export function obtenerVentanaHistoricaLima(
  diasVentana: number,
  referencia: Date = new Date()
): {
  desdeUtc: Date;
  hastaUtc: Date;
  fechaInicioLima: string;
  fechaFinLima: string;
} {
  const diasSeguros = Math.min(365, Math.max(7, Math.floor(diasVentana)));
  const hoyLima = obtenerPartesFechaLima(referencia);
  const fechaInicioLima = desplazarFechaKeyLima(
    hoyLima.fechaKey,
    -(diasSeguros - 1)
  );

  return {
    desdeUtc: inicioDiaLimaEnUtc(fechaInicioLima),
    hastaUtc: finDiaLimaEnUtc(hoyLima.fechaKey),
    fechaInicioLima,
    fechaFinLima: hoyLima.fechaKey,
  };
}
