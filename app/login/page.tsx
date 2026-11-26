"use client";

import React, { useState, useEffect, useRef, FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ChefHat,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  QrCode,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
} from "lucide-react";
import { SmartFastLogo } from "@/components/brand/SmartFastLogo";

type LoginResponse = {
  success: boolean;
  message?: string;
  data?: {
    redirectTo: string;
    usuario: {
      nombres: string;
      apellidos: string;
      rol: string;
    };
  };
};

const FEATURES = [
  {
    icon: QrCode,
    title: "Autoservicio y Carta QR",
    desc: "Menú digital interactivo por mesa con envío instantáneo directo a cocina.",
  },
  {
    icon: ChefHat,
    title: "Cocina y Despacho Ágil",
    desc: "Control de tiempos en pantalla KDS y comandas térmicas automáticas.",
  },
  {
    icon: Zap,
    title: "Gestión Comercial Unificada",
    desc: "Inventario, arqueo de caja, boletas, facturas y métricas en tiempo real.",
  },
] as const;

function mensajePorEstadoHttp(status: number): string {
  if (status >= 500) {
    return "El servidor de autenticación presentó un problema temporal. Verifica que PostgreSQL esté activo e inténtalo nuevamente.";
  }
  if (status === 404 || status === 405) {
    return "No se pudo contactar correctamente el endpoint de inicio de sesión. Recarga la página e inténtalo de nuevo.";
  }
  return `No se pudo iniciar sesión (código HTTP ${status}). Inténtalo nuevamente.`;
}

export default function LoginPage() {
  const [identificador, setIdentificador] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const [loginExitoso, setLoginExitoso] = useState(false);
  const [datosLogin, setDatosLogin] = useState<LoginResponse["data"] | null>(null);
  const [progreso, setProgreso] = useState(0);

  const timersRef = useRef<NodeJS.Timeout[]>([]);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const limpiarTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  const irAlPanel = () => {
    limpiarTimers();
    if (datosLogin?.redirectTo) {
      window.location.href = datosLogin.redirectTo;
    }
  };

  useEffect(() => {
    if (!loginExitoso || !datosLogin) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      window.location.href = datosLogin.redirectTo;
      return;
    }

    const duracion = 1500;
    const inicio = Date.now();

    intervalRef.current = setInterval(() => {
      const transcurrido = Date.now() - inicio;
      setProgreso(Math.min(100, (transcurrido / duracion) * 100));
    }, 30);

    const t = setTimeout(() => {
      window.location.href = datosLogin.redirectTo;
    }, duracion);

    timersRef.current = [t];
    return () => limpiarTimers();
  }, [loginExitoso, datosLogin]);

  async function iniciarSesion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    const identificadorNormalizado = identificador.trim();
    if (!identificadorNormalizado || !password) {
      setError("Ingresa tu usuario o correo y tu contraseña para continuar.");
      return;
    }

    try {
      setCargando(true);
      setError("");

      const respuesta = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          identificador: identificadorNormalizado,
          password,
        }),
      });

      const contentType = respuesta.headers.get("content-type")?.toLowerCase() ?? "";
      const cuerpoTexto = await respuesta.text();
      const pareceHtml =
        cuerpoTexto.trimStart().startsWith("<") ||
        !contentType.includes("application/json");

      if (pareceHtml) {
        throw new Error(mensajePorEstadoHttp(respuesta.status));
      }

      let resultado: LoginResponse | null = null;
      try {
        resultado = JSON.parse(cuerpoTexto) as LoginResponse;
      } catch {
        throw new Error(mensajePorEstadoHttp(respuesta.status));
      }

      if (!respuesta.ok || !resultado?.success || !resultado.data?.redirectTo) {
        throw new Error(
          resultado?.message ||
            (respuesta.status === 401
              ? "Credenciales incorrectas."
              : mensajePorEstadoHttp(respuesta.status))
        );
      }

      setDatosLogin(resultado.data);
      setLoginExitoso(true);
    } catch (err) {
      if (err instanceof TypeError) {
        setError("No hay conexión con el servidor. Verifica que la aplicación esté ejecutándose.");
      } else {
        setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
      }
      setCargando(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-[#0A1A30] overflow-x-hidden px-3 py-5 sm:px-6 sm:py-8">
      {/* Fondo Tecnológico SmartFast */}
      <div
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(#38BDF8 1px, transparent 1px), radial-gradient(#F97316 1px, transparent 1px)",
          backgroundSize: "38px 38px",
          backgroundPosition: "0 0, 19px 19px",
        }}
      />
      <div className="pointer-events-none fixed -top-36 -right-36 h-[440px] w-[440px] rounded-full bg-[#F97316]/20 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-36 -left-36 h-[440px] w-[440px] rounded-full bg-sky-500/15 blur-3xl" />

      {!loginExitoso ? (
        <div className="relative z-10 w-full max-w-[1060px] overflow-hidden rounded-3xl border border-white/12 bg-white shadow-[0_28px_80px_rgba(0,0,0,0.45)] grid grid-cols-1 lg:grid-cols-12 animate-in fade-in zoom-in-95 duration-300">
          {/* Panel Izquierdo: Presentación Tecnológica SmartFast (En móvil queda debajo del formulario) */}
          <section
            aria-label="Presentación SmartFast"
            className="order-2 lg:order-1 lg:col-span-6 flex flex-col justify-between bg-gradient-to-br from-[#0F2744] via-[#0F2744] to-[#0A1A30] p-6 sm:p-9 lg:p-10 text-white relative overflow-hidden"
          >
            <div className="pointer-events-none absolute -right-16 -bottom-16 h-64 w-64 rounded-full bg-[#F97316]/20 blur-2xl" />
            <div className="pointer-events-none absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-[#F97316] via-[#EA580C] to-transparent opacity-80 lg:hidden" />

            <div className="relative z-10 space-y-5 sm:space-y-6">
              {/* Marca Oficial en Panel Izquierdo */}
              <div className="hidden lg:block">
                <SmartFastLogo size="lg" tone="dark" showWordmark showSlogan />
              </div>

              <div className="space-y-3 lg:pt-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#F97316]/40 bg-[#F97316]/15 px-3 py-1 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.14em] text-[#FDBA74]">
                  <Sparkles size={12} className="text-[#F97316] shrink-0" />
                  <span>Plataforma Gastronómica Inteligente</span>
                </span>

                <h2 className="text-xl sm:text-2xl lg:text-[30px] font-black tracking-tight leading-[1.15] text-white">
                  Autoservicio QR, Cocina en Vivo y Caja 1-Clic
                </h2>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Unifica la atención en mesas, pedidos digitales por código QR, pantalla de cocina en vivo y facturación rápida desde un solo lugar.
                </p>
              </div>

              {/* Tarjetas Informativas */}
              <div className="space-y-2.5 sm:space-y-3 pt-1">
                {FEATURES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="group flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 backdrop-blur-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F97316]/50 hover:bg-white/[0.11] hover:shadow-lg hover:shadow-black/20"
                    >
                      <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white shadow-sm shadow-[#F97316]/30 transition-transform duration-200 group-hover:scale-105">
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-extrabold text-white tracking-tight">
                          {item.title}
                        </p>
                        <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 leading-snug">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pie discreto del panel */}
            <footer className="relative z-10 flex items-center justify-between gap-2 pt-5 mt-6 border-t border-white/10 text-[11px] sm:text-xs text-slate-300">
              <span className="flex items-center gap-1.5 font-semibold">
                <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                <span>Acceso seguro por roles</span>
              </span>
              <span className="rounded-md bg-white/10 px-2 py-0.5 font-bold text-[#FDBA74] border border-white/10 shrink-0">
                SmartFast POS v2.0
              </span>
            </footer>
          </section>

          {/* Panel Derecho: Formulario de Inicio de Sesión (Prioritario en móviles) */}
          <section
            aria-label="Formulario de inicio de sesión"
            className="order-1 lg:order-2 lg:col-span-6 p-5 sm:p-9 lg:p-10 flex flex-col justify-between bg-white"
          >
            <div>
              {/* Cabecera Móvil y Tablet con Logotipo Oficial */}
              <div className="flex items-center justify-between lg:hidden pb-4 mb-5 border-b border-slate-200/80">
                <SmartFastLogo size="md" tone="light" showWordmark showSlogan />
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#F97316]">
                  Acceso al Sistema
                </p>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#0F2744]">
                  Iniciar Sesión
                </h1>
                <p className="text-xs sm:text-sm font-medium text-slate-500">
                  Ingresa tu correo o usuario autorizado para continuar.
                </p>
              </div>

              {/* Alerta clara y segura de errores */}
              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-[13px] font-bold text-rose-800 shadow-2xs animate-in fade-in slide-in-from-top-1"
                >
                  <AlertCircle size={17} className="mt-0.5 shrink-0 text-rose-600" />
                  <span className="break-words leading-snug">{error}</span>
                </div>
              )}

              <form onSubmit={iniciarSesion} noValidate className="mt-6 space-y-4 sm:space-y-5">
                {/* Campo Usuario o Correo */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-identificador"
                    className="block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0F2744]"
                  >
                    Usuario o correo
                  </label>
                  <div className="relative group">
                    <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-[#F97316]">
                      <User size={18} />
                    </div>
                    <input
                      id="login-identificador"
                      name="identificador"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      required
                      value={identificador}
                      onChange={(e) => {
                        setIdentificador(e.target.value);
                        if (error) setError("");
                      }}
                      placeholder="usuario@smartfast.pe"
                      disabled={cargando}
                      className="w-full rounded-2xl border border-slate-200 bg-[#F4F7FB] py-3.5 pl-11 pr-4 text-sm font-semibold text-[#0F2744] placeholder:text-slate-400 outline-none transition-all duration-150 focus:border-[#F97316] focus:bg-white focus:ring-4 focus:ring-[#F97316]/15 disabled:opacity-60"
                    />
                  </div>
                </div>

                {/* Campo Contraseña */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0F2744]"
                  >
                    Contraseña
                  </label>
                  <div className="relative group">
                    <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-[#F97316]">
                      <Lock size={18} />
                    </div>
                    <input
                      id="login-password"
                      name="password"
                      type={mostrarPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError("");
                      }}
                      placeholder="Ingresa tu contraseña"
                      disabled={cargando}
                      className="w-full rounded-2xl border border-slate-200 bg-[#F4F7FB] py-3.5 pl-11 pr-12 text-sm font-semibold text-[#0F2744] placeholder:text-slate-400 outline-none transition-all duration-150 focus:border-[#F97316] focus:bg-white focus:ring-4 focus:ring-[#F97316]/15 disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarPassword((prev) => !prev)}
                      aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      title={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      disabled={cargando}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0F2744] transition cursor-pointer disabled:opacity-50"
                    >
                      {mostrarPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {/* Botón Principal */}
                <button
                  type="submit"
                  disabled={cargando}
                  className="group relative w-full mt-2 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] py-3.5 px-5 text-sm font-black tracking-wide text-white shadow-lg shadow-[#F97316]/30 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#F97316]/35 active:translate-y-0 active:scale-[0.99] cursor-pointer disabled:opacity-65 disabled:pointer-events-none"
                >
                  {cargando ? (
                    <>
                      <Loader2 size={18} className="animate-spin text-white" />
                      <span>Verificando credenciales...</span>
                    </>
                  ) : (
                    <>
                      <span>Ingresar a SmartFast</span>
                      <ArrowRight
                        size={17}
                        className="transition-transform duration-200 group-hover:translate-x-1"
                      />
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Pie del Formulario */}
            <div className="mt-7 pt-5 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <Link
                href="/carta"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-[#0F2744] hover:bg-[#F4F7FB] hover:text-[#F97316] transition"
              >
                <QrCode size={15} className="text-[#F97316]" />
                <span>Ver Carta Digital SmartFast</span>
                <ChevronRight
                  size={14}
                  className="transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </Link>

              <span className="text-[11px] font-semibold text-slate-500">
                Comida rápida e inteligente
              </span>
            </div>
          </section>
        </div>
      ) : (
        <div className="relative z-20 w-full max-w-md rounded-3xl border border-white/15 bg-[#0F2744]/95 p-8 text-center text-white shadow-2xl backdrop-blur-md animate-in zoom-in-95 duration-200 space-y-6">
          <div className="flex justify-center">
            <SmartFastLogo size="xl" tone="dark" showWordmark={false} />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316]/20 border border-[#F97316]/40 px-3.5 py-1 text-[11px] font-black uppercase tracking-widest text-[#FDBA74]">
              <Sparkles size={13} className="text-[#F97316]" />
              Acceso Autorizado
            </span>

            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              ¡Bienvenido a SmartFast
              {datosLogin?.usuario?.nombres
                ? `, ${datosLogin.usuario.nombres.split(" ")[0]}`
                : ""}
              !
            </h2>

            <p className="text-sm font-medium text-slate-300">
              Comida rápida e inteligente · Cargando tu módulo ({datosLogin?.usuario?.rol})
            </p>
          </div>

          <div className="space-y-2">
            <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#F97316] to-amber-400 transition-all duration-75"
                style={{ width: `${progreso}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={irAlPanel}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs font-bold text-white transition cursor-pointer"
          >
            <span>Entrar ahora</span>
            <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
