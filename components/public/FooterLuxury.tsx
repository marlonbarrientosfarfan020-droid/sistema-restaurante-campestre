"use client";

import Link from "next/link";
import {
  Phone,
  Mail,
  MapPin,
  Lock,
  UtensilsCrossed,
  Clock,
  Zap,
} from "lucide-react";
import { SmartFastLogo } from "@/components/brand/SmartFastLogo";

interface FooterLuxuryProps {
  empresaNombre?: string;
  direccion?: string;
  telefono?: string;
  correo?: string;
  ruc?: string;
}

export function FooterLuxury({
  empresaNombre = "SmartFast",
  direccion = "Av. Principal 120 · Local SmartFast",
  telefono = "+51 987 654 321",
  correo = "contacto@smartfast.pe",
  ruc = "20600000001",
}: FooterLuxuryProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#0A1A30] border-t border-white/10 text-slate-300 pt-16 pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          <div className="space-y-4">
            <SmartFastLogo size="md" tone="dark" showWordmark showSlogan />

            <p className="text-xs font-bold text-slate-400">RUC: {ruc}</p>

            <p className="text-sm text-slate-300 leading-relaxed">
              &quot;Comida rápida e inteligente&quot;. Pedidos digitales por QR, cocina conectada en vivo y atención sin esperas.
            </p>

            <div className="flex items-center gap-2 text-xs text-[#FDBA74] font-semibold">
              <Zap size={14} className="text-[#F97316]" />
              <span>Autoservicio Inteligente</span>
            </div>
          </div>

          <div>
            <h5 className="text-sm font-black text-white mb-4 uppercase tracking-wider">
              Navegación
            </h5>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="#inicio" className="hover:text-[#F97316] transition">
                  Inicio
                </Link>
              </li>
              <li>
                <Link
                  href="#carta"
                  className="hover:text-[#F97316] transition flex items-center gap-1.5"
                >
                  <UtensilsCrossed size={14} className="text-[#F97316]" />
                  <span>Carta Digital</span>
                </Link>
              </li>
              <li>
                <Link href="#experiencia" className="hover:text-[#F97316] transition">
                  Autoservicio QR
                </Link>
              </li>
              <li>
                <Link href="#ubicacion" className="hover:text-[#F97316] transition">
                  Ubicación y Horarios
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="text-sm font-black text-white mb-4 uppercase tracking-wider">
              Contacto
            </h5>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="text-[#F97316] shrink-0 mt-0.5" />
                <span className="text-slate-300">{direccion}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={16} className="text-[#F97316] shrink-0" />
                <a
                  href={`tel:${telefono.replace(/\s+/g, "")}`}
                  className="hover:text-[#F97316] transition text-slate-300"
                >
                  {telefono}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail size={16} className="text-[#F97316] shrink-0" />
                <a
                  href={`mailto:${correo}`}
                  className="hover:text-[#F97316] transition text-slate-300"
                >
                  {correo}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h5 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Clock size={16} className="text-[#F97316]" />
              <span>Horarios de Atención</span>
            </h5>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-white">Lunes a Viernes:</strong> 11:00 AM – 10:30 PM
            </p>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-[#F97316]">Sábados, Domingos y Feriados:</strong> 11:00 AM – 11:30 PM
            </p>
          </div>
        </div>

        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {currentYear} {empresaNombre}. Comida rápida e inteligente.
          </p>

          <Link
            href="/login"
            className="text-slate-400 hover:text-[#F97316] text-xs transition-colors py-1 inline-flex items-center gap-1.5"
            title="Acceso exclusivo para el personal"
          >
            <Lock size={13} />
            <span>Acceso Personal / Staff</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
