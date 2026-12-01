import type { ReactNode } from 'react';

interface KpiCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: ReactNode;
}

export function KpiCard({ label, value, sublabel, icon }: KpiCardProps) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
          {label}
        </span>
        {icon && <span className="text-zinc-400 shrink-0">{icon}</span>}
      </div>
      <div className="mt-2 font-mono text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums">
        {value}
      </div>
      {sublabel && (
        <p className="mt-1 text-xs text-zinc-500 leading-relaxed truncate" title={sublabel}>
          {sublabel}
        </p>
      )}
    </div>
  );
}
