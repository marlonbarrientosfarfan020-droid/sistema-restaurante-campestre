"use client";

import React from "react";
import { Menu, UtensilsCrossed } from "lucide-react";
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
    <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-[#E8DAC2] bg-[#FFFDF9]/95 px-3 backdrop-blur-md lg:hidden shadow-xs">
      {/* Botón ☰ Menú Hamburguesa */}
      <button
        type="button"
        onClick={onAbrirDrawer}
        className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4E7CF] text-[#35251F] hover:bg-[#DEC8A5] active:scale-95 transition cursor-pointer shrink-0 shadow-xs"
        title="Abrir menú de navegación"
        aria-label="Abrir menú de navegación"
      >
        <Menu size={22} className="text-[#35251F]" />
      </button>

      {/* Centro: Título de Identidad Campestre */}
      <div className="flex items-center gap-2 min-w-0 text-center">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#B8643B] text-white shrink-0 shadow-xs">
          <UtensilsCrossed size={14} />
        </div>
        <div className="min-w-0">
          <span className="block text-sm font-black tracking-tight text-[#35251F] truncate leading-tight">
            CHINKA CHINKA
          </span>
          {tituloModulo && (
            <span className="block text-[10px] font-bold text-[#746961] truncate leading-none">
              {tituloModulo}
            </span>
          )}
        </div>
      </div>

      {/* Derecha: Badge de Usuario / Rol */}
      <div className="flex items-center shrink-0">
        {sesion?.rol ? (
          <span className="rounded-lg border border-[#DEC8A5] bg-[#FFF8E7] px-2 py-1 text-[10px] font-black uppercase text-[#5D4037] shadow-2xs">
            {sesion.rol}
          </span>
        ) : (
          <div className="h-8 w-8 rounded-full bg-[#F4E7CF] border border-[#DEC8A5] flex items-center justify-center text-xs font-black text-[#5D4037]">
            CC
          </div>
        )}
      </div>
    </header>
  );
}
