"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChefHat,
  CircleDollarSign,
  Copy,
  Check,
  FolderTree,
  Globe,
  LayoutDashboard,
  LogOut,
  QrCode,
  ReceiptText,
  Settings,
  ShoppingBag,
  ShoppingBasket,
  SlidersHorizontal,
  UserCog,
  Users,
  UtensilsCrossed,
  ChevronLeft,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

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

  const puedeAdministrar =
    sesion?.rol === "ADMINISTRADOR" ||
    sesion?.rol === "SUPERADMIN" ||
    sesion?.rol === "GERENTE";

  const copiarLinkCarta = async () => {
    try {
      const url = `${window.location.origin}/carta`;
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      toast.success("Enlace de la carta pública copiado");
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      toast.error("No se pudo copiar el enlace");
    }
  };

  const navItemsOperacion = [
    {
      label: "Modo Mozo",
      href: "/dashboard/mozo",
      icon: Users,
      isActive: pathname === "/dashboard/mozo" || pathname.startsWith("/dashboard/mozo/"),
    },
    {
      label: "Mesas",
      href: "/dashboard/mesas",
      icon: UtensilsCrossed,
      isActive: pathname === "/dashboard/mesas",
    },
    {
      label: "Pedidos",
      href: "/dashboard/pedidos",
      icon: ReceiptText,
      isActive: pathname === "/dashboard/pedidos",
    },
    {
      label: "Cocina",
      href: "/dashboard/cocina",
      icon: ChefHat,
      isActive: pathname === "/dashboard/cocina",
    },
    {
      label: "Entregas",
      href: "/dashboard/entregas",
      icon: ShoppingBag,
      isActive: pathname === "/dashboard/entregas",
    },
    {
      label: "Caja",
      href: "/dashboard/caja",
      icon: CircleDollarSign,
      isActive: pathname === "/dashboard/caja",
    },
  ];

  const navItemsGestion = [
    {
      label: "Productos",
      href: "/dashboard/productos",
      icon: ShoppingBasket,
      isActive: pathname === "/dashboard/productos",
    },
    {
      label: "Categorías",
      href: "/dashboard/categorias",
      icon: FolderTree,
      isActive: pathname === "/dashboard/categorias",
    },
    {
      label: "Comprobantes",
      href: "/dashboard/comprobantes",
      icon: ReceiptText,
      isActive: pathname === "/dashboard/comprobantes",
    },
  ];

  const navItemsAdmin = [
    {
      label: "Usuarios y Roles",
      href: "/dashboard/configuracion/usuarios",
      icon: UserCog,
      isActive: pathname === "/dashboard/configuracion/usuarios",
    },
    {
      label: "Administrar Mesas",
      href: "/dashboard/mesas/administrar",
      icon: SlidersHorizontal,
      isActive: pathname === "/dashboard/mesas/administrar",
    },
    {
      label: "Códigos QR Mesas",
      href: "/dashboard/mesas/qr",
      icon: QrCode,
      isActive: pathname === "/dashboard/mesas/qr",
    },
    {
      label: "Configuración",
      href: "/dashboard/configuracion",
      icon: Settings,
      isActive: pathname === "/dashboard/configuracion" || pathname.startsWith("/dashboard/configuracion/impresoras"),
    },
  ];

  const renderNavLink = (item: {
    label: string;
    href: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    isActive: boolean;
  }) => {
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        title={colapsado ? item.label : undefined}
        className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-150 ${
          colapsado ? "justify-center px-2" : ""
        } ${
          item.isActive
            ? "bg-[#4D362C] text-[#FFF8E7] shadow-sm"
            : "text-[#D7CCC8] hover:bg-[#3E2C24] hover:text-[#FFF8E7]"
        }`}
      >
        {item.isActive && (
          <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r bg-[#B8643B]" />
        )}
        <Icon
          size={19}
          className={`shrink-0 transition-colors ${
            item.isActive ? "text-[#E6A078]" : "text-[#BCAAA4] group-hover:text-[#FFF8E7]"
          }`}
        />
        {!colapsado && <span className="truncate font-medium">{item.label}</span>}
      </Link>
    );
  };

  return (
    <aside
      className={`hidden lg:flex flex-col shrink-0 border-r border-[#4A3730] bg-[#35251F] text-[#F8F4EA] transition-all duration-200 select-none ${
        colapsado ? "w-20" : "w-64"
      }`}
      style={{ minHeight: "100vh" }}
    >
      {/* Cabecera / Identidad Campestre */}
      <div className="flex items-center justify-between border-b border-[#4A3730] px-4 py-4">
        {!colapsado ? (
          <Link href="/dashboard" className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B8643B] text-white shadow-md">
              <UtensilsCrossed size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wider text-[#DEC8A5]">
                Restaurante Campestre
              </p>
              <h1 className="text-base font-black text-[#FFF8E7] truncate leading-tight">
                Chinka Chinka
              </h1>
            </div>
          </Link>
        ) : (
          <Link href="/dashboard" className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#B8643B] text-white shadow-md">
            <UtensilsCrossed size={20} />
          </Link>
        )}

        {onToggleColapso && !colapsado && (
          <button
            type="button"
            onClick={onToggleColapso}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#BCAAA4] hover:bg-[#4D362C] hover:text-[#FFF8E7] transition"
            title="Colapsar menú"
          >
            <ChevronLeft size={16} />
          </button>
        )}
      </div>

      {/* Navegación con Scroll */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-none">
        {/* Inicio */}
        <div className="space-y-1">
          {renderNavLink({
            label: "Inicio",
            href: "/dashboard",
            icon: LayoutDashboard,
            isActive: pathname === "/dashboard",
          })}
        </div>

        {/* Sección: OPERACIÓN DIARIA */}
        <div className="space-y-1">
          {!colapsado && (
            <p className="px-3 pb-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#DEC8A5]/90">
              Operación
            </p>
          )}
          {navItemsOperacion.map(renderNavLink)}
        </div>

        {/* Sección: GESTIÓN */}
        <div className="space-y-1">
          {!colapsado && (
            <p className="px-3 pb-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#DEC8A5]/90">
              Gestión
            </p>
          )}
          {navItemsGestion.map(renderNavLink)}
        </div>

        {/* Sección: ADMINISTRACIÓN */}
        {puedeAdministrar && (
          <div className="space-y-1">
            {!colapsado && (
              <p className="px-3 pb-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#DEC8A5]/90">
                Administración
              </p>
            )}
            {navItemsAdmin.map(renderNavLink)}
          </div>
        )}
      </div>

      {/* Pie del Sidebar: Sesión + Carta Pública + Logout */}
      <div className="border-t border-[#4A3730] p-3 space-y-2 bg-[#2D1F1A]">
        {/* Acceso a Carta Pública */}
        {!colapsado ? (
          <div className="flex items-center gap-1.5">
            <Link
              href="/carta"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-between gap-2 rounded-xl border border-[#B8643B]/40 bg-[#B8643B]/15 px-3 py-2 text-xs font-bold text-[#F4E7CF] transition hover:bg-[#B8643B]/25 hover:border-[#B8643B]"
              title="Abrir carta digital pública"
            >
              <div className="flex items-center gap-2 truncate">
                <Globe size={14} className="text-[#DEC8A5] shrink-0" />
                <span className="truncate">Carta Pública</span>
              </div>
              <ExternalLink size={12} className="text-[#DEC8A5] shrink-0" />
            </Link>

            <button
              type="button"
              onClick={copiarLinkCarta}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#B8643B]/40 bg-[#B8643B]/15 text-[#DEC8A5] hover:bg-[#B8643B]/25 transition shrink-0"
              title="Copiar enlace de carta pública"
            >
              {copiado ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            </button>
          </div>
        ) : (
          <Link
            href="/carta"
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-9 w-full items-center justify-center rounded-xl bg-[#B8643B]/20 text-[#DEC8A5] hover:bg-[#B8643B]/30"
            title="Carta Pública"
          >
            <Globe size={16} />
          </Link>
        )}

        {/* Tarjeta de Usuario */}
        {!colapsado && (
          <div className="rounded-xl bg-[#3E2C24] p-2.5">
            <div className="flex items-center justify-between">
              <p className="truncate text-xs font-bold text-[#FFF8E7]">
                {cargandoSesion
                  ? "Cargando..."
                  : sesion
                  ? `${sesion.nombres} ${sesion.apellidos}`
                  : "Usuario"}
              </p>
              {sesion?.rol && (
                <span className="rounded bg-[#B8643B]/30 px-1.5 py-0.5 text-[9px] font-black uppercase text-[#F4E7CF] tracking-wide">
                  {sesion.rol}
                </span>
              )}
            </div>
            {sesion?.correo && (
              <p className="mt-0.5 truncate text-[11px] text-[#BCAAA4]">
                {sesion.correo}
              </p>
            )}
          </div>
        )}

        {/* Botón Salir */}
        <button
          type="button"
          onClick={onCerrarSesion}
          disabled={cerrandoSesion}
          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-red-300 transition hover:bg-red-950/40 hover:text-red-200 disabled:opacity-50 ${
            colapsado ? "justify-center px-0" : ""
          }`}
          title="Cerrar sesión"
        >
          <LogOut size={16} className="shrink-0" />
          {!colapsado && <span>{cerrandoSesion ? "Cerrando..." : "Cerrar sesión"}</span>}
        </button>
      </div>
    </aside>
  );
}
