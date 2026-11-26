"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Copy, ExternalLink, Globe, LogOut, X } from "lucide-react";
import { toast } from "sonner";
import { SmartFastLogo } from "@/components/brand/SmartFastLogo";
import {
  getVisibleNavSections,
  isNavItemActive,
  type NavItem,
} from "@/lib/navigation";
import type { UserSessionData } from "./DesktopSidebar";

interface MobileDrawerProps {
  abierto: boolean;
  onCerrar: () => void;
  sesion: UserSessionData | null;
  cargandoSesion: boolean;
  onCerrarSesion: () => void;
  cerrandoSesion: boolean;
}

export function MobileDrawer({
  abierto,
  onCerrar,
  sesion,
  cargandoSesion,
  onCerrarSesion,
  cerrandoSesion,
}: MobileDrawerProps) {
  const pathname = usePathname();
  const [copiado, setCopiado] = useState(false);

  const sections = getVisibleNavSections(sesion?.rol);

  useEffect(() => {
    if (abierto) {
      onCerrar();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (abierto) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [abierto]);

  const copiarLinkCarta = async () => {
    try {
      const url = `${window.location.origin}/carta`;
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      toast.success("Enlace de la carta digital copiado");
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      toast.error("Error al copiar enlace");
    }
  };

  const renderNavLink = (item: NavItem) => {
    const Icon = item.icon;
    const active = isNavItemActive(pathname, item);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onCerrar}
        className={`group relative flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-sm font-semibold transition-all duration-150 active:scale-[0.98] ${
          active
            ? "bg-[#17365D] text-white shadow-sm font-bold"
            : "text-slate-300 hover:bg-[#17365D]/60 hover:text-white"
        }`}
      >
        {active && (
          <span className="absolute left-0 top-2 bottom-2 w-1.5 rounded-r bg-[#F97316]" />
        )}
        <Icon
          size={20}
          className={`shrink-0 transition-colors ${
            active ? "text-[#F97316]" : "text-slate-400 group-hover:text-white"
          }`}
        />
        <span className="truncate flex-1">{item.label}</span>
        {item.badgeText && (
          <span className="rounded-md bg-[#F97316] px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
            {item.badgeText}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-50 bg-[#0A1A30]/75 backdrop-blur-xs transition-opacity duration-300 lg:hidden ${
          abierto ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onCerrar}
        aria-hidden="true"
      />

      {/* Drawer deslizante */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-[85vw] max-w-sm flex-col bg-[#0F2744] text-white shadow-2xl transition-transform duration-300 ease-out lg:hidden ${
          abierto ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#17365D] px-4 py-4">
          <Link href="/dashboard" onClick={onCerrar} className="min-w-0">
            <SmartFastLogo size="sm" tone="dark" showWordmark showSlogan />
          </Link>

          <button
            type="button"
            onClick={onCerrar}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-300 hover:bg-[#17365D] hover:text-white transition cursor-pointer"
            title="Cerrar menú"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-none">
          {sections.map((section) => (
            <div key={section.id} className="space-y-1">
              {section.id !== "resumen" && (
                <p className="px-3.5 pb-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#FDBA74]/90">
                  {section.title}
                </p>
              )}
              {section.items.map(renderNavLink)}
            </div>
          ))}
        </div>

        <div className="border-t border-[#17365D] p-3.5 space-y-2.5 pb-safe">
          <div className="flex items-center justify-between rounded-xl bg-[#17365D]/75 p-2.5 text-xs text-slate-200 border border-[#244A7A]">
            <Link
              href="/carta"
              target="_blank"
              onClick={onCerrar}
              className="flex items-center gap-2 hover:text-[#FDBA74] transition min-w-0 truncate font-bold"
            >
              <Globe size={15} className="text-[#F97316] shrink-0" />
              <span className="truncate">Ver Carta Digital</span>
              <ExternalLink size={12} className="opacity-70 shrink-0" />
            </Link>
            <button
              type="button"
              onClick={copiarLinkCarta}
              className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F2744] text-slate-200 hover:bg-[#F97316] hover:text-white transition cursor-pointer"
              title="Copiar enlace"
            >
              {copiado ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
            </button>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#0A1A30] p-3 border border-[#17365D]">
            <div className="min-w-0 flex-1 pr-2">
              <p className="truncate text-xs font-extrabold text-white">
                {cargandoSesion
                  ? "Cargando..."
                  : sesion?.nombres
                  ? `${sesion.nombres} ${sesion.apellidos || ""}`
                  : "Usuario"}
              </p>
              <p className="text-[10px] font-bold text-[#F97316] uppercase tracking-wider">
                {sesion?.rol || "PERSONAL"}
              </p>
            </div>

            <button
              type="button"
              onClick={onCerrarSesion}
              disabled={cerrandoSesion}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-950/60 text-rose-300 hover:bg-rose-600 hover:text-white transition cursor-pointer disabled:opacity-50"
              title="Cerrar sesión"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
