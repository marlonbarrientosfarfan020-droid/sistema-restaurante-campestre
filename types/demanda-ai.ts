import type { FranjaHorariaId } from "@/lib/ai-date";

export type EstadoMadurezAI =
  | "RECOPILANDO_DATOS"
  | "MODELO_ESTADISTICO"
  | "MODELO_ML";

export type UmbralesMadurezAI = {
  minDiasEstadistico: number;
  minPedidosEstadistico: number;
  minDiasMachineLearning: number;
  minPedidosMachineLearning: number;
  minObservacionesSegmento: number;
};

export type ResumenEjecutivoDemandaAI = {
  pedidosRegistradosTotales: number;
  pedidosValidos: number;
  pedidosCompletados: number;
  pedidosEnCurso: number;
  pedidosCancelados: number;
  detallesValidos: number;
  detallesCancelados: number;
  unidadesVendidas: number;
  productosDistintosVendidos: number;
  productosCatalogoTotal: number;
  productosCatalogoActivos: number;
  demandaComandadaTotal: number;
  ventasCobradasTotal: number;
  pagosRegistrados: number;
  atencionesTotales: number;
  atencionesPagadasOCerradas: number;
  atencionesSinPedidos: number;
};

export type PeriodoHistoricoAI = {
  zonaHoraria: "America/Lima";
  ventanaSolicitadaDias: number;
  fechaInicioVentanaLima: string;
  fechaFinVentanaLima: string;
  primerPedidoLima: string | null;
  ultimoPedidoLima: string | null;
  primerPedidoUtc: string | null;
  ultimoPedidoUtc: string | null;
  diasHistoricosConDatos: number;
  amplitudCalendarioDias: number;
  horasAbarcadas: number;
};

export type ProgresoMadurezAI = {
  estadisticoHabilitado: boolean;
  mlElegiblePorDatos: boolean;
  progresoDiasPct: number;
  progresoPedidosPct: number;
  progresoGeneralPct: number;
  diasFaltantesEstadistico: number;
  pedidosFaltantesEstadistico: number;
  diasFaltantesML: number;
  pedidosFaltantesML: number;
  faltantes: string[];
};

export type ProductoDemandaAI = {
  productoId: string;
  codigo: string;
  nombre: string;
  categoriaNombre: string;
  activo: boolean;
  disponible: boolean;
  controlaStock: boolean;
  stockActual: number;
  stockMinimo: number;
  precioVentaActual: number;
  frecuenciaPedidos: number;
  frecuenciaLineas: number;
  cantidadVendida: number;
  importeVendido: number;
  participacionUnidadesPct: number;
};

export type DemandaPorDiaAI = {
  fechaLima: string;
  diaSemanaIso: number;
  diaCorto: string;
  diaLargo: string;
  pedidosValidos: number;
  pedidosCompletados: number;
  pedidosCancelados: number;
  unidadesVendidas: number;
  demandaComandada: number;
  ventasCobradas: number;
  pagosRegistrados: number;
};

export type DemandaPorHoraAI = {
  hora: number;
  etiqueta: string;
  franjaId: FranjaHorariaId;
  franjaEtiqueta: string;
  pedidosValidos: number;
  unidadesVendidas: number;
  demandaComandada: number;
  ventasCobradas: number;
};

export type DemandaPorDiaSemanaAI = {
  diaSemanaIso: number;
  diaCorto: string;
  diaLargo: string;
  pedidosValidos: number;
  unidadesVendidas: number;
  demandaComandada: number;
};

export type DemandaPorOrigenAI = {
  origen: string;
  pedidosValidos: number;
  demandaComandada: number;
  participacionPct: number;
};

export type PrediccionSegmentoProductoAI = {
  productoId: string;
  codigo: string;
  nombre: string;
  categoriaNombre: string;
  fechaObjetivoLima: string;
  diaSemanaIso: number;
  diaNombre: string;
  franjaId: FranjaHorariaId;
  franjaEtiqueta: string;
  unidadesEstimadas: number;
  demandaEstimadaSoles: number;
  mediaMovil7d: number;
  tendenciaPct: number;
  observacionesSegmento: number;
  metodo: "ESTADISTICO_ESTACIONAL" | "RANDOM_FOREST";
};

export type PrediccionDiaAI = {
  fechaLima: string;
  diaNombre: string;
  pedidosEstimados: number;
  unidadesEstimadas: number;
  demandaEstimadaSoles: number;
  confianza: "MEDIA" | "ALTA";
};

export type PrediccionesDemandaAI = {
  disponible: boolean;
  modeloUtilizado: "NINGUNO" | "ESTADISTICO_ESTACIONAL" | "RANDOM_FOREST";
  motivoNoDisponible: string | null;
  horizonteDias: number;
  prediccionDiaria: PrediccionDiaAI[];
  prediccionPorProductoSegmento: PrediccionSegmentoProductoAI[];
  segmentosOmitidosPorMuestraInsuficiente: number;
};

export type RecomendacionOperativaAI = {
  id: string;
  tipo: "CALIDAD_DATOS" | "PREPARACION" | "INVENTARIO" | "MODELO";
  prioridad: "ALTA" | "MEDIA" | "INFO";
  titulo: string;
  detalle: string;
};

export type ValidacionModeloAI = {
  estadoActual: EstadoMadurezAI;
  evaluacionEjecutada: boolean;
  diasEvaluacion: number;
  muestrasEvaluadas: number;
  esquemaValidacion: "PENDIENTE" | "WALK_FORWARD_3_VIAS";
  estadistico: {
    habilitado: boolean;
    mae: number | null;
    rmse: number | null;
    wape: number | null;
    descripcion: string;
  };
  randomForest: {
    arquitecturaLista: boolean;
    entrenado: boolean;
    activo: boolean;
    estado:
      | "INACTIVO_SIN_DATOS_SUFICIENTES"
      | "LISTO_PARA_ENTRENAR"
      | "VALIDADO_EN_BENCHMARK"
      | "ACTIVO";
    requisitoMinDias: number;
    requisitoMinPedidos: number;
    muestrasEntrenamiento: number;
    muestrasValidacion: number;
    muestrasPruebaFinal: number;
    mae: number | null;
    rmse: number | null;
    wape: number | null;
    hiperparametrosSeleccionados: string | null;
    mejoraSobreEstadisticoPct: number | null;
    nota: string;
  };
};

export type DiagnosticoDemandaAIResponse = {
  generadoEnUtc: string;
  generadoEnLima: string;
  sucursalId: string;
  estado: EstadoMadurezAI;
  tituloEstado: string;
  mensajePrincipal: string;
  umbrales: UmbralesMadurezAI;
  resumen: ResumenEjecutivoDemandaAI;
  periodo: PeriodoHistoricoAI;
  progreso: ProgresoMadurezAI;
  filtrosIntegridad: {
    excluyePedidosAnulados: boolean;
    excluyeDetallesAnulados: boolean;
    excluyeAtencionesAnuladas: boolean;
    excluyeAtencionesVaciasSinPedidos: boolean;
    separaDemandaComandadaDePagos: boolean;
    limiteRegistrosConsulta: number;
    registrosTruncadosPorLimite: boolean;
  };
  problemasCalidadDetectados: string[];
  productosMayorDemanda: ProductoDemandaAI[];
  demandaPorDia: DemandaPorDiaAI[];
  demandaPorHora: DemandaPorHoraAI[];
  demandaPorDiaSemana: DemandaPorDiaSemanaAI[];
  demandaPorOrigen: DemandaPorOrigenAI[];
  predicciones: PrediccionesDemandaAI;
  recomendaciones: RecomendacionOperativaAI[];
  validacionModelo: ValidacionModeloAI;
};
