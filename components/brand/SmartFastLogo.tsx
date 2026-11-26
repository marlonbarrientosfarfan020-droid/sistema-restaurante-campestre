import React from "react";
import Image from "next/image";

interface SmartFastLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  tone?: "light" | "dark";
  showWordmark?: boolean;
  showSlogan?: boolean;
  className?: string;
}

const SIZES = {
  xs: { box: "h-7 w-7 rounded-lg p-0.5", imgSizes: "28px", title: "text-sm", slogan: "text-[9px]" },
  sm: { box: "h-9 w-9 rounded-xl p-1", imgSizes: "36px", title: "text-base", slogan: "text-[10px]" },
  md: { box: "h-11 w-11 rounded-xl p-1", imgSizes: "44px", title: "text-lg", slogan: "text-[10px]" },
  lg: { box: "h-14 w-14 rounded-2xl p-1.5", imgSizes: "56px", title: "text-2xl", slogan: "text-[11px]" },
  xl: { box: "h-20 w-20 rounded-3xl p-2", imgSizes: "80px", title: "text-3xl", slogan: "text-xs" },
};

/**
 * Emblema y logotipo oficial de SmartFast ("Comida rápida e inteligente").
 * Utiliza el recurso gráfico oficial alojado en /img/logo-smartfast.jpg.
 */
export function SmartFastLogo({
  size = "md",
  tone = "light",
  showWordmark = true,
  showSlogan = false,
  className = "",
}: SmartFastLogoProps) {
  const s = SIZES[size];
  const isDarkSurface = tone === "dark";

  return (
    <div className={`inline-flex items-center gap-3 min-w-0 select-none ${className}`}>
      <div
        className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm transition-transform duration-200 ${s.box} ${
          isDarkSurface
            ? "border border-white/25 ring-1 ring-white/10 shadow-black/25"
            : "border border-[#E2E8F0] ring-1 ring-[#0F2744]/5 shadow-[#0F2744]/10"
        }`}
      >
        <div className="relative h-full w-full">
          <Image
            src="/img/logo-smartfast.jpg"
            alt="Logotipo oficial SmartFast"
            fill
            sizes={s.imgSizes}
            priority={size === "lg" || size === "xl"}
            className="object-contain"
          />
        </div>
      </div>

      {showWordmark && (
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-0.5 truncate">
            <span
              className={`font-black tracking-tight ${s.title} ${
                isDarkSurface ? "text-white" : "text-[#0F2744]"
              }`}
            >
              Smart
            </span>
            <span className={`font-black tracking-tight text-[#F97316] ${s.title}`}>
              Fast
            </span>
          </div>
          {showSlogan && (
            <p
              className={`font-bold uppercase tracking-[0.14em] truncate ${s.slogan} ${
                isDarkSurface ? "text-[#FDBA74]" : "text-[#64748B]"
              }`}
            >
              Comida rápida e inteligente
            </p>
          )}
        </div>
      )}
    </div>
  );
}
