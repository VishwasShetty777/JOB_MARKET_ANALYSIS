import { useRef } from 'react';
import { Database, Menu, Upload } from 'lucide-react';

interface TopBarProps {
  pageTitle: string;
  onOpenMobileMenu: () => void;
  onLoadSample: () => void;
  onUploadCsv: (file: File) => void;
  uploadError: string | null;
}

export function TopBar({
  pageTitle,
  onOpenMobileMenu,
  onLoadSample,
  onUploadCsv,
  uploadError,
}: TopBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-zinc-200">
      <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 lg:hidden cursor-pointer"
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <h1 className="truncate text-base sm:text-xl font-semibold tracking-tight text-zinc-950">
            {pageTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs sm:text-[13px] font-medium text-zinc-800 transition-colors hover:bg-zinc-50 hover:border-zinc-300 cursor-pointer"
          >
            <Database className="h-4 w-4 text-zinc-500" strokeWidth={1.75} />
            <span className="hidden sm:inline">Load Sample Dataset</span>
            <span className="sm:hidden">Sample</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUploadCsv(file);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs sm:text-[13px] font-medium text-white transition-colors hover:bg-zinc-800 cursor-pointer"
          >
            <Upload className="h-4 w-4 text-zinc-300" strokeWidth={1.75} />
            <span className="hidden sm:inline">Upload CSV</span>
            <span className="sm:hidden">Upload</span>
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="border-t border-red-200 bg-red-50 px-6 py-2 text-xs text-red-800">
          CSV Parse Error: {uploadError}
        </div>
      )}
    </header>
  );
}
