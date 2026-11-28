"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Cpu,
  Database,
  Flame,
  FlaskConical,
  Info,
  LoaderCircle,
  Lock,
  RefreshCcw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { SmartFastAiLaboratorioTab } from "@/components/dashboard/SmartFastAiLaboratorioTab";
import {
  SmartAlert,
  SmartBadge,
  SmartCard,
  SmartStatCard,
} from "@/components/ui/SmartUiPrimitives";
import { formatearMoneda } from "@/lib/formatters";
import type { ResultadoLaboratorioExperimental } from "@/lib/ml/laboratorio-experimental";
import type { DiagnosticoDemandaAIResponse } from "@/types/demanda-ai";

const VENTANAS_DISPONIBLES = [
  { dias: 30, etiqueta: "Últimos 30 días" },
  { dias: 90, etiqueta: "Últimos 90 días" },
  { dias: 180, etiqueta: "Últimos 180 días" },
] as const;

export default function SmartFastAiPage() {
  const [tabActiva, setTabActiva] = useState<"REAL" | "LABORATORIO">("REAL");
  const [diasVentana, setDiasVentana] = useState<number>(180);
  const [data, setData] = useState<DiagnosticoDemandaAIResponse | null>(null);
  const [cargando, setCargando] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sinPermiso, setSinPermiso] = useState<boolean>(false);

  const [diasLab, setDiasLab] = useState<number>(90);
  const [labData, setLabData] = useState<ResultadoLaboratorioExperimental | null>(
    null
  );
  const [cargandoLab, setCargandoLab] = useState<boolean>(false);
  const [errorLab, setErrorLab] = useState<string | null>(null);

  const consultarLaboratorio = useCallback(async (dias: number) => {
    try {
      const res = await fetch(`/api/ai/laboratorio?dias=${dias}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as {
        success?: boolean;
        message?: string;
        data?: ResultadoLaboratorioExperimental;
      };

      if (!res.ok || !json.success || !json.data) {
        throw new Error(
          json.message || "No se pudo ejecutar el laboratorio experimental."
        );
      }

      return { errorMsg: null, data: json.data };
    } catch (err) {
      return {
        errorMsg:
          err instanceof Error
            ? err.message
            : "Error inesperado ejecutando el laboratorio experimental.",
        data: null,
      };
    }
  }, []);

  const abrirTabLaboratorio = async () => {
    setTabActiva("LABORATORIO");
    if (!labData && !cargandoLab) {
      setCargandoLab(true);
      setErrorLab(null);
      const res = await consultarLaboratorio(diasLab);
      setErrorLab(res.errorMsg);
      if (res.data) setLabData(res.data);
      setCargandoLab(false);
    }
  };

  const cambiarDiasLab = async (nuevosDias: number) => {
    setDiasLab(nuevosDias);
    setCargandoLab(true);
    setErrorLab(null);
    const res = await consultarLaboratorio(nuevosDias);
    setErrorLab(res.errorMsg);
    if (res.data) setLabData(res.data);
    setCargandoLab(false);
  };

  const recargarLaboratorio = async () => {
    setCargandoLab(true);
    setErrorLab(null);
    const res = await consultarLaboratorio(diasLab);
    setErrorLab(res.errorMsg);
    if (res.data) setLabData(res.data);
    setCargandoLab(false);
  };

  const consultarAnalisis = useCallback(async (dias: number) => {
    try {
      const res = await fetch(`/api/ai/demanda?dias=${dias}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as {
        success?: boolean;
        message?: string;
        data?: DiagnosticoDemandaAIResponse;
      };

      if (res.status === 401 || res.status === 403) {
        return {
          sinPermiso: true,
          errorMsg:
            json.message ||
            "Acceso restringido exclusivamente a roles administrativos.",
          data: null,
        };
      }

      if (!res.ok || !json.success || !json.data) {
        throw new Error(
          json.message || "No se pudo cargar el análisis de SmartFast AI."
        );
      }

      return {
        sinPermiso: false,
        errorMsg: null,
        data: json.data,
      };
    } catch (err) {
      return {
        sinPermiso: false,
        errorMsg:
          err instanceof Error
            ? err.message
            : "Error inesperado consultando SmartFast AI.",
        data: null,
      };
    }
  }, []);

  useEffect(() => {
    let activo = true;
    void consultarAnalisis(diasVentana).then((resultado) => {
      if (!activo) return;
      setSinPermiso(resultado.sinPermiso);
      setErrorMsg(resultado.errorMsg);
      if (resultado.data || resultado.sinPermiso) {
        setData(resultado.data);
      }
      setCargando(false);
    });
    return () => {
      activo = false;
    };
  }, [consultarAnalisis, diasVentana]);

  const cambiarVentana = (nuevosDias: number) => {
    if (nuevosDias === diasVentana) return;
    setCargando(true);
    setErrorMsg(null);
    setDiasVentana(nuevosDias);
  };

  const recargarAnalisis = async () => {
    setCargando(true);
    setErrorMsg(null);
    const resultado = await consultarAnalisis(diasVentana);
    setSinPermiso(resultado.sinPermiso);
    setErrorMsg(resultado.errorMsg);
    if (resultado.data || resultado.sinPermiso) {
      setData(resultado.data);
    }
    setCargando(false);
  };

  const maxDemandaDia = useMemo(() => {
    if (!data || data.demandaPorDia.length === 0) return 1;
    return Math.max(1, ...data.demandaPorDia.map((d) => d.demandaComandada));
  }, [data]);

  const horasVisibles = useMemo(() => {
    if (!data) return [];
    const activas = data.demandaPorHora.filter(
      (h) => h.pedidosValidos > 0 || (h.hora >= 8 && h.hora <= 23)
    );
    return activas;
  }, [data]);

  const maxDemandaHora = useMemo(() => {
    if (horasVisibles.length === 0) return 1;
    return Math.max(1, ...horasVisibles.map((h) => h.demandaComandada));
  }, [horasVisibles]);

  const estadoBadge = useMemo(() => {
    if (!data) return { variant: "neutral" as const, label: "Consultando..." };
    if (data.estado === "MODELO_ML") {
      return { variant: "success" as const, label: "Estado 3 · ML Activo" };
    }
    if (data.estado === "MODELO_ESTADISTICO") {
      return {
        variant: "info" as const,
        label: "Estado 2 · Modelo Estadístico",
      };
    }
    return {
      variant: "orange" as const,
      label: "Estado 1 · Recopilando Datos",
    };
  }, [data]);

  if (sinPermiso) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <SmartCard className="p-8 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200">
            <Lock size={26} />
          </div>
          <h1 className="text-xl font-black text-[#0F2744]">
            Módulo exclusivo administrativo
          </h1>
          <p className="text-sm text-[#64748B] max-w-lg mx-auto">
            {errorMsg ||
              "SmartFast AI – Inteligencia de Demanda está disponible únicamente para SUPERADMIN, ADMINISTRADOR y GERENTE."}
          </p>
        </SmartCard>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* 1. CABECERA Y ESTADO DE INTELIGENCIA DE DEMANDA */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0A1A30] via-[#0F2744] to-[#17365D] p-6 sm:p-7 text-white shadow-md">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white">
                <Sparkles size={13} />
                SmartFast AI
              </span>
              <SmartBadge variant={estadoBadge.variant}>
                {estadoBadge.label}
              </SmartBadge>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">
                <Clock3 size={12} />
                Hora Lima (UTC-5)
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Inteligencia de Demanda
            </h1>

            <p className="text-sm sm:text-base font-medium text-slate-200 leading-relaxed">
              {data?.mensajePrincipal ??
                "Analizando histórico real de pedidos, productos, horarios y cobranzas desde Neon PostgreSQL."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {tabActiva === "REAL" && (
              <>
                <div className="flex items-center rounded-xl bg-white/10 p-1 border border-white/15">
                  {VENTANAS_DISPONIBLES.map((v) => (
                    <button
                      key={v.dias}
                      type="button"
                      onClick={() => cambiarVentana(v.dias)}
                      disabled={cargando}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        diasVentana === v.dias
                          ? "bg-[#F97316] text-white shadow-xs"
                          : "text-slate-200 hover:bg-white/10"
                      }`}
                    >
                      {v.dias}d
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void recargarAnalisis()}
                  disabled={cargando}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-black text-[#0F2744] shadow-xs transition hover:bg-slate-100 disabled:opacity-60"
                >
                  {cargando ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <RefreshCcw size={15} />
                  )}
                  Actualizar análisis
                </button>
              </>
            )}
          </div>
        </div>

        {/* SELECTOR DE ENTORNOS: A. ANALÍTICA REAL vs B. LABORATORIO ML */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-white/15 pt-4">
          <button
            type="button"
            onClick={() => setTabActiva("REAL")}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-black transition ${
              tabActiva === "REAL"
                ? "bg-white text-[#0F2744] shadow-sm"
                : "bg-white/10 text-slate-200 hover:bg-white/20"
            }`}
          >
            <Database size={16} className={tabActiva === "REAL" ? "text-[#0F2744]" : "text-slate-300"} />
            A. Analítica Real
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
              NEON PRODUCCIÓN
            </span>
          </button>

          <button
            type="button"
            onClick={() => void abrirTabLaboratorio()}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-black transition ${
              tabActiva === "LABORATORIO"
                ? "bg-[#F97316] text-white shadow-sm"
                : "bg-white/10 text-slate-200 hover:bg-white/20"
            }`}
          >
            <FlaskConical size={16} />
            B. Laboratorio de Machine Learning
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-900">
              EXPERIMENTAL
            </span>
          </button>
        </div>

        {tabActiva === "REAL" && data && (
          <div className="mt-4 grid gap-3 sm:grid-cols-3 border-t border-white/10 pt-3.5 text-xs text-slate-200">
            <div className="flex items-center gap-2">
              <Database size={14} className="text-[#F97316] shrink-0" />
              <span>
                Fuente real: <strong className="text-white">PostgreSQL / Neon</strong>{" "}
                (anulados excluidos)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <CalendarDays size={14} className="text-[#F97316] shrink-0" />
              <span>
                Ventana:{" "}
                <strong className="text-white">
                  {data.periodo.fechaInicioVentanaLima} a{" "}
                  {data.periodo.fechaFinVentanaLima}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock3 size={14} className="text-[#F97316] shrink-0" />
              <span>
                Última evaluación:{" "}
                <strong className="text-white">{data.generadoEnLima}</strong>
              </span>
            </div>
          </div>
        )}
      </section>

      {tabActiva === "LABORATORIO" ? (
        <SmartFastAiLaboratorioTab
          labData={labData}
          cargando={cargandoLab}
          errorMsg={errorLab}
          diasSimulados={diasLab}
          onCambiarDias={(d) => void cambiarDiasLab(d)}
          onRecargar={() => void recargarLaboratorio()}
        />
      ) : (
        <>
          {errorMsg && <SmartAlert type="error" message={errorMsg} />}

          {cargando && !data && (
            <SmartCard className="p-10 flex flex-col items-center justify-center gap-3 text-[#64748B]">
              <LoaderCircle size={30} className="animate-spin text-[#F97316]" />
              <p className="text-sm font-bold">
                Consultando historial operativo en Neon PostgreSQL...
              </p>
            </SmartCard>
          )}

          {data && (
        <>
          {/* BANNER DE PROGRESO EN ESTADO 1 */}
          {data.estado === "RECOPILANDO_DATOS" && (
            <SmartCard className="border-amber-200 bg-gradient-to-r from-[#FFF7ED] to-white p-5 sm:p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2 text-[#C2410C]">
                    <BrainCircuit size={20} />
                    <span className="text-xs font-black uppercase tracking-wider">
                      Estado 1 · Recopilando información mínima
                    </span>
                  </div>
                  <h2 className="text-lg font-black text-[#0F2744]">
                    SmartFast AI está recopilando información histórica para generar predicciones confiables
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475569]">
                    Para evitar pronósticos falsos o sobreajuste sobre muestras mínimas, el motor mantiene bloqueadas las predicciones hasta alcanzar al menos{" "}
                    <strong>{data.umbrales.minDiasEstadistico} días</strong> con actividad y{" "}
                    <strong>{data.umbrales.minPedidosEstadistico} pedidos válidos</strong>.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:w-96 shrink-0">
                  <div className="rounded-2xl border border-[#FED7AA] bg-white p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#64748B]">
                      <span>Pedidos válidos</span>
                      <span className="text-[#C2410C]">
                        {data.progreso.progresoPedidosPct}%
                      </span>
                    </div>
                    <p className="mt-1 text-xl font-black text-[#0F2744]">
                      {data.resumen.pedidosValidos} /{" "}
                      {data.umbrales.minPedidosEstadistico}
                    </p>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#F97316] transition-all"
                        style={{
                          width: `${Math.max(4, data.progreso.progresoPedidosPct)}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#FED7AA] bg-white p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#64748B]">
                      <span>Días históricos</span>
                      <span className="text-[#C2410C]">
                        {data.progreso.progresoDiasPct}%
                      </span>
                    </div>
                    <p className="mt-1 text-xl font-black text-[#0F2744]">
                      {data.periodo.diasHistoricosConDatos} /{" "}
                      {data.umbrales.minDiasEstadistico}
                    </p>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0F2744] transition-all"
                        style={{
                          width: `${Math.max(4, data.progreso.progresoDiasPct)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {data.progreso.faltantes.length > 0 && (
                <div className="mt-4 border-t border-[#FED7AA]/70 pt-3.5 flex flex-wrap gap-2">
                  {data.progreso.faltantes.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#FED7AA] px-3 py-1.5 text-xs font-bold text-[#9A3412]"
                    >
                      <Info size={13} className="shrink-0" />
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </SmartCard>
          )}

          {/* 2 & 3. PEDIDOS HISTÓRICOS ANALIZADOS + PERIODO DISPONIBLE */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SmartStatCard
              label="Pedidos válidos"
              value={data.resumen.pedidosValidos}
              icon={<Activity size={20} />}
              tone="navy"
              hint={`Completados: ${data.resumen.pedidosCompletados} · En curso: ${data.resumen.pedidosEnCurso}`}
              trend={
                <SmartBadge variant="neutral">
                  Anulados: {data.resumen.pedidosCancelados}
                </SmartBadge>
              }
            />

            <SmartStatCard
              label="Periodo histórico"
              value={`${data.periodo.diasHistoricosConDatos} día(s)`}
              icon={<CalendarDays size={20} />}
              tone="orange"
              hint={
                data.periodo.primerPedidoLima && data.periodo.ultimoPedidoLima
                  ? `${data.periodo.primerPedidoLima.slice(0, 10)} → ${data.periodo.ultimoPedidoLima.slice(0, 10)}`
                  : "Sin registros todavía"
              }
              trend={
                <span className="font-bold text-[#0F2744]">
                  {data.periodo.horasAbarcadas} h reales
                </span>
              }
            />

            <SmartStatCard
              label="Demanda comandada"
              value={formatearMoneda(data.resumen.demandaComandadaTotal)}
              icon={<Flame size={20} />}
              tone="info"
              hint={`${data.resumen.unidadesVendidas} u. en ${data.resumen.productosDistintosVendidos} producto(s)`}
              trend={
                <SmartBadge variant="info">Pedidos != ANULADO</SmartBadge>
              }
            />

            <SmartStatCard
              label="Ventas cobradas (Caja)"
              value={formatearMoneda(data.resumen.ventasCobradasTotal)}
              icon={<CheckCircle2 size={20} />}
              tone="success"
              hint={`Pagos: ${data.resumen.pagosRegistrados} · Atenciones pagadas: ${data.resumen.atencionesPagadasOCerradas}`}
              trend={
                <SmartBadge variant="neutral">Tabla Pago</SmartBadge>
              }
            />
          </section>

          {/* OBSERVACIONES REALES DE CALIDAD DE DATOS */}
          {data.problemasCalidadDetectados.length > 0 && (
            <SmartCard className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert size={18} className="text-[#EA580C]" />
                  <h2 className="text-sm sm:text-base font-black text-[#0F2744]">
                    Auditoría de calidad de datos en tiempo real
                  </h2>
                </div>
                <SmartBadge variant="warning">
                  {data.problemasCalidadDetectados.length} hallazgo(s)
                </SmartBadge>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {data.problemasCalidadDetectados.map((obs) => (
                  <li
                    key={obs}
                    className="flex items-start gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-medium text-[#334155]"
                  >
                    <AlertTriangle
                      size={14}
                      className="text-[#F97316] shrink-0 mt-0.5"
                    />
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            </SmartCard>
          )}

          {/* 5 & 6. DEMANDA POR DÍA Y DEMANDA POR HORARIO (AMERICA/LIMA) */}
          <section className="grid gap-6 lg:grid-cols-2">
            {/* Demanda por día */}
            <SmartCard className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF1F8] text-[#0F2744]">
                    <CalendarDays size={18} />
                  </div>
                  <div>
                    <h2 className="text-base font-black text-[#0F2744]">
                      Demanda por Día (America/Lima)
                    </h2>
                    <p className="text-[11px] font-medium text-[#64748B]">
                      Demanda comandada vs. ventas efectivamente cobradas
                    </p>
                  </div>
                </div>
                <SmartBadge variant="navy">
                  {data.demandaPorDia.length} día(s)
                </SmartBadge>
              </div>

              {data.demandaPorDia.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-8 text-center text-xs font-bold text-[#64748B]">
                  No hay registros de pedidos válidos en la ventana seleccionada.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.demandaPorDia.map((dia) => {
                    const anchoPct = Math.max(
                      6,
                      Math.round((dia.demandaComandada / maxDemandaDia) * 100)
                    );
                    return (
                      <div
                        key={dia.fechaLima}
                        className="rounded-2xl border border-[#F1F5F9] bg-[#F8FAFC] p-3.5 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-black text-[#0F2744]">
                              {dia.fechaLima}
                            </span>
                            <SmartBadge variant="neutral">
                              {dia.diaLargo}
                            </SmartBadge>
                          </div>
                          <div className="text-right text-xs font-bold text-[#0F172A]">
                            <span>{formatearMoneda(dia.demandaComandada)}</span>
                            <span className="text-[#64748B] font-medium ml-2">
                              ({dia.pedidosValidos} ped. · {dia.unidadesVendidas}{" "}
                              u.)
                            </span>
                          </div>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#0F2744] to-[#F97316]"
                            style={{ width: `${anchoPct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                          <span>
                            Completados: {dia.pedidosCompletados}
                          </span>
                          <span>
                            Cobrado en Caja: {formatearMoneda(dia.ventasCobradas)}{" "}
                            ({dia.pagosRegistrados} pagos)
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </SmartCard>

            {/* Demanda por horario */}
            <SmartCard className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F97316]">
                    <BarChart3 size={18} />
                  </div>
                  <div>
                    <h2 className="text-base font-black text-[#0F2744]">
                      Demanda por Horario (Hora Peruana)
                    </h2>
                    <p className="text-[11px] font-medium text-[#64748B]">
                      Conversión explícita UTC → America/Lima
                    </p>
                  </div>
                </div>
                <SmartBadge variant="orange">
                  {data.resumen.pedidosValidos} pedido(s)
                </SmartBadge>
              </div>

              {data.resumen.pedidosValidos === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-8 text-center text-xs font-bold text-[#64748B]">
                  Aún no existen pedidos válidos para graficar distribución horaria.
                </div>
              ) : (
                <>
                  <div className="flex items-end gap-1.5 h-44 pt-3">
                    {horasVisibles.map((item) => {
                      const pct =
                        item.demandaComandada > 0
                          ? Math.max(
                              10,
                              Math.round(
                                (item.demandaComandada / maxDemandaHora) * 100
                              )
                            )
                          : 5;
                      return (
                        <div
                          key={item.hora}
                          className="group flex-1 flex flex-col items-center justify-end h-full min-w-0"
                          title={`${item.etiqueta} (${item.franjaEtiqueta}): ${formatearMoneda(
                            item.demandaComandada
                          )} · ${item.pedidosValidos} pedido(s)`}
                        >
                          <div className="w-full flex-1 flex items-end">
                            <div
                              className={`w-full rounded-t-md transition-all ${
                                item.demandaComandada > 0
                                  ? "bg-[#F97316] group-hover:bg-[#EA580C]"
                                  : "bg-slate-200/80"
                              }`}
                              style={{ height: `${pct}%` }}
                            />
                          </div>
                          <span className="mt-1.5 font-mono text-[9px] font-bold text-[#64748B]">
                            {String(item.hora).padStart(2, "0")}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2 pt-2 border-t border-[#F1F5F9]">
                    {data.demandaPorHora
                      .filter((h) => h.pedidosValidos > 0 || h.ventasCobradas > 0)
                      .map((h) => (
                        <div
                          key={h.hora}
                          className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3 py-2 text-xs border border-slate-200/70"
                        >
                          <div>
                            <span className="font-mono font-black text-[#0F2744]">
                              {h.etiqueta}
                            </span>
                            <span className="ml-2 text-[11px] text-[#64748B]">
                              {h.pedidosValidos} ped. · {h.unidadesVendidas} u.
                            </span>
                          </div>
                          <span className="font-black text-[#C2410C]">
                            {formatearMoneda(h.demandaComandada)}
                          </span>
                        </div>
                      ))}
                  </div>
                </>
              )}
            </SmartCard>
          </section>

          {/* 4. PRODUCTOS CON MAYOR DEMANDA */}
          <SmartCard className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
              <div>
                <h2 className="text-base font-black text-[#0F2744]">
                  Productos con Mayor Demanda Histórica
                </h2>
                <p className="text-xs text-[#64748B]">
                  Frecuencia por pedido y unidades vendidas (excluye líneas y pedidos anulados). Activos actualmente en carta:{" "}
                  <strong>{data.resumen.productosCatalogoActivos}</strong> de{" "}
                  <strong>{data.resumen.productosCatalogoTotal}</strong>.
                </p>
              </div>
              <SmartBadge variant="navy">
                {data.productosMayorDemanda.length} producto(s) con venta
              </SmartBadge>
            </div>

            {data.productosMayorDemanda.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-xs font-bold text-[#64748B]">
                No hay detalles de pedidos válidos registrados todavía.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[11px] font-black uppercase tracking-wider text-[#64748B]">
                      <th className="py-2.5 pr-3">Producto</th>
                      <th className="py-2.5 px-3">Categoría</th>
                      <th className="py-2.5 px-3">Estado Carta</th>
                      <th className="py-2.5 px-3 text-right">Pedidos</th>
                      <th className="py-2.5 px-3 text-right">Unidades</th>
                      <th className="py-2.5 px-3 text-right">Part.</th>
                      <th className="py-2.5 pl-3 text-right">Importe</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {data.productosMayorDemanda.map((prod) => (
                      <tr key={prod.productoId} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 pr-3">
                          <p className="font-black text-[#0F2744]">
                            {prod.nombre}
                          </p>
                          <p className="text-[11px] font-mono text-[#64748B]">
                            {prod.codigo}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-[#475569] font-medium">
                          {prod.categoriaNombre}
                        </td>
                        <td className="py-3 px-3">
                          <SmartBadge
                            variant={prod.activo ? "success" : "neutral"}
                          >
                            {prod.activo ? "Activo" : "Inactivo"}
                          </SmartBadge>
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-[#0F172A]">
                          {prod.frecuenciaPedidos}
                        </td>
                        <td className="py-3 px-3 text-right font-black text-[#0F2744]">
                          {prod.cantidadVendida}
                        </td>
                        <td className="py-3 px-3 text-right font-semibold text-[#64748B]">
                          {prod.participacionUnidadesPct}%
                        </td>
                        <td className="py-3 pl-3 text-right font-black text-[#C2410C]">
                          {formatearMoneda(prod.importeVendido)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SmartCard>

          {/* 7 & 8. PREDICCIÓN DE PEDIDOS + RECOMENDACIONES OPERATIVAS */}
          <section className="grid gap-6 lg:grid-cols-2">
            {/* Predicciones */}
            <SmartCard className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF1F8] text-[#0F2744]">
                    <TrendingUp size={18} />
                  </div>
                  <div>
                    <h2 className="text-base font-black text-[#0F2744]">
                      Predicción de Pedidos (Próximos {data.predicciones.horizonteDias} días)
                    </h2>
                    <p className="text-[11px] text-[#64748B]">
                      Modelo activo: {data.predicciones.modeloUtilizado}
                    </p>
                  </div>
                </div>
                <SmartBadge
                  variant={data.predicciones.disponible ? "success" : "warning"}
                >
                  {data.predicciones.disponible
                    ? "Pronóstico activo"
                    : "En espera de datos"}
                </SmartBadge>
              </div>

              {!data.predicciones.disponible ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 space-y-2.5 text-center">
                  <BrainCircuit
                    size={28}
                    className="mx-auto text-[#F97316]"
                  />
                  <p className="text-sm font-black text-[#0F2744]">
                    Sin predicciones emitidas por insuficiencia muestral
                  </p>
                  <p className="text-xs text-[#64748B] max-w-md mx-auto">
                    {data.predicciones.motivoNoDisponible}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {data.predicciones.prediccionDiaria.map((pd) => (
                      <div
                        key={pd.fechaLima}
                        className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 flex items-center justify-between"
                      >
                        <div>
                          <p className="font-mono text-xs font-black text-[#0F2744]">
                            {pd.fechaLima} · {pd.diaNombre}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            ~{pd.pedidosEstimados} pedidos ·{" "}
                            {pd.unidadesEstimadas} u.
                          </p>
                        </div>
                        <span className="font-black text-xs text-[#C2410C]">
                          {formatearMoneda(pd.demandaEstimadaSoles)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {data.predicciones.prediccionPorProductoSegmento.length >
                    0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-black uppercase tracking-wider text-[#64748B]">
                        Top segmentos producto / día / franja
                      </p>
                      <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                        {data.predicciones.prediccionPorProductoSegmento
                          .slice(0, 10)
                          .map((seg) => (
                            <div
                              key={`${seg.productoId}-${seg.fechaObjetivoLima}-${seg.franjaId}`}
                              className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-[#0F2744] truncate">
                                  {seg.nombre}
                                </p>
                                <p className="text-[11px] text-[#64748B]">
                                  {seg.fechaObjetivoLima} · {seg.franjaEtiqueta}{" "}
                                  ({seg.observacionesSegmento} obs.)
                                </p>
                              </div>
                              <div className="text-right shrink-0 ml-2">
                                <p className="font-black text-[#0F2744]">
                                  {seg.unidadesEstimadas} u.
                                </p>
                                <p className="text-[11px] text-[#C2410C]">
                                  {formatearMoneda(seg.demandaEstimadaSoles)}
                                </p>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </SmartCard>

            {/* Recomendaciones Operativas */}
            <SmartCard className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3EB] text-[#F97316]">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <h2 className="text-base font-black text-[#0F2744]">
                      Recomendaciones Operativas
                    </h2>
                    <p className="text-[11px] text-[#64748B]">
                      {data.estado === "RECOPILANDO_DATOS"
                        ? "Se habilitarán al alcanzar el umbral mínimo de histórico"
                        : "Sugerencias basadas en pronósticos validados"}
                    </p>
                  </div>
                </div>
                <SmartBadge variant="navy">
                  {data.recomendaciones.length} acción(es)
                </SmartBadge>
              </div>

              <div className="space-y-2.5">
                {data.recomendaciones.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 space-y-2 text-center">
                    <Info size={24} className="mx-auto text-[#0F2744]" />
                    <p className="text-sm font-black text-[#0F2744]">
                      Sin recomendaciones operativas activas en producción
                    </p>
                    <p className="text-xs text-[#64748B] max-w-md mx-auto">
                      En entorno real, las recomendaciones se emitirán únicamente cuando existan datos suficientes ({data.umbrales.minDiasEstadistico} días y {data.umbrales.minPedidosEstadistico} pedidos válidos). Puedes revisar recomendaciones simuladas en la pestaña{" "}
                      <strong>B. Laboratorio de Machine Learning</strong>.
                    </p>
                  </div>
                ) : (
                  data.recomendaciones.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs sm:text-sm font-black text-[#0F2744]">
                          {rec.titulo}
                        </p>
                        <SmartBadge
                          variant={
                            rec.prioridad === "ALTA"
                              ? "orange"
                              : rec.prioridad === "MEDIA"
                              ? "info"
                              : "neutral"
                          }
                        >
                          {rec.prioridad}
                        </SmartBadge>
                      </div>
                      <p className="text-xs text-[#475569] leading-relaxed">
                        {rec.detalle}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </SmartCard>
          </section>

          {/* 9. INDICADORES DE VALIDACIÓN DEL MODELO */}
          <SmartCard className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF1F8] text-[#0F2744]">
                  <Cpu size={18} />
                </div>
                <div>
                  <h2 className="text-base font-black text-[#0F2744]">
                    Indicadores de Validación del Modelo
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Comparativa temporal (walk-forward) entre Baseline Estadístico y Random Forest Regressor
                  </p>
                </div>
              </div>
              <SmartBadge variant={estadoBadge.variant}>
                {data.validacionModelo.evaluacionEjecutada
                  ? `Evaluado en ${data.validacionModelo.muestrasEvaluadas} muestras`
                  : "Evaluación pendiente de datos"}
              </SmartBadge>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-[#0F2744]">
                    Estado 2 · Modelo Estadístico Estacional
                  </h3>
                  <SmartBadge
                    variant={
                      data.validacionModelo.estadistico.habilitado
                        ? "success"
                        : "neutral"
                    }
                  >
                    {data.validacionModelo.estadistico.habilitado
                      ? "Habilitado"
                      : `Requiere ${data.umbrales.minDiasEstadistico}d / ${data.umbrales.minPedidosEstadistico}p`}
                  </SmartBadge>
                </div>
                <p className="text-xs text-[#475569]">
                  {data.validacionModelo.estadistico.descripcion}
                </p>
                <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                  <div className="rounded-xl bg-white border border-slate-200 px-3 py-2">
                    <span className="text-[#64748B] block text-[11px]">
                      MAE
                    </span>
                    <strong className="text-[#0F2744]">
                      {data.validacionModelo.estadistico.mae ?? "Pendiente"}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 px-3 py-2">
                    <span className="text-[#64748B] block text-[11px]">
                      RMSE
                    </span>
                    <strong className="text-[#0F2744]">
                      {data.validacionModelo.estadistico.rmse ?? "Pendiente"}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 px-3 py-2">
                    <span className="text-[#64748B] block text-[11px]">
                      WAPE
                    </span>
                    <strong className="text-[#0F2744]">
                      {data.validacionModelo.estadistico.wape !== null
                        ? `${data.validacionModelo.estadistico.wape}%`
                        : "Pendiente"}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-[#0F2744]">
                    Estado 3 · Random Forest Regressor (TS)
                  </h3>
                  <SmartBadge
                    variant={
                      data.validacionModelo.randomForest.activo
                        ? "success"
                        : "neutral"
                    }
                  >
                    {data.validacionModelo.randomForest.estado}
                  </SmartBadge>
                </div>
                <p className="text-xs text-[#475569]">
                  {data.validacionModelo.randomForest.nota}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                  <div className="rounded-xl bg-white border border-slate-200 px-3 py-2">
                    <span className="text-[#64748B] block text-[11px]">
                      Requisito
                    </span>
                    <strong className="text-[#0F2744]">
                      {data.validacionModelo.randomForest.requisitoMinDias}d /{" "}
                      {data.validacionModelo.randomForest.requisitoMinPedidos}p
                    </strong>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 px-3 py-2">
                    <span className="text-[#64748B] block text-[11px]">
                      MAE
                    </span>
                    <strong className="text-[#0F2744]">
                      {data.validacionModelo.randomForest.mae ?? "No entrenado"}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 px-3 py-2">
                    <span className="text-[#64748B] block text-[11px]">
                      RMSE
                    </span>
                    <strong className="text-[#0F2744]">
                      {data.validacionModelo.randomForest.rmse ?? "No entrenado"}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 px-3 py-2">
                    <span className="text-[#64748B] block text-[11px]">
                      WAPE
                    </span>
                    <strong className="text-[#0F2744]">
                      {data.validacionModelo.randomForest.wape !== null
                        ? `${data.validacionModelo.randomForest.wape}%`
                        : "No entrenado"}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </SmartCard>
        </>
      )}
        </>
      )}
    </div>
  );
}
