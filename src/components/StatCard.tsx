import { Card } from "@/components/ui/card";

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  color?: string;
}

export default function StatCard({ label, value, sublabel, color }: StatCardProps) {
  return (
    <Card className="bg-surface border-[rgba(255,255,255,0.06)] rounded-2xl p-4 sm:p-6">
      <p className="text-xs text-muted-text uppercase tracking-widest font-body">{label}</p>
      <p
        className="font-display text-3xl sm:text-4xl font-bold mt-2"
        style={{ color: color ?? "var(--text-primary)" }}
      >
        {value}
      </p>
      {sublabel && <p className="text-xs text-muted-text mt-1">{sublabel}</p>}
    </Card>
  );
}
