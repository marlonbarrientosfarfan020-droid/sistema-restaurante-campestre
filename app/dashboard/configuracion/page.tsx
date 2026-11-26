import Link from "next/link";
import {
  Printer,
  Settings,
  ShieldCheck,
  UserCog,
  ChevronRight,
} from "lucide-react";
import { PosPageHeader } from "@/components/ui/PosPageHeader";

export default function ConfiguracionPage() {
  return (
    <div className="min-h-screen bg-[#F4F7FB] p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 max-w-7xl mx-auto pb-16">
      <div className="space-y-5">
        <PosPageHeader
          title="Configuración del Sistema"
          subtitle="Administra los accesos, impresoras térmicas y parámetros de operación SmartFast."
          icon={<Settings size={24} />}
          backHref="/dashboard"
          backLabel="Volver al panel"
        />

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/dashboard/configuracion/impresoras"
            className="group rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs transition hover:border-[#F97316] hover:shadow-md cursor-pointer"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F2744] text-[#F97316]">
              <Printer size={24} />
            </div>

            <h2 className="mt-4 text-xl font-black text-[#0F2744]">
              Impresoras térmicas
            </h2>

            <p className="mt-1.5 text-xs font-medium text-slate-500 line-clamp-2">
              Configura impresoras de red (Cocina y Caja/Recepción), IP, puerto 9100 e impresión dual automática.
            </p>

            <div className="mt-4 flex items-center gap-1 text-xs font-black text-[#F97316] transition group-hover:translate-x-1">
              <span>Configurar impresoras</span>
              <ChevronRight size={14} />
            </div>
          </Link>

          <Link
            href="/dashboard/configuracion/usuarios"
            className="group rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs transition hover:border-[#F97316] hover:shadow-md cursor-pointer"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#F97316] border border-[#FED7AA]">
              <UserCog size={24} />
            </div>

            <h2 className="mt-4 text-xl font-black text-[#0F2744]">
              Usuarios y roles
            </h2>

            <p className="mt-1.5 text-xs font-medium text-slate-500 line-clamp-2">
              Crea usuarios, asigna roles (Mozo, Cocina, Caja, Admin), restablece contraseñas y accesos.
            </p>

            <div className="mt-4 flex items-center gap-1 text-xs font-black text-[#F97316] transition group-hover:translate-x-1">
              <span>Administrar usuarios</span>
              <ChevronRight size={14} />
            </div>
          </Link>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck size={24} />
            </div>

            <h2 className="mt-4 text-xl font-black text-[#0F2744]">
              Seguridad y Auditoría
            </h2>

            <p className="mt-1.5 text-xs font-medium text-slate-500">
              Las configuraciones y datos de auditoría están protegidos mediante autenticación JWT segura.
            </p>

            <span className="mt-4 inline-flex rounded-md bg-[#F4F7FB] border border-slate-200 px-2.5 py-1 text-[10px] font-black text-[#0F2744]">
              Acceso Restringido a Administradores
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}