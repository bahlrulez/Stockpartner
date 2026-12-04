import React, { useMemo, useState, useRef, useEffect } from 'react';
import type { MarketIndex, MarketStock, NavSection } from '../../types/financial';
import { Search, Sun, Moon, RefreshCw, Menu, ArrowLeftRight, AlertTriangle } from 'lucide-react';

interface TopBarProps {
  stocks: MarketStock[];
  indices: MarketIndex[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectStock: (stock: MarketStock) => void;
  onNavigate: (section: NavSection) => void;
  region: 'india' | 'us';
  onRegionChange: (r: 'india' | 'us') => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  isLive: boolean;
  onToggleLive: () => void;
  dataStatus: 'syncing' | 'live' | 'delayed';
  feedSource: 'realtime' | 'delayed';
  lastSyncedAt: string | null;
  compareCount: number;
  onOpenCompare: () => void;
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  stocks,
  indices,
  searchQuery,
  onSearchChange,
  onSelectStock,
  onNavigate,
  region,
  onRegionChange,
  isDark,
  onToggleTheme,
  onRefresh,
  isRefreshing,
  isLive,
  onToggleLive,
  dataStatus,
  feedSource,
  lastSyncedAt,
  compareCount,
  onOpenCompare,
  onOpenMobileMenu,
}) => {
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { stocks: [], indices: [] };
    return {
      stocks: stocks
        .filter(
          (s) =>
            s.symbol.toLowerCase().includes(q) ||
            s.name.toLowerCase().includes(q) ||
            s.sector.toLowerCase().includes(q)
        )
        .slice(0, 6),
      indices: indices
        .filter((i) => i.name.toLowerCase().includes(q) || i.symbol.toLowerCase().includes(q))
        .slice(0, 3),
    };
  }, [searchQuery, stocks, indices]);

  const showDropdown =
    focused &&
    searchQuery.trim().length > 0 &&
    (searchResults.stocks.length > 0 || searchResults.indices.length > 0);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#090e18]/90 backdrop-blur-md border-b border-slate-200 dark:border-[#1a2438] px-4 lg:px-6 flex items-center justify-between gap-3">
      {/* Left: Mobile hamburger + Global search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl" ref={containerRef}>
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-[#1d293e] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#131c2e]"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setFocused(true)}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setFocused(true);
            }}
            placeholder="Search stocks, indices, sectors..."
            className="w-full bg-slate-100 dark:bg-[#0d1524] border border-slate-200 dark:border-[#1d293e] rounded-lg py-2 pl-10 pr-4 text-[13px] text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/40 transition"
          />

          {/* Instant Search Dropdown */}
          {showDropdown && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-[#0e1626] border border-slate-200 dark:border-[#24324b] rounded-xl shadow-2xl overflow-hidden z-50 animate-fade-in">
              {searchResults.indices.length > 0 && (
                <div className="p-2 border-b border-slate-100 dark:border-[#192338]">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Indices
                  </div>
                  {searchResults.indices.map((idx) => (
                    <button
                      key={idx.id}
                      onClick={() => {
                        onNavigate('market-overview');
                        setFocused(false);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-[#152035] text-left cursor-pointer"
                    >
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {idx.name}
                      </span>
                      <span
                        className={`text-xs font-mono tabular-nums ${
                          idx.percentChange >= 0 ? 'text-emerald-500' : 'text-rose-500'
                        }`}
                      >
                        {idx.value.toLocaleString('en-IN')} ({idx.percentChange >= 0 ? '+' : ''}
                        {idx.percentChange.toFixed(2)}%)
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.stocks.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Stocks
                  </div>
                  {searchResults.stocks.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => {
                        onSelectStock(st);
                        setFocused(false);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-[#152035] text-left cursor-pointer"
                    >
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {st.symbol}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-2">
                          {st.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                        <span className="text-slate-700 dark:text-slate-200">
                          {st.currency === 'INR' ? '₹' : '$'}
                          {st.price.toLocaleString(st.currency === 'INR' ? 'en-IN' : 'en-US', {
                            minimumFractionDigits: 2,
                          })}
                        </span>
                        <span
                          className={
                            st.percentChange >= 0 ? 'text-emerald-500' : 'text-rose-500'
                          }
                        >
                          {st.percentChange >= 0 ? '+' : ''}
                          {st.percentChange.toFixed(2)}%
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Region Switcher, Compare Shortcut, Theme, Refresh, Live Pill */}
      <div className="flex items-center gap-2">
        {/* Market Switcher (India / US) */}
        <div className="hidden sm:flex items-center p-0.5 bg-slate-100 dark:bg-[#0d1524] border border-slate-200 dark:border-[#1d293e] rounded-lg text-[11px] font-semibold">
          <button
            onClick={() => onRegionChange('india')}
            className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
              region === 'india'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            India (NSE)
          </button>
          <button
            onClick={() => onRegionChange('us')}
            className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
              region === 'us'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            US Market
          </button>
        </div>

        {/* Data Status / Delayed Retry Pill */}
        {dataStatus === 'delayed' && (
          <button
            onClick={onRefresh}
            title={
              lastSyncedAt
                ? `Last live sync: ${new Date(lastSyncedAt).toLocaleTimeString()} — Click to retry`
                : 'Live quote fetch failed — Click to retry'
            }
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[11px] font-semibold hover:bg-amber-500/20 transition cursor-pointer"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>
              Data delayed
              {lastSyncedAt
                ? ` (${new Date(lastSyncedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })})`
                : ''}{' '}
              • Retry
            </span>
          </button>
        )}

        {/* Compare Queue Pill if items selected */}
        {compareCount > 0 && (
          <button
            onClick={onOpenCompare}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600/15 border border-blue-500/30 text-blue-600 dark:text-blue-400 text-xs font-semibold hover:bg-blue-600/25 transition cursor-pointer"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>Compare ({compareCount})</span>
          </button>
        )}

        {/* Theme Toggle */}
        <button
          onClick={onToggleTheme}
          title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          className="p-2 rounded-lg border border-slate-200 dark:border-[#1d293e] bg-slate-50 dark:bg-[#0d1524] text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#142035] transition cursor-pointer"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Refresh Button */}
        <button
          onClick={onRefresh}
          title="Refresh Market Data"
          className="p-2 rounded-lg border border-slate-200 dark:border-[#1d293e] bg-slate-50 dark:bg-[#0d1524] text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#142035] transition cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-blue-500' : ''}`} />
        </button>

        {/* Live Status Pill + Feed Source Indicator */}
        <div className="flex items-center gap-1.5">
          {isLive && dataStatus === 'live' && (
            <span
              title={
                feedSource === 'realtime'
                  ? 'Live real-time exchange feed active'
                  : 'Indian quotes via Yahoo Finance (~15 min exchange delay)'
              }
              className={`hidden sm:inline-flex items-center px-2 py-1 rounded-md text-[10px] font-semibold border cursor-help ${
                feedSource === 'realtime'
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-400'
              }`}
            >
              {feedSource === 'realtime' ? 'Real-time' : '15m Delayed'}
            </span>
          )}

          <button
            onClick={onToggleLive}
            title={
              isLive
                ? `Live auto-refresh active (${
                    feedSource === 'realtime' ? 'Real-time feed' : '15m Delayed fallback feed'
                  } — click to pause)`
                : 'Paused (click to resume live updates)'
            }
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
              isLive
                ? 'bg-[#122645] border-[#1f3f72] text-blue-300 hover:bg-[#163058]'
                : 'bg-slate-100 dark:bg-[#0d1524] border-slate-200 dark:border-[#1d293e] text-slate-500 dark:text-slate-400'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isLive ? 'bg-blue-400 animate-pulse' : 'bg-slate-400'
              }`}
            />
            <span>{isLive ? 'Live' : 'Paused'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
