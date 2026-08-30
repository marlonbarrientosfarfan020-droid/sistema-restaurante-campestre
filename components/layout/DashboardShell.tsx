"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { DesktopSidebar, type UserSessionData } from "./DesktopSidebar";
import { MobileDrawer } from "./MobileDrawer";
import { MobileHeader } from "./MobileHeader";
import { PosBottomNav } from "@/components/ui/PosBottomNav";

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const router = useRouter();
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

  const obtenerTituloModulo = (path: string) => {
    if (path === "/dashboard") return "Panel Principal";
    if (path.startsWith("/dashboard/mozo")) return "Modo Mozo";
    if (path === "/dashboard/mesas") return "Mesas";
    if (path === "/dashboard/pedidos") return "Pedidos";
    if (path === "/dashboard/cocina") return "Cocina";
    if (path === "/dashboard/entregas") return "Entregas";
    if (path === "/dashboard/caja") return "Caja";
    if (path === "/dashboard/productos") return "Productos";
    if (path === "/dashboard/categorias") return "Categorías";
    if (path === "/dashboard/comprobantes") return "Comprobantes";
    if (path.startsWith("/dashboard/configuracion/usuarios")) return "Usuarios";
    if (path.startsWith("/dashboard/configuracion/impresoras")) return "Impresoras";
    if (path.startsWith("/dashboard/configuracion")) return "Configuración";
    if (path.startsWith("/dashboard/mesas/administrar")) return "Admin Mesas";
    if (path.startsWith("/dashboard/mesas/qr")) return "QR Mesas";
    return "";
  };

  return (
    <div className="min-h-screen flex bg-[#F5F3EF] text-[#1C1917]">
      {/* 1. Sidebar Fijo en Laptop/Desktop */}
      <DesktopSidebar
        sesion={sesion}
        cargandoSesion={cargandoSesion}
        onCerrarSesion={handleCerrarSesion}
        cerrandoSesion={cerrandoSesion}
        colapsado={colapsado}
        onToggleColapso={() => setColapsado(!colapsado)}
      />

      {/* 2. Drawer Móvil Izquierdo */}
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
          tituloModulo={obtenerTituloModulo(pathname)}
        />

        {/* Contenido de la Página */}
        <main className="flex-1 min-w-0 overflow-x-hidden">
          {children}
        </main>

        {/* Navegación Inferior en Móviles */}
        <PosBottomNav onAbrirDrawer={() => setDrawerAbierto(true)} />
      </div>
    </div>
  );
}
