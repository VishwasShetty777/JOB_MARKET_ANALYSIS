import { Database, Layers, X } from 'lucide-react';
import { NAV_ITEMS } from './navigation';
import type { TabId } from './navigation';

interface SidebarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  datasetName: string;
  rawCount: number;
  cleanCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  datasetName,
  rawCount,
  cleanCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sidebarContent = (
    <div className="flex h-full w-60 flex-col bg-white border-r border-zinc-200">
      {/* App Brand */}
      <div className="flex h-14 items-center justify-between border-b border-zinc-200 px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-zinc-900 text-white">
            <Layers className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold tracking-tight text-zinc-950">
              Job Market Analyzer
            </div>
            <div className="truncate text-[11px] text-zinc-500">
              DMW Analytics Suite
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 lg:hidden cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
          Workflow
        </div>
        <nav className="space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-zinc-400'
                  }`}
                  strokeWidth={1.75}
                />
                <span className="truncate">{item.navLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Compact Dataset Status Footer */}
      <div className="border-t border-zinc-200 p-3.5 bg-zinc-50/70">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          <Database className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
          Active Dataset
        </div>
        <div
          className="mt-1 truncate text-xs font-medium text-zinc-900"
          title={datasetName}
        >
          {datasetName}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px]">
          <div>
            <span className="block text-zinc-400">Raw</span>
            <span className="font-mono font-semibold text-zinc-900 tabular-nums">
              {rawCount.toLocaleString()}
            </span>
          </div>
          <div className="border-l border-zinc-200 pl-2">
            <span className="block text-zinc-400">Clean</span>
            <span className="font-mono font-semibold text-blue-600 tabular-nums">
              {cleanCount.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/25"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 h-full">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
