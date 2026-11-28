import {
  calcularDiasCalendarioInclusive,
  desplazarFechaKeyLima,
  type FranjaHorariaId,
} from "@/lib/ai-date";

export const FRANJAS_OPERATIVAS: Array<{
  id: FranjaHorariaId;
  index: number;
  etiqueta: string;
}> = [
  { id: "MADRUGADA", index: 0, etiqueta: "Madrugada (00:00-05:59)" },
  { id: "MANANA", index: 1, etiqueta: "Mañana (06:00-11:59)" },
  { id: "ALMUERZO", index: 2, etiqueta: "Almuerzo (12:00-15:59)" },
  { id: "TARDE", index: 3, etiqueta: "Tarde (16:00-18:59)" },
  { id: "NOCHE", index: 4, etiqueta: "Noche (19:00-23:59)" },
];

export type RegistroProductoDiaFranja = {
  productoId: string;
  codigo: string;
  nombre: string;
  categoriaId: string;
  categoriaNombre: string;
  precioVentaActual: number;
  controlaStock: boolean;
  stockActual: number;
  stockMinimo: number;
  fechaKey: string;
  diaSemanaIso: number;
  franjaId: FranjaHorariaId;
  franjaIndex: number;
  franjaEtiqueta: string;
  unidades: number;
  importe: number;
  pedidosCount: number;
  sumaHoraPonderada: number;
};

export function redondear2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function redondear1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function idxFranja(id: FranjaHorariaId): number {
  return FRANJAS_OPERATIVAS.find((f) => f.id === id)?.index ?? 2;
}

export function franjaHoraDefault(franjaIndex: number): number {
  return [2, 9, 13, 17, 21][franjaIndex] ?? 13;
}

export function predecirSegmentoEstadistico(
  observaciones: Array<{ fechaKey: string; unidades: number }>,
  todasObservacionesProducto: Array<{ fechaKey: string; unidades: number }>,
  fechaObjetivoLima: string
): {
  unidadesEstimadas: number;
  mediaMovil7d: number;
  tendenciaPct: number;
} {
  // Recency-weighted seasonal mean with 0.85 exponential decay per week
  let sumaPonderada = 0;
  let sumaPesos = 0;

  for (const obs of observaciones) {
    const diasAtras = Math.max(
      1,
      calcularDiasCalendarioInclusive(obs.fechaKey, fechaObjetivoLima) - 1
    );
    const semanasAtras = Math.floor(diasAtras / 7);
    const peso = Math.pow(0.85, semanasAtras);
    sumaPonderada += obs.unidades * peso;
    sumaPesos += peso;
  }

  const promedioEstacional = sumaPesos > 0 ? sumaPonderada / sumaPesos : 0;

  const ventana7Inicio = desplazarFechaKeyLima(fechaObjetivoLima, -7);
  const ventana28Inicio = desplazarFechaKeyLima(fechaObjetivoLima, -28);

  const obs7 = todasObservacionesProducto.filter(
    (o) => o.fechaKey >= ventana7Inicio && o.fechaKey < fechaObjetivoLima
  );
  const obs28 = todasObservacionesProducto.filter(
    (o) => o.fechaKey >= ventana28Inicio && o.fechaKey < fechaObjetivoLima
  );

  const media7 =
    obs7.length > 0
      ? obs7.reduce((acc, o) => acc + o.unidades, 0) / obs7.length
      : promedioEstacional;

  const media28 =
    obs28.length > 0
      ? obs28.reduce((acc, o) => acc + o.unidades, 0) / obs28.length
      : promedioEstacional;

  const tendenciaPct =
    media28 > 0 ? redondear1(((media7 - media28) / media28) * 100) : 0;

  const factorTendencia =
    media28 > 0 ? Math.min(1.25, Math.max(0.75, media7 / media28)) : 1;

  const estimacion = Math.max(
    0,
    redondear1(promedioEstacional * (0.75 + 0.25 * factorTendencia))
  );

  return {
    unidadesEstimadas: estimacion,
    mediaMovil7d: redondear2(media7),
    tendenciaPct,
  };
}

export function construirFeaturesDemanda(params: {
  registrosSegmentos: RegistroProductoDiaFranja[];
  productIndexMap: Map<string, number>;
  categoriaIndexMap: Map<string, number>;
  productoId: string;
  categoriaId: string;
  fechaKey: string;
  diaSemanaIso: number;
  franjaId: FranjaHorariaId;
  franjaIndex: number;
  precioVentaActual: number;
}): number[] {
  const histProd = params.registrosSegmentos.filter(
    (r) => r.productoId === params.productoId && r.fechaKey < params.fechaKey
  );
  const prev7 = desplazarFechaKeyLima(params.fechaKey, -7);
  const prev28 = desplazarFechaKeyLima(params.fechaKey, -28);
  const hist7 = histProd.filter((r) => r.fechaKey >= prev7);
  const hist28 = histProd.filter((r) => r.fechaKey >= prev28);
  const histSeg = histProd.filter(
    (r) =>
      r.diaSemanaIso === params.diaSemanaIso &&
      r.franjaId === params.franjaId
  );

  const lag7Row = histSeg.find((r) => r.fechaKey === prev7);
  const mediaSeg =
    histSeg.length > 0
      ? histSeg.reduce((s, r) => s + r.unidades, 0) / histSeg.length
      : 0;
  const lag7 = lag7Row ? lag7Row.unidades : mediaSeg;

  const media7 =
    hist7.length > 0
      ? hist7.reduce((s, r) => s + r.unidades, 0) / hist7.length
      : mediaSeg;
  const media28 =
    hist28.length > 0
      ? hist28.reduce((s, r) => s + r.unidades, 0) / hist28.length
      : mediaSeg;
  const frecuencia7 = hist7.reduce((s, r) => s + r.pedidosCount, 0);

  const sumaUnidSeg = histSeg.reduce((s, r) => s + r.unidades, 0);
  const horaRep =
    sumaUnidSeg > 0
      ? histSeg.reduce((s, r) => s + r.sumaHoraPonderada, 0) / sumaUnidSeg
      : franjaHoraDefault(params.franjaIndex);

  const esFinDeSemana = params.diaSemanaIso >= 6 ? 1 : 0;

  return [
    params.productIndexMap.get(params.productoId) ?? 0,
    params.categoriaIndexMap.get(params.categoriaId) ?? 0,
    params.diaSemanaIso,
    params.franjaIndex,
    redondear2(horaRep),
    esFinDeSemana,
    lag7,
    redondear2(media7),
    redondear2(media28),
    frecuencia7,
    params.precioVentaActual,
  ];
}

export const DICCIONARIO_VARIABLES_ML: Array<{
  indice: number;
  nombre: string;
  etiqueta: string;
  descripcion: string;
}> = [
  {
    indice: 0,
    nombre: "producto",
    etiqueta: "Producto (Índice codificado)",
    descripcion:
      "Identificador numérico estable del plato dentro del catálogo evaluado.",
  },
  {
    indice: 1,
    nombre: "categoria",
    etiqueta: "Categoría gastronómica",
    descripcion:
      "Agrupación culinaria del producto (Hamburguesas, Pescados, Parrillas, Platos de fondo, Bebidas).",
  },
  {
    indice: 2,
    nombre: "diaSemana",
    etiqueta: "Día de la semana (1–7 ISO)",
    descripcion:
      "Posición del día en hora America/Lima (1 = Lunes hasta 7 = Domingo).",
  },
  {
    indice: 3,
    nombre: "franjaHoraria",
    etiqueta: "Franja horaria operativa",
    descripcion:
      "Bloque de servicio en salón: Madrugada (0), Mañana (1), Almuerzo (2), Tarde (3) y Noche (4).",
  },
  {
    indice: 4,
    nombre: "horaRepresentativa",
    etiqueta: "Hora representativa",
    descripcion:
      "Hora media histórica ponderada por volumen dentro del segmento producto-día-franja.",
  },
  {
    indice: 5,
    nombre: "finDeSemana",
    etiqueta: "Indicador fin de semana",
    descripcion:
      "Variable binaria (1 para sábado/domingo, 0 de lunes a viernes) para capturar picos familiares.",
  },
  {
    indice: 6,
    nombre: "lag7",
    etiqueta: "Rezago semanal (lag7)",
    descripcion:
      "Unidades vendidas exactamente 7 días antes en el mismo producto, día de semana y franja.",
  },
  {
    indice: 7,
    nombre: "mediaMovil7d",
    etiqueta: "Media móvil 7 días",
    descripcion:
      "Promedio de unidades demandadas por ocurrencia del producto durante los 7 días previos.",
  },
  {
    indice: 8,
    nombre: "mediaMovil28d",
    etiqueta: "Media móvil 28 días",
    descripcion:
      "Promedio base de mediano plazo (últimas 4 semanas previas sin fuga futura).",
  },
  {
    indice: 9,
    nombre: "frecuenciaPedidos7d",
    etiqueta: "Frecuencia de pedidos (7d)",
    descripcion:
      "Cantidad de comandas históricas que incluyeron el plato en los últimos 7 días.",
  },
  {
    indice: 10,
    nombre: "precio",
    etiqueta: "Precio de venta (S/)",
    descripcion:
      "Precio unitario vigente del plato para capturar elasticidad y ticket asociado.",
  },
];
