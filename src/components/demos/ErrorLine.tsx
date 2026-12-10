"use client";

interface ErrorLineProps {
  message: string;
  onRetry: () => void;
}

export function ErrorLine({ message, onRetry }: ErrorLineProps) {
  return (
    <div
      role="alert"
      className="border border-hairline bg-canvas p-3 flex items-center gap-3 rounded-none text-sm font-inter text-ink mb-4"
    >
      <p className="flex-1">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="text-ink-xs underline underline-offset-4 hover:text-ink-inactive transition-colors font-inter text-[13px] leading-[18px]"
      >
        Retry
      </button>
    </div>
  );
}
