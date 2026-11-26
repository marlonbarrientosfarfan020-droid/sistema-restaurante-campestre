"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Menu,
  ReceiptText,
  Users,
  UtensilsCrossed,
} from "lucide-react";

interface PosBottomNavProps {
  onAbrirDrawer?: () => void;
}

export function PosBottomNav({ onAbrirDrawer }: PosBottomNavProps) {
  const pathname = usePathname();

  if (pathname === "/login" || pathname === "/carta" || pathname.startsWith("/menu/")) {
    return null;
  }

  const navItems = [
    {
      label: "Inicio",
      href: "/dashboard",
      icon: LayoutDashboard,
      isActive: pathname === "/dashboard",
    },
    {
      label: "Carta",
      href: "/carta",
      icon: UtensilsCrossed,
      isActive: pathname === "/carta",
      isExternal: true,
    },
    {
      label: "Mozo",
      href: "/dashboard/mozo",
      icon: Users,
      isActive: pathname.startsWith("/dashboard/mozo"),
    },
    {
      label: "Pedidos",
      href: "/dashboard/pedidos",
      icon: ReceiptText,
      isActive: pathname === "/dashboard/pedidos",
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-[#E2E8F0] bg-white/95 backdrop-blur-md px-2 py-1 shadow-lg pb-safe">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              target={item.isExternal ? "_blank" : undefined}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all duration-150 active:scale-95 ${
                item.isActive
                  ? "text-[#0F2744] font-black"
                  : "text-[#64748B] hover:text-[#0F2744]"
              }`}
            >
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                  item.isActive ? "bg-[#FFF3EB] text-[#F97316]" : ""
                }`}
              >
                <Icon size={18} />
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight font-bold">
                {item.label}
              </span>
            </Link>
          );
        })}

        {onAbrirDrawer && (
          <button
            type="button"
            onClick={onAbrirDrawer}
            className="flex flex-col items-center justify-center py-1 px-3 rounded-xl text-[#64748B] hover:text-[#0F2744] active:scale-95 transition cursor-pointer"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg">
              <Menu size={18} />
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight font-bold">
              Menú
            </span>
          </button>
        )}
      </div>
    </nav>
  );
}
