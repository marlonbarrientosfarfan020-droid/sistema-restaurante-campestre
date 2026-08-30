import Link from "next/link";
import {
  Printer,
  Settings,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { PosPageHeader } from "@/components/ui/PosPageHeader";
import { PosBottomNav } from "@/components/ui/PosBottomNav";

export default function ConfiguracionPage() {
  return (
    <main className="min-h-screen bg-slate-100 p-4 pb-28 md:p-7 lg:pb-8">
      <div className="mx-auto max-w-[1400px] space-y-6">
        <PosPageHeader
          title="Configuración"
          subtitle="Administra los accesos, impresoras térmicas y parámetros internos del sistema."
          icon={<Settings size={32} />}
          backHref="/dashboard"
          backLabel="Volver al panel"
        />

        <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Link
            href="/dashboard/configuracion/impresoras"
            className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <Printer size={28} />
            </div>

            <h2 className="mt-5 text-2xl font-black text-slate-950">
              Impresoras térmicas
            </h2>

            <p className="mt-2 text-slate-500">
              Configura las impresoras de red (Cocina y Caja/Recepción), IP, puerto 9100 y modo de impresión dual.
            </p>

            <div className="mt-5 font-black text-amber-700 transition group-hover:translate-x-1">
              Configurar impresoras →
            </div>
          </Link>

          <Link
            href="/dashboard/configuracion/usuarios"
            className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
              <UserCog size={28} />
            </div>

            <h2 className="mt-5 text-2xl font-black text-slate-950">
              Usuarios y roles
            </h2>

            <p className="mt-2 text-slate-500">
              Crea usuarios, asigna roles, activa o desactiva accesos y administra al personal.
            </p>

            <div className="mt-5 font-black text-sky-700 transition group-hover:translate-x-1">
              Administrar usuarios →
            </div>
          </Link>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <ShieldCheck size={28} />
            </div>

            <h2 className="mt-5 text-2xl font-black text-slate-950">
              Seguridad
            </h2>

            <p className="mt-2 text-slate-500">
              Las configuraciones administrativas están protegidas por rol.
            </p>

            <span className="mt-5 inline-flex rounded-full bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-600">
              Solo Administrador
            </span>
          </div>
        </section>
      </div>

      <PosBottomNav />
    </main>
  );
}