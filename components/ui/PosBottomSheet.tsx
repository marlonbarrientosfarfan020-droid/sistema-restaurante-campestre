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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0A1A30]/70 p-0 sm:p-4 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="absolute inset-0" onClick={onClose} />

      <div
        className={`relative z-10 flex w-full max-w-xl flex-col rounded-t-[28px] sm:rounded-3xl border border-[#E2E8F0] bg-white shadow-2xl ${maxHeight} overflow-hidden animate-in slide-in-from-bottom duration-200`}
      >
        <div className="flex justify-center pt-2 sm:hidden">
          <div className="h-1.5 w-12 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div className="min-w-0 pr-3">
            <h2 className="text-lg font-black text-[#0F2744] truncate leading-tight">{title}</h2>
            {subtitle && (
              <p className="text-xs font-semibold text-[#64748B] truncate mt-0.5">{subtitle}</p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F1F5F9] text-[#475569] transition hover:bg-[#E2E8F0] active:scale-95 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {footer && (
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-4 pb-safe">{footer}</div>
        )}
      </div>
    </div>
  );
}
