"use client";

import React from "react";
import { AlertTriangle, LoaderCircle, X } from "lucide-react";

export interface PosConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function PosConfirmModal({
  isOpen,
  title,
  description,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  isDestructive = false,
  onConfirm,
  onCancel,
  loading = false,
}: PosConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0A1A30]/75 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                isDestructive
                  ? "bg-rose-100 text-rose-600"
                  : "bg-[#FFF3EB] text-[#F97316]"
              }`}
            >
              <AlertTriangle size={24} />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#0F2744]">{title}</h2>
              <p className="text-xs text-[#64748B] font-bold">Confirmación requerida</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-xl p-2 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F2744] transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <p className="mt-4 text-sm font-medium text-[#475569] leading-relaxed">
          {description}
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-2xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-bold text-[#334155] hover:bg-[#F8FAFC] transition active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-black text-white shadow-md transition active:scale-95 disabled:opacity-50 cursor-pointer ${
              isDestructive
                ? "bg-rose-600 hover:bg-rose-700 shadow-rose-600/20"
                : "bg-[#0F2744] hover:bg-[#17365D] shadow-[#0F2744]/20"
            }`}
          >
            {loading ? (
              <>
                <LoaderCircle size={16} className="animate-spin" />
                <span>Procesando...</span>
              </>
            ) : (
              <span>{confirmText}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
