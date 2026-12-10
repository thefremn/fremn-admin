"use client";

import { Loader2 } from "lucide-react";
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

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export default function ConfirmModal({
  open,
  title,
  message,
  onConfirm,
  onCancel,
  loading = false,
}: ConfirmModalProps) {
  return (
    <AlertDialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <AlertDialogContent className="bg-canvas border border-hairline">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-newsreader text-[32px] font-[600] leading-[38px] tracking-[-1px] text-ink-soft">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="font-inter text-[14px] font-[350] leading-[20px] tracking-[-0.1px] text-ink-muted">
            {message}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            onClick={onCancel}
            className="bg-surface-toggle border border-hairline text-ink-inactive hover:text-ink"
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={loading}
            className="bg-ink text-on-primary border border-ink hover:bg-surface-track"
          >
            {loading && <Loader2 className="animate-spin w-4 h-4 mr-2" text-on-primary />}
            Confirm
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
