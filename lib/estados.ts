import {
  EstadoAtencion,
  EstadoMesa,
  EstadoPedido,
} from "@/app/generated/prisma/client";

export type ConfiguracionVisual = {
  etiqueta: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  dotColor: string;
  descripcion?: string;
};

export const ESTADOS_MESA_CONFIG: Record<EstadoMesa, ConfiguracionVisual> = {
  LIBRE: {
    etiqueta: "Libre",
    badgeBg: "bg-emerald-500/10",
    badgeText: "text-emerald-400",
    badgeBorder: "border-emerald-500/20",
    dotColor: "bg-emerald-400",
    descripcion: "Mesa disponible para nuevos clientes",
  },
  OCUPADA: {
    etiqueta: "Ocupada",
    badgeBg: "bg-amber-500/10",
    badgeText: "text-amber-400",
    badgeBorder: "border-amber-500/20",
    dotColor: "bg-amber-400",
    descripcion: "Atención abierta sin pedidos en preparación",
  },
  PEDIDO_PENDIENTE: {
    etiqueta: "Pedido Pendiente",
    badgeBg: "bg-orange-500/10",
    badgeText: "text-orange-400",
    badgeBorder: "border-orange-500/20",
    dotColor: "bg-orange-400",
    descripcion: "Comanda enviada a cocina",
  },
  CONSUMIENDO: {
    etiqueta: "Consumiendo",
    badgeBg: "bg-blue-500/10",
    badgeText: "text-blue-400",
    badgeBorder: "border-blue-500/20",
    dotColor: "bg-blue-400",
    descripcion: "Platos servidos en la mesa",
  },
  SOLICITO_CUENTA: {
    etiqueta: "Solicitó Cuenta",
    badgeBg: "bg-rose-500/15",
    badgeText: "text-rose-400",
    badgeBorder: "border-rose-500/30",
    dotColor: "bg-rose-400",
    descripcion: "Cliente listo para pagar en caja",
  },
  PAGADA: {
    etiqueta: "Pagada",
    badgeBg: "bg-violet-500/10",
    badgeText: "text-violet-400",
    badgeBorder: "border-violet-500/20",
    dotColor: "bg-violet-400",
    descripcion: "Cuenta cancelada, por liberar",
  },
  LIMPIEZA: {
    etiqueta: "Limpieza",
    badgeBg: "bg-zinc-500/10",
    badgeText: "text-zinc-400",
    badgeBorder: "border-zinc-500/20",
    dotColor: "bg-zinc-400",
    descripcion: "Mesa en aseo y desinfección",
  },
};

export const ESTADOS_PEDIDO_CONFIG: Record<EstadoPedido, ConfiguracionVisual> = {
  PENDIENTE_CONFIRMACION: {
    etiqueta: "Por Confirmar (QR)",
    badgeBg: "bg-amber-500/10",
    badgeText: "text-amber-300",
    badgeBorder: "border-amber-500/20",
    dotColor: "bg-amber-400",
  },
  NUEVO: {
    etiqueta: "Nuevo",
    badgeBg: "bg-sky-500/10",
    badgeText: "text-sky-300",
    badgeBorder: "border-sky-500/20",
    dotColor: "bg-sky-400",
  },
  RECIBIDO: {
    etiqueta: "Recibido en Cocina",
    badgeBg: "bg-amber-500/10",
    badgeText: "text-amber-400",
    badgeBorder: "border-amber-500/20",
    dotColor: "bg-amber-400",
  },
  PREPARANDO: {
    etiqueta: "En Preparación",
    badgeBg: "bg-orange-500/10",
    badgeText: "text-orange-400",
    badgeBorder: "border-orange-500/20",
    dotColor: "bg-orange-400",
  },
  LISTO: {
    etiqueta: "Listo para Servir",
    badgeBg: "bg-emerald-500/10",
    badgeText: "text-emerald-400",
    badgeBorder: "border-emerald-500/20",
    dotColor: "bg-emerald-400",
  },
  EN_ENTREGA: {
    etiqueta: "En Camino a Mesa",
    badgeBg: "bg-blue-500/10",
    badgeText: "text-blue-400",
    badgeBorder: "border-blue-500/20",
    dotColor: "bg-blue-400",
  },
  ENTREGADO: {
    etiqueta: "Entregado",
    badgeBg: "bg-zinc-500/10",
    badgeText: "text-zinc-400",
    badgeBorder: "border-zinc-500/20",
    dotColor: "bg-zinc-400",
  },
  ANULADO: {
    etiqueta: "Anulado",
    badgeBg: "bg-rose-500/10",
    badgeText: "text-rose-400",
    badgeBorder: "border-rose-500/20",
    dotColor: "bg-rose-400",
  },
};

export const ESTADOS_ATENCION_CONFIG: Record<EstadoAtencion, ConfiguracionVisual> = {
  ABIERTA: {
    etiqueta: "Abierta",
    badgeBg: "bg-emerald-500/10",
    badgeText: "text-emerald-400",
    badgeBorder: "border-emerald-500/20",
    dotColor: "bg-emerald-400",
  },
  SOLICITO_CUENTA: {
    etiqueta: "Cuenta Solicitada",
    badgeBg: "bg-rose-500/15",
    badgeText: "text-rose-400",
    badgeBorder: "border-rose-500/30",
    dotColor: "bg-rose-400",
  },
  PAGADA: {
    etiqueta: "Pagada",
    badgeBg: "bg-violet-500/10",
    badgeText: "text-violet-400",
    badgeBorder: "border-violet-500/20",
    dotColor: "bg-violet-400",
  },
  CERRADA: {
    etiqueta: "Cerrada",
    badgeBg: "bg-zinc-500/10",
    badgeText: "text-zinc-400",
    badgeBorder: "border-zinc-500/20",
    dotColor: "bg-zinc-400",
  },
  ANULADA: {
    etiqueta: "Anulada",
    badgeBg: "bg-rose-500/10",
    badgeText: "text-rose-400",
    badgeBorder: "border-rose-500/20",
    dotColor: "bg-rose-400",
  },
};
