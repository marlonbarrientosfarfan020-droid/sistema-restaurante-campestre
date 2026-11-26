import React from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";

export const metadata = {
  title: "Panel SmartFast | Comida rápida e inteligente",
  description: "Sistema inteligente de autoservicio QR, cocina KDS, pedidos y POS.",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
