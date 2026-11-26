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
  tag,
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
    <header className="rounded-3xl border border-[#E2E8F0] bg-white p-4 sm:p-6 text-[#0F172A] shadow-xs">
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center">
        {/* Lado Izquierdo: Volver + Título */}
        <div className="flex items-center gap-3.5 min-w-0">
          {backHref ? (
            <Link
              href={backHref}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#0F2744] shadow-2xs transition hover:bg-[#EBF1F8] hover:border-[#0F2744]/30 active:scale-95 shrink-0"
              title={backLabel}
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">{backLabel}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => router.back()}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#0F2744] shadow-2xs transition hover:bg-[#EBF1F8] hover:border-[#0F2744]/30 active:scale-95 shrink-0 cursor-pointer"
              title={backLabel}
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">{backLabel}</span>
            </button>
          )}

          <div className="min-w-0">
            {tag && (
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#F97316] truncate">
                {tag}
              </p>
            )}

            <h1 className="flex items-center gap-2.5 text-lg sm:text-xl md:text-2xl font-black text-[#0F2744] truncate leading-tight tracking-tight mt-0.5">
              {icon && (
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF1F8] text-[#0F2744] shrink-0">
                  {icon}
                </span>
              )}
              <span className="truncate">{title}</span>
            </h1>

            {subtitle && (
              <p className="mt-1 text-xs sm:text-sm font-medium text-[#64748B] line-clamp-1 max-w-2xl">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Lado Derecho: Acciones y Refrescar */}
        <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto shrink-0">
          {actions}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#0F2744] shadow-2xs transition hover:bg-[#EBF1F8] hover:border-[#0F2744]/30 disabled:opacity-50 active:scale-95 cursor-pointer"
              title="Actualizar datos"
            >
              <RefreshCcw
                size={15}
                className={refreshing ? "animate-spin text-[#F97316]" : ""}
              />
              <span className="hidden sm:inline">Actualizar</span>
            </button>
          )}
        </div>
      </div>

      {children && (
        <div className="mt-3.5 pt-3.5 border-t border-[#E2E8F0]">{children}</div>
      )}
    </header>
  );
}
