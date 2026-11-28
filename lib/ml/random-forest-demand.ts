/**
 * Pure TypeScript Random Forest Regressor for SmartFast AI.
 * - O(n log n) exact variance-reduction CART splitter per candidate feature
 * - Strict chronological 3-way split (Train -> Validation -> Final Test)
 * - Evaluation metrics: MAE, RMSE, and WAPE (%)
 * Compatible with Vercel Serverless / Node.js without external Python runtime.
 */

export type RandomForestSample = {
  fechaKey: string;
  features: number[];
  target: number;
};

export type RandomForestHyperparams = {
  nEstimators: number;
  maxDepth: number;
  minSamplesSplit: number;
  seed: number;
};

export type ErrorMetrics = {
  mae: number;
  rmse: number;
  wape: number;
};

export type RandomForestEvaluationResult = {
  muestrasEntrenamiento: number;
  muestrasValidacion: number;
  muestrasPruebaFinal: number;
  diasEntrenamiento: number;
  diasValidacion: number;
  diasPruebaFinal: number;
  maeValidacion: number;
  rmseValidacion: number;
  wapeValidacion: number;
  mae: number;
  rmse: number;
  wape: number;
  hiperparametros: RandomForestHyperparams;
  fechasPruebaFinal: string[];
  realesPruebaFinal: number[];
  predichosPruebaFinal: number[];
  modelo: RandomForestDemandRegressor;
};

type TreeNode =
  | {
      esHoja: true;
      valor: number;
    }
  | {
      esHoja: false;
      featureIndex: number;
      umbral: number;
      izquierda: TreeNode;
      derecha: TreeNode;
    };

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

function promedio(valores: number[]): number {
  if (valores.length === 0) return 0;
  let suma = 0;
  for (const v of valores) suma += v;
  return suma / valores.length;
}

function sseDesdeSumas(sum: number, sumSq: number, count: number): number {
  if (count <= 1) return 0;
  return Math.max(0, sumSq - (sum * sum) / count);
}

function seleccionarFeaturesAleatorios(
  totalFeatures: number,
  maxFeatures: number,
  rng: () => number
): number[] {
  const indices = Array.from({ length: totalFeatures }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, maxFeatures);
}

function construirArbol(
  filas: RandomForestSample[],
  profundidad: number,
  maxDepth: number,
  minSamplesSplit: number,
  maxFeatures: number,
  rng: () => number
): TreeNode {
  const n = filas.length;
  let totalSum = 0;
  let totalSumSq = 0;
  for (const f of filas) {
    totalSum += f.target;
    totalSumSq += f.target * f.target;
  }
  const valorHoja = n > 0 ? totalSum / n : 0;

  if (
    profundidad >= maxDepth ||
    n < minSamplesSplit ||
    sseDesdeSumas(totalSum, totalSumSq, n) < 1e-9
  ) {
    return { esHoja: true, valor: valorHoja };
  }

  const numFeatures = filas[0]?.features.length ?? 0;
  if (numFeatures === 0) {
    return { esHoja: true, valor: valorHoja };
  }

  const featuresCandidatos = seleccionarFeaturesAleatorios(
    numFeatures,
    maxFeatures,
    rng
  );

  let mejorFeature = -1;
  let mejorUmbral = 0;
  let mejorSseTotal = Number.POSITIVE_INFINITY;

  for (const featureIndex of featuresCandidatos) {
    const ordenados = filas
      .map((f) => ({ x: f.features[featureIndex], y: f.target }))
      .sort((a, b) => a.x - b.x);

    let sumL = 0;
    let sumSqL = 0;

    for (let i = 0; i < n - 1; i += 1) {
      const curr = ordenados[i];
      const next = ordenados[i + 1];
      sumL += curr.y;
      sumSqL += curr.y * curr.y;

      // Only split strictly between distinct feature values
      if (curr.x >= next.x) continue;

      const countL = i + 1;
      const countR = n - countL;
      const sumR = totalSum - sumL;
      const sumSqR = totalSumSq - sumSqL;

      const sseTotal =
        sseDesdeSumas(sumL, sumSqL, countL) +
        sseDesdeSumas(sumR, sumSqR, countR);

      if (sseTotal < mejorSseTotal) {
        mejorSseTotal = sseTotal;
        mejorFeature = featureIndex;
        mejorUmbral = (curr.x + next.x) / 2;
      }
    }
  }

  if (mejorFeature === -1) {
    return { esHoja: true, valor: valorHoja };
  }

  const izquierdaFilas: RandomForestSample[] = [];
  const derechaFilas: RandomForestSample[] = [];
  for (const fila of filas) {
    if (fila.features[mejorFeature] <= mejorUmbral) {
      izquierdaFilas.push(fila);
    } else {
      derechaFilas.push(fila);
    }
  }

  if (izquierdaFilas.length === 0 || derechaFilas.length === 0) {
    return { esHoja: true, valor: valorHoja };
  }

  return {
    esHoja: false,
    featureIndex: mejorFeature,
    umbral: mejorUmbral,
    izquierda: construirArbol(
      izquierdaFilas,
      profundidad + 1,
      maxDepth,
      minSamplesSplit,
      maxFeatures,
      rng
    ),
    derecha: construirArbol(
      derechaFilas,
      profundidad + 1,
      maxDepth,
      minSamplesSplit,
      maxFeatures,
      rng
    ),
  };
}

function predecirArbol(nodo: TreeNode, features: number[]): number {
  let actual = nodo;
  while (!actual.esHoja) {
    actual =
      features[actual.featureIndex] <= actual.umbral
        ? actual.izquierda
        : actual.derecha;
  }
  return actual.valor;
}

export class RandomForestDemandRegressor {
  private readonly params: RandomForestHyperparams;
  private arboles: TreeNode[] = [];

  constructor(
    params: RandomForestHyperparams = {
      nEstimators: 30,
      maxDepth: 7,
      minSamplesSplit: 4,
      seed: 20261127,
    }
  ) {
    this.params = params;
  }

  getHyperparams(): RandomForestHyperparams {
    return { ...this.params };
  }

  getTreeCount(): number {
    return this.arboles.length;
  }

  fit(muestras: RandomForestSample[]): void {
    this.arboles = [];
    if (muestras.length === 0) return;

    const numFeatures = muestras[0].features.length;
    const maxFeatures = Math.max(
      2,
      Math.min(numFeatures, Math.ceil(numFeatures * 0.65))
    );
    const rng = mulberry32(this.params.seed);

    for (let t = 0; t < this.params.nEstimators; t += 1) {
      const bootstrap: RandomForestSample[] = [];
      for (let i = 0; i < muestras.length; i += 1) {
        const idx = Math.floor(rng() * muestras.length);
        bootstrap.push(muestras[idx]);
      }

      const arbol = construirArbol(
        bootstrap,
        0,
        this.params.maxDepth,
        this.params.minSamplesSplit,
        maxFeatures,
        rng
      );
      this.arboles.push(arbol);
    }
  }

  predict(features: number[]): number {
    if (this.arboles.length === 0) return 0;
    const vals = new Array<number>(this.arboles.length);
    for (let i = 0; i < this.arboles.length; i += 1) {
      vals[i] = predecirArbol(this.arboles[i], features);
    }
    return Math.max(0, promedio(vals));
  }
}

export function calcularMetricasError(
  reales: number[],
  predichos: number[]
): ErrorMetrics {
  const n = Math.min(reales.length, predichos.length);
  if (n === 0) {
    return { mae: 0, rmse: 0, wape: 0 };
  }

  let sumaAbsError = 0;
  let sumaSqError = 0;
  let sumaAbsReal = 0;

  for (let i = 0; i < n; i += 1) {
    const err = reales[i] - predichos[i];
    sumaAbsError += Math.abs(err);
    sumaSqError += err * err;
    sumaAbsReal += Math.abs(reales[i]);
  }

  return {
    mae: Math.round((sumaAbsError / n) * 1000) / 1000,
    rmse: Math.round(Math.sqrt(sumaSqError / n) * 1000) / 1000,
    wape:
      sumaAbsReal > 0
        ? Math.round((sumaAbsError / sumaAbsReal) * 10000) / 100
        : 0,
  };
}

export type TemporalSplitDates = {
  fechasTrain: string[];
  fechasVal: string[];
  fechasTestFinal: string[];
};

export function construirSplitCronologico3Vias(
  fechasUnicasOrdenadas: string[]
): TemporalSplitDates | null {
  const n = fechasUnicasOrdenadas.length;
  if (n < 12) {
    return null;
  }

  const cutVal = Math.max(4, Math.floor(n * 0.6));
  const cutTest = Math.max(cutVal + 2, Math.floor(n * 0.8));

  if (cutTest >= n) {
    return null;
  }

  return {
    fechasTrain: fechasUnicasOrdenadas.slice(0, cutVal),
    fechasVal: fechasUnicasOrdenadas.slice(cutVal, cutTest),
    fechasTestFinal: fechasUnicasOrdenadas.slice(cutTest),
  };
}

/**
 * Strict chronological 3-way temporal evaluation:
 * 1) Tune RF hyperparameters on Train (~60%) -> Validation (~20%).
 * 2) Retrain best hyperparameters on Train + Validation (~80%).
 * 3) Evaluate once on unseen Final Test holdout (~20%) without future leakage.
 */
export function evaluarRandomForestTemporal(
  muestrasOrdenadasPorFecha: RandomForestSample[],
  candidatos?: RandomForestHyperparams[]
): RandomForestEvaluationResult | null {
  const fechasDistintas = Array.from(
    new Set(muestrasOrdenadasPorFecha.map((m) => m.fechaKey))
  ).sort();

  const split = construirSplitCronologico3Vias(fechasDistintas);
  if (!split) {
    return null;
  }

  const setTrain = new Set(split.fechasTrain);
  const setVal = new Set(split.fechasVal);
  const setTestFinal = new Set(split.fechasTestFinal);

  const train = muestrasOrdenadasPorFecha.filter((m) => setTrain.has(m.fechaKey));
  const val = muestrasOrdenadasPorFecha.filter((m) => setVal.has(m.fechaKey));
  const trainPlusVal = muestrasOrdenadasPorFecha.filter(
    (m) => setTrain.has(m.fechaKey) || setVal.has(m.fechaKey)
  );
  const testFinal = muestrasOrdenadasPorFecha.filter((m) =>
    setTestFinal.has(m.fechaKey)
  );

  if (train.length < 15 || val.length < 5 || testFinal.length < 5) {
    return null;
  }

  const grilla: RandomForestHyperparams[] = candidatos ?? [
    { nEstimators: 25, maxDepth: 5, minSamplesSplit: 4, seed: 20261127 },
    { nEstimators: 30, maxDepth: 7, minSamplesSplit: 4, seed: 20261127 },
    { nEstimators: 35, maxDepth: 9, minSamplesSplit: 3, seed: 20261127 },
  ];

  let mejorParams = grilla[0];
  let mejorValMetrics: ErrorMetrics = {
    mae: Number.POSITIVE_INFINITY,
    rmse: Number.POSITIVE_INFINITY,
    wape: Number.POSITIVE_INFINITY,
  };

  for (const params of grilla) {
    const candidato = new RandomForestDemandRegressor(params);
    candidato.fit(train);
    const valPred = val.map((v) => candidato.predict(v.features));
    const valMetrics = calcularMetricasError(
      val.map((v) => v.target),
      valPred
    );

    if (
      valMetrics.rmse < mejorValMetrics.rmse ||
      (valMetrics.rmse === mejorValMetrics.rmse &&
        valMetrics.mae < mejorValMetrics.mae)
    ) {
      mejorValMetrics = valMetrics;
      mejorParams = params;
    }
  }

  const modeloHoldout = new RandomForestDemandRegressor(mejorParams);
  modeloHoldout.fit(trainPlusVal);

  const realesTestFinal = testFinal.map((t) => t.target);
  const predichosTestFinal = testFinal.map((t) =>
    modeloHoldout.predict(t.features)
  );
  const testMetrics = calcularMetricasError(realesTestFinal, predichosTestFinal);

  return {
    muestrasEntrenamiento: train.length,
    muestrasValidacion: val.length,
    muestrasPruebaFinal: testFinal.length,
    diasEntrenamiento: split.fechasTrain.length,
    diasValidacion: split.fechasVal.length,
    diasPruebaFinal: split.fechasTestFinal.length,
    maeValidacion: mejorValMetrics.mae,
    rmseValidacion: mejorValMetrics.rmse,
    wapeValidacion: mejorValMetrics.wape,
    mae: testMetrics.mae,
    rmse: testMetrics.rmse,
    wape: testMetrics.wape,
    hiperparametros: mejorParams,
    fechasPruebaFinal: split.fechasTestFinal,
    realesPruebaFinal: realesTestFinal,
    predichosPruebaFinal: predichosTestFinal,
    modelo: modeloHoldout,
  };
}
