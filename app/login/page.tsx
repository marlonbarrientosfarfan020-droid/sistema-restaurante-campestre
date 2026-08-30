"use client";

import React, { useState, useEffect, useRef, FormEvent } from "react";
import {
  Eye,
  EyeOff,
  Lock,
  User,
  UtensilsCrossed,
  Sparkles,
  ArrowRight,
  ChevronRight,
  SunMedium,
} from "lucide-react";

type LoginResponse = {
  success: boolean;
  message: string;
  data?: {
    redirectTo: string;
    usuario: {
      nombres: string;
      apellidos: string;
      rol: string;
    };
  };
};

export default function LoginPage() {
  const [identificador, setIdentificador] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  // Estados para la animación y secuencia de 5 segundos
  const [loginExitoso, setLoginExitoso] = useState(false);
  const [faseBienvenida, setFaseBienvenida] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [datosLogin, setDatosLogin] = useState<LoginResponse["data"] | null>(null);
  const [progreso, setProgreso] = useState(0);

  const timersRef = useRef<NodeJS.Timeout[]>([]);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const limpiarTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  const saltarAlDashboard = () => {
    limpiarTimers();
    if (datosLogin?.redirectTo) {
      window.location.href = datosLogin.redirectTo;
    }
  };

  useEffect(() => {
    if (!loginExitoso || !datosLogin) return;

    // Respetar prefers-reduced-motion
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      window.location.href = datosLogin.redirectTo;
      return;
    }

    // Cronograma de la Secuencia de 5 Segundos (5000ms):
    // 0ms   -> Fase 1: Entrada suave + Logo 3D + "¡Bienvenido a Chinka Chinka!"
    // 1400ms -> Fase 2: "Donde te pierdes con el buen sabor"
    // 3000ms -> Fase 3: "Una experiencia llena de sabor, naturaleza y tradición."
    // 4700ms -> Fase 4: Fade out suave hacia el dashboard
    // 5000ms -> Redirección al Dashboard
    setFaseBienvenida(1);

    const t1 = setTimeout(() => setFaseBienvenida(2), 1400);
    const t2 = setTimeout(() => setFaseBienvenida(3), 3000);
    const t3 = setTimeout(() => setFaseBienvenida(4), 4700);
    const t4 = setTimeout(() => {
      window.location.href = datosLogin.redirectTo;
    }, 5000);

    timersRef.current = [t1, t2, t3, t4];

    // Barra de progreso fluida (0% a 100% en 5000ms)
    const inicio = Date.now();
    const duracion = 5000;
    intervalRef.current = setInterval(() => {
      const transcurrido = Date.now() - inicio;
      const pct = Math.min(100, (transcurrido / duracion) * 100);
      setProgreso(pct);
    }, 40);

    return () => limpiarTimers();
  }, [loginExitoso, datosLogin]);

  async function iniciarSesion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    try {
      setCargando(true);
      setError("");

      const respuesta = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          identificador,
          password,
        }),
      });

      const resultado = (await respuesta.json()) as LoginResponse;

      if (!respuesta.ok || !resultado.success || !resultado.data) {
        throw new Error(resultado.message || "Credenciales incorrectas.");
      }

      // Login exitoso: Iniciar secuencia de bienvenida
      setDatosLogin(resultado.data);
      setLoginExitoso(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al iniciar sesión.");
      setCargando(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-[#F5F3EF] overflow-hidden select-none">
      {/* ============================================================
          FONDO PANORÁMICO CAMPESTRE CON LUZ SOLAR CÁLIDA
          ============================================================ */}
      <div className="absolute inset-0 z-0">
        <img
          src="/img/hero-campestre.jpg"
          alt="Restaurante Campestre Chinka Chinka"
          className={`w-full h-full object-cover object-center transition-transform duration-1000 ${
            loginExitoso ? "scale-110 filter brightness-95" : "scale-100 filter brightness-90"
          }`}
        />
        {/* Capa de luz solar y atmósfera natural verde bosque / nogal */}
        <div
          className={`absolute inset-0 transition-opacity duration-1000 ${
            loginExitoso
              ? "bg-gradient-to-tr from-[#1E382B]/90 via-[#2B1D16]/80 to-[#1E382B]/85 backdrop-blur-[3px]"
              : "bg-gradient-to-tr from-[#1E382B]/85 via-[#2B1D16]/75 to-[#1E382B]/60 backdrop-blur-[2px]"
          }`}
        />
        {/* Rayo de sol cálido sutil */}
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-amber-400/20 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* ============================================================
          SECUENCIA 1: FORMULARIO DE LOGIN CON FADE + ZOOM SUAVE
          ============================================================ */}
      {!loginExitoso && (
        <div className="relative z-10 w-full max-w-md p-4 sm:p-6 transition-all duration-500 animate-in fade-in zoom-in-95">
          <div className="rounded-3xl border border-[#E2DDD5]/80 bg-[#FFFFFF] p-6 sm:p-8 shadow-2xl backdrop-blur-sm">
            {/* Header del Login con Logo Original */}
            <div className="text-center space-y-3 pb-2">
              <div className="relative mx-auto w-24 h-24 sm:w-28 sm:h-28">
                <img
                  src="/img/logo-chinka.png"
                  alt="Logo Chinka Chinka"
                  className="w-full h-full object-contain drop-shadow-md"
                />
              </div>

              <div>
                <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-[#B8532F]">
                  Restaurante Campestre
                </p>
                <h1 className="font-serif text-2xl sm:text-3xl font-black text-[#1E382B] tracking-tight mt-0.5">
                  Chinka Chinka
                </h1>
                <p className="text-xs font-medium text-[#665E55] italic mt-1">
                  “Donde te pierdes con el buen sabor”
                </p>
              </div>

              {/* Línea textil andina sutil */}
              <div className="w-16 h-0.5 mx-auto bg-gradient-to-r from-[#1E382B] via-[#D69E2E] to-[#B8532F] rounded-full mt-2" />
            </div>

            {/* Alerta de Error */}
            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-800 flex items-center gap-2 animate-in fade-in slide-in-from-top-1">
                <span className="h-2 w-2 rounded-full bg-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Formulario */}
            <form onSubmit={iniciarSesion} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#2B1D16] mb-1.5">
                  Usuario o Correo
                </label>
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#665E55] pointer-events-none">
                    <User size={18} />
                  </div>
                  <input
                    type="text"
                    required
                    value={identificador}
                    onChange={(e) => setIdentificador(e.target.value)}
                    placeholder="Ej: mozo1 o admin@chinka.pe"
                    disabled={cargando}
                    className="w-full rounded-2xl border border-[#E2DDD5] bg-[#FAF8F5] py-3 pl-11 pr-4 text-sm font-semibold text-[#1C1917] outline-none transition focus:border-[#1E382B] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#1E382B]/10 disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#2B1D16] mb-1.5">
                  Contraseña
                </label>
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#665E55] pointer-events-none">
                    <Lock size={18} />
                  </div>
                  <input
                    type={mostrarPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    disabled={cargando}
                    className="w-full rounded-2xl border border-[#E2DDD5] bg-[#FAF8F5] py-3 pl-11 pr-11 text-sm font-semibold text-[#1C1917] outline-none transition focus:border-[#1E382B] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#1E382B]/10 disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarPassword(!mostrarPassword)}
                    tabIndex={-1}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#665E55] hover:text-[#1E382B] transition p-1"
                    title={mostrarPassword ? "Ocultar contraseña" : "Ver contraseña"}
                  >
                    {mostrarPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Botón Principal Verde Bosque */}
              <button
                type="submit"
                disabled={cargando}
                className="w-full mt-2 flex items-center justify-center gap-2 rounded-2xl bg-[#1E382B] hover:bg-[#15281E] text-white py-3.5 px-5 text-sm font-black tracking-wide shadow-lg shadow-[#1E382B]/25 active:scale-[0.98] transition cursor-pointer disabled:opacity-50"
              >
                {cargando ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    <span>Validando credenciales...</span>
                  </>
                ) : (
                  <>
                    <span>Ingresar al Sistema</span>
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

            {/* Enlace Carta Pública */}
            <div className="mt-6 pt-5 border-t border-[#E2DDD5] text-center">
              <a
                href="/carta"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E382B] hover:text-[#B8532F] transition"
              >
                <UtensilsCrossed size={14} />
                <span>Ver Carta Digital Pública</span>
                <ChevronRight size={13} />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          SECUENCIA 2: ANIMACIÓN POST LOGIN DE 5 SEGUNDOS
          ============================================================ */}
      {loginExitoso && (
        <div
          className={`relative z-20 w-full h-full min-h-screen flex flex-col items-center justify-between p-6 sm:p-10 text-center transition-all duration-700 ${
            faseBienvenida === 4 ? "opacity-0 scale-105" : "opacity-100 scale-100"
          }`}
        >
          {/* Botón "Saltar" en la Esquina Superior Derecha */}
          <div className="w-full flex justify-end">
            <button
              type="button"
              onClick={saltarAlDashboard}
              className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-[#FFF9ED] backdrop-blur-md hover:bg-white/25 active:scale-95 transition cursor-pointer shadow-lg"
            >
              <span>Saltar</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {/* Contenido Central: Logo 3D + Textos Progresivos */}
          <div className="max-w-xl mx-auto my-auto space-y-6 sm:space-y-8">
            {/* 3. Logo con Efecto 3D y Resplandor Dorado */}
            <div className="relative mx-auto w-36 h-36 sm:w-44 sm:h-44 group cursor-default">
              <div
                className="w-full h-full transition-transform duration-700 ease-out"
                style={{
                  transform: "perspective(800px) rotateX(8deg) rotateY(-4deg) scale(1.05)",
                  filter: "drop-shadow(0 15px 35px rgba(214, 158, 46, 0.45)) drop-shadow(0 4px 10px rgba(0, 0, 0, 0.4))",
                }}
              >
                <img
                  src="/img/logo-chinka.png"
                  alt="Logo Chinka Chinka 3D"
                  className="w-full h-full object-contain animate-pulse"
                />
              </div>
            </div>

            {/* 4. ¡Bienvenido a Chinka Chinka! */}
            <div
              className={`space-y-2 transition-all duration-700 ease-out ${
                faseBienvenida >= 1
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D69E2E]/20 border border-[#D69E2E]/40 px-4 py-1 text-xs font-black uppercase tracking-widest text-[#D69E2E] shadow-sm">
                <Sparkles size={14} />
                <span>Acceso Autorizado</span>
              </div>

              <h2 className="font-serif text-3xl sm:text-5xl font-black text-[#FFF9ED] tracking-tight leading-tight drop-shadow-md">
                ¡Bienvenido a Chinka Chinka!
              </h2>

              {datosLogin?.usuario && (
                <p className="text-sm sm:text-base font-bold text-[#EBF3EE] drop-shadow-xs">
                  Hola, {datosLogin.usuario.nombres} ({datosLogin.usuario.rol})
                </p>
              )}
            </div>

            {/* 5. "Donde te pierdes con el buen sabor" */}
            <div
              className={`transition-all duration-700 ease-out ${
                faseBienvenida >= 2
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              <p className="font-serif text-xl sm:text-2xl italic font-bold text-[#D69E2E] drop-shadow-sm">
                “Donde te pierdes con el buen sabor”
              </p>
            </div>

            {/* 6. "Una experiencia llena de sabor, naturaleza y tradición." */}
            <div
              className={`transition-all duration-700 ease-out ${
                faseBienvenida >= 3
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4"
              }`}
            >
              <p className="text-xs sm:text-sm text-[#E2DDD5] max-w-md mx-auto leading-relaxed drop-shadow-xs">
                Una experiencia llena de sabor, naturaleza y tradición.
              </p>
            </div>
          </div>

          {/* 7. Barra de Progreso Fluida hacia el Dashboard */}
          <div className="w-full max-w-xs mx-auto space-y-2 pb-4">
            <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden backdrop-blur-sm">
              <div
                className="h-full bg-gradient-to-r from-[#D69E2E] via-[#B8532F] to-[#1E382B] transition-all duration-75 ease-linear rounded-full"
                style={{ width: `${progreso}%` }}
              />
            </div>
            <p className="text-[10px] font-bold text-[#E2DDD5]/80 uppercase tracking-widest">
              Preparando tu panel campestre...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}