"use client";

import React from "react";
import { Menu } from "lucide-react";
import { SmartFastLogo } from "@/components/brand/SmartFastLogo";
import type { UserSessionData } from "./DesktopSidebar";

interface MobileHeaderProps {
  onAbrirDrawer: () => void;
  sesion: UserSessionData | null;
  tituloModulo?: string;
}

export function MobileHeader({
  onAbrirDrawer,
  sesion,
  tituloModulo,
}: MobileHeaderProps) {
  return (
    <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-[#E2E8F0] bg-white/95 px-3 backdrop-blur-md lg:hidden shadow-2xs">
      <button
        type="button"
        onClick={onAbrirDrawer}
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F2744] hover:bg-[#EBF1F8] active:scale-95 transition cursor-pointer shrink-0"
        title="Abrir menú de navegación"
        aria-label="Abrir menú de navegación"
      >
        <Menu size={20} className="text-[#0F2744]" />
      </button>

      <div className="flex items-center gap-2 min-w-0">
        <SmartFastLogo size="xs" tone="light" showWordmark={false} />
        <div className="min-w-0 leading-tight">
          <span className="block text-sm font-black tracking-tight text-[#0F2744] truncate">
            Smart<span className="text-[#F97316]">Fast</span>
          </span>
          {tituloModulo && (
            <span className="block text-[10px] font-bold text-[#64748B] truncate leading-none">
              {tituloModulo}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center shrink-0">
        {sesion?.rol ? (
          <span className="rounded-lg border border-[#FED7AA] bg-[#FFF3EB] px-2.5 py-1 text-[10px] font-black uppercase text-[#C2410C]">
            {sesion.rol}
          </span>
        ) : (
          <div className="h-8 w-8 rounded-full bg-[#EBF1F8] border border-[#C7D7EB] flex items-center justify-center text-xs font-black text-[#0F2744]">
            SF
          </div>
        )}
      </div>
    </header>
  );
}
