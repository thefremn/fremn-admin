"use client";

import { Loader2, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export interface DeleteDialogProps {
  open: boolean;
  /** e.g. "Delete this demo?" */
  title: string;
  /** What will be deleted; "This can't be undone." is added. */
  description: React.ReactNode;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** The one delete confirmation used across the app. */
export function DeleteDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  loading = false,
  onConfirm,
  onCancel,
}: DeleteDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(v) => !v && !loading && onCancel()}>
      <AlertDialogContent className="gap-0 overflow-hidden rounded-2xl bg-canvas p-0 text-ink-soft shadow-2xl ring-1 ring-hairline data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-[440px]">
        <AlertDialogHeader className="flex flex-row items-start gap-4 p-6 text-left sm:place-items-start">
          <span className="tone-pill tone-red inline-flex size-10 shrink-0 items-center justify-center rounded-full">
            <Trash2 size={18} />
          </span>
          <div className="min-w-0 space-y-1.5">
            <AlertDialogTitle className="text-[17px] font-[600] leading-6 text-ink">{title}</AlertDialogTitle>
            <AlertDialogDescription className="text-[14px] leading-5 text-ink-muted">
              {description} This can&apos;t be undone.
            </AlertDialogDescription>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="m-0 flex flex-row justify-end gap-2 rounded-none border-t border-hairline bg-surface-track px-6 py-4">
          <AlertDialogCancel
            disabled={loading}
            className="h-9 rounded-lg border border-field-border bg-canvas px-4 text-[14px] font-[500] text-ink-soft hover:bg-surface-toggle"
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={loading}
            className="h-9 rounded-lg bg-red-600 px-4 text-[14px] font-[500] text-white hover:bg-red-700 focus-visible:ring-red-600/40"
          >
            {loading && <Loader2 className="mr-1.5 size-4 animate-spin" />}
            {loading ? "Deleting…" : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
