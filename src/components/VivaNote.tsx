import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import type { ReactNode } from 'react';

interface VivaNoteProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function VivaNote({ title, defaultOpen = false, children }: VivaNoteProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-lg border border-zinc-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-50 rounded-lg cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-4 w-4 text-zinc-500 shrink-0" strokeWidth={1.75} />
          <span className="text-sm font-medium text-zinc-900">{title}</span>
          <span className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
            Methodology
          </span>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={1.75} />
        ) : (
          <ChevronDown className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={1.75} />
        )}
      </button>
      {open && (
        <div className="border-t border-zinc-200 px-4 py-3.5 text-xs sm:text-sm text-zinc-600 space-y-2 leading-relaxed">
          {children}
        </div>
      )}
    </div>
  );
}
