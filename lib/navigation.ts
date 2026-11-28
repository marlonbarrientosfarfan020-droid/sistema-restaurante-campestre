import type { ComponentType } from "react";
import {
  BellRing,
  ChefHat,
  CircleDollarSign,
  FolderTree,
  LayoutDashboard,
  QrCode,
  ReceiptText,
  Settings,
  ShoppingBag,
  ShoppingBasket,
  SlidersHorizontal,
  Sparkles,
  UserCog,
  Users,
  UtensilsCrossed,
} from "lucide-react";

export type RolNav =
  | "SUPERADMIN"
  | "ADMINISTRADOR"
  | "CAJERO"
  | "MOZO"
  | "COCINA"
  | "BARRA"
  | "GERENTE";

export interface NavItem {
  label: string;
  href: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  roles: RolNav[];
  matchPrefix?: boolean;
  badgeText?: string;
}

export interface NavSection {
  id: string;
  title: string;
  items: NavItem[];
}

const ROLES_ADMIN: RolNav[] = ["SUPERADMIN", "ADMINISTRADOR", "GERENTE"];
const TODOS_LOS_ROLES: RolNav[] = [
  "SUPERADMIN",
  "ADMINISTRADOR",
  "GERENTE",
  "MOZO",
  "COCINA",
  "BARRA",
  "CAJERO",
];

export const NAV_SECTIONS: NavSection[] = [
  {
    id: "resumen",
    title: "Principal",
    items: [
      {
        label: "Panel Ejecutivo",
        href: "/dashboard",
        icon: LayoutDashboard,
        roles: ROLES_ADMIN,
      },
      {
        label: "SmartFast AI",
        href: "/dashboard/smartfast-ai",
        icon: Sparkles,
        roles: ROLES_ADMIN,
        badgeText: "IA",
      },
    ],
  },
  {
    id: "operacion",
    title: "Operación en Vivo",
    items: [
      {
        label: "Modo Mozo",
        href: "/dashboard/mozo",
        icon: Users,
        roles: [...ROLES_ADMIN, "MOZO"],
        matchPrefix: true,
      },
      {
        label: "Pedidos QR",
        href: "/dashboard/mozo/pedidos",
        icon: BellRing,
        roles: [...ROLES_ADMIN, "MOZO"],
        badgeText: "QR",
      },
      {
        label: "Mesas y Salón",
        href: "/dashboard/mesas",
        icon: UtensilsCrossed,
        roles: [...ROLES_ADMIN, "MOZO", "CAJERO"],
      },
      {
        label: "Centro de Pedidos",
        href: "/dashboard/pedidos",
        icon: ReceiptText,
        roles: TODOS_LOS_ROLES,
      },
      {
        label: "Cocina (KDS)",
        href: "/dashboard/cocina",
        icon: ChefHat,
        roles: [...ROLES_ADMIN, "COCINA", "BARRA"],
      },
      {
        label: "Entregas",
        href: "/dashboard/entregas",
        icon: ShoppingBag,
        roles: [...ROLES_ADMIN, "MOZO", "COCINA", "BARRA"],
      },
      {
        label: "Caja y Cobros",
        href: "/dashboard/caja",
        icon: CircleDollarSign,
        roles: [...ROLES_ADMIN, "CAJERO"],
      },
    ],
  },
  {
    id: "gestion",
    title: "Catálogo & Ventas",
    items: [
      {
        label: "Productos y Stock",
        href: "/dashboard/productos",
        icon: ShoppingBasket,
        roles: ROLES_ADMIN,
      },
      {
        label: "Categorías",
        href: "/dashboard/categorias",
        icon: FolderTree,
        roles: ROLES_ADMIN,
      },
      {
        label: "Comprobantes",
        href: "/dashboard/comprobantes",
        icon: ReceiptText,
        roles: [...ROLES_ADMIN, "CAJERO"],
      },
    ],
  },
  {
    id: "admin",
    title: "Autoservicio QR & Admin",
    items: [
      {
        label: "Códigos QR Mesas",
        href: "/dashboard/mesas/qr",
        icon: QrCode,
        roles: ROLES_ADMIN,
      },
      {
        label: "Administrar Mesas",
        href: "/dashboard/mesas/administrar",
        icon: SlidersHorizontal,
        roles: ROLES_ADMIN,
      },
      {
        label: "Usuarios y Roles",
        href: "/dashboard/configuracion/usuarios",
        icon: UserCog,
        roles: ROLES_ADMIN,
      },
      {
        label: "Configuración",
        href: "/dashboard/configuracion",
        icon: Settings,
        roles: ROLES_ADMIN,
        matchPrefix: true,
      },
    ],
  },
];

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.href === "/dashboard/mozo") {
    return (
      pathname === "/dashboard/mozo" ||
      pathname.startsWith("/dashboard/mozo/mesa/")
    );
  }
  if (item.href === "/dashboard/configuracion") {
    return (
      pathname === "/dashboard/configuracion" ||
      pathname.startsWith("/dashboard/configuracion/impresoras")
    );
  }
  if (item.matchPrefix) {
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }
  return pathname === item.href;
}

export function getVisibleNavSections(rol?: RolNav | string | null): NavSection[] {
  const rolActual = (rol as RolNav | undefined) ?? "ADMINISTRADOR";
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.roles.includes(rolActual)),
  })).filter((section) => section.items.length > 0);
}

export function getModuleTitleAndBreadcrumb(pathname: string): {
  title: string;
  section: string;
} {
  if (pathname === "/dashboard") return { title: "Panel Ejecutivo", section: "Inicio" };
  if (pathname.startsWith("/dashboard/smartfast-ai"))
    return { title: "SmartFast AI · Demanda", section: "Inteligencia" };
  if (pathname.startsWith("/dashboard/mozo/pedidos"))
    return { title: "Pedidos QR Entrantes", section: "Operación" };
  if (pathname.startsWith("/dashboard/mozo/mesa"))
    return { title: "Comanda de Mesa", section: "Modo Mozo" };
  if (pathname.startsWith("/dashboard/mozo"))
    return { title: "Modo Mozo", section: "Operación" };
  if (pathname.startsWith("/dashboard/mesas/administrar"))
    return { title: "Administrar Mesas y Zonas", section: "Autoservicio QR" };
  if (pathname.startsWith("/dashboard/mesas/qr"))
    return { title: "Códigos QR de Mesas", section: "Autoservicio QR" };
  if (pathname.startsWith("/dashboard/mesas"))
    return { title: "Mesas y Salón", section: "Operación" };
  if (pathname.startsWith("/dashboard/pedidos"))
    return { title: "Centro de Pedidos", section: "Operación" };
  if (pathname.startsWith("/dashboard/cocina"))
    return { title: "Monitor de Cocina (KDS)", section: "Operación" };
  if (pathname.startsWith("/dashboard/entregas"))
    return { title: "Entregas en Salón", section: "Operación" };
  if (pathname.startsWith("/dashboard/caja"))
    return { title: "Caja y Cobros", section: "Operación" };
  if (pathname.startsWith("/dashboard/productos"))
    return { title: "Productos e Inventario", section: "Catálogo" };
  if (pathname.startsWith("/dashboard/categorias"))
    return { title: "Categorías", section: "Catálogo" };
  if (pathname.startsWith("/dashboard/comprobantes"))
    return { title: "Comprobantes y Ventas", section: "Catálogo" };
  if (pathname.startsWith("/dashboard/configuracion/usuarios"))
    return { title: "Usuarios y Roles", section: "Administración" };
  if (pathname.startsWith("/dashboard/configuracion/impresoras"))
    return { title: "Impresoras Térmicas", section: "Administración" };
  if (pathname.startsWith("/dashboard/configuracion"))
    return { title: "Configuración", section: "Administración" };
  if (pathname.startsWith("/dashboard/ticket"))
    return { title: "Ticket de Consumo", section: "Operación" };
  return { title: "SmartFast POS", section: "Sistema" };
}
