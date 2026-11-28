"use client";

import React from "react";
import {
  Award,
  BarChart3,
  BookOpenCheck,
  CalendarRange,
  CheckCircle2,
  Cpu,
  FlaskConical,
  GitBranch,
  Layers,
  LoaderCircle,
  RefreshCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Timer,
} from "lucide-react";
import {
  SmartBadge,
  SmartCard,
  SmartStatCard,
} from "@/components/ui/SmartUiPrimitives";
import { formatearMoneda } from "@/lib/formatters";
import type { ResultadoLaboratorioExperimental } from "@/lib/ml/laboratorio-experimental";

const VENTANAS_SIMULACION = [60, 90, 120] as const;

export function SmartFastAiLaboratorioTab({
  labData,
  cargando,
  errorMsg,
  diasSimulados,
  onCambiarDias,
  onRecargar,
}: {
  labData: ResultadoLaboratorioExperimental | null;
  cargando: boolean;
  errorMsg: string | null;
  diasSimulados: number;
  onCambiarDias: (dias: number) => void;
  onRecargar: () => void;
}) {
  if (cargando && !labData) {
    return (
      <SmartCard className="p-10 flex flex-col items-center justify-center gap-3 text-[#64748B]">
        <LoaderCircle size={30} className="animate-spin text-[#F97316]" />
        <p className="text-sm font-bold text-[#0F2744]">
          Entrenando experimento aislado (Random Forest vs. Estadístico) con datos simulados...
        </p>
      </SmartCard>
    );
  }

  if (errorMsg && !labData) {
    return (
      <SmartCard className="p-6 border-rose-200 bg-rose-50 text-rose-900 text-sm font-bold">
        {errorMsg}
      </SmartCard>
    );
  }

  if (!labData) return null;

  const est = labData.comparacionModelos.estadistico;
  const rf = labData.comparacionModelos.randomForest;
  const maxMae = Math.max(0.01, est.mae, rf.mae);
  const maxRmse = Math.max(0.01, est.rmse, rf.rmse);
  const maxWape = Math.max(0.01, est.wape, rf.wape);

  return (
    <div className="space-y-6">
      {/* BANNER PERMANENTE DE AISLAMIENTO EXPERIMENTAL */}
      <SmartCard className="border-2 border-[#FED7AA] bg-gradient-to-r from-[#FFF7ED] via-[#FFFBF5] to-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white">
                <FlaskConical size={13} />
                ENTORNO EXPERIMENTAL · SIMULADO
              </span>
              <SmartBadge variant="warning">
                0 cambios en Neon de producción
              </SmartBadge>
              <SmartBadge variant="neutral">
                Generado: {labData.generadoEnLima}
              </SmartBadge>
            </div>
            <h2 className="text-lg font-black text-[#0F2744]">
              {labData.etiquetaEntorno}
            </h2>
            <p className="text-xs sm:text-sm text-[#7C2D12] font-medium">
              {labData.aviso}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center rounded-xl bg-white border border-[#FED7AA] p-1">
              {VENTANAS_SIMULACION.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onCambiarDias(d)}
                  disabled={cargando}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    diasSimulados === d
                      ? "bg-[#F97316] text-white"
                      : "text-[#0F2744] hover:bg-[#FFF3EB]"
                  }`}
                >
                  {d}d sim.
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onRecargar}
              disabled={cargando}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F2744] px-4 py-2 text-xs font-black text-white transition hover:bg-[#17365D] disabled:opacity-60"
            >
              {cargando ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <RefreshCcw size={14} />
              )}
              Re-ejecutar entrenamiento
            </button>
          </div>
        </div>
      </SmartCard>

      {/* PANEL DE RESULTADOS: KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SmartStatCard
          label="Datos simulados"
          value={labData.dataset.pedidosValidos.toLocaleString("es-PE")}
          icon={<Layers size={20} />}
          tone="navy"
          hint={`${labData.dataset.diasSimulados} días · ${labData.dataset.unidadesTotales.toLocaleString("es-PE")} u.`}
          trend={
            <SmartBadge variant="warning">
              Anulados: {labData.dataset.pedidosAnuladosExcluidos}
            </SmartBadge>
          }
        />
        <SmartStatCard
          label="Observaciones ML"
          value={labData.dataset.registrosSegmentoDiaFranja}
          icon={<BarChart3 size={20} />}
          tone="info"
          hint={`${labData.dataset.productosSimulados.length} platos [SIMULADO]`}
          trend={<SmartBadge variant="info">11 variables</SmartBadge>}
        />
        <SmartStatCard
          label="Tiempo entrenamiento"
          value={`${labData.tiempoEntrenamientoMs} ms`}
          icon={<Timer size={20} />}
          tone="orange"
          hint={`${labData.hiperparametros.arbolesEnBosque} árboles · grilla 3 configs`}
          trend={<SmartBadge variant="orange">TS puro</SmartBadge>}
        />
        <SmartStatCard
          label="Modelo ganador"
          value={
            labData.comparacionModelos.modeloGanador === "RANDOM_FOREST"
              ? "Random Forest"
              : "Estadístico"
          }
          icon={<Award size={20} />}
          tone="success"
          hint={`MAE ${est.mae} vs ${rf.mae} u.`}
          trend={
            <SmartBadge
              variant={
                labData.comparacionModelos.activariaEnProduccion
                  ? "success"
                  : "warning"
              }
            >
              {labData.comparacionModelos.activariaEnProduccion
                ? "Promovible"
                : "RF no supera baseline"}
            </SmartBadge>
          }
        />
      </section>

      {/* DIVISIÓN TEMPORAL ESTRICTA DE 3 VÍAS + HIPERPARÁMETROS */}
      <section className="grid gap-6 lg:grid-cols-2">
        <SmartCard className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF1F8] text-[#0F2744]">
                <CalendarRange size={18} />
              </div>
              <div>
                <h3 className="text-base font-black text-[#0F2744]">
                  División Cronológica de 3 Vías (Walk-Forward)
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Orden estricto sin mezclar registros futuros con pasados
                </p>
              </div>
            </div>
            <SmartBadge variant="orange">EXPERIMENTAL</SmartBadge>
          </div>

          <div className="grid gap-3">
            {[
              {
                nombre: "1. Entrenamiento",
                info: labData.divisionTemporal.entrenamiento,
                color: "bg-[#0F2744]",
              },
              {
                nombre: "2. Validación (ajuste hiperparámetros)",
                info: labData.divisionTemporal.validacion,
                color: "bg-[#2563EB]",
              },
              {
                nombre: "3. Prueba Final (holdout no visto)",
                info: labData.divisionTemporal.pruebaFinal,
                color: "bg-[#F97316]",
              },
            ].map((bloque) => (
              <div
                key={bloque.nombre}
                className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-[#0F2744]">
                    {bloque.nombre}
                  </span>
                  <SmartBadge variant="neutral">
                    {bloque.info.dias} días · {bloque.info.muestras} muestras (
                    {bloque.info.porcentaje}%)
                  </SmartBadge>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-[#475569]">
                  <span>
                    {bloque.info.inicioLima} → {bloque.info.finLima}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${bloque.color}`}
                    style={{ width: `${bloque.info.porcentaje}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </SmartCard>

        <SmartCard className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F97316]">
                <Sliders size={18} />
              </div>
              <div>
                <h3 className="text-base font-black text-[#0F2744]">
                  Hiperparámetros Evaluados y Seleccionados
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Selección automática sobre el conjunto de Validación
                </p>
              </div>
            </div>
            <SmartBadge variant="navy">
              maxFeatures: {labData.hiperparametros.maxFeaturesPorNodo}/11
            </SmartBadge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-black uppercase text-[#64748B]">
                  <th className="py-2 pr-2">Configuración</th>
                  <th className="py-2 px-2 text-right">MAE Val.</th>
                  <th className="py-2 px-2 text-right">RMSE Val.</th>
                  <th className="py-2 px-2 text-right">WAPE Val.</th>
                  <th className="py-2 pl-2 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {labData.hiperparametros.grillaEvaluadaEnValidacion.map(
                  (fila) => (
                    <tr
                      key={fila.configuracion}
                      className={
                        fila.seleccionada ? "bg-[#FFF7ED]" : "bg-white"
                      }
                    >
                      <td className="py-2.5 pr-2 font-mono font-bold text-[#0F2744]">
                        {fila.configuracion}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold">
                        {fila.maeValidacion}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold">
                        {fila.rmseValidacion}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold">
                        {fila.wapeValidacion}%
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        {fila.seleccionada ? (
                          <SmartBadge variant="orange">Seleccionada</SmartBadge>
                        ) : (
                          <SmartBadge variant="neutral">Evaluada</SmartBadge>
                        )}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs text-[#334155]">
            <strong className="text-[#0F2744]">Bosque seleccionado:</strong>{" "}
            {labData.hiperparametros.seleccionados.nEstimators} árboles CART,
            profundidad máxima {labData.hiperparametros.seleccionados.maxDepth},
            mínimo {labData.hiperparametros.seleccionados.minSamplesSplit}{" "}
            muestras para dividir, semilla fija{" "}
            <span className="font-mono">
              {labData.hiperparametros.seleccionados.seed}
            </span>
            .
          </div>
        </SmartCard>
      </section>

      {/* COMPARACIÓN GRÁFICA DE MODELOS SOBRE PRUEBA FINAL */}
      <SmartCard className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF1F8] text-[#0F2744]">
              <Cpu size={18} />
            </div>
            <div>
              <h3 className="text-base font-black text-[#0F2744]">
                Comparación Gráfica de Modelos sobre Prueba Final (Menor es mejor)
              </h3>
              <p className="text-xs text-[#64748B]">
                Evaluados exactamente sobre las mismas{" "}
                <strong>{labData.divisionTemporal.pruebaFinal.muestras}</strong>{" "}
                muestras de{" "}
                <strong>
                  {labData.divisionTemporal.pruebaFinal.inicioLima} a{" "}
                  {labData.divisionTemporal.pruebaFinal.finLima}
                </strong>
              </p>
            </div>
          </div>
          <SmartBadge
            variant={
              labData.comparacionModelos.modeloGanador === "RANDOM_FOREST"
                ? "success"
                : "navy"
            }
          >
            Ganador:{" "}
            {labData.comparacionModelos.modeloGanador === "RANDOM_FOREST"
              ? "Random Forest Regressor"
              : "Modelo Estadístico Estacional"}
          </SmartBadge>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              metrica: "MAE (Error Absoluto Medio)",
              vEst: est.mae,
              vRf: rf.mae,
              max: maxMae,
              sufijo: " u.",
            },
            {
              metrica: "RMSE (Raíz Error Cuadrático)",
              vEst: est.rmse,
              vRf: rf.rmse,
              max: maxRmse,
              sufijo: " u.",
            },
            {
              metrica: "WAPE (Error Porcentual Ponderado)",
              vEst: est.wape,
              vRf: rf.wape,
              max: maxWape,
              sufijo: "%",
            },
          ].map((m) => (
            <div
              key={m.metrica}
              className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3"
            >
              <p className="text-xs font-black text-[#0F2744]">{m.metrica}</p>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[#0F2744]">
                    Estadístico Estacional
                  </span>
                  <strong className="text-[#0F2744]">
                    {m.vEst}
                    {m.sufijo}
                  </strong>
                </div>
                <div className="h-3 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0F2744]"
                    style={{
                      width: `${Math.max(10, Math.round((m.vEst / m.max) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[#C2410C]">
                    Random Forest Regressor
                  </span>
                  <strong className="text-[#C2410C]">
                    {m.vRf}
                    {m.sufijo}
                  </strong>
                </div>
                <div className="h-3 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#F97316]"
                    style={{
                      width: `${Math.max(10, Math.round((m.vRf / m.max) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[#C7D7EB] bg-[#EBF1F8]/60 p-4 flex items-start gap-3 text-xs sm:text-sm text-[#0F2744]">
          <ShieldCheck size={19} className="shrink-0 text-[#0F2744] mt-0.5" />
          <div className="space-y-1">
            <p className="font-black">
              Veredicto científico y compuerta de seguridad
            </p>
            <p className="text-[#334155] leading-relaxed">
              {labData.comparacionModelos.explicacionResultado}
            </p>
          </div>
        </div>
      </SmartCard>

      {/* EJEMPLOS DE PREDICCIONES EXPERIMENTALES */}
      <SmartCard className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
          <div>
            <h3 className="text-base font-black text-[#0F2744]">
              Ejemplos de Predicciones Experimentales (Conjunto Prueba Final)
            </h3>
            <p className="text-xs text-[#64748B]">
              Comparación muestra a muestra entre demanda simulada real vs. estimaciones de ambos modelos
            </p>
          </div>
          <SmartBadge variant="orange">EXPERIMENTAL · SIMULADO</SmartBadge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-black uppercase text-[#64748B]">
                <th className="py-2.5 pr-3">Fecha</th>
                <th className="py-2.5 px-3">Producto [SIMULADO]</th>
                <th className="py-2.5 px-3">Franja</th>
                <th className="py-2.5 px-3 text-right">Real Sim.</th>
                <th className="py-2.5 px-3 text-right">Estadístico</th>
                <th className="py-2.5 px-3 text-right">Random Forest</th>
                <th className="py-2.5 pl-3 text-right">Error Est / RF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {labData.ejemplosPredicciones.map((ej) => (
                <tr key={ej.indice} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 pr-3 font-mono text-xs font-bold text-[#0F2744]">
                    {ej.fechaLima}{" "}
                    <span className="text-[#64748B] font-sans font-normal">
                      ({ej.diaNombre.slice(0, 3)})
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-bold text-[#0F172A]">
                    {ej.producto}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#475569]">
                    {ej.franja}
                  </td>
                  <td className="py-2.5 px-3 text-right font-black text-[#0F2744]">
                    {ej.realSimulado} u.
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold text-[#0F2744]">
                    {ej.prediccionEstadistico} u.
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold text-[#C2410C]">
                    {ej.prediccionRandomForest} u.
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono text-xs">
                    <span className="text-[#0F2744] font-bold">
                      {ej.errorEstadistico}
                    </span>{" "}
                    /{" "}
                    <span className="text-[#C2410C] font-bold">
                      {ej.errorRandomForest}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Proyección experimental 7 días */}
        <div className="pt-2 border-t border-[#F1F5F9] space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-black uppercase tracking-wider text-[#64748B]">
              Proyección Experimental 7 Días (Basada exclusivamente en simulador)
            </p>
            <SmartBadge variant="warning">SOLO EVIDENCIA EXPERIMENTAL</SmartBadge>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {labData.proyeccionExperimental7Dias.map((p) => (
              <div
                key={p.fechaLima}
                className="rounded-xl border border-[#FED7AA] bg-[#FFFBF7] p-3 text-xs space-y-1"
              >
                <p className="font-mono font-black text-[#0F2744]">
                  {p.fechaLima.slice(5)} · {p.diaNombre.slice(0, 3)}
                </p>
                <p className="text-[11px] text-[#475569]">
                  Est.: <strong>{p.unidadesEstimadasEstadistico} u.</strong>
                </p>
                <p className="text-[11px] text-[#C2410C]">
                  RF: <strong>{p.unidadesEstimadasRandomForest} u.</strong>
                </p>
                <p className="text-[11px] font-black text-[#0F2744]">
                  {formatearMoneda(p.importeEstimadoGanador)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </SmartCard>

      {/* RECOMENDACIONES EXPERIMENTALES (CLARAMENTE ETIQUETADAS) */}
      <SmartCard className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F97316]">
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="text-base font-black text-[#0F2744]">
                Recomendaciones Experimentales (Derivadas de Simulación)
              </h3>
              <p className="text-xs text-[#64748B]">
                No aplican al stock real de Neon; demuestran la respuesta operativa al acumular histórico
              </p>
            </div>
          </div>
          <SmartBadge variant="orange">EXPERIMENTAL · SIMULADO</SmartBadge>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {labData.recomendacionesExperimentales.map((rec) => (
            <div
              key={rec.id}
              className="rounded-2xl border border-[#FED7AA] bg-[#FFFBF7] p-4 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-black text-[#0F2744]">
                  {rec.titulo}
                </span>
                <div className="flex items-center gap-1.5">
                  <SmartBadge variant="orange">{rec.etiqueta}</SmartBadge>
                  <SmartBadge
                    variant={
                      rec.prioridad === "ALTA"
                        ? "danger"
                        : rec.prioridad === "MEDIA"
                        ? "info"
                        : "neutral"
                    }
                  >
                    {rec.prioridad}
                  </SmartBadge>
                </div>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">
                {rec.detalle}
              </p>
            </div>
          ))}
        </div>
      </SmartCard>

      {/* EXPLICABILIDAD DE RANDOM FOREST + DICCIONARIO DE VARIABLES */}
      <SmartCard className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF1F8] text-[#0F2744]">
              <BookOpenCheck size={18} />
            </div>
            <div>
              <h3 className="text-base font-black text-[#0F2744]">
                Explicabilidad Técnica de Random Forest Regressor
              </h3>
              <p className="text-xs text-[#64748B]">
                Arquitectura matemática en TypeScript puro y diccionario de variables predictivas
              </p>
            </div>
          </div>
          <SmartBadge variant="navy">Sustentación · Capítulo V</SmartBadge>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          {labData.explicabilidad.mecanismoRandomForest.map((m) => (
            <div
              key={m.paso}
              className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-1.5"
            >
              <div className="flex items-center gap-1.5 text-[#F97316] text-[11px] font-black uppercase">
                <GitBranch size={13} />
                {m.paso}
              </div>
              <p className="text-xs font-black text-[#0F2744]">{m.titulo}</p>
              <p className="text-[11px] text-[#475569] leading-relaxed">
                {m.descripcion}
              </p>
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-black uppercase tracking-wider text-[#64748B]">
            Variables Predictivas Utilizadas (11 Features sin fuga temporal)
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-black uppercase text-[#64748B]">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 px-3">Variable</th>
                  <th className="py-2 px-3">Nombre técnico</th>
                  <th className="py-2 pl-3">Definición operativa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {labData.explicabilidad.variablesPredictivas.map((v) => (
                  <tr key={v.nombre} className="hover:bg-[#F8FAFC]">
                    <td className="py-2 pr-3 font-mono font-bold text-[#64748B]">
                      {v.indice + 1}
                    </td>
                    <td className="py-2 px-3 font-mono font-bold text-[#0F2744]">
                      {v.nombre}
                    </td>
                    <td className="py-2 px-3 font-bold text-[#0F172A]">
                      {v.etiqueta}
                    </td>
                    <td className="py-2 pl-3 text-[#475569]">
                      {v.descripcion}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </SmartCard>

      {/* RECORDATORIO DE ESTADO DE PRODUCCIÓN */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex items-center gap-2.5 text-xs font-bold text-emerald-900">
        <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
        <span>
          Aislamiento garantizado: la base PostgreSQL/Neon de producción no contiene datos de este laboratorio ni activa Random Forest hasta cumplir los umbrales reales (≥ 60 días, ≥ 300 pedidos y mejora demostrada).
        </span>
      </div>
    </div>
  );
}
