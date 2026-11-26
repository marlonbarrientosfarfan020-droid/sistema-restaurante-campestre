"use client";

import React from "react";
import { AlertCircle, CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

type SmartCardProps = {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
};

export function SmartCard({
  children,
  className = "",
  interactive = false,
}: SmartCardProps) {
  return (
    <div
      className={`rounded-2xl border border-[#E2E8F0] bg-white shadow-xs ${
        interactive ? "pos-touch-card hover:border-[#0F2744]/40" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

type BadgeVariant =
  | "navy"
  | "orange"
  | "success"
  | "danger"
  | "warning"
  | "info"
  | "neutral";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  navy: "bg-[#EBF1F8] text-[#0F2744] border-[#C7D7EB]",
  orange: "bg-[#FFF3EB] text-[#C2410C] border-[#FED7AA]",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  info: "bg-sky-50 text-sky-700 border-sky-200",
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
};

export function SmartBadge({
  children,
  variant = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-tight ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function SmartStatCard({
  label,
  value,
  hint,
  icon,
  tone = "navy",
  trend,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: React.ReactNode;
  tone?: "navy" | "orange" | "success" | "info" | "warning" | "danger";
  trend?: React.ReactNode;
}) {
  const iconStyles: Record<string, string> = {
    navy: "bg-[#EBF1F8] text-[#0F2744]",
    orange: "bg-[#FFF3EB] text-[#F97316]",
    success: "bg-emerald-50 text-emerald-600",
    info: "bg-sky-50 text-sky-600",
    warning: "bg-amber-50 text-amber-600",
    danger: "bg-rose-50 text-rose-600",
  };

  return (
    <div className="pos-touch-card rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#64748B] truncate">
            {label}
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-black tracking-tight text-[#0F172A] leading-none">
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyles[tone]}`}
        >
          {icon}
        </div>
      </div>

      {(hint || trend) && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5 text-[11px] font-semibold text-[#64748B]">
          <span className="truncate">{hint}</span>
          {trend && <span className="shrink-0">{trend}</span>}
        </div>
      )}
    </div>
  );
}

export function SmartAlert({
  type = "info",
  message,
  onClose,
}: {
  type?: "success" | "error" | "warning" | "info";
  message: string;
  onClose?: () => void;
}) {
  const styles = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    error: "border-rose-200 bg-rose-50 text-rose-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    info: "border-sky-200 bg-sky-50 text-sky-900",
  };
  const icons = {
    success: <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />,
    error: <AlertCircle size={18} className="shrink-0 text-rose-600" />,
    warning: <AlertTriangle size={18} className="shrink-0 text-amber-600" />,
    info: <Info size={18} className="shrink-0 text-sky-600" />,
  };

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-bold shadow-2xs ${styles[type]}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {icons[type]}
        <span className="break-words">{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 hover:bg-black/5 transition shrink-0 cursor-pointer"
          aria-label="Cerrar aviso"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export function SmartEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-10 sm:p-12 text-center shadow-2xs">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EBF1F8] text-[#0F2744]">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-black text-[#0F172A]">{title}</h3>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm font-medium text-[#64748B]">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
