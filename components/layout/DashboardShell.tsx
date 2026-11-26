"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, ExternalLink, QrCode, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { DesktopSidebar, type UserSessionData } from "./DesktopSidebar";
import { MobileDrawer } from "./MobileDrawer";
import { MobileHeader } from "./MobileHeader";
import { PosBottomNav } from "@/components/ui/PosBottomNav";
import { getModuleTitleAndBreadcrumb } from "@/lib/navigation";

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();

  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [colapsado, setColapsado] = useState(false);
  const [sesion, setSesion] = useState<UserSessionData | null>(null);
  const [cargandoSesion, setCargandoSesion] = useState(true);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);

  useEffect(() => {
    let cancelado = false;
    async function cargarSesion() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const json = await res.json();
        if (!cancelado && json.success && json.data) {
          setSesion(json.data);
        }
      } catch (err) {
        console.error("Error al cargar sesión:", err);
      } finally {
        if (!cancelado) setCargandoSesion(false);
      }
    }
    cargarSesion();
    return () => {
      cancelado = true;
    };
  }, []);

  const handleCerrarSesion = async () => {
    if (cerrandoSesion) return;
    try {
      setCerrandoSesion(true);
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Sesión cerrada correctamente");
    } catch {
      toast.error("Error al cerrar sesión");
    } finally {
      window.location.href = "/login";
    }
  };

  const { title: tituloModulo, section: seccionActual } =
    getModuleTitleAndBreadcrumb(pathname);

  const esVistaTomaPedidoMozo = pathname.startsWith("/dashboard/mozo/mesa/");

  return (
    <div className="min-h-screen flex bg-[#F4F7FB] text-[#0F172A]">
      {/* 1. Sidebar Desktop */}
      <DesktopSidebar
        sesion={sesion}
        cargandoSesion={cargandoSesion}
        onCerrarSesion={handleCerrarSesion}
        cerrandoSesion={cerrandoSesion}
        colapsado={colapsado}
        onToggleColapso={() => setColapsado(!colapsado)}
      />

      {/* 2. Drawer Móvil */}
      <MobileDrawer
        abierto={drawerAbierto}
        onCerrar={() => setDrawerAbierto(false)}
        sesion={sesion}
        cargandoSesion={cargandoSesion}
        onCerrarSesion={handleCerrarSesion}
        cerrandoSesion={cerrandoSesion}
      />

      {/* 3. Área Principal */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden min-h-screen pb-16 lg:pb-0">
        {/* Header Compacto Móvil */}
        <MobileHeader
          onAbrirDrawer={() => setDrawerAbierto(true)}
          sesion={sesion}
          tituloModulo={tituloModulo}
        />

        {/* Navbar Superior Desktop con Breadcrumbs y Accesos SmartFast */}
        {!esVistaTomaPedidoMozo && (
          <header className="hidden lg:flex h-14 items-center justify-between border-b border-[#E2E8F0] bg-white/90 px-6 backdrop-blur-md sticky top-0 z-30">
            <div className="flex items-center gap-2 text-xs font-bold text-[#64748B] min-w-0">
              <Link
                href="/dashboard"
                className="font-black text-[#0F2744] hover:text-[#F97316] transition"
              >
                SmartFast
              </Link>
              <ChevronRight size={14} className="text-[#CBD5E1] shrink-0" />
              <span className="truncate">{seccionActual}</span>
              <ChevronRight size={14} className="text-[#CBD5E1] shrink-0" />
              <span className="text-[#0F172A] font-extrabold truncate">{tituloModulo}</span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/dashboard/mesas/qr"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#0F2744] hover:border-[#F97316] hover:bg-[#FFF3EB] hover:text-[#C2410C] transition"
              >
                <QrCode size={14} className="text-[#F97316]" />
                <span>Mesas QR</span>
              </Link>

              <Link
                href="/carta"
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2744] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#17365D] transition"
              >
                <UtensilsCrossed size={13} className="text-[#F97316]" />
                <span>Carta Digital</span>
                <ExternalLink size={11} className="opacity-70" />
              </Link>

              {sesion?.rol && (
                <span className="rounded-xl border border-[#FED7AA] bg-[#FFF3EB] px-2.5 py-1 text-[11px] font-black uppercase text-[#C2410C]">
                  {sesion.rol}
                </span>
              )}
            </div>
          </header>
        )}

        <main className="flex-1 min-w-0 overflow-x-hidden">{children}</main>

        <PosBottomNav onAbrirDrawer={() => setDrawerAbierto(true)} />
      </div>
    </div>
  );
}
