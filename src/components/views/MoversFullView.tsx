import React, { useMemo, useState } from 'react';
import type { MarketStock } from '../../types/financial';
import { SparklineChart } from '../charts/SparklineChart';
import { useWatchlist } from '../../context/WatchlistContext';
import { useComparison } from '../../context/ComparisonContext';
import { marketStockToFinancialAsset } from '../../services/marketDashboardData';
import { Star, ArrowLeftRight, Check, Search } from 'lucide-react';

interface MoversFullViewProps {
  mode: 'gainers' | 'losers';
  stocks: MarketStock[];
  onSelectStock: (stock: MarketStock) => void;
}

export const MoversFullView: React.FC<MoversFullViewProps> = ({
  mode,
  stocks,
  onSelectStock,
}) => {
  const [filterText, setFilterText] = useState('');
  const [sectorFilter, setSectorFilter] = useState('All');
  const { toggleWatchlist, isWatchlisted } = useWatchlist();
  const { addToCompare, removeFromCompare, isComparing } = useComparison();

  const sectors = useMemo(() => {
    const set = new Set(stocks.map((s) => s.sector));
    return ['All', ...Array.from(set)];
  }, [stocks]);

  const sortedStocks = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return [...stocks]
      .filter((s) => (mode === 'gainers' ? s.percentChange >= 0 : s.percentChange < 0))
      .filter((s) => sectorFilter === 'All' || s.sector === sectorFilter)
      .filter(
        (s) =>
          !q ||
          s.symbol.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.sector.toLowerCase().includes(q)
      )
      .sort((a, b) =>
        mode === 'gainers' ? b.percentChange - a.percentChange : a.percentChange - b.percentChange
      );
  }, [stocks, mode, filterText, sectorFilter]);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            {mode === 'gainers' ? 'Top Gainers' : 'Top Losers'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {sortedStocks.length} equities ranked by intraday percentage{' '}
            {mode === 'gainers' ? 'advances' : 'declines'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter ticker..."
              className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-lg px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            {sectors.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#182235] bg-slate-50 dark:bg-[#0a101c] text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Stock</th>
                <th className="py-3 px-3">Sector</th>
                <th className="py-3 px-3 text-right">Price</th>
                <th className="py-3 px-3 text-right">Change</th>
                <th className="py-3 px-3 text-right">% Change</th>
                <th className="py-3 px-3 text-center">Intraday</th>
                <th className="py-3 px-3 text-right">P/E</th>
                <th className="py-3 px-3 text-right">1Y Return</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#151e30]">
              {sortedStocks.map((st) => {
                const pos = st.percentChange >= 0;
                const sym = st.currency === 'INR' ? '₹' : '$';
                const starred = isWatchlisted(st.id);
                const comparing = isComparing(st.id);

                return (
                  <tr
                    key={st.id}
                    onClick={() => onSelectStock(st)}
                    className="hover:bg-slate-50 dark:hover:bg-[#131c2e] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">{st.symbol}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                        {st.name}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {st.sector}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                      {sym}
                      {st.price.toLocaleString(st.currency === 'INR' ? 'en-IN' : 'en-US', {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums ${
                        pos ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                    >
                      {pos ? '+' : ''}
                      {st.change.toFixed(2)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono font-bold tabular-nums ${
                        pos ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                    >
                      {pos ? '+' : ''}
                      {st.percentChange.toFixed(2)}%
                    </td>
                    <td className="py-2 px-3 w-28">
                      <SparklineChart data={st.sparkline} positive={pos} height={28} />
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {st.peRatio}x
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums ${
                        st.returns.oneYear >= 0 ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                    >
                      {st.returns.oneYear >= 0 ? '+' : ''}
                      {st.returns.oneYear.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => toggleWatchlist(st.id)}
                          title="Toggle Watchlist"
                          className={`p-1.5 rounded-md border transition cursor-pointer ${
                            starred
                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-400'
                              : 'border-slate-200 dark:border-[#24324b] text-slate-400 hover:text-amber-400'
                          }`}
                        >
                          <Star className={`h-3.5 w-3.5 ${starred ? 'fill-amber-400' : ''}`} />
                        </button>
                        <button
                          onClick={() =>
                            comparing
                              ? removeFromCompare(st.id)
                              : addToCompare(marketStockToFinancialAsset(st))
                          }
                          title="Compare"
                          className={`p-1.5 rounded-md border transition cursor-pointer ${
                            comparing
                              ? 'border-blue-500 bg-blue-600 text-white'
                              : 'border-slate-200 dark:border-[#24324b] text-slate-400 hover:text-blue-400'
                          }`}
                        >
                          {comparing ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowLeftRight className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {sortedStocks.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500">
                    No equities match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
