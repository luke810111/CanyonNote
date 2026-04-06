"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface ConfirmDeleteDialogProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
}

export default function ConfirmDeleteDialog({
  open,
  onConfirm,
  onCancel,
  title,
  message,
  confirmText = "確認刪除",
  cancelText = "取消",
  loading = false,
}: ConfirmDeleteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open && dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    } else if (!open && dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [open]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === dialogRef.current) {
      onCancel();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-0 z-50 m-auto max-w-md rounded-[28px] border border-[#D2A9A1] bg-white p-6 shadow-xl backdrop:bg-black/30"
      onClose={(e) => {
        e.preventDefault();
        onCancel();
      }}
    >
      <div className="space-y-4" onClick={handleBackdropClick}>
        <h2 className="text-xl font-bold text-[#162417]">{title}</h2>
        <p className="text-sm text-[#587155]">{message}</p>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 rounded-full border border-[#9DB69A] px-4 py-2 text-sm font-medium text-[#1F331F] transition hover:bg-[#F6F4EE] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 rounded-full bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "刪除中…" : confirmText}
          </button>
        </div>
      </div>
    </dialog>
  );
}
