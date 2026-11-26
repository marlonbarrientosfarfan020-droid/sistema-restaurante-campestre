"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Menu,
  X,
  MapPin,
  UtensilsCrossed,
  QrCode,
  Phone,
  Zap,
} from "lucide-react";
import { SmartFastLogo } from "@/components/brand/SmartFastLogo";

interface NavbarCampestreProps {
  empresaNombre?: string;
  telefono?: string;
}

export function NavbarCampestre({
  empresaNombre = "SmartFast",
  telefono = "+51 987 654 321",
}: NavbarCampestreProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const telefonoNumerico = telefono.replace(/\D/g, "") || "51987654321";
  const whatsappMessage = encodeURIComponent(
    `¡Hola ${empresaNombre}! Deseo información sobre la carta digital y disponibilidad.`
  );
  const whatsappUrl = `https://wa.me/${telefonoNumerico}?text=${whatsappMessage}`;

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-[#0A1A30]/95 backdrop-blur-md border-b border-white/10 shadow-2xl py-3"
            : "bg-gradient-to-b from-[#0A1A30]/95 via-[#0A1A30]/60 to-transparent py-4"
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <Link
              href="#inicio"
              className="flex items-center gap-3 group transition-transform duration-200 active:scale-95"
            >
              <SmartFastLogo size="md" tone="dark" showWordmark showSlogan />
            </Link>

            <nav className="hidden lg:flex items-center gap-8">
              <Link
                href="#inicio"
                className="text-sm font-bold text-slate-300 hover:text-[#F97316] transition duration-200"
              >
                Inicio
              </Link>
              <Link
                href="#experiencia"
                className="text-sm font-bold text-slate-300 hover:text-[#F97316] transition duration-200 flex items-center gap-1.5"
              >
                <QrCode size={15} className="text-[#F97316]" />
                <span>Autoservicio QR</span>
              </Link>
              <Link
                href="#carta"
                className="text-sm font-bold text-slate-300 hover:text-[#F97316] transition duration-200 flex items-center gap-1.5"
              >
                <UtensilsCrossed size={15} className="text-[#F97316]" />
                <span>Carta Digital</span>
              </Link>
              <Link
                href="#ubicacion"
                className="text-sm font-bold text-slate-300 hover:text-[#F97316] transition duration-200 flex items-center gap-1.5"
              >
                <MapPin size={15} className="text-[#F97316]" />
                <span>Ubicación</span>
              </Link>
            </nav>

            <div className="hidden sm:flex items-center gap-3">
              <Link
                href="#carta"
                className="flex items-center gap-1.5 rounded-2xl border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-bold text-white hover:border-[#F97316] hover:bg-[#F97316]/10 transition active:scale-95"
              >
                <Zap size={15} className="text-[#F97316]" />
                <span>Ver Menú</span>
              </Link>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sf-btn-accent flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-black"
              >
                <Phone size={14} />
                <span>Pedir / Consultar</span>
              </a>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-[#0F2744] text-slate-200 hover:text-white hover:border-[#F97316] transition active:scale-95"
              aria-label="Abrir menú"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-[#0A1A30]/85 backdrop-blur-md animate-in fade-in duration-200"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div className="fixed top-20 left-4 right-4 rounded-3xl border border-white/15 bg-[#0F2744] p-6 text-white shadow-2xl animate-in slide-in-from-top-4 duration-300 max-h-[85vh] overflow-y-auto">
            <nav className="flex flex-col gap-3">
              <Link
                href="#inicio"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between rounded-2xl bg-white/5 p-4 text-base font-black hover:bg-[#F97316]/15 transition"
              >
                <span>Inicio</span>
                <span className="text-xs text-[#F97316] font-mono">01</span>
              </Link>

              <Link
                href="#experiencia"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between rounded-2xl bg-white/5 p-4 text-base font-black hover:bg-[#F97316]/15 transition"
              >
                <span className="flex items-center gap-2.5">
                  <QrCode size={18} className="text-[#F97316]" />
                  Autoservicio QR
                </span>
                <span className="text-xs text-[#F97316] font-mono">02</span>
              </Link>

              <Link
                href="#carta"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between rounded-2xl bg-white/5 p-4 text-base font-black hover:bg-[#F97316]/15 transition"
              >
                <span className="flex items-center gap-2.5">
                  <UtensilsCrossed size={18} className="text-[#F97316]" />
                  Carta Digital
                </span>
                <span className="text-xs text-[#F97316] font-mono">03</span>
              </Link>

              <Link
                href="#ubicacion"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between rounded-2xl bg-white/5 p-4 text-base font-black hover:bg-[#F97316]/15 transition"
              >
                <span className="flex items-center gap-2.5">
                  <MapPin size={18} className="text-[#F97316]" />
                  Ubicación y Horarios
                </span>
                <span className="text-xs text-[#F97316] font-mono">04</span>
              </Link>

              <div className="pt-3 border-t border-white/10 flex flex-col gap-2.5 mt-2">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="sf-btn-accent flex items-center justify-center gap-2.5 rounded-2xl p-4 text-sm font-black"
                >
                  <Phone size={18} />
                  <span>Consultar por WhatsApp</span>
                </a>
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
