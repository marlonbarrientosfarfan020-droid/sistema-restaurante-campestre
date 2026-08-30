"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, RefreshCcw } from "lucide-react";

export interface PosPageHeaderProps {
  title: string;
  subtitle?: string;
  tag?: string;
  icon?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}

export function PosPageHeader({
  title,
  subtitle,
  tag = "Restaurante Chinka Chinka",
  icon,
  backHref,
  backLabel = "Volver",
  onRefresh,
  refreshing = false,
  actions,
  children,
}: PosPageHeaderProps) {
  const router = useRouter();

  return (
    <header className="overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 p-5 text-white shadow-xl md:p-7">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        {/* Lado Izquierdo: Volver + Título */}
        <div className="flex items-start gap-3.5 sm:items-center">
          {backHref ? (
            <Link
              href={backHref}
              className="flex h-11 items-center gap-2 rounded-2xl bg-white/10 px-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-white/20 active:scale-95 shrink-0"
              title={backLabel}
            >
              <ArrowLeft size={18} />
              <span className="hidden sm:inline">{backLabel}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => router.back()}
              className="flex h-11 items-center gap-2 rounded-2xl bg-white/10 px-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-white/20 active:scale-95 shrink-0"
              title={backLabel}
            >
              <ArrowLeft size={18} />
              <span className="hidden sm:inline">{backLabel}</span>
            </button>
          )}

          <div className="min-w-0">
            {tag && (
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-400">
                {tag}
              </p>
            )}

            <h1 className="mt-0.5 flex items-center gap-2.5 text-xl font-black text-white sm:text-2xl md:text-3xl truncate">
              {icon && <span className="text-amber-400 shrink-0">{icon}</span>}
              <span className="truncate">{title}</span>
            </h1>

            {subtitle && (
              <p className="mt-1 text-xs text-slate-300 sm:text-sm line-clamp-1 max-w-2xl">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Lado Derecho: Acciones y Botón Refrescar */}
        <div className="flex flex-wrap items-center gap-2.5 self-end sm:self-auto shrink-0">
          {actions}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="flex h-11 items-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-white/20 disabled:opacity-50 active:scale-95 cursor-pointer"
              title="Actualizar datos"
            >
              <RefreshCcw
                size={16}
                className={refreshing ? "animate-spin text-amber-400" : ""}
              />
              <span className="hidden sm:inline">Actualizar</span>
            </button>
          )}
        </div>
      </div>

      {children && <div className="mt-4 pt-3 border-t border-white/10">{children}</div>}
    </header>
  );
}
