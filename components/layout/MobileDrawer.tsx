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
      toast.success("Enlace de la carta pública copiado");
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      toast.error("Error al copiar enlace");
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
      label: "Mesas y Salón",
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
        className={`group relative flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-sm font-semibold transition-all duration-150 active:scale-[0.98] ${
          item.isActive
            ? "bg-[#284D3B] text-[#FFFFFF] shadow-sm font-bold"
            : "text-[#E2DDD5] hover:bg-[#284D3B]/60 hover:text-white"
        }`}
      >
        {item.isActive && (
          <span className="absolute left-0 top-2 bottom-2 w-1.5 rounded-r bg-[#D69E2E]" />
        )}
        <Icon
          size={20}
          className={`shrink-0 transition-colors ${
            item.isActive ? "text-[#D69E2E]" : "text-[#B0A79E] group-hover:text-white"
          }`}
        />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  return (
    <>
      {/* Backdrop con desenfoque */}
      <div
        className={`fixed inset-0 z-50 bg-[#1C1917]/70 backdrop-blur-xs transition-opacity duration-300 lg:hidden ${
          abierto ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onCerrar}
        aria-hidden="true"
      />

      {/* Drawer deslizante desde la izquierda */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-[85vw] max-w-sm flex-col bg-[#1E382B] text-[#FFFFFF] shadow-2xl transition-transform duration-300 ease-out lg:hidden ${
          abierto ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Cabecera del Drawer con Logo Oficial */}
        <div className="flex items-center justify-between border-b border-[#2A4D3B] px-4 py-4">
          <Link href="/dashboard" onClick={onCerrar} className="flex items-center gap-3 min-w-0">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFFFFF] p-1 shadow-md">
              <img
                src="/img/logo-chinka.png"
                alt="Logo Chinka Chinka"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wider text-[#D69E2E]">
                Restaurante Campestre
              </p>
              <h2 className="font-serif text-base font-black text-[#FFF9ED] truncate leading-tight">
                Chinka Chinka
              </h2>
            </div>
          </Link>

          <button
            type="button"
            onClick={onCerrar}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#E2DDD5] hover:bg-[#284D3B] hover:text-white transition cursor-pointer"
            title="Cerrar menú"
          >
            <X size={20} />
          </button>
        </div>

        {/* Lista de Navegación con Scroll */}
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

          {/* Sección Operación */}
          <div className="space-y-1">
            <p className="px-3.5 pb-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#D69E2E]">
              Operación
            </p>
            {navItemsOperacion.map(renderNavLink)}
          </div>

          {/* Sección Gestión */}
          <div className="space-y-1">
            <p className="px-3.5 pb-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#D69E2E]">
              Gestión
            </p>
            {navItemsGestion.map(renderNavLink)}
          </div>

          {/* Sección Administración */}
          {puedeAdministrar && (
            <div className="space-y-1">
              <p className="px-3.5 pb-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#D69E2E]">
                Administración
              </p>
              {navItemsAdmin.map(renderNavLink)}
            </div>
          )}
        </div>

        {/* Pie del Drawer: Enlace a Carta Pública y Usuario */}
        <div className="border-t border-[#2A4D3B] p-3.5 space-y-2 pb-safe">
          {/* Acceso Rápido a Carta Pública */}
          <div className="flex items-center justify-between rounded-xl bg-[#284D3B]/70 p-2.5 text-xs text-[#E2DDD5] border border-[#2A4D3B]">
            <Link
              href="/carta"
              target="_blank"
              onClick={onCerrar}
              className="flex items-center gap-2 hover:text-[#D69E2E] transition min-w-0 truncate font-semibold"
            >
              <Globe size={15} className="text-[#D69E2E] shrink-0" />
              <span className="truncate">Ver Carta Pública</span>
              <ExternalLink size={12} className="opacity-70 shrink-0" />
            </Link>
            <button
              type="button"
              onClick={copiarLinkCarta}
              className="ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1E382B] text-[#E2DDD5] hover:bg-[#D69E2E] hover:text-[#1C1917] transition cursor-pointer"
              title="Copiar enlace"
            >
              {copiado ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
            </button>
          </div>

          {/* Tarjeta de Usuario & Cerrar Sesión */}
          <div className="flex items-center justify-between rounded-xl bg-[#15281E] p-3">
            <div className="min-w-0 flex-1 pr-2">
              <p className="truncate text-xs font-black text-[#FFF9ED]">
                {cargandoSesion
                  ? "Cargando..."
                  : sesion?.nombres
                  ? `${sesion.nombres} ${sesion.apellidos || ""}`
                  : "Usuario"}
              </p>
              <p className="text-[10px] font-bold text-[#D69E2E] uppercase">
                {sesion?.rol || "PERSONAL"}
              </p>
            </div>

            <button
              type="button"
              onClick={onCerrarSesion}
              disabled={cerrandoSesion}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-950/60 text-rose-300 hover:bg-rose-900 hover:text-white transition cursor-pointer disabled:opacity-50"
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
