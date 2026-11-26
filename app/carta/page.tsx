import { getPublicMenu } from "@/services/public-menu.service";
import { NavbarCampestre } from "@/components/public/NavbarCampestre";
import { HeroLuxury } from "@/components/public/HeroLuxury";
import { ExperienceHighlights } from "@/components/public/ExperienceHighlights";
import { PublicMenuContainer } from "@/components/public/PublicMenuContainer";
import { LocationAndHours } from "@/components/public/LocationAndHours";
import { FooterLuxury } from "@/components/public/FooterLuxury";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Carta Digital | SmartFast — Comida rápida e inteligente",
  description:
    "Explora nuestra carta digital SmartFast. Platos preparados al momento, combos y bebidas con pedidos inteligentes vía QR.",
  openGraph: {
    title: "Carta Digital | SmartFast",
    description:
      "Comida rápida e inteligente. Explora el menú digital y ordena sin esperas desde tu mesa.",
    images: [
      {
        url: "/img/logo-smartfast.jpg",
        width: 1024,
        height: 1024,
        alt: "SmartFast — Comida rápida e inteligente",
      },
    ],
  },
};

export default async function CartaPublicaPage() {
  const data = await getPublicMenu();

  return (
    <div className="min-h-screen bg-[#0A1A30] text-slate-100 selection:bg-[#F97316] selection:text-white">
      <NavbarCampestre
        empresaNombre={data.empresa.nombre}
        telefono={data.empresa.telefono || undefined}
      />

      <HeroLuxury />

      <ExperienceHighlights />

      <PublicMenuContainer
        categorias={data.categorias}
        productos={data.productos}
      />

      <LocationAndHours
        direccion={data.empresa.direccion || undefined}
        telefono={data.empresa.telefono || undefined}
        correo={data.empresa.correo || undefined}
      />

      <FooterLuxury
        empresaNombre={data.empresa.nombre}
        direccion={data.empresa.direccion || undefined}
        telefono={data.empresa.telefono || undefined}
        correo={data.empresa.correo || undefined}
        ruc={data.empresa.ruc || undefined}
      />
    </div>
  );
}
