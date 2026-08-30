"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CircleDollarSign,
  LayoutDashboard,
  ReceiptText,
  UtensilsCrossed,
} from "lucide-react";

export function PosBottomNav() {
  const pathname = usePathname();

  const navItems = [
    {
      label: "Mesas",
      href: "/dashboard/mozo",
      icon: UtensilsCrossed,
      isActive:
        pathname === "/dashboard/mozo" ||
        pathname.startsWith("/dashboard/mozo/mesa") ||
        pathname === "/dashboard/mesas",
    },
    {
      label: "Pedidos",
      href: "/dashboard/pedidos",
      icon: ReceiptText,
      isActive: pathname === "/dashboard/pedidos",
    },
    {
      label: "Caja",
      href: "/dashboard/caja",
      icon: CircleDollarSign,
      isActive: pathname === "/dashboard/caja",
    },
    {
      label: "Panel",
      href: "/dashboard",
      icon: LayoutDashboard,
      isActive: pathname === "/dashboard",
    },
  ];

  return (
    <nav
      aria-label="Navegación Móvil Principal"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white/95 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center rounded-2xl py-2 px-1 text-[11px] font-black transition active:scale-95 ${
                item.isActive
                  ? "bg-slate-950 text-amber-400 shadow-sm"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon size={20} className={item.isActive ? "text-amber-400" : "text-slate-400"} />
              <span className="mt-1 truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
