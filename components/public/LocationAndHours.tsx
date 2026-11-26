"use client";

import {
  MapPin,
  Clock,
  Phone,
  Car,
  Compass,
  CalendarCheck,
  Zap,
} from "lucide-react";

interface LocationAndHoursProps {
  direccion?: string;
  telefono?: string;
  correo?: string;
}

export function LocationAndHours({
  direccion = "Av. Principal 120 · Local SmartFast",
  telefono = "+51 987 654 321",
}: LocationAndHoursProps) {
  const telefonoNumerico = telefono.replace(/\D/g, "") || "51987654321";
  const whatsappUrl = `https://wa.me/${telefonoNumerico}?text=${encodeURIComponent(
    "¡Hola SmartFast! Deseo información sobre ubicación, horarios y pedidos."
  )}`;

  return (
    <section
      id="ubicacion"
      className="relative bg-[#0F2744] py-20 px-4 sm:px-6 lg:px-8 border-t border-white/10 overflow-hidden"
    >
      <div className="relative mx-auto max-w-7xl">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F97316]/30 bg-[#0A1A30] px-4 py-1.5 text-xs font-bold text-[#FDBA74] uppercase tracking-widest mb-4">
            <Compass size={14} className="text-[#F97316]" />
            <span>LOCAL & HORARIOS</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Ubicación, Horarios y{" "}
            <span className="text-[#F97316]">Atención Ágil</span>
          </h2>

          <p className="mt-4 text-slate-300 text-base sm:text-lg leading-relaxed">
            Visítanos para vivir la experiencia SmartFast en salón con pedidos QR o contáctanos para atención rápida.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div className="flex flex-col justify-between space-y-6 rounded-3xl border border-white/10 bg-[#0A1A30]/80 p-6 sm:p-8 backdrop-blur-md">
            <div>
              <h3 className="text-2xl font-black text-white mb-6 flex items-center gap-2.5">
                <Clock className="text-[#F97316]" size={24} />
                <span>Horarios de Atención</span>
              </h3>

              <div className="space-y-3.5">
                <div className="flex items-center justify-between p-4 rounded-2xl bg-[#0F2744] border border-white/10">
                  <div className="flex items-center gap-3">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <div>
                      <p className="font-bold text-white text-sm">Lunes a Viernes</p>
                      <p className="text-xs text-slate-400">Servicio continuo y autoservicio QR</p>
                    </div>
                  </div>
                  <span className="font-black text-[#F97316] text-sm">
                    11:00 AM – 10:30 PM
                  </span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F97316]/10 border border-[#F97316]/30">
                  <div className="flex items-center gap-3">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F97316]" />
                    <div>
                      <p className="font-bold text-white text-sm">Sábados, Domingos y Feriados</p>
                      <p className="text-xs text-[#FDBA74]">Atención extendida y combos especiales</p>
                    </div>
                  </div>
                  <span className="font-black text-[#F97316] text-base">
                    11:00 AM – 11:30 PM
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-white/10 space-y-4">
              <div className="flex items-center gap-3 text-slate-200 text-sm">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F2744] border border-white/10 text-[#F97316] shrink-0">
                  <MapPin size={17} />
                </div>
                <span>{direccion}</span>
              </div>

              <div className="flex items-center gap-3 text-slate-200 text-sm">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F2744] border border-white/10 text-[#F97316] shrink-0">
                  <Car size={17} />
                </div>
                <span>Acceso rápido para retiro en local y atención en salón</span>
              </div>

              <div className="flex items-center gap-3 text-slate-200 text-sm">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F2744] border border-white/10 text-[#F97316] shrink-0">
                  <Phone size={17} />
                </div>
                <span>Atención directa: {telefono}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-[#F97316]/30 bg-gradient-to-br from-[#0A1A30] via-[#0F2744] to-[#0A1A30] p-6 sm:p-8 shadow-2xl">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-[#F97316]/20 px-3.5 py-1 text-xs font-bold text-[#FDBA74] border border-[#F97316]/30 mb-4">
                <Zap size={12} className="text-[#F97316]" />
                <span>ATENCIÓN INTELIGENTE SMARTFAST</span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-white mb-4">
                Reserva o realiza consultas al instante
              </h3>

              <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-6">
                Contamos con zonas cómodas, servicio digital por código QR en cada mesa y despacho rápido desde nuestra cocina conectada.
              </p>

              <div className="relative rounded-2xl border border-white/10 bg-[#0A1A30] p-6 text-center overflow-hidden mb-6">
                <MapPin className="mx-auto text-[#F97316] mb-2" size={32} />
                <p className="font-black text-white text-base">
                  SmartFast · Local Principal
                </p>
                <p className="text-xs text-slate-400 mt-1">{direccion}</p>
              </div>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sf-btn-accent inline-flex items-center justify-center gap-3 rounded-2xl p-4 text-base font-black"
            >
              <CalendarCheck size={20} />
              <span>Contactar por WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
