"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  ExternalLink,
  Globe,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";
import { SmartFastLogo } from "@/components/brand/SmartFastLogo";
import {
  getVisibleNavSections,
  isNavItemActive,
  type NavItem,
} from "@/lib/navigation";

export interface UserSessionData {
  sub?: string;
  sucursalId?: string;
  nombres?: string;
  apellidos?: string;
  correo?: string;
  rol?: "SUPERADMIN" | "ADMINISTRADOR" | "CAJERO" | "MOZO" | "COCINA" | "BARRA" | "GERENTE";
}

interface DesktopSidebarProps {
  sesion: UserSessionData | null;
  cargandoSesion: boolean;
  onCerrarSesion: () => void;
  cerrandoSesion: boolean;
  colapsado?: boolean;
  onToggleColapso?: () => void;
}

export function DesktopSidebar({
  sesion,
  cargandoSesion,
  onCerrarSesion,
  cerrandoSesion,
  colapsado = false,
  onToggleColapso,
}: DesktopSidebarProps) {
  const pathname = usePathname();
  const [copiado, setCopiado] = useState(false);

  const sections = getVisibleNavSections(sesion?.rol);

  const copiarLinkCarta = async () => {
    try {
      const url = `${window.location.origin}/carta`;
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      toast.success("Enlace de la carta digital copiado");
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      toast.error("No se pudo copiar el enlace");
    }
  };

  const renderNavLink = (item: NavItem) => {
    const Icon = item.icon;
    const active = isNavItemActive(pathname, item);
    return (
      <Link
        key={item.href}
        href={item.href}
        title={colapsado ? item.label : undefined}
        className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all duration-150 ${
          colapsado ? "justify-center px-2" : ""
        } ${
          active
            ? "bg-[#17365D] text-white shadow-sm font-bold"
            : "text-slate-300 hover:bg-[#17365D]/60 hover:text-white"
        }`}
      >
        {active && (
          <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r bg-[#F97316]" />
        )}
        <Icon
          size={18}
          className={`shrink-0 transition-colors ${
            active ? "text-[#F97316]" : "text-slate-400 group-hover:text-white"
          }`}
        />
        {!colapsado && (
          <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
            <span className="truncate">{item.label}</span>
            {item.badgeText && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                  active
                    ? "bg-[#F97316] text-white"
                    : "bg-[#1E4473] text-[#FDBA74]"
                }`}
              >
                {item.badgeText}
              </span>
            )}
          </div>
        )}
      </Link>
    );
  };

  return (
    <aside
      className={`hidden lg:flex flex-col shrink-0 border-r border-[#17365D] bg-[#0F2744] text-white transition-all duration-200 select-none ${
        colapsado ? "w-20" : "w-64"
      }`}
      style={{ minHeight: "100vh" }}
    >
      {/* Cabecera con Logo SmartFast */}
      <div className="flex items-center justify-between border-b border-[#17365D] px-4 py-4">
        <Link href="/dashboard" className="min-w-0">
          <SmartFastLogo
            size="sm"
            tone="dark"
            showWordmark={!colapsado}
            showSlogan={!colapsado}
          />
        </Link>

        {onToggleColapso && (
          <button
            type="button"
            onClick={onToggleColapso}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-[#17365D] hover:text-white transition cursor-pointer"
            title={colapsado ? "Expandir menú" : "Colapsar menú"}
            aria-label={colapsado ? "Expandir menú" : "Colapsar menú"}
          >
            {colapsado ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        )}
      </div>

      {/* Navegación con Scroll */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-none">
        {sections.map((section) => (
          <div key={section.id} className="space-y-1">
            {!colapsado && section.id !== "resumen" && (
              <p className="px-3 pb-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#FDBA74]/90">
                {section.title}
              </p>
            )}
            {section.items.map(renderNavLink)}
          </div>
        ))}
      </div>

      {/* Pie del Sidebar: Carta Digital + Usuario */}
      <div className="border-t border-[#17365D] p-3 space-y-2.5">
        {!colapsado ? (
          <div className="flex items-center justify-between rounded-xl bg-[#17365D]/75 p-2.5 text-xs text-slate-200 border border-[#244A7A]">
            <Link
              href="/carta"
              target="_blank"
              className="flex items-center gap-2 hover:text-[#FDBA74] transition min-w-0 truncate font-bold"
              title="Abrir carta digital SmartFast en nueva pestaña"
            >
              <Globe size={15} className="text-[#F97316] shrink-0" />
              <span className="truncate">Carta Digital</span>
              <ExternalLink size={12} className="opacity-70 shrink-0" />
            </Link>
            <button
              type="button"
              onClick={copiarLinkCarta}
              className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F2744] text-slate-200 hover:bg-[#F97316] hover:text-white transition cursor-pointer"
              title="Copiar enlace de la carta digital"
            >
              {copiado ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
            </button>
          </div>
        ) : (
          <Link
            href="/carta"
            target="_blank"
            className="flex h-10 w-full items-center justify-center rounded-xl bg-[#17365D] text-[#F97316] hover:text-white transition"
            title="Carta Digital"
          >
            <Globe size={18} />
          </Link>
        )}

        <div className="flex items-center justify-between rounded-xl bg-[#0A1A30] p-2.5 border border-[#17365D]">
          {!colapsado ? (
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
          ) : null}

          <button
            type="button"
            onClick={onCerrarSesion}
            disabled={cerrandoSesion}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-rose-600/80 hover:text-white transition cursor-pointer disabled:opacity-50"
            title="Cerrar sesión"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
