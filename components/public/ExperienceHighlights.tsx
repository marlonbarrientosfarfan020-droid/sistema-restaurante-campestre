"use client";

import { ChefHat, CreditCard, QrCode, Zap } from "lucide-react";

export function ExperienceHighlights() {
  const highlights = [
    {
      step: "PASO 01",
      icon: QrCode,
      title: "Escanea el QR de tu mesa",
      description:
        "Accede al menú digital SmartFast desde tu celular sin descargar apps. Tu mesa queda identificada automáticamente.",
      iconColor: "text-[#F97316]",
    },
    {
      step: "PASO 02",
      icon: ChefHat,
      title: "Cocina conectada en vivo",
      description:
        "Tu orden llega directo al monitor de cocina y al equipo de salón con tus indicaciones especiales para cero errores.",
      iconColor: "text-sky-400",
    },
    {
      step: "PASO 03",
      icon: CreditCard,
      title: "Entrega ágil y pago flexible",
      description:
        "Recibe tus platos rápido en tu mesa y solicita tu cuenta al instante pagando con Yape, Plin, Tarjeta o Efectivo.",
      iconColor: "text-emerald-400",
    },
  ];

  return (
    <section
      id="experiencia"
      className="relative bg-[#0F2744] py-20 px-4 sm:px-6 lg:px-8 border-t border-b border-white/10 overflow-hidden"
    >
      <div className="relative mx-auto max-w-7xl">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F97316]/30 bg-[#0A1A30] px-4 py-1.5 text-xs font-bold text-[#FDBA74] uppercase tracking-widest mb-4">
            <Zap size={14} className="text-[#F97316]" />
            <span>ASÍ FUNCIONA SMARTFAST</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Experiencia diseñada para{" "}
            <span className="text-[#F97316]">cero esperas</span>
          </h2>

          <p className="mt-4 text-slate-300 text-base sm:text-lg leading-relaxed">
            Comida rápida e inteligente: tecnología práctica para que disfrutes más tiempo compartiendo y menos tiempo esperando.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-3xl border border-white/10 bg-[#0A1A30]/80 p-8 backdrop-blur-md shadow-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-[#F97316]/50 group"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F2744] border border-white/10 shadow-inner group-hover:scale-105 transition-transform">
                    <Icon size={28} className={item.iconColor} />
                  </div>
                  <span className="font-mono text-xs font-black text-[#FDBA74] bg-[#F97316]/15 border border-[#F97316]/30 px-3 py-1 rounded-full">
                    {item.step}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-black text-white mb-3 group-hover:text-[#FDBA74] transition">
                  {item.title}
                </h3>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
