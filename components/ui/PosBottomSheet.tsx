"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface PosBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxHeight?: string;
}

export function PosBottomSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxHeight = "max-h-[88vh]",
}: PosBottomSheetProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 p-0 sm:p-4 backdrop-blur-sm animate-in fade-in duration-150">
      {/* Backdrop Click */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Sheet Modal Container */}
      <div
        className={`relative z-10 flex w-full max-w-xl flex-col rounded-t-[28px] sm:rounded-3xl bg-white shadow-2xl ${maxHeight} overflow-hidden animate-in slide-in-from-bottom duration-200`}
      >
        {/* Grab bar indicator for mobile */}
        <div className="flex justify-center pt-2 sm:hidden">
          <div className="h-1.5 w-12 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="min-w-0 pr-3">
            <h2 className="text-lg font-black text-slate-950 truncate leading-tight">{title}</h2>
            {subtitle && <p className="text-xs font-semibold text-slate-500 truncate mt-0.5">{subtitle}</p>}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-200 active:scale-95 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {/* Footer */}
        {footer && <div className="border-t border-slate-100 bg-slate-50/80 p-4 pb-safe">{footer}</div>}
      </div>
    </div>
  );
}
