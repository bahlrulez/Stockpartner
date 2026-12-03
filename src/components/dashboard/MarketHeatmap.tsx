import React, { useMemo, useState } from 'react';
import type { MarketStock } from '../../types/financial';
import { Tooltip } from '../Tooltip';
import { ChevronDown, LayoutGrid, Plus, Maximize2, Minimize2 } from 'lucide-react';

interface MarketHeatmapProps {
  stocks: MarketStock[];
  onSelectStock: (stock: MarketStock) => void;
  onExpandToFull?: () => void;
  fullMode?: boolean;
  defaultIndexFilter?: 'NIFTY 50' | 'NIFTY BANK' | 'NIFTY IT' | 'US TECH';
}

const getTileColors = (pct: number): { bg: string; hover: string; text: string } => {
  if (pct >= 1.2) {
    return {
      bg: 'bg-[#169b49]',
      hover: 'hover:bg-[#19b053]',
      text: 'text-white',
    };
  }
  if (pct >= 0.6) {
    return {
      bg: 'bg-[#177e43]',
      hover: 'hover:bg-[#1a914d]',
      text: 'text-white',
    };
  }
  if (pct >= 0) {
    return {
      bg: 'bg-[#175c38]',
      hover: 'hover:bg-[#1b6d43]',
      text: 'text-emerald-50',
    };
  }
  if (pct > -0.6) {
    return {
      bg: 'bg-[#991b1b]',
      hover: 'hover:bg-[#b02121]',
      text: 'text-rose-50',
    };
  }
  return {
    bg: 'bg-[#cc2424]',
    hover: 'hover:bg-[#dc2626]',
    text: 'text-white',
  };
};

export const MarketHeatmap: React.FC<MarketHeatmapProps> = ({
  stocks,
  onSelectStock,
  onExpandToFull,
  fullMode = false,
  defaultIndexFilter = 'NIFTY 50',
}) => {
  const [indexFilter, setIndexFilter] = useState<'NIFTY 50' | 'NIFTY BANK' | 'NIFTY IT' | 'US TECH'>(
    defaultIndexFilter
  );
  const [groupBySector, setGroupBySector] = useState(false);
  const [showAllStocks, setShowAllStocks] = useState(fullMode);
  const [hoveredStock, setHoveredStock] = useState<MarketStock | null>(null);

  const pool = useMemo(() => {
    return stocks
      .filter((s) => s.indexMembership.includes(indexFilter))
      .sort((a, b) => b.marketCapWeight - a.marketCapWeight);
  }, [stocks, indexFilter]);

  const visibleStocks = showAllStocks ? pool : pool.slice(0, 20);
  const topRow = visibleStocks.slice(0, 5);
  const restRows = visibleStocks.slice(5);

  const groupedSectors = useMemo(() => {
    const map = new Map<string, MarketStock[]>();
    for (const s of visibleStocks) {
      const list = map.get(s.sector) || [];
      list.push(s);
      map.set(s.sector, list);
    }
    return Array.from(map.entries());
  }, [visibleStocks]);

  return (
    <div className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Market Heatmap</h2>
          <Tooltip content="Treemap-style visualization sized by market-cap weight and shaded by intraday % change. Click any tile for full analytics." />
        </div>

        <div className="flex items-center gap-1.5">
          {/* Index Selector */}
          <div className="relative">
            <select
              value={indexFilter}
              onChange={(e) => setIndexFilter(e.target.value as typeof indexFilter)}
              className="appearance-none bg-slate-100 dark:bg-[#11192a] border border-slate-200 dark:border-[#24324b] rounded-md pl-2.5 pr-7 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="NIFTY 50">NIFTY 50</option>
              <option value="NIFTY BANK">NIFTY BANK</option>
              <option value="NIFTY IT">NIFTY IT</option>
              <option value="US TECH">US TECH</option>
            </select>
            <ChevronDown className="h-3 w-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Group by Sector toggle */}
          <button
            onClick={() => setGroupBySector((v) => !v)}
            title={groupBySector ? 'Switch to Flat Treemap' : 'Group by Sector'}
            className={`p-1.5 rounded-md border text-xs transition cursor-pointer ${
              groupBySector
                ? 'bg-blue-600/20 border-blue-500/40 text-blue-500'
                : 'bg-slate-100 dark:bg-[#11192a] border-slate-200 dark:border-[#24324b] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>

          {/* Toggle 20 vs all 50 */}
          <button
            onClick={() => setShowAllStocks((v) => !v)}
            title={showAllStocks ? 'Show Top 20 Heavyweights' : 'Show All Constituents'}
            className={`p-1.5 rounded-md border text-xs transition cursor-pointer ${
              showAllStocks
                ? 'bg-blue-600/20 border-blue-500/40 text-blue-500'
                : 'bg-slate-100 dark:bg-[#11192a] border-slate-200 dark:border-[#24324b] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Plus className={`h-3.5 w-3.5 transition-transform ${showAllStocks ? 'rotate-45' : ''}`} />
          </button>

          {/* Expand to full Heatmap View */}
          {onExpandToFull && (
            <button
              onClick={onExpandToFull}
              title={fullMode ? 'Collapse' : 'Open Full Heatmap View'}
              className="p-1.5 rounded-md border bg-slate-100 dark:bg-[#11192a] border-slate-200 dark:border-[#24324b] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
            >
              {fullMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Heatmap Canvas */}
      <div className="relative flex-1">
        {groupBySector ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {groupedSectors.map(([sectorName, sectorStocks]) => (
              <div
                key={sectorName}
                className="bg-slate-50 dark:bg-[#090e18] border border-slate-200 dark:border-[#1a2438] rounded-lg p-2"
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 px-0.5">
                  {sectorName}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {sectorStocks.map((st) => {
                    const colors = getTileColors(st.percentChange);
                    const isPos = st.percentChange >= 0;
                    return (
                      <button
                        key={st.id}
                        onClick={() => onSelectStock(st)}
                        onMouseEnter={() => setHoveredStock(st)}
                        onMouseLeave={() => setHoveredStock(null)}
                        className={`${colors.bg} ${colors.hover} ${colors.text} rounded-sm px-2 py-2.5 flex flex-col items-center justify-center transition-colors cursor-pointer`}
                      >
                        <span className="text-[11px] font-bold tracking-tight truncate max-w-full">
                          {st.symbol}
                        </span>
                        <span className="text-[10px] font-medium tabular-nums opacity-95">
                          {isPos ? '▲' : '▼'} {Math.abs(st.percentChange).toFixed(2)}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1">
            {/* Row 1: Top 5 Heavyweights (taller & weighted widths like reference image) */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1">
              {topRow.map((st, idx) => {
                const colors = getTileColors(st.percentChange);
                const isPos = st.percentChange >= 0;
                return (
                  <button
                    key={st.id}
                    onClick={() => onSelectStock(st)}
                    onMouseEnter={() => setHoveredStock(st)}
                    onMouseLeave={() => setHoveredStock(null)}
                    className={`${colors.bg} ${colors.hover} ${colors.text} ${
                      idx === 0 ? 'col-span-2 sm:col-span-1' : ''
                    } min-h-[78px] rounded-[3px] px-2 py-3 flex flex-col items-center justify-center transition-all hover:brightness-110 cursor-pointer`}
                  >
                    <span className="text-xs sm:text-[13px] font-bold tracking-tight leading-tight">
                      {st.symbol}
                    </span>
                    <span className="text-[11px] font-medium tabular-nums mt-0.5 opacity-95">
                      {isPos ? '▲' : '▼'} {Math.abs(st.percentChange).toFixed(2)}%
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Remaining Stocks Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1">
              {restRows.map((st) => {
                const colors = getTileColors(st.percentChange);
                const isPos = st.percentChange >= 0;
                return (
                  <button
                    key={st.id}
                    onClick={() => onSelectStock(st)}
                    onMouseEnter={() => setHoveredStock(st)}
                    onMouseLeave={() => setHoveredStock(null)}
                    className={`${colors.bg} ${colors.hover} ${colors.text} min-h-[58px] rounded-[3px] px-1.5 py-2 flex flex-col items-center justify-center transition-all hover:brightness-110 cursor-pointer`}
                  >
                    <span className="text-[11px] font-bold tracking-tight truncate max-w-full">
                      {st.symbol}
                    </span>
                    <span className="text-[10px] font-medium tabular-nums mt-0.5 opacity-95">
                      {isPos ? '▲' : '▼'} {Math.abs(st.percentChange).toFixed(2)}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Live Hover Preview Strip + Legend */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-[#172133] flex flex-wrap items-center justify-between gap-3 text-[11px]">
        {/* Color Scale Legend */}
        <div className="flex items-center gap-2">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 gap-3 tabular-nums">
              <span>-2%</span>
              <span>-1%</span>
              <span>0%</span>
              <span>+1%</span>
              <span>+2%</span>
            </div>
            <div className="flex h-1.5 w-36 rounded-full overflow-hidden">
              <div className="flex-1 bg-[#cc2424]" />
              <div className="flex-1 bg-[#991b1b]" />
              <div className="flex-1 bg-[#1e293b]" />
              <div className="flex-1 bg-[#177e43]" />
              <div className="flex-1 bg-[#169b49]" />
            </div>
          </div>
        </div>

        {/* Hovered stock mini-readout or count */}
        <div className="text-slate-500 dark:text-slate-400 tabular-nums">
          {hoveredStock ? (
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {hoveredStock.symbol}: {hoveredStock.currency === 'INR' ? '₹' : '$'}
              {hoveredStock.price.toLocaleString(hoveredStock.currency === 'INR' ? 'en-IN' : 'en-US', {
                minimumFractionDigits: 2,
              })}{' '}
              • {hoveredStock.sector} • P/E {hoveredStock.peRatio}
            </span>
          ) : (
            <span>
              Showing {visibleStocks.length} of {pool.length} stocks
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
