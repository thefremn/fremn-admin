"use client";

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

interface DeleteDialogProps {
  open: boolean;
  clinicName: string;
  count: number;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}

export function DeleteDialog({
  open,
  clinicName,
  count,
  onConfirm,
  onCancel,
  loading,
}: DeleteDialogProps) {
  const isBulk = count > 1;

  return (
    <AlertDialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <AlertDialogContent className="bg-canvas border border-hairline rounded-none p-6 text-ink-soft">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-newsreader text-[32px] leading-[38px] font-[600] tracking-[-1px] text-ink-soft">
            Delete demo{isBulk ? "s" : ""}?
          </AlertDialogTitle>
          <AlertDialogDescription className="font-inter text-[15px] leading-[22px] text-ink mt-2">
            {isBulk
              ? `Are you sure you want to delete ${count} selected demos? This cannot be undone.`
              : `Are you sure you want to delete the demo for ${clinicName}? This cannot be undone.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            onClick={onCancel}
            className="font-inter text-[14px] leading-[18px] text-ink-inactive hover:text-ink px-4 py-2 rounded-md hover:bg-surface-toggle"
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={loading}
            className="font-inter text-[14px] leading-[18px] text-ink bg-canvas border border-ink px-4 py-2 rounded-md hover:bg-surface-track"
          >
            {loading ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
