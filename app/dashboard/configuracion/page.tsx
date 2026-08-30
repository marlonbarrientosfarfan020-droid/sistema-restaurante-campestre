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
    <div className="min-h-screen bg-[#F8F4EA] p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 max-w-7xl mx-auto pb-16">
      <div className="space-y-5">
        <PosPageHeader
          title="Configuración del Sistema"
          subtitle="Administra los accesos, impresoras térmicas y parámetros de operación."
          icon={<Settings size={26} />}
          backHref="/dashboard"
          backLabel="Volver al panel"
        />

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/dashboard/configuracion/impresoras"
            className="group rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-5 sm:p-6 shadow-2xs transition hover:border-[#B8643B] hover:shadow-md cursor-pointer"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F4E7CF] text-[#5D4037] border border-[#DEC8A5]">
              <Printer size={24} />
            </div>

            <h2 className="mt-4 text-xl font-black text-[#26211E]">
              Impresoras térmicas
            </h2>

            <p className="mt-1.5 text-xs font-medium text-[#6B5E55] line-clamp-2">
              Configura impresoras de red (Cocina y Caja/Recepción), IP, puerto 9100 e impresión dual automática.
            </p>

            <div className="mt-4 flex items-center gap-1 text-xs font-black text-[#B8643B] transition group-hover:translate-x-1">
              <span>Configurar impresoras</span>
              <ChevronRight size={14} />
            </div>
          </Link>

          <Link
            href="/dashboard/configuracion/usuarios"
            className="group rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-5 sm:p-6 shadow-2xs transition hover:border-[#B8643B] hover:shadow-md cursor-pointer"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFF8E7] text-[#B8643B] border border-[#DEC8A5]">
              <UserCog size={24} />
            </div>

            <h2 className="mt-4 text-xl font-black text-[#26211E]">
              Usuarios y roles
            </h2>

            <p className="mt-1.5 text-xs font-medium text-[#6B5E55] line-clamp-2">
              Crea usuarios, asigna roles (Mozo, Cocina, Caja, Admin), restablece contraseñas y accesos.
            </p>

            <div className="mt-4 flex items-center gap-1 text-xs font-black text-[#B8643B] transition group-hover:translate-x-1">
              <span>Administrar usuarios</span>
              <ChevronRight size={14} />
            </div>
          </Link>

          <div className="rounded-2xl border border-[#E8DAC2] bg-[#FFFDF9] p-5 sm:p-6 shadow-2xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-300">
              <ShieldCheck size={24} />
            </div>

            <h2 className="mt-4 text-xl font-black text-[#26211E]">
              Seguridad y Auditoría
            </h2>

            <p className="mt-1.5 text-xs font-medium text-[#6B5E55]">
              Las configuraciones y datos de auditoría están protegidos mediante autenticación JWT segura.
            </p>

            <span className="mt-4 inline-flex rounded-md bg-[#F4E7CF] border border-[#DEC8A5] px-2.5 py-1 text-[10px] font-black text-[#5D4037]">
              Acceso Restringido a Administradores
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}