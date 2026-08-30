"use client";

import React from "react";
import { Menu } from "lucide-react";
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
    <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between border-b border-[#E2DDD5] bg-[#FFFFFF]/95 px-3 backdrop-blur-md lg:hidden shadow-xs">
      {/* Botón ☰ Menú Hamburguesa */}
      <button
        type="button"
        onClick={onAbrirDrawer}
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FAF8F5] border border-[#E2DDD5] text-[#1E382B] hover:bg-[#EBF3EE] active:scale-95 transition cursor-pointer shrink-0 shadow-2xs"
        title="Abrir menú de navegación"
        aria-label="Abrir menú de navegación"
      >
        <Menu size={20} className="text-[#1E382B]" />
      </button>

      {/* Centro: Logo e Identidad Campestre */}
      <div className="flex items-center gap-2 min-w-0 text-center">
        <div className="relative h-7 w-7 rounded-lg bg-[#FAF8F5] border border-[#E2DDD5] p-0.5 shrink-0 shadow-2xs flex items-center justify-center">
          <img
            src="/img/logo-chinka.png"
            alt="Logo Chinka Chinka"
            className="w-full h-full object-contain"
          />
        </div>
        <div className="min-w-0">
          <span className="block font-serif text-sm font-black tracking-tight text-[#1E382B] truncate leading-tight">
            CHINKA CHINKA
          </span>
          {tituloModulo && (
            <span className="block text-[10px] font-bold text-[#665E55] truncate leading-none">
              {tituloModulo}
            </span>
          )}
        </div>
      </div>

      {/* Derecha: Badge de Usuario / Rol */}
      <div className="flex items-center shrink-0">
        {sesion?.rol ? (
          <span className="rounded-lg border border-[#E2DDD5] bg-[#FAF8F5] px-2.5 py-1 text-[10px] font-black uppercase text-[#1E382B] shadow-2xs">
            {sesion.rol}
          </span>
        ) : (
          <div className="h-8 w-8 rounded-full bg-[#EBF3EE] border border-[#E2DDD5] flex items-center justify-center text-xs font-black text-[#1E382B]">
            CC
          </div>
        )}
      </div>
    </header>
  );
}
