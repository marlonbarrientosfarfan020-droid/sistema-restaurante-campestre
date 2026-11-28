import {
  desplazarFechaKeyLima,
  obtenerDiaSemanaIsoDesdeFechaKey,
  obtenerNombreDiaIso,
  obtenerPartesFechaLima,
  type FranjaHorariaId,
} from "@/lib/ai-date";
import {
  construirFeaturesDemanda,
  DICCIONARIO_VARIABLES_ML,
  idxFranja,
  predecirSegmentoEstadistico,
  redondear1,
  redondear2,
  type RegistroProductoDiaFranja,
} from "@/lib/ml/demanda-features";
import {
  calcularMetricasError,
  construirSplitCronologico3Vias,
  evaluarRandomForestTemporal,
  RandomForestDemandRegressor,
  type RandomForestHyperparams,
  type RandomForestSample,
} from "@/lib/ml/random-forest-demand";

export type ResultadoLaboratorioExperimental = {
  esExperimental: true;
  etiquetaEntorno: string;
  aviso: string;
  generadoEnLima: string;
  tiempoEntrenamientoMs: number;
  dataset: {
    diasSimulados: number;
    fechaInicioLima: string;
    fechaFinLima: string;
    pedidosGeneradosTotales: number;
    pedidosValidos: number;
    pedidosAnuladosExcluidos: number;
    detallesValidos: number;
    unidadesTotales: number;
    registrosSegmentoDiaFranja: number;
    productosSimulados: Array<{
      codigo: string;
      nombre: string;
      categoria: string;
      precioVenta: number;
      unidadesTotales: number;
    }>;
  };
  divisionTemporal: {
    esquema: "WALK_FORWARD_3_VIAS";
    entrenamiento: {
      inicioLima: string;
      finLima: string;
      dias: number;
      muestras: number;
      porcentaje: number;
    };
    validacion: {
      inicioLima: string;
      finLima: string;
      dias: number;
      muestras: number;
      porcentaje: number;
    };
    pruebaFinal: {
      inicioLima: string;
      finLima: string;
      dias: number;
      muestras: number;
      porcentaje: number;
    };
  };
  hiperparametros: {
    seleccionados: RandomForestHyperparams;
    arbolesEnBosque: number;
    maxFeaturesPorNodo: number;
    grillaEvaluadaEnValidacion: Array<{
      configuracion: string;
      maeValidacion: number;
      rmseValidacion: number;
      wapeValidacion: number;
      seleccionada: boolean;
    }>;
  };
  comparacionModelos: {
    estadistico: {
      nombre: string;
      mae: number;
      rmse: number;
      wape: number;
    };
    randomForest: {
      nombre: string;
      maeValidacion: number;
      rmseValidacion: number;
      wapeValidacion: number;
      mae: number;
      rmse: number;
      wape: number;
    };
    modeloGanador: "MODELO_ESTADISTICO" | "RANDOM_FOREST";
    diferenciaMaePct: number;
    activariaEnProduccion: boolean;
    explicacionResultado: string;
  };
  ejemplosPredicciones: Array<{
    indice: number;
    fechaLima: string;
    diaNombre: string;
    producto: string;
    categoria: string;
    franja: string;
    realSimulado: number;
    prediccionEstadistico: number;
    prediccionRandomForest: number;
    errorEstadistico: number;
    errorRandomForest: number;
  }>;
  proyeccionExperimental7Dias: Array<{
    fechaLima: string;
    diaNombre: string;
    unidadesEstimadasEstadistico: number;
    unidadesEstimadasRandomForest: number;
    importeEstimadoGanador: number;
  }>;
  recomendacionesExperimentales: Array<{
    id: string;
    tipo: "PREPARACION" | "INVENTARIO" | "MODELO";
    prioridad: "ALTA" | "MEDIA" | "INFO";
    etiqueta: "EXPERIMENTAL · SIMULADO";
    titulo: string;
    detalle: string;
  }>;
  explicabilidad: {
    mecanismoRandomForest: Array<{
      paso: string;
      titulo: string;
      descripcion: string;
    }>;
    variablesPredictivas: typeof DICCIONARIO_VARIABLES_ML;
  };
};

type ProductoSimConfig = {
  id: string;
  codigo: string;
  nombre: string;
  categoriaId: string;
  categoriaNombre: string;
  precioVenta: number;
  baseAlmuerzo: number;
  baseTarde: number;
  baseNoche: number;
  factorFinSemana: number;
  controlaStock: boolean;
  stockActual: number;
};

const PRODUCTOS_EXPERIMENTALES: ProductoSimConfig[] = [
  {
    id: "exp-prod-royal",
    codigo: "EXP-PLT-001",
    nombre: "Hamburguesa Royal [SIMULADO]",
    categoriaId: "exp-cat-hamb",
    categoriaNombre: "Hamburguesas",
    precioVenta: 22,
    baseAlmuerzo: 5,
    baseTarde: 4,
    baseNoche: 12,
    factorFinSemana: 1.85,
    controlaStock: true,
    stockActual: 18,
  },
  {
    id: "exp-prod-ceviche",
    codigo: "EXP-PLT-002",
    nombre: "Ceviche Mixto Campestre [SIMULADO]",
    categoriaId: "exp-cat-pesc",
    categoriaNombre: "Pescados",
    precioVenta: 42,
    baseAlmuerzo: 10,
    baseTarde: 3,
    baseNoche: 2,
    factorFinSemana: 2.1,
    controlaStock: true,
    stockActual: 12,
  },
  {
    id: "exp-prod-parrilla",
    codigo: "EXP-PLT-003",
    nombre: "Parrilla Campestre Familiar [SIMULADO]",
    categoriaId: "exp-cat-parr",
    categoriaNombre: "Parrillas",
    precioVenta: 89,
    baseAlmuerzo: 7,
    baseTarde: 2,
    baseNoche: 6,
    factorFinSemana: 2.25,
    controlaStock: false,
    stockActual: 0,
  },
  {
    id: "exp-prod-lomo",
    codigo: "EXP-PLT-004",
    nombre: "Lomo Saltado a la Leña [SIMULADO]",
    categoriaId: "exp-cat-fond",
    categoriaNombre: "Platos de fondo",
    precioVenta: 46,
    baseAlmuerzo: 9,
    baseTarde: 3,
    baseNoche: 8,
    factorFinSemana: 1.55,
    controlaStock: false,
    stockActual: 0,
  },
  {
    id: "exp-prod-chicha",
    codigo: "EXP-PLT-005",
    nombre: "Chicha Morada Jarra 1L [SIMULADO]",
    categoriaId: "exp-cat-beb",
    categoriaNombre: "Bebidas",
    precioVenta: 18,
    baseAlmuerzo: 11,
    baseTarde: 5,
    baseNoche: 9,
    factorFinSemana: 1.75,
    controlaStock: true,
    stockActual: 25,
  },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const REFERENCIA_EXPERIMENTAL_ISO = "2026-11-27T17:00:00-05:00";

export function obtenerFechaReferenciaExperimentalDefault(): Date {
  return new Date(REFERENCIA_EXPERIMENTAL_ISO);
}

export function ejecutarLaboratorioExperimental(options?: {
  diasSimulados?: number;
  referencia?: Date;
}): ResultadoLaboratorioExperimental {
  const tInicio = Date.now();
  const diasSimulados = Math.min(
    120,
    Math.max(60, Math.floor(options?.diasSimulados ?? 90))
  );
  const ahora =
    options?.referencia !== undefined
      ? new Date(options.referencia.getTime())
      : obtenerFechaReferenciaExperimentalDefault();
  const hoyLimaPartes = obtenerPartesFechaLima(ahora);
  const hoyLimaKey = hoyLimaPartes.fechaKey;
  const rng = mulberry32(20261127);

  let pedidosGeneradosTotales = 0;
  let pedidosValidos = 0;
  let pedidosAnuladosExcluidos = 0;
  let detallesValidos = 0;
  let unidadesTotales = 0;

  const unidadesPorProducto = new Map<string, number>();
  const segMap = new Map<string, RegistroProductoDiaFranja>();

  const franjasSim: Array<{
    id: FranjaHorariaId;
    horas: number[];
    factorFranja: number;
    etiqueta: string;
  }> = [
    {
      id: "ALMUERZO",
      horas: [12, 13, 14, 15],
      factorFranja: 1.0,
      etiqueta: "Almuerzo (12:00-15:59)",
    },
    {
      id: "TARDE",
      horas: [16, 17, 18],
      factorFranja: 0.75,
      etiqueta: "Tarde (16:00-18:59)",
    },
    {
      id: "NOCHE",
      horas: [19, 20, 21, 22],
      factorFranja: 1.05,
      etiqueta: "Noche (19:00-23:59)",
    },
  ];

  const fechaInicioLima = desplazarFechaKeyLima(hoyLimaKey, -diasSimulados);
  const fechaFinLima = desplazarFechaKeyLima(hoyLimaKey, -1);

  for (let offset = diasSimulados; offset >= 1; offset -= 1) {
    const fechaKey = desplazarFechaKeyLima(hoyLimaKey, -offset);
    const dow = obtenerDiaSemanaIsoDesdeFechaKey(fechaKey);
    const progresion = 1 + ((diasSimulados - offset) / diasSimulados) * 0.22;

    const factorDia =
      dow === 6 || dow === 7 ? 1.1 : dow === 5 ? 0.98 : dow === 1 ? 0.72 : 0.84;

    for (const franja of franjasSim) {
      const lineas: Array<{
        prod: ProductoSimConfig;
        cantidad: number;
        horaLima: number;
      }> = [];

      for (const prod of PRODUCTOS_EXPERIMENTALES) {
        const base =
          franja.id === "ALMUERZO"
            ? prod.baseAlmuerzo
            : franja.id === "TARDE"
            ? prod.baseTarde
            : prod.baseNoche;

        const finSemanaBoost =
          dow >= 6
            ? prod.factorFinSemana
            : dow === 5
            ? 1 + (prod.factorFinSemana - 1) * 0.6
            : 1.0;

        let interaccion = 1.0;
        if (prod.id === "exp-prod-royal" && dow >= 5 && franja.id === "NOCHE") {
          interaccion = 1.35;
        }
        if (
          prod.id === "exp-prod-ceviche" &&
          dow >= 6 &&
          franja.id === "ALMUERZO"
        ) {
          interaccion = 1.3;
        }

        const esperado =
          base *
          factorDia *
          finSemanaBoost *
          franja.factorFranja *
          progresion *
          interaccion;
        const ruido = 0.85 + rng() * 0.3;
        const unidadesObj = Math.max(1, Math.round(esperado * ruido));

        let restante = unidadesObj;
        while (restante > 0) {
          const chunk = Math.min(restante, 1 + Math.floor(rng() * 3));
          const horaLima =
            franja.horas[Math.floor(rng() * franja.horas.length)];
          lineas.push({ prod, cantidad: chunk, horaLima });
          restante -= chunk;
        }
      }

      for (let i = 0; i < lineas.length; i += 3) {
        const slice = lineas.slice(i, i + 3);
        pedidosGeneradosTotales += 1;

        if (rng() < 0.04) {
          pedidosAnuladosExcluidos += 1;
          continue;
        }

        pedidosValidos += 1;
        for (const item of slice) {
          detallesValidos += 1;
          unidadesTotales += item.cantidad;
          unidadesPorProducto.set(
            item.prod.id,
            (unidadesPorProducto.get(item.prod.id) ?? 0) + item.cantidad
          );

          const key = `${item.prod.id}|${fechaKey}|${franja.id}`;
          const seg = segMap.get(key) ?? {
            productoId: item.prod.id,
            codigo: item.prod.codigo,
            nombre: item.prod.nombre,
            categoriaId: item.prod.categoriaId,
            categoriaNombre: item.prod.categoriaNombre,
            precioVentaActual: item.prod.precioVenta,
            controlaStock: item.prod.controlaStock,
            stockActual: item.prod.stockActual,
            stockMinimo: 10,
            fechaKey,
            diaSemanaIso: dow,
            franjaId: franja.id,
            franjaIndex: idxFranja(franja.id),
            franjaEtiqueta: franja.etiqueta,
            unidades: 0,
            importe: 0,
            pedidosCount: 0,
            sumaHoraPonderada: 0,
          };
          seg.unidades += item.cantidad;
          seg.importe = redondear2(
            seg.importe + item.cantidad * item.prod.precioVenta
          );
          seg.pedidosCount += 1;
          seg.sumaHoraPonderada += item.horaLima * item.cantidad;
          segMap.set(key, seg);
        }
      }
    }
  }

  const registrosSegmentos = Array.from(segMap.values()).sort((a, b) =>
    a.fechaKey.localeCompare(b.fechaKey)
  );

  const productIndexMap = new Map<string, number>();
  PRODUCTOS_EXPERIMENTALES.map((p) => p.id)
    .sort()
    .forEach((id, idx) => productIndexMap.set(id, idx));

  const categoriaIndexMap = new Map<string, number>();
  Array.from(new Set(PRODUCTOS_EXPERIMENTALES.map((p) => p.categoriaId)))
    .sort()
    .forEach((id, idx) => categoriaIndexMap.set(id, idx));

  const samples: Array<RandomForestSample & { seg: RegistroProductoDiaFranja }> =
    registrosSegmentos.map((seg) => ({
      fechaKey: seg.fechaKey,
      features: construirFeaturesDemanda({
        registrosSegmentos,
        productIndexMap,
        categoriaIndexMap,
        productoId: seg.productoId,
        categoriaId: seg.categoriaId,
        fechaKey: seg.fechaKey,
        diaSemanaIso: seg.diaSemanaIso,
        franjaId: seg.franjaId,
        franjaIndex: seg.franjaIndex,
        precioVentaActual: seg.precioVentaActual,
      }),
      target: seg.unidades,
      seg,
    }));

  const grillaCandidatos: RandomForestHyperparams[] = [
    { nEstimators: 25, maxDepth: 5, minSamplesSplit: 4, seed: 20261127 },
    { nEstimators: 30, maxDepth: 7, minSamplesSplit: 4, seed: 20261127 },
    { nEstimators: 35, maxDepth: 9, minSamplesSplit: 3, seed: 20261127 },
  ];

  // Evaluate each candidate explicitly on Validation for transparent hyperparameter logging
  const fechasDistintas = Array.from(
    new Set(samples.map((s) => s.fechaKey))
  ).sort();
  const split = construirSplitCronologico3Vias(fechasDistintas);
  if (!split) {
    throw new Error("No se pudo construir la partición cronológica 3 vías.");
  }
  const { fechasTrain, fechasVal } = split;

  const setTrain = new Set(fechasTrain);
  const setVal = new Set(fechasVal);
  const trainOnly = samples.filter((s) => setTrain.has(s.fechaKey));
  const valOnly = samples.filter((s) => setVal.has(s.fechaKey));

  const grillaResultados = grillaCandidatos.map((hp) => {
    const m = new RandomForestDemandRegressor(hp);
    m.fit(trainOnly);
    const valMetrics = calcularMetricasError(
      valOnly.map((v) => v.target),
      valOnly.map((v) => m.predict(v.features))
    );
    return {
      hp,
      configuracion: `trees=${hp.nEstimators}, depth=${hp.maxDepth}, minSplit=${hp.minSamplesSplit}`,
      maeValidacion: valMetrics.mae,
      rmseValidacion: valMetrics.rmse,
      wapeValidacion: valMetrics.wape,
    };
  });

  const evalRf = evaluarRandomForestTemporal(samples, grillaCandidatos);
  if (!evalRf) {
    throw new Error("No se pudo ejecutar la evaluación temporal experimental.");
  }

  // Evaluate Statistical Baseline on the EXACT SAME Prueba Final holdout
  const fechaCorteHoldout = evalRf.fechasPruebaFinal[0];
  const setTestFinal = new Set(evalRf.fechasPruebaFinal);
  const trainHoldoutSegs = registrosSegmentos.filter(
    (r) => r.fechaKey < fechaCorteHoldout
  );
  const testHoldoutSamples = samples.filter((s) =>
    setTestFinal.has(s.fechaKey)
  );

  const realesHoldout: number[] = [];
  const predEstHoldout: number[] = [];

  for (const item of testHoldoutSamples) {
    const obsProd = trainHoldoutSegs
      .filter((r) => r.productoId === item.seg.productoId)
      .map((r) => ({ fechaKey: r.fechaKey, unidades: r.unidades }));

    const obsSeg = trainHoldoutSegs
      .filter(
        (r) =>
          r.productoId === item.seg.productoId &&
          r.diaSemanaIso === item.seg.diaSemanaIso &&
          r.franjaId === item.seg.franjaId
      )
      .map((r) => ({ fechaKey: r.fechaKey, unidades: r.unidades }));

    const est = predecirSegmentoEstadistico(
      obsSeg.length > 0 ? obsSeg : obsProd,
      obsProd,
      item.fechaKey
    );
    realesHoldout.push(item.target);
    predEstHoldout.push(est.unidadesEstimadas);
  }

  const metricsEst = calcularMetricasError(realesHoldout, predEstHoldout);

  const rfSupera =
    evalRf.mae < metricsEst.mae &&
    evalRf.rmse <= metricsEst.rmse &&
    evalRf.wape <= metricsEst.wape;

  const modeloGanador: "MODELO_ESTADISTICO" | "RANDOM_FOREST" = rfSupera
    ? "RANDOM_FOREST"
    : "MODELO_ESTADISTICO";

  const diferenciaMaePct =
    metricsEst.mae > 0
      ? redondear1(((metricsEst.mae - evalRf.mae) / metricsEst.mae) * 100)
      : 0;

  // Train final full-history RF model for next-7-day experimental projection comparison
  const modeloRfCompleto = new RandomForestDemandRegressor(evalRf.hiperparametros);
  modeloRfCompleto.fit(samples);

  const pasoEjemplos = Math.max(1, Math.floor(testHoldoutSamples.length / 8));
  const ejemplosPredicciones = testHoldoutSamples
    .filter((_, idx) => idx % pasoEjemplos === 0)
    .slice(0, 8)
    .map((sample, i) => {
      const idxReal = testHoldoutSamples.indexOf(sample);
      const pEst = predEstHoldout[idxReal];
      const pRf = redondear1(evalRf.predichosPruebaFinal[idxReal]);
      const { largo: diaNombre } = obtenerNombreDiaIso(sample.seg.diaSemanaIso);
      return {
        indice: i + 1,
        fechaLima: sample.fechaKey,
        diaNombre,
        producto: sample.seg.nombre,
        categoria: sample.seg.categoriaNombre,
        franja: sample.seg.franjaEtiqueta,
        realSimulado: sample.target,
        prediccionEstadistico: pEst,
        prediccionRandomForest: pRf,
        errorEstadistico: redondear2(Math.abs(sample.target - pEst)),
        errorRandomForest: redondear2(Math.abs(sample.target - pRf)),
      };
    });

  // Next 7 days experimental comparison + stock/prep recommendations
  const proyeccionExperimental7Dias: ResultadoLaboratorioExperimental["proyeccionExperimental7Dias"] =
    [];
  const demandaMananaPorProd = new Map<string, number>();
  const topMananaPrep: Array<{
    producto: string;
    franja: string;
    unidades: number;
    diaNombre: string;
  }> = [];

  for (let offset = 0; offset < 7; offset += 1) {
    const fechaObj = desplazarFechaKeyLima(hoyLimaKey, offset);
    const dow = obtenerDiaSemanaIsoDesdeFechaKey(fechaObj);
    const { largo: diaNombre } = obtenerNombreDiaIso(dow);

    let sumEst = 0;
    let sumRf = 0;
    let importeGanador = 0;

    for (const prod of PRODUCTOS_EXPERIMENTALES) {
      const obsProd = registrosSegmentos
        .filter((r) => r.productoId === prod.id)
        .map((r) => ({ fechaKey: r.fechaKey, unidades: r.unidades }));

      for (const franja of franjasSim) {
        const obsSeg = registrosSegmentos
          .filter(
            (r) =>
              r.productoId === prod.id &&
              r.diaSemanaIso === dow &&
              r.franjaId === franja.id
          )
          .map((r) => ({ fechaKey: r.fechaKey, unidades: r.unidades }));

        const pEst = predecirSegmentoEstadistico(
          obsSeg,
          obsProd,
          fechaObj
        ).unidadesEstimadas;

        const pRf = redondear1(
          modeloRfCompleto.predict(
            construirFeaturesDemanda({
              registrosSegmentos,
              productIndexMap,
              categoriaIndexMap,
              productoId: prod.id,
              categoriaId: prod.categoriaId,
              fechaKey: fechaObj,
              diaSemanaIso: dow,
              franjaId: franja.id,
              franjaIndex: idxFranja(franja.id),
              precioVentaActual: prod.precioVenta,
            })
          )
        );

        const ganadorUnid = modeloGanador === "RANDOM_FOREST" ? pRf : pEst;
        sumEst = redondear1(sumEst + pEst);
        sumRf = redondear1(sumRf + pRf);
        importeGanador = redondear2(
          importeGanador + ganadorUnid * prod.precioVenta
        );

        if (offset === 0) {
          demandaMananaPorProd.set(
            prod.id,
            redondear1((demandaMananaPorProd.get(prod.id) ?? 0) + ganadorUnid)
          );
          topMananaPrep.push({
            producto: prod.nombre,
            franja: franja.etiqueta,
            unidades: ganadorUnid,
            diaNombre,
          });
        }
      }
    }

    proyeccionExperimental7Dias.push({
      fechaLima: fechaObj,
      diaNombre,
      unidadesEstimadasEstadistico: sumEst,
      unidadesEstimadasRandomForest: sumRf,
      importeEstimadoGanador: importeGanador,
    });
  }

  const recomendacionesExperimentales: ResultadoLaboratorioExperimental["recomendacionesExperimentales"] =
    [];

  for (const item of topMananaPrep
    .sort((a, b) => b.unidades - a.unidades)
    .slice(0, 3)) {
    recomendacionesExperimentales.push({
      id: `exp-prep-${item.producto}-${item.franja}`,
      tipo: "PREPARACION",
      prioridad: "MEDIA",
      etiqueta: "EXPERIMENTAL · SIMULADO",
      titulo: `Preparación sugerida [SIMULADO]: ${item.producto}`,
      detalle: `Estimación experimental de ${item.unidades} u. para ${item.diaNombre} en ${item.franja}.`,
    });
  }

  for (const prod of PRODUCTOS_EXPERIMENTALES.filter((p) => p.controlaStock)) {
    const estUnid = demandaMananaPorProd.get(prod.id) ?? 0;
    if (estUnid > prod.stockActual) {
      recomendacionesExperimentales.push({
        id: `exp-stock-${prod.id}`,
        tipo: "INVENTARIO",
        prioridad: "ALTA",
        etiqueta: "EXPERIMENTAL · SIMULADO",
        titulo: `Alerta experimental de stock: ${prod.nombre}`,
        detalle: `Stock simulado (${prod.stockActual} u.) menor a la demanda proyectada para el día (${estUnid} u.).`,
      });
    }
  }

  recomendacionesExperimentales.push({
    id: "exp-gate-ml",
    tipo: "MODELO",
    prioridad: "INFO",
    etiqueta: "EXPERIMENTAL · SIMULADO",
    titulo: rfSupera
      ? "Criterio de promoción cumplido en simulación"
      : "Compuerta de calidad: se conserva el Modelo Estadístico",
    detalle: rfSupera
      ? `Random Forest redujo el MAE en ${diferenciaMaePct}% frente al modelo estadístico sobre Prueba Final.`
      : `En el dataset simulado con estacionalidad regular + tendencia (+22%), el Modelo Estadístico obtuvo MAE ${metricsEst.mae} (WAPE ${metricsEst.wape}%) frente a MAE ${evalRf.mae} (WAPE ${evalRf.wape}%) de Random Forest. Por diseño seguro, SmartFast AI NO activa Random Forest si no supera al baseline.`,
  });

  const tiempoEntrenamientoMs = Date.now() - tInicio;
  const maxFeatures = Math.max(
    2,
    Math.min(
      DICCIONARIO_VARIABLES_ML.length,
      Math.ceil(DICCIONARIO_VARIABLES_ML.length * 0.65)
    )
  );
  const totalMuestras = samples.length;

  return {
    esExperimental: true,
    etiquetaEntorno: "EXPERIMENTAL · DATOS SINTÉTICOS SIMULADOS (NO PRODUCCIÓN)",
    aviso:
      "Todos los valores de esta pestaña corresponden a un experimento aislado en memoria con datos sintéticos simulados. No provienen de Neon ni modifican la operación real.",
    generadoEnLima: `${hoyLimaKey} ${String(hoyLimaPartes.hour).padStart(
      2,
      "0"
    )}:${String(hoyLimaPartes.minute).padStart(2, "0")}:${String(
      hoyLimaPartes.second
    ).padStart(2, "0")}`,
    tiempoEntrenamientoMs,
    dataset: {
      diasSimulados,
      fechaInicioLima,
      fechaFinLima,
      pedidosGeneradosTotales,
      pedidosValidos,
      pedidosAnuladosExcluidos,
      detallesValidos,
      unidadesTotales,
      registrosSegmentoDiaFranja: samples.length,
      productosSimulados: PRODUCTOS_EXPERIMENTALES.map((p) => ({
        codigo: p.codigo,
        nombre: p.nombre,
        categoria: p.categoriaNombre,
        precioVenta: p.precioVenta,
        unidadesTotales: unidadesPorProducto.get(p.id) ?? 0,
      })),
    },
    divisionTemporal: {
      esquema: "WALK_FORWARD_3_VIAS",
      entrenamiento: {
        inicioLima: fechasTrain[0],
        finLima: fechasTrain[fechasTrain.length - 1],
        dias: evalRf.diasEntrenamiento,
        muestras: evalRf.muestrasEntrenamiento,
        porcentaje: Math.round(
          (evalRf.muestrasEntrenamiento / totalMuestras) * 100
        ),
      },
      validacion: {
        inicioLima: fechasVal[0],
        finLima: fechasVal[fechasVal.length - 1],
        dias: evalRf.diasValidacion,
        muestras: evalRf.muestrasValidacion,
        porcentaje: Math.round(
          (evalRf.muestrasValidacion / totalMuestras) * 100
        ),
      },
      pruebaFinal: {
        inicioLima: evalRf.fechasPruebaFinal[0],
        finLima:
          evalRf.fechasPruebaFinal[evalRf.fechasPruebaFinal.length - 1],
        dias: evalRf.diasPruebaFinal,
        muestras: evalRf.muestrasPruebaFinal,
        porcentaje: Math.round(
          (evalRf.muestrasPruebaFinal / totalMuestras) * 100
        ),
      },
    },
    hiperparametros: {
      seleccionados: evalRf.hiperparametros,
      arbolesEnBosque: evalRf.hiperparametros.nEstimators,
      maxFeaturesPorNodo: maxFeatures,
      grillaEvaluadaEnValidacion: grillaResultados.map((g) => ({
        configuracion: g.configuracion,
        maeValidacion: g.maeValidacion,
        rmseValidacion: g.rmseValidacion,
        wapeValidacion: g.wapeValidacion,
        seleccionada:
          g.hp.nEstimators === evalRf.hiperparametros.nEstimators &&
          g.hp.maxDepth === evalRf.hiperparametros.maxDepth &&
          g.hp.minSamplesSplit === evalRf.hiperparametros.minSamplesSplit,
      })),
    },
    comparacionModelos: {
      estadistico: {
        nombre: "Modelo Estadístico Estacional Ponderado",
        mae: metricsEst.mae,
        rmse: metricsEst.rmse,
        wape: metricsEst.wape,
      },
      randomForest: {
        nombre: "Random Forest Regressor (TypeScript)",
        maeValidacion: evalRf.maeValidacion,
        rmseValidacion: evalRf.rmseValidacion,
        wapeValidacion: evalRf.wapeValidacion,
        mae: evalRf.mae,
        rmse: evalRf.rmse,
        wape: evalRf.wape,
      },
      modeloGanador,
      diferenciaMaePct,
      activariaEnProduccion: rfSupera,
      explicacionResultado: rfSupera
        ? `Random Forest Regressor superó al baseline estadístico en MAE (${evalRf.mae} vs ${metricsEst.mae}), RMSE (${evalRf.rmse} vs ${metricsEst.rmse}) y WAPE (${evalRf.wape}% vs ${metricsEst.wape}%).`
        : `El Modelo Estadístico Estacional mantuvo menor error sobre Prueba Final (MAE ${metricsEst.mae}, RMSE ${metricsEst.rmse}, WAPE ${metricsEst.wape}%) frente a Random Forest (MAE ${evalRf.mae}, RMSE ${evalRf.rmse}, WAPE ${evalRf.wape}%). Al existir tendencia creciente (+22%), las hojas del bosque promedian valores pasados mientras el suavizado semanal se adapta más rápido; por ello la compuerta de SmartFast AI mantiene bloqueada la activación automática de Random Forest.`,
    },
    ejemplosPredicciones,
    proyeccionExperimental7Dias,
    recomendacionesExperimentales,
    explicabilidad: {
      mecanismoRandomForest: [
        {
          paso: "1. Bootstrap",
          titulo: "Muestreo con reemplazo por árbol",
          descripcion: `Cada uno de los ${evalRf.hiperparametros.nEstimators} árboles se entrena sobre una muestra bootstrap distinta generada de forma determinista con semilla fija (seed=${evalRf.hiperparametros.seed}) para reducir la varianza.`,
        },
        {
          paso: "2. Selección de variables",
          titulo: "Subconjunto aleatorio por división",
          descripcion: `En cada nodo interno solo se evalúan ${maxFeatures} de las ${DICCIONARIO_VARIABLES_ML.length} variables predictivas, descorrelacionando los árboles frente a variables dominantes como lag7 o mediaMovil7d.`,
        },
        {
          paso: "3. Construcción de árboles",
          titulo: "Partición CART por reducción de varianza (SSE)",
          descripcion: `Cada nodo selecciona la variable y umbral que maximizan la reducción de la Suma de Errores Cuadráticos (O(n log n) con sumas prefijas) hasta alcanzar profundidad máxima ${evalRf.hiperparametros.maxDepth} o mínimo ${evalRf.hiperparametros.minSamplesSplit} muestras.`,
        },
        {
          paso: "4. Agregación",
          titulo: "Promedio del ensamble",
          descripcion:
            "Para predecir la demanda de un plato en una franja futura, la entrada recorre todos los árboles del bosque y el resultado final es el promedio no negativo de sus hojas.",
        },
        {
          paso: "5. División temporal",
          titulo: "Validación walk-forward estricta (sin fuga futura)",
          descripcion:
            "Los días se ordenan cronológicamente: ~60% Entrenamiento, ~20% Validación (ajuste de hiperparámetros) y ~20% Prueba Final intacta. Nunca se mezclan fechas futuras con pasadas.",
        },
      ],
      variablesPredictivas: DICCIONARIO_VARIABLES_ML,
    },
  };
}
