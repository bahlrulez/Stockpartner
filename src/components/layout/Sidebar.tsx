import React from 'react';
import type { NavSection } from '../../types/financial';
import {
  Home,
  BarChart3,
  LayoutGrid,
  TrendingUp,
  TrendingDown,
  SlidersHorizontal,
  Box,
  Landmark,
  Newspaper,
  Lightbulb,
  Star,
  X,
} from 'lucide-react';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  watchlistCount: number;
  isLive: boolean;
  isMarketOpen: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  currentTimeLabel: string;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'market-overview', label: 'Market Overview', icon: BarChart3 },
  { id: 'heatmap', label: 'Heatmap', icon: LayoutGrid },
  { id: 'top-gainers', label: 'Top Gainers', icon: TrendingUp },
  { id: 'top-losers', label: 'Top Losers', icon: TrendingDown },
  { id: 'sector-analysis', label: 'Sector Analysis', icon: SlidersHorizontal },
  { id: 'stocks', label: 'Stocks & Compare', icon: Box },
  { id: 'financials', label: 'Financials', icon: Landmark },
  { id: 'news', label: 'News', icon: Newspaper },
  { id: 'insights', label: 'Insights', icon: Lightbulb },
  { id: 'watchlist', label: 'Watchlist', icon: Star },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  watchlistCount,
  isLive,
  isMarketOpen,
  mobileOpen,
  onCloseMobile,
  currentTimeLabel,
}) => {
  const handleSelect = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 bg-white dark:bg-[#090e18] border-r border-slate-200 dark:border-[#1a2438] flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 lg:static lg:shrink-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top brand + nav */}
        <div>
          {/* Brand Logo */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/70 dark:border-[#151e30]">
            <button
              onClick={() => handleSelect('dashboard')}
              className="flex items-center gap-2.5 text-left cursor-pointer group"
            >
              {/* Ascending 3-bar green terminal logo */}
              <div className="flex items-end gap-0.5 p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <span className="w-1.5 h-2.5 bg-emerald-500 rounded-xs" />
                <span className="w-1.5 h-4 bg-emerald-400 rounded-xs" />
                <span className="w-1.5 h-5.5 bg-green-400 rounded-xs" />
              </div>
              <div>
                <div className="font-extrabold text-[15px] tracking-wider text-slate-900 dark:text-white leading-none">
                  STOCKPARTNER
                </div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                  Market Analytics
                </div>
              </div>
            </button>

            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 text-slate-400 hover:text-slate-200 rounded-lg"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Nav List */}
          <nav className="p-2.5 space-y-1 overflow-y-auto max-h-[calc(100vh-140px)]">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#1d63dc] to-[#174ea6] text-white shadow-md shadow-blue-900/25'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#111a2c]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-white' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'watchlist' && watchlistCount > 0 && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-200 dark:bg-[#182236] text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {watchlistCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Market Status Footer */}
        <div className="p-3.5 border-t border-slate-200/70 dark:border-[#151e30] bg-slate-50/70 dark:bg-[#080d16]">
          <div
            className={`flex items-center gap-2 text-xs font-semibold ${
              isMarketOpen
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            <span className="relative flex h-2.5 w-2.5">
              {isMarketOpen && isLive && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  isMarketOpen ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
            </span>
            <span>{isMarketOpen ? 'Market Open' : 'Market Closed'}</span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed tabular-nums">
            {currentTimeLabel}
          </div>
        </div>
      </aside>
    </>
  );
};
