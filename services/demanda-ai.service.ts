import {
  EstadoAtencion,
  EstadoDetallePedido,
  EstadoPedido,
} from "@/app/generated/prisma/client";
import {
  calcularDiasCalendarioInclusive,
  desplazarFechaKeyLima,
  formatearFechaHoraLima,
  obtenerDiaSemanaIsoDesdeFechaKey,
  obtenerFranjaHorariaLima,
  obtenerNombreDiaIso,
  obtenerPartesFechaLima,
  obtenerVentanaHistoricaLima,
} from "@/lib/ai-date";
import {
  construirFeaturesDemanda,
  FRANJAS_OPERATIVAS,
  idxFranja,
  predecirSegmentoEstadistico,
  redondear1,
  redondear2,
  type RegistroProductoDiaFranja,
} from "@/lib/ml/demanda-features";
import {
  calcularMetricasError,
  evaluarRandomForestTemporal,
  RandomForestDemandRegressor,
  type ErrorMetrics,
  type RandomForestSample,
} from "@/lib/ml/random-forest-demand";
import { analyticsDemandaRepository } from "@/repositories/analytics-demanda.repository";
import type {
  DemandaPorDiaAI,
  DemandaPorDiaSemanaAI,
  DemandaPorHoraAI,
  DemandaPorOrigenAI,
  DiagnosticoDemandaAIResponse,
  EstadoMadurezAI,
  PrediccionDiaAI,
  PrediccionesDemandaAI,
  PrediccionSegmentoProductoAI,
  ProductoDemandaAI,
  RecomendacionOperativaAI,
  UmbralesMadurezAI,
  ValidacionModeloAI,
} from "@/types/demanda-ai";

export const UMBRALES_SMARTFAST_AI: UmbralesMadurezAI = {
  minDiasEstadistico: 14,
  minPedidosEstadistico: 50,
  minDiasMachineLearning: 60,
  minPedidosMachineLearning: 300,
  minObservacionesSegmento: 3,
};

const VENTANA_POR_DEFECTO_DIAS = 180;
const HORIZONTE_PREDICCION_DIAS = 7;

type ProductoInfoInterna = {
  id: string;
  codigo: string;
  nombre: string;
  categoriaId: string;
  categoriaNombre: string;
  activo: boolean;
  disponible: boolean;
  controlaStock: boolean;
  stockActual: number;
  stockMinimo: number;
  precioVenta: number;
};

export class DemandaAiService {
  async analizarDemanda(
    sucursalId: string,
    options?: { diasVentana?: number }
  ): Promise<DiagnosticoDemandaAIResponse> {
    const ahora = new Date();
    const diasVentana = options?.diasVentana ?? VENTANA_POR_DEFECTO_DIAS;
    const ventana = obtenerVentanaHistoricaLima(diasVentana, ahora);

    const raw =
      await analyticsDemandaRepository.obtenerDatosHistoricosDemanda(
        sucursalId,
        ventana.desdeUtc,
        ventana.hastaUtc
      );

    // 1. Exact counts from Pedido summary (including ANULADO for transparency)
    let pedidosRegistradosTotales = 0;
    let pedidosCompletados = 0;
    let pedidosCancelados = 0;
    let pedidosEnCurso = 0;

    for (const grupo of raw.resumenPedidosPorEstadoYOrigen) {
      const count = grupo._count._all;
      pedidosRegistradosTotales += count;
      if (grupo.estado === EstadoPedido.ENTREGADO) {
        pedidosCompletados += count;
      } else if (grupo.estado === EstadoPedido.ANULADO) {
        pedidosCancelados += count;
      } else {
        pedidosEnCurso += count;
      }
    }

    // 2. Catalog map
    const catalogoMap = new Map<string, ProductoInfoInterna>();
    let productosCatalogoActivos = 0;

    for (const p of raw.productosCatalogo) {
      if (p.activo) productosCatalogoActivos += 1;
      catalogoMap.set(p.id, {
        id: p.id,
        codigo: p.codigo,
        nombre: p.nombre,
        categoriaId: p.categoria.id,
        categoriaNombre: p.categoria.nombre,
        activo: p.activo,
        disponible: p.disponible,
        controlaStock: p.controlaStock,
        stockActual: Number(p.stockActual),
        stockMinimo: Number(p.stockMinimo),
        precioVenta: Number(p.precioVenta),
      });
    }

    // 3. Separate payments ("ventas efectivamente cobradas") strictly from ordered demand
    const pagosPorDiaLima = new Map<string, { monto: number; count: number }>();
    const pagosPorHoraLima = new Map<number, number>();
    let ventasCobradasTotal = 0;

    for (const pago of raw.pagosCobrados) {
      const monto = Number(pago.monto);
      if (!Number.isFinite(monto) || monto <= 0) continue;

      ventasCobradasTotal = redondear2(ventasCobradasTotal + monto);
      const partesPago = obtenerPartesFechaLima(pago.fechaPago);

      const diaActual = pagosPorDiaLima.get(partesPago.fechaKey) ?? {
        monto: 0,
        count: 0,
      };
      diaActual.monto = redondear2(diaActual.monto + monto);
      diaActual.count += 1;
      pagosPorDiaLima.set(partesPago.fechaKey, diaActual);

      pagosPorHoraLima.set(
        partesPago.hour,
        redondear2((pagosPorHoraLima.get(partesPago.hour) ?? 0) + monto)
      );
    }

    // 4. Atencion counts (exclude empty open sessions without orders from demand)
    let atencionesTotales = 0;
    let atencionesPagadasOCerradas = 0;
    for (const g of raw.resumenAtencionesPorEstado) {
      atencionesTotales += g._count._all;
      if (
        g.estado === EstadoAtencion.PAGADA ||
        g.estado === EstadoAtencion.CERRADA
      ) {
        atencionesPagadasOCerradas += g._count._all;
      }
    }

    // 5. Filter valid non-cancelled orders & details and map everything to America/Lima
    let pedidosValidos = 0;
    let detallesValidos = 0;
    let detallesCancelados = 0;
    let unidadesVendidas = 0;
    let demandaComandadaTotal = 0;

    let primerPedidoUtc: Date | null = null;
    let ultimoPedidoUtc: Date | null = null;
    let primerPedidoFechaKey: string | null = null;
    let ultimoPedidoFechaKey: string | null = null;

    const diasConDatosSet = new Set<string>();
    const productosVendidosSet = new Set<string>();

    const porProductoMap = new Map<
      string,
      ProductoDemandaAI & { pedidosIds: Set<string> }
    >();
    const porDiaMap = new Map<string, DemandaPorDiaAI>();
    const porHoraMap = new Map<number, DemandaPorHoraAI>();
    const porDiaSemanaMap = new Map<number, DemandaPorDiaSemanaAI>();
    const porOrigenMap = new Map<
      string,
      { pedidosValidos: number; demandaComandada: number }
    >();
    const segmentosDiaFranjaMap = new Map<string, RegistroProductoDiaFranja>();

    for (let h = 0; h < 24; h += 1) {
      const franja = obtenerFranjaHorariaLima(h);
      porHoraMap.set(h, {
        hora: h,
        etiqueta: `${String(h).padStart(2, "0")}:00`,
        franjaId: franja.id,
        franjaEtiqueta: franja.etiqueta,
        pedidosValidos: 0,
        unidadesVendidas: 0,
        demandaComandada: 0,
        ventasCobradas: pagosPorHoraLima.get(h) ?? 0,
      });
    }

    for (let d = 1; d <= 7; d += 1) {
      const { corto, largo } = obtenerNombreDiaIso(d);
      porDiaSemanaMap.set(d, {
        diaSemanaIso: d,
        diaCorto: corto,
        diaLargo: largo,
        pedidosValidos: 0,
        unidadesVendidas: 0,
        demandaComandada: 0,
      });
    }

    for (const pedido of raw.pedidosNoAnulados) {
      const detallesActivos = pedido.detalles.filter((d) => {
        if (d.estado === EstadoDetallePedido.ANULADO) {
          detallesCancelados += 1;
          return false;
        }
        return Number(d.cantidad) > 0;
      });

      const subtotalPedido = Number(pedido.subtotal);
      if (detallesActivos.length === 0 || subtotalPedido <= 0) {
        continue;
      }

      pedidosValidos += 1;
      const partes = obtenerPartesFechaLima(pedido.fechaPedido);
      diasConDatosSet.add(partes.fechaKey);

      if (!primerPedidoUtc || pedido.fechaPedido < primerPedidoUtc) {
        primerPedidoUtc = pedido.fechaPedido;
        primerPedidoFechaKey = partes.fechaKey;
      }
      if (!ultimoPedidoUtc || pedido.fechaPedido > ultimoPedidoUtc) {
        ultimoPedidoUtc = pedido.fechaPedido;
        ultimoPedidoFechaKey = partes.fechaKey;
      }

      let unidadesPedido = 0;
      let importePedidoDetalles = 0;

      for (const det of detallesActivos) {
        const cant = Number(det.cantidad);
        const imp = Number(det.subtotal);
        detallesValidos += 1;
        unidadesPedido += cant;
        importePedidoDetalles += imp;
        unidadesVendidas += cant;
        productosVendidosSet.add(det.productoId);

        const infoCatalogo = catalogoMap.get(det.productoId);
        const prodActual = porProductoMap.get(det.productoId) ?? {
          productoId: det.productoId,
          codigo: det.producto.codigo,
          nombre: det.producto.nombre,
          categoriaNombre: det.producto.categoria.nombre,
          activo: det.producto.activo,
          disponible: det.producto.disponible,
          controlaStock: det.producto.controlaStock,
          stockActual: Number(det.producto.stockActual),
          stockMinimo: Number(det.producto.stockMinimo),
          precioVentaActual: Number(det.producto.precioVenta),
          frecuenciaPedidos: 0,
          frecuenciaLineas: 0,
          cantidadVendida: 0,
          importeVendido: 0,
          participacionUnidadesPct: 0,
          pedidosIds: new Set<string>(),
        };

        prodActual.frecuenciaLineas += 1;
        prodActual.pedidosIds.add(pedido.id);
        prodActual.frecuenciaPedidos = prodActual.pedidosIds.size;
        prodActual.cantidadVendida =
          Math.round((prodActual.cantidadVendida + cant) * 1000) / 1000;
        prodActual.importeVendido = redondear2(prodActual.importeVendido + imp);
        porProductoMap.set(det.productoId, prodActual);

        // Segment accumulator (productoId + fechaLima + franjaHoraria)
        const segKey = `${det.productoId}|${partes.fechaKey}|${partes.franjaId}`;
        const segActual = segmentosDiaFranjaMap.get(segKey) ?? {
          productoId: det.productoId,
          codigo: det.producto.codigo,
          nombre: det.producto.nombre,
          categoriaId: infoCatalogo?.categoriaId ?? det.producto.categoria.id,
          categoriaNombre: det.producto.categoria.nombre,
          precioVentaActual: Number(det.producto.precioVenta),
          controlaStock: det.producto.controlaStock,
          stockActual: Number(det.producto.stockActual),
          stockMinimo: Number(det.producto.stockMinimo),
          fechaKey: partes.fechaKey,
          diaSemanaIso: partes.diaSemanaIso,
          franjaId: partes.franjaId,
          franjaIndex: idxFranja(partes.franjaId),
          franjaEtiqueta: partes.franjaEtiqueta,
          unidades: 0,
          importe: 0,
          pedidosCount: 0,
          sumaHoraPonderada: 0,
        };
        segActual.unidades += cant;
        segActual.importe = redondear2(segActual.importe + imp);
        segActual.pedidosCount += 1;
        segActual.sumaHoraPonderada += partes.hour * cant;
        segmentosDiaFranjaMap.set(segKey, segActual);
      }

      const importePedidoFinal = redondear2(importePedidoDetalles);
      demandaComandadaTotal = redondear2(
        demandaComandadaTotal + importePedidoFinal
      );

      // Daily aggregate in America/Lima
      const pagoDia = pagosPorDiaLima.get(partes.fechaKey);
      const diaActual = porDiaMap.get(partes.fechaKey) ?? {
        fechaLima: partes.fechaKey,
        diaSemanaIso: partes.diaSemanaIso,
        diaCorto: partes.diaCorto,
        diaLargo: partes.diaLargo,
        pedidosValidos: 0,
        pedidosCompletados: 0,
        pedidosCancelados: 0,
        unidadesVendidas: 0,
        demandaComandada: 0,
        ventasCobradas: pagoDia?.monto ?? 0,
        pagosRegistrados: pagoDia?.count ?? 0,
      };
      diaActual.pedidosValidos += 1;
      if (pedido.estado === EstadoPedido.ENTREGADO) {
        diaActual.pedidosCompletados += 1;
      }
      diaActual.unidadesVendidas =
        Math.round((diaActual.unidadesVendidas + unidadesPedido) * 1000) / 1000;
      diaActual.demandaComandada = redondear2(
        diaActual.demandaComandada + importePedidoFinal
      );
      porDiaMap.set(partes.fechaKey, diaActual);

      // Hourly aggregate in America/Lima
      const horaActual = porHoraMap.get(partes.hour)!;
      horaActual.pedidosValidos += 1;
      horaActual.unidadesVendidas =
        Math.round((horaActual.unidadesVendidas + unidadesPedido) * 1000) / 1000;
      horaActual.demandaComandada = redondear2(
        horaActual.demandaComandada + importePedidoFinal
      );

      // Day of week aggregate
      const dowActual = porDiaSemanaMap.get(partes.diaSemanaIso)!;
      dowActual.pedidosValidos += 1;
      dowActual.unidadesVendidas =
        Math.round((dowActual.unidadesVendidas + unidadesPedido) * 1000) / 1000;
      dowActual.demandaComandada = redondear2(
        dowActual.demandaComandada + importePedidoFinal
      );

      // Origin aggregate
      const origActual = porOrigenMap.get(pedido.origen) ?? {
        pedidosValidos: 0,
        demandaComandada: 0,
      };
      origActual.pedidosValidos += 1;
      origActual.demandaComandada = redondear2(
        origActual.demandaComandada + importePedidoFinal
      );
      porOrigenMap.set(pedido.origen, origActual);
    }

    // Include days that had payments but no valid orders (if any) in demandaPorDia
    for (const [fechaPagoKey, pagoDia] of pagosPorDiaLima.entries()) {
      if (!porDiaMap.has(fechaPagoKey)) {
        const dow = obtenerDiaSemanaIsoDesdeFechaKey(fechaPagoKey);
        const { corto, largo } = obtenerNombreDiaIso(dow);
        porDiaMap.set(fechaPagoKey, {
          fechaLima: fechaPagoKey,
          diaSemanaIso: dow,
          diaCorto: corto,
          diaLargo: largo,
          pedidosValidos: 0,
          pedidosCompletados: 0,
          pedidosCancelados: 0,
          unidadesVendidas: 0,
          demandaComandada: 0,
          ventasCobradas: pagoDia.monto,
          pagosRegistrados: pagoDia.count,
        });
      }
    }

    const unidadesTotalesRedondeadas = Math.round(unidadesVendidas * 1000) / 1000;

    const productosMayorDemanda: ProductoDemandaAI[] = Array.from(
      porProductoMap.values()
    )
      .map((prod) => ({
        productoId: prod.productoId,
        codigo: prod.codigo,
        nombre: prod.nombre,
        categoriaNombre: prod.categoriaNombre,
        activo: prod.activo,
        disponible: prod.disponible,
        controlaStock: prod.controlaStock,
        stockActual: prod.stockActual,
        stockMinimo: prod.stockMinimo,
        precioVentaActual: prod.precioVentaActual,
        frecuenciaPedidos: prod.frecuenciaPedidos,
        frecuenciaLineas: prod.frecuenciaLineas,
        cantidadVendida: prod.cantidadVendida,
        importeVendido: prod.importeVendido,
        participacionUnidadesPct:
          unidadesTotalesRedondeadas > 0
            ? redondear1((prod.cantidadVendida / unidadesTotalesRedondeadas) * 100)
            : 0,
      }))
      .sort(
        (a, b) =>
          b.cantidadVendida - a.cantidadVendida ||
          b.importeVendido - a.importeVendido
      );

    const demandaPorDia = Array.from(porDiaMap.values()).sort((a, b) =>
      a.fechaLima.localeCompare(b.fechaLima)
    );
    const demandaPorHora = Array.from(porHoraMap.values()).sort(
      (a, b) => a.hora - b.hora
    );
    const demandaPorDiaSemana = Array.from(porDiaSemanaMap.values()).sort(
      (a, b) => a.diaSemanaIso - b.diaSemanaIso
    );
    const demandaPorOrigen: DemandaPorOrigenAI[] = Array.from(
      porOrigenMap.entries()
    )
      .map(([origen, vals]) => ({
        origen,
        pedidosValidos: vals.pedidosValidos,
        demandaComandada: vals.demandaComandada,
        participacionPct:
          pedidosValidos > 0
            ? redondear1((vals.pedidosValidos / pedidosValidos) * 100)
            : 0,
      }))
      .sort((a, b) => b.pedidosValidos - a.pedidosValidos);

    // Period calculation
    const diasHistoricosConDatos = diasConDatosSet.size;
    const amplitudCalendarioDias =
      primerPedidoFechaKey && ultimoPedidoFechaKey
        ? calcularDiasCalendarioInclusive(primerPedidoFechaKey, ultimoPedidoFechaKey)
        : 0;
    const horasAbarcadas =
      primerPedidoUtc && ultimoPedidoUtc
        ? redondear1(
            Math.max(0, ultimoPedidoUtc.getTime() - primerPedidoUtc.getTime()) /
              (60 * 60 * 1000)
          )
        : 0;

    // Data maturity checks
    const diasFaltantesEstadistico = Math.max(
      0,
      UMBRALES_SMARTFAST_AI.minDiasEstadistico - diasHistoricosConDatos
    );
    const pedidosFaltantesEstadistico = Math.max(
      0,
      UMBRALES_SMARTFAST_AI.minPedidosEstadistico - pedidosValidos
    );
    const diasFaltantesML = Math.max(
      0,
      UMBRALES_SMARTFAST_AI.minDiasMachineLearning - diasHistoricosConDatos
    );
    const pedidosFaltantesML = Math.max(
      0,
      UMBRALES_SMARTFAST_AI.minPedidosMachineLearning - pedidosValidos
    );

    const progresoDiasPct = Math.min(
      100,
      redondear1(
        (diasHistoricosConDatos / UMBRALES_SMARTFAST_AI.minDiasEstadistico) * 100
      )
    );
    const progresoPedidosPct = Math.min(
      100,
      redondear1(
        (pedidosValidos / UMBRALES_SMARTFAST_AI.minPedidosEstadistico) * 100
      )
    );
    const progresoGeneralPct = Math.min(
      100,
      redondear1((progresoDiasPct + progresoPedidosPct) / 2)
    );

    const estadisticoHabilitado =
      diasHistoricosConDatos >= UMBRALES_SMARTFAST_AI.minDiasEstadistico &&
      pedidosValidos >= UMBRALES_SMARTFAST_AI.minPedidosEstadistico;

    const mlElegiblePorDatos =
      diasHistoricosConDatos >= UMBRALES_SMARTFAST_AI.minDiasMachineLearning &&
      pedidosValidos >= UMBRALES_SMARTFAST_AI.minPedidosMachineLearning;

    // Document real data quality issues found in current dataset
    const problemasCalidadDetectados: string[] = [];

    if (pedidosValidos < UMBRALES_SMARTFAST_AI.minPedidosEstadistico) {
      problemasCalidadDetectados.push(
        `Volumen muestral insuficiente: solo ${pedidosValidos} pedido(s) válido(s) registrados frente al mínimo de ${UMBRALES_SMARTFAST_AI.minPedidosEstadistico} para análisis estadístico.`
      );
    }

    if (diasHistoricosConDatos < UMBRALES_SMARTFAST_AI.minDiasEstadistico) {
      problemasCalidadDetectados.push(
        `Cobertura temporal insuficiente: solo ${diasHistoricosConDatos} día(s) con actividad en hora Lima frente al mínimo de ${UMBRALES_SMARTFAST_AI.minDiasEstadistico} días.`
      );
    }

    if (raw.pagosCobrados.length === 0 && pedidosValidos > 0) {
      problemasCalidadDetectados.push(
        `Ciclo de cobro incompleto: hay ${pedidosValidos} pedidos comandados (S/ ${demandaComandadaTotal.toFixed(
          2
        )}), pero 0 pagos registrados en Caja.`
      );
    }

    if (pedidosCompletados === 0 && pedidosValidos > 0) {
      problemasCalidadDetectados.push(
        `Ninguno de los pedidos válidos alcanzó estado ENTREGADO todavía.`
      );
    }

    if (raw.atencionesSinPedidos > 0) {
      problemasCalidadDetectados.push(
        `Se detectaron ${raw.atencionesSinPedidos} atención(es) sin pedidos asociados (excluidas de las métricas de demanda).`
      );
    }

    const vendidosInactivos = productosMayorDemanda.filter((p) => !p.activo).length;
    if (vendidosInactivos > 0) {
      problemasCalidadDetectados.push(
        `${vendidosInactivos} de ${productosMayorDemanda.length} producto(s) con ventas históricas están actualmente inactivos en la carta.`
      );
    }

    if (productosCatalogoActivos <= 1) {
      problemasCalidadDetectados.push(
        `Solo existe ${productosCatalogoActivos} producto activo en catálogo para futuras predicciones operativas.`
      );
    }

    const faltantes: string[] = [];
    if (pedidosFaltantesEstadistico > 0) {
      faltantes.push(
        `Faltan ${pedidosFaltantesEstadistico} pedidos válidos para habilitar el Modelo Estadístico (${pedidosValidos}/${UMBRALES_SMARTFAST_AI.minPedidosEstadistico}).`
      );
    }
    if (diasFaltantesEstadistico > 0) {
      faltantes.push(
        `Faltan ${diasFaltantesEstadistico} días calendario con ventas reales en hora Lima (${diasHistoricosConDatos}/${UMBRALES_SMARTFAST_AI.minDiasEstadistico}).`
      );
    }
    if (estadisticoHabilitado && !mlElegiblePorDatos) {
      if (pedidosFaltantesML > 0) {
        faltantes.push(
          `Faltan ${pedidosFaltantesML} pedidos válidos para evaluar Random Forest Regressor (${pedidosValidos}/${UMBRALES_SMARTFAST_AI.minPedidosMachineLearning}).`
        );
      }
      if (diasFaltantesML > 0) {
        faltantes.push(
          `Faltan ${diasFaltantesML} días históricos para evaluar Random Forest Regressor (${diasHistoricosConDatos}/${UMBRALES_SMARTFAST_AI.minDiasMachineLearning}).`
        );
      }
    }

    // 6. State execution: Stage 1 (no forecast), Stage 2 (Seasonal Statistical), Stage 3 (ML gate)
    let estado: EstadoMadurezAI = "RECOPILANDO_DATOS";
    let tituloEstado = "Estado 1 · Recopilando datos históricos";
    let mensajePrincipal =
      "SmartFast AI está recopilando información histórica para generar predicciones confiables";

    let predicciones: PrediccionesDemandaAI = {
      disponible: false,
      modeloUtilizado: "NINGUNO",
      motivoNoDisponible:
        "SmartFast AI está recopilando información histórica para generar predicciones confiables.",
      horizonteDias: HORIZONTE_PREDICCION_DIAS,
      prediccionDiaria: [],
      prediccionPorProductoSegmento: [],
      segmentosOmitidosPorMuestraInsuficiente: 0,
    };

    const recomendaciones: RecomendacionOperativaAI[] = [];

    let validacionModelo: ValidacionModeloAI = {
      estadoActual: "RECOPILANDO_DATOS",
      evaluacionEjecutada: false,
      diasEvaluacion: 0,
      muestrasEvaluadas: 0,
      esquemaValidacion: "PENDIENTE",
      estadistico: {
        habilitado: false,
        mae: null,
        rmse: null,
        wape: null,
        descripcion:
          "Modelo estacional ponderado por producto, día de semana y franja horaria (requiere >= 14 días y >= 50 pedidos válidos).",
      },
      randomForest: {
        arquitecturaLista: true,
        entrenado: false,
        activo: false,
        estado: "INACTIVO_SIN_DATOS_SUFICIENTES",
        requisitoMinDias: UMBRALES_SMARTFAST_AI.minDiasMachineLearning,
        requisitoMinPedidos: UMBRALES_SMARTFAST_AI.minPedidosMachineLearning,
        muestrasEntrenamiento: 0,
        muestrasValidacion: 0,
        muestrasPruebaFinal: 0,
        mae: null,
        rmse: null,
        wape: null,
        hiperparametrosSeleccionados: null,
        mejoraSobreEstadisticoPct: null,
        nota: "El modelo Random Forest Regressor permanecerá inactivo hasta superar 60 días, 300 pedidos válidos y demostrar menor MAE/RMSE/WAPE en validación temporal.",
      },
    };

    if (!estadisticoHabilitado) {
      // ESTADO 1: Production recommendations are strictly withheld until sufficient real data exists.
    } else {
      // ESTADO 2 (and optional ESTADO 3 evaluation when >= 60 days & >= 300 orders)
      const registrosSegmentos = Array.from(segmentosDiaFranjaMap.values()).sort(
        (a, b) => a.fechaKey.localeCompare(b.fechaKey)
      );

      const productIndexMap = new Map<string, number>();
      Array.from(new Set(registrosSegmentos.map((r) => r.productoId)))
        .sort()
        .forEach((pid, idx) => productIndexMap.set(pid, idx));

      const categoriaIndexMap = new Map<string, number>();
      Array.from(new Set(registrosSegmentos.map((r) => r.categoriaId)))
        .sort()
        .forEach((cid, idx) => categoriaIndexMap.set(cid, idx));

      // Build Statistical Forecasts for next 7 Lima calendar days
      const hoyLimaKey = obtenerPartesFechaLima(ahora).fechaKey;
      const prediccionPorProductoSegmento: PrediccionSegmentoProductoAI[] = [];
      const prediccionDiaria: PrediccionDiaAI[] = [];
      let segmentosOmitidosPorMuestraInsuficiente = 0;

      const activosParaPredecir = raw.productosCatalogo.filter((p) => p.activo);
      const ordenesPorDiaHist = new Map<number, number[]>();
      for (const dia of demandaPorDia) {
        const arr = ordenesPorDiaHist.get(dia.diaSemanaIso) ?? [];
        arr.push(dia.pedidosValidos);
        ordenesPorDiaHist.set(dia.diaSemanaIso, arr);
      }

      let usarRandomForest = false;
      let modeloRfEntrenado: RandomForestDemandRegressor | null = null;
      let metricasEst: ErrorMetrics = { mae: 0, rmse: 0, wape: 0 };
      let diasEvaluacion = 0;
      let muestrasEvaluadas = 0;
      let esquemaValidacion: ValidacionModeloAI["esquemaValidacion"] =
        "PENDIENTE";

      let rfMetricsInfo: ValidacionModeloAI["randomForest"] = {
        ...validacionModelo.randomForest,
        estado: mlElegiblePorDatos
          ? "LISTO_PARA_ENTRENAR"
          : "INACTIVO_SIN_DATOS_SUFICIENTES",
      };

      const fechasOrdenadas = Array.from(diasConDatosSet).sort();

      if (mlElegiblePorDatos) {
        const rfSamples: RandomForestSample[] = registrosSegmentos.map((seg) => ({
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
        }));

        const evalRf = evaluarRandomForestTemporal(rfSamples);
        if (evalRf && evalRf.fechasPruebaFinal.length > 0) {
          const fechaCorteHoldout = evalRf.fechasPruebaFinal[0];
          const setTestFinal = new Set(evalRf.fechasPruebaFinal);
          const registrosTrainHoldout = registrosSegmentos.filter(
            (r) => r.fechaKey < fechaCorteHoldout
          );
          const registrosTestFinal = registrosSegmentos.filter((r) =>
            setTestFinal.has(r.fechaKey)
          );

          // Evaluate Statistical Baseline on the EXACT SAME Test Final holdout records
          const predEstHoldout: number[] = [];
          const realesHoldout: number[] = [];

          for (const testItem of registrosTestFinal) {
            const obsProd = registrosTrainHoldout
              .filter((r) => r.productoId === testItem.productoId)
              .map((r) => ({ fechaKey: r.fechaKey, unidades: r.unidades }));

            const obsSeg = registrosTrainHoldout
              .filter(
                (r) =>
                  r.productoId === testItem.productoId &&
                  r.diaSemanaIso === testItem.diaSemanaIso &&
                  r.franjaId === testItem.franjaId
              )
              .map((r) => ({ fechaKey: r.fechaKey, unidades: r.unidades }));

            const obsBase = obsSeg.length > 0 ? obsSeg : obsProd;
            const pred = predecirSegmentoEstadistico(
              obsBase,
              obsProd,
              testItem.fechaKey
            );
            realesHoldout.push(testItem.unidades);
            predEstHoldout.push(pred.unidadesEstimadas);
          }

          metricasEst = calcularMetricasError(realesHoldout, predEstHoldout);
          diasEvaluacion = evalRf.diasPruebaFinal;
          muestrasEvaluadas = evalRf.muestrasPruebaFinal;
          esquemaValidacion = "WALK_FORWARD_3_VIAS";

          const mejoraPct =
            metricasEst.mae > 0
              ? redondear1(
                  ((metricasEst.mae - evalRf.mae) / metricasEst.mae) * 100
                )
              : 0;

          const superaBaseline =
            evalRf.mae < metricasEst.mae &&
            evalRf.rmse <= metricasEst.rmse &&
            evalRf.wape <= metricasEst.wape;

          if (superaBaseline) {
            const modeloFinal = new RandomForestDemandRegressor(
              evalRf.hiperparametros
            );
            modeloFinal.fit(rfSamples);
            modeloRfEntrenado = modeloFinal;
            usarRandomForest = true;
          }

          const hp = evalRf.hiperparametros;
          rfMetricsInfo = {
            arquitecturaLista: true,
            entrenado: true,
            activo: superaBaseline,
            estado: superaBaseline ? "ACTIVO" : "VALIDADO_EN_BENCHMARK",
            requisitoMinDias: UMBRALES_SMARTFAST_AI.minDiasMachineLearning,
            requisitoMinPedidos: UMBRALES_SMARTFAST_AI.minPedidosMachineLearning,
            muestrasEntrenamiento: evalRf.muestrasEntrenamiento,
            muestrasValidacion: evalRf.muestrasValidacion,
            muestrasPruebaFinal: evalRf.muestrasPruebaFinal,
            mae: evalRf.mae,
            rmse: evalRf.rmse,
            wape: evalRf.wape,
            hiperparametrosSeleccionados: `trees=${hp.nEstimators}, depth=${hp.maxDepth}, minSplit=${hp.minSamplesSplit}`,
            mejoraSobreEstadisticoPct: mejoraPct,
            nota: superaBaseline
              ? "Random Forest Regressor superó al modelo estadístico en MAE, RMSE y WAPE sobre la prueba final temporal."
              : "Random Forest fue evaluado sobre la prueba final temporal, pero el modelo estadístico mantuvo menor o igual error; se conserva el modelo estadístico.",
          };
        }
      }

      if (esquemaValidacion === "PENDIENTE") {
        // Statistical-only walk-forward backtest on latest 25% of dates
        const diasValidacionCount = Math.min(
          7,
          Math.max(2, Math.floor(fechasOrdenadas.length * 0.25))
        );
        const fechaCorteBacktest =
          fechasOrdenadas[fechasOrdenadas.length - diasValidacionCount];
        const registrosTrainBacktest = registrosSegmentos.filter(
          (r) => r.fechaKey < fechaCorteBacktest
        );
        const registrosTestBacktest = registrosSegmentos.filter(
          (r) => r.fechaKey >= fechaCorteBacktest
        );

        const realesBacktest: number[] = [];
        const predEstBacktest: number[] = [];

        for (const testItem of registrosTestBacktest) {
          const obsSeg = registrosTrainBacktest
            .filter(
              (r) =>
                r.productoId === testItem.productoId &&
                r.diaSemanaIso === testItem.diaSemanaIso &&
                r.franjaId === testItem.franjaId
            )
            .map((r) => ({ fechaKey: r.fechaKey, unidades: r.unidades }));

          if (obsSeg.length < UMBRALES_SMARTFAST_AI.minObservacionesSegmento) {
            continue;
          }

          const obsProd = registrosTrainBacktest
            .filter((r) => r.productoId === testItem.productoId)
            .map((r) => ({ fechaKey: r.fechaKey, unidades: r.unidades }));

          const pred = predecirSegmentoEstadistico(
            obsSeg,
            obsProd,
            testItem.fechaKey
          );
          realesBacktest.push(testItem.unidades);
          predEstBacktest.push(pred.unidadesEstimadas);
        }

        if (realesBacktest.length > 0) {
          metricasEst = calcularMetricasError(realesBacktest, predEstBacktest);
          diasEvaluacion = diasValidacionCount;
          muestrasEvaluadas = realesBacktest.length;
          esquemaValidacion = "WALK_FORWARD_3_VIAS";
        }
      }

      for (let offset = 1; offset <= HORIZONTE_PREDICCION_DIAS; offset += 1) {
        const fechaObjetivo = desplazarFechaKeyLima(hoyLimaKey, offset);
        const dow = obtenerDiaSemanaIsoDesdeFechaKey(fechaObjetivo);
        const { largo: diaNombre } = obtenerNombreDiaIso(dow);

        let unidadesDia = 0;
        let solesDia = 0;

        for (const prod of activosParaPredecir) {
          const obsProducto = registrosSegmentos
            .filter((r) => r.productoId === prod.id)
            .map((r) => ({ fechaKey: r.fechaKey, unidades: r.unidades }));

          for (const franja of FRANJAS_OPERATIVAS) {
            const obsSegmento = registrosSegmentos
              .filter(
                (r) =>
                  r.productoId === prod.id &&
                  r.diaSemanaIso === dow &&
                  r.franjaId === franja.id
              )
              .map((r) => ({ fechaKey: r.fechaKey, unidades: r.unidades }));

            if (
              obsSegmento.length < UMBRALES_SMARTFAST_AI.minObservacionesSegmento
            ) {
              if (obsSegmento.length > 0) {
                segmentosOmitidosPorMuestraInsuficiente += 1;
              }
              continue;
            }

            const est = predecirSegmentoEstadistico(
              obsSegmento,
              obsProducto,
              fechaObjetivo
            );

            let unidadesEst = est.unidadesEstimadas;
            let metodo: "ESTADISTICO_ESTACIONAL" | "RANDOM_FOREST" =
              "ESTADISTICO_ESTACIONAL";

            if (usarRandomForest && modeloRfEntrenado) {
              unidadesEst = redondear1(
                modeloRfEntrenado.predict(
                  construirFeaturesDemanda({
                    registrosSegmentos,
                    productIndexMap,
                    categoriaIndexMap,
                    productoId: prod.id,
                    categoriaId: prod.categoria.id,
                    fechaKey: fechaObjetivo,
                    diaSemanaIso: dow,
                    franjaId: franja.id,
                    franjaIndex: franja.index,
                    precioVentaActual: Number(prod.precioVenta),
                  })
                )
              );
              metodo = "RANDOM_FOREST";
            }

            if (unidadesEst <= 0) continue;

            const demandaSoles = redondear2(
              unidadesEst * Number(prod.precioVenta)
            );
            unidadesDia = redondear1(unidadesDia + unidadesEst);
            solesDia = redondear2(solesDia + demandaSoles);

            prediccionPorProductoSegmento.push({
              productoId: prod.id,
              codigo: prod.codigo,
              nombre: prod.nombre,
              categoriaNombre: prod.categoria.nombre,
              fechaObjetivoLima: fechaObjetivo,
              diaSemanaIso: dow,
              diaNombre,
              franjaId: franja.id,
              franjaEtiqueta: franja.etiqueta,
              unidadesEstimadas: unidadesEst,
              demandaEstimadaSoles: demandaSoles,
              mediaMovil7d: est.mediaMovil7d,
              tendenciaPct: est.tendenciaPct,
              observacionesSegmento: obsSegmento.length,
              metodo,
            });
          }
        }

        const histPedidosDow = ordenesPorDiaHist.get(dow) ?? [];
        const pedidosEst =
          histPedidosDow.length > 0
            ? Math.round(
                histPedidosDow.reduce((a, b) => a + b, 0) / histPedidosDow.length
              )
            : 0;

        if (unidadesDia > 0 || pedidosEst > 0) {
          prediccionDiaria.push({
            fechaLima: fechaObjetivo,
            diaNombre,
            pedidosEstimados: pedidosEst,
            unidadesEstimadas: unidadesDia,
            demandaEstimadaSoles: solesDia,
            confianza: usarRandomForest ? "ALTA" : "MEDIA",
          });
        }
      }

      estado = usarRandomForest ? "MODELO_ML" : "MODELO_ESTADISTICO";
      tituloEstado = usarRandomForest
        ? "Estado 3 · Modelo Random Forest Regressor activo"
        : "Estado 2 · Modelo Estadístico Estacional activo";
      mensajePrincipal = usarRandomForest
        ? "Random Forest Regressor validado temporalmente y superando al modelo estadístico de referencia."
        : "Modelo estadístico estacional activo por producto, día de semana y franja horaria (America/Lima).";

      predicciones = {
        disponible: true,
        modeloUtilizado: usarRandomForest
          ? "RANDOM_FOREST"
          : "ESTADISTICO_ESTACIONAL",
        motivoNoDisponible: null,
        horizonteDias: HORIZONTE_PREDICCION_DIAS,
        prediccionDiaria,
        prediccionPorProductoSegmento: prediccionPorProductoSegmento
          .sort(
            (a, b) =>
              a.fechaObjetivoLima.localeCompare(b.fechaObjetivoLima) ||
              b.unidadesEstimadas - a.unidadesEstimadas
          )
          .slice(0, 30),
        segmentosOmitidosPorMuestraInsuficiente,
      };

      validacionModelo = {
        estadoActual: estado,
        evaluacionEjecutada: muestrasEvaluadas > 0,
        diasEvaluacion,
        muestrasEvaluadas,
        esquemaValidacion,
        estadistico: {
          habilitado: true,
          mae: muestrasEvaluadas > 0 ? metricasEst.mae : null,
          rmse: muestrasEvaluadas > 0 ? metricasEst.rmse : null,
          wape: muestrasEvaluadas > 0 ? metricasEst.wape : null,
          descripcion:
            "Media móvil estacional ponderada por (producto, día de semana, franja horaria) con ajuste de tendencia 7d/28d.",
        },
        randomForest: rfMetricsInfo,
      };

      // Recommendations strictly backed by validated predictions & inventory
      const mananaKey = desplazarFechaKeyLima(hoyLimaKey, 1);
      const topManana = prediccionPorProductoSegmento
        .filter((p) => p.fechaObjetivoLima === mananaKey)
        .sort((a, b) => b.unidadesEstimadas - a.unidadesEstimadas)
        .slice(0, 3);

      for (const item of topManana) {
        recomendaciones.push({
          id: `rec-prep-${item.productoId}-${item.franjaId}`,
          tipo: "PREPARACION",
          prioridad: "MEDIA",
          titulo: `Preparación sugerida: ${item.nombre}`,
          detalle: `Se estiman ${item.unidadesEstimadas} unidades para mañana (${item.diaNombre}) en ${item.franjaEtiqueta} (${item.observacionesSegmento} observaciones previas).`,
        });
      }

      for (const prod of activosParaPredecir.filter((p) => p.controlaStock)) {
        const demandaMananaProd = prediccionPorProductoSegmento
          .filter(
            (p) =>
              p.productoId === prod.id && p.fechaObjetivoLima === mananaKey
          )
          .reduce((s, p) => s + p.unidadesEstimadas, 0);

        if (
          demandaMananaProd > 0 &&
          Number(prod.stockActual) < demandaMananaProd
        ) {
          recomendaciones.push({
            id: `rec-stock-${prod.id}`,
            tipo: "INVENTARIO",
            prioridad: "ALTA",
            titulo: `Riesgo de quiebre de stock: ${prod.nombre}`,
            detalle: `Stock actual (${Number(
              prod.stockActual
            )}) inferior a la demanda estimada para mañana (${demandaMananaProd} u.).`,
          });
        }
      }
    }

    return {
      generadoEnUtc: ahora.toISOString(),
      generadoEnLima: formatearFechaHoraLima(ahora),
      sucursalId,
      estado,
      tituloEstado,
      mensajePrincipal,
      umbrales: UMBRALES_SMARTFAST_AI,
      resumen: {
        pedidosRegistradosTotales,
        pedidosValidos,
        pedidosCompletados,
        pedidosEnCurso,
        pedidosCancelados,
        detallesValidos,
        detallesCancelados,
        unidadesVendidas: unidadesTotalesRedondeadas,
        productosDistintosVendidos: productosVendidosSet.size,
        productosCatalogoTotal: raw.productosCatalogo.length,
        productosCatalogoActivos,
        demandaComandadaTotal,
        ventasCobradasTotal,
        pagosRegistrados: raw.pagosCobrados.length,
        atencionesTotales,
        atencionesPagadasOCerradas,
        atencionesSinPedidos: raw.atencionesSinPedidos,
      },
      periodo: {
        zonaHoraria: "America/Lima",
        ventanaSolicitadaDias: diasVentana,
        fechaInicioVentanaLima: ventana.fechaInicioLima,
        fechaFinVentanaLima: ventana.fechaFinLima,
        primerPedidoLima: primerPedidoUtc
          ? formatearFechaHoraLima(primerPedidoUtc)
          : null,
        ultimoPedidoLima: ultimoPedidoUtc
          ? formatearFechaHoraLima(ultimoPedidoUtc)
          : null,
        primerPedidoUtc: primerPedidoUtc?.toISOString() ?? null,
        ultimoPedidoUtc: ultimoPedidoUtc?.toISOString() ?? null,
        diasHistoricosConDatos,
        amplitudCalendarioDias,
        horasAbarcadas,
      },
      progreso: {
        estadisticoHabilitado,
        mlElegiblePorDatos,
        progresoDiasPct,
        progresoPedidosPct,
        progresoGeneralPct,
        diasFaltantesEstadistico,
        pedidosFaltantesEstadistico,
        diasFaltantesML,
        pedidosFaltantesML,
        faltantes,
      },
      filtrosIntegridad: {
        excluyePedidosAnulados: true,
        excluyeDetallesAnulados: true,
        excluyeAtencionesAnuladas: true,
        excluyeAtencionesVaciasSinPedidos: true,
        separaDemandaComandadaDePagos: true,
        limiteRegistrosConsulta: raw.limiteRegistrosConsulta,
        registrosTruncadosPorLimite: raw.registrosTruncadosPorLimite,
      },
      problemasCalidadDetectados,
      productosMayorDemanda,
      demandaPorDia,
      demandaPorHora,
      demandaPorDiaSemana,
      demandaPorOrigen,
      predicciones,
      recomendaciones,
      validacionModelo,
    };
  }
}

export const demandaAiService = new DemandaAiService();
