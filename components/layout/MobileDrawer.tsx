"use client";

import React, { useEffect, useState } from "react";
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
  X,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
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

  // Cerrar drawer automáticamente al cambiar de ruta
  useEffect(() => {
    if (abierto) {
      onCerrar();
    }
  }, [pathname]);

  // Evitar scroll en el fondo cuando el drawer esté abierto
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

  const puedeAdministrar =
    sesion?.rol === "ADMINISTRADOR" ||
    sesion?.rol === "SUPERADMIN" ||
    sesion?.rol === "GERENTE";

  const copiarLinkCarta = async () => {
    try {
      const url = `${window.location.origin}/carta`;
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      toast.success("Enlace copiado");
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      toast.error("Error al copiar");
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
      label: "Mesas y Atención",
      href: "/dashboard/mesas",
      icon: UtensilsCrossed,
      isActive: pathname === "/dashboard/mesas",
    },
    {
      label: "Centro de Pedidos",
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
      label: "Caja y Cobros",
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
        onClick={onCerrar}
        className={`group relative flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-sm font-bold transition-all active:scale-[0.98] ${
          item.isActive
            ? "bg-[#4D362C] text-[#FFF8E7] shadow-sm"
            : "text-[#D7CCC8] hover:bg-[#3E2C24] hover:text-[#FFF8E7]"
        }`}
      >
        {item.isActive && (
          <span className="absolute left-0 top-2 bottom-2 w-1.5 rounded-r bg-[#B8643B]" />
        )}
        <Icon
          size={20}
          className={`shrink-0 ${
            item.isActive ? "text-[#E6A078]" : "text-[#BCAAA4]"
          }`}
        />
        <span className="truncate font-semibold">{item.label}</span>
      </Link>
    );
  };

  return (
    <>
      {/* Backdrop / Oscurecimiento */}
      <div
        onClick={onCerrar}
        className={`fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden ${
          abierto ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden="true"
      />

      {/* Drawer Panel que entra desde la izquierda */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-[82%] max-w-[320px] flex-col border-r border-[#4A3730] bg-[#35251F] text-[#F8F4EA] shadow-2xl transition-transform duration-200 ease-out lg:hidden pb-safe ${
          abierto ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Menú Móvil Principal"
      >
        {/* Cabecera del Drawer */}
        <div className="flex items-center justify-between border-b border-[#4A3730] px-4 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B8643B] text-white shadow-md">
              <UtensilsCrossed size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wider text-[#DEC8A5]">
                Restaurante Campestre
              </p>
              <h2 className="text-base font-black text-[#FFF8E7] truncate leading-tight">
                Chinka Chinka
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#BCAAA4] hover:bg-[#4D362C] hover:text-[#FFF8E7] active:scale-90 transition cursor-pointer shrink-0"
            title="Cerrar menú"
            aria-label="Cerrar menú"
          >
            <X size={20} />
          </button>
        </div>

        {/* Links con Scroll */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 scrollbar-none">
          {/* Inicio */}
          <div className="space-y-1">
            {renderNavLink({
              label: "Inicio",
              href: "/dashboard",
              icon: LayoutDashboard,
              isActive: pathname === "/dashboard",
            })}
          </div>

          {/* OPERACIÓN */}
          <div className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#DEC8A5]/90">
              Operación Diaria
            </p>
            {navItemsOperacion.map(renderNavLink)}
          </div>

          {/* GESTIÓN */}
          <div className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#DEC8A5]/90">
              Gestión
            </p>
            {navItemsGestion.map(renderNavLink)}
          </div>

          {/* ADMINISTRACIÓN */}
          {puedeAdministrar && (
            <div className="space-y-1">
              <p className="px-3 pb-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#DEC8A5]/90">
                Administración
              </p>
              {navItemsAdmin.map(renderNavLink)}
            </div>
          )}
        </div>

        {/* Pie del Drawer */}
        <div className="border-t border-[#4A3730] p-3 space-y-2 bg-[#2D1F1A]">
          {/* Link Carta Pública */}
          <div className="flex items-center gap-1.5">
            <Link
              href="/carta"
              target="_blank"
              rel="noopener noreferrer"
              onClick={onCerrar}
              className="flex-1 flex items-center justify-between gap-2 rounded-xl border border-[#B8643B]/40 bg-[#B8643B]/15 px-3 py-2 text-xs font-bold text-[#F4E7CF] active:scale-95 transition"
            >
              <div className="flex items-center gap-2 truncate">
                <Globe size={14} className="text-[#DEC8A5]" />
                <span className="truncate">Ver Carta Pública</span>
              </div>
              <ExternalLink size={12} className="text-[#DEC8A5]" />
            </Link>

            <button
              type="button"
              onClick={copiarLinkCarta}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#B8643B]/40 bg-[#B8643B]/15 text-[#DEC8A5] active:scale-90 transition"
              title="Copiar enlace"
            >
              {copiado ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            </button>
          </div>

          {/* Sesión Actual */}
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
                <span className="rounded bg-[#B8643B]/30 px-1.5 py-0.5 text-[9px] font-black uppercase text-[#F4E7CF]">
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

          {/* Botón Salir */}
          <button
            type="button"
            onClick={onCerrarSesion}
            disabled={cerrandoSesion}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-950/40 border border-red-900/40 py-2.5 text-xs font-black text-red-200 active:scale-95 transition disabled:opacity-50"
          >
            <LogOut size={15} />
            <span>{cerrandoSesion ? "Cerrando..." : "Cerrar sesión"}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
