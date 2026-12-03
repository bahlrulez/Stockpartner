import React from 'react';
import type { MarketStock } from '../../types/financial';
import { useWatchlist } from '../../context/WatchlistContext';
import { useComparison } from '../../context/ComparisonContext';
import { marketStockToFinancialAsset } from '../../services/marketDashboardData';
import { SparklineChart } from '../charts/SparklineChart';
import { Star, ArrowLeftRight, Check, Trash2 } from 'lucide-react';

interface WatchlistViewProps {
  stocks: MarketStock[];
  onSelectStock: (stock: MarketStock) => void;
  onExploreMore: () => void;
}

export const WatchlistView: React.FC<WatchlistViewProps> = ({
  stocks,
  onSelectStock,
  onExploreMore,
}) => {
  const { watchlistIds, toggleWatchlist, clearWatchlist } = useWatchlist();
  const { addToCompare, removeFromCompare, isComparing } = useComparison();

  const watchedStocks = stocks.filter((s) => watchlistIds.includes(s.id));

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            Your Watchlist ({watchedStocks.length})
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track favorite equities in real time and launch side-by-side comparisons in one click.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {watchedStocks.length > 0 && (
            <button
              onClick={clearWatchlist}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#1b2538] text-xs font-medium text-slate-500 hover:text-rose-500 cursor-pointer transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All</span>
            </button>
          )}
          <button
            onClick={onExploreMore}
            className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition"
          >
            Explore Stocks
          </button>
        </div>
      </div>

      {watchedStocks.length === 0 ? (
        <div className="bg-white dark:bg-[#0d1422] border border-dashed border-slate-300 dark:border-[#24324b] rounded-xl p-12 text-center">
          <Star className="h-10 w-10 text-slate-400 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Watchlist is empty</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Click any stock in the Heatmap, Top Gainers, or Explorer and star it to track it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {watchedStocks.map((st) => {
            const pos = st.percentChange >= 0;
            const sym = st.currency === 'INR' ? '₹' : '$';
            const comparing = isComparing(st.id);

            return (
              <div
                key={st.id}
                onClick={() => onSelectStock(st)}
                className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] hover:border-blue-500/40 rounded-xl p-4 cursor-pointer transition flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{st.symbol}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                      {st.name}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {sym}
                      {st.price.toLocaleString(st.currency === 'INR' ? 'en-IN' : 'en-US', {
                        minimumFractionDigits: 2,
                      })}
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        pos ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                    >
                      {pos ? '+' : ''}
                      {st.percentChange.toFixed(2)}%
                    </div>
                  </div>
                </div>

                <SparklineChart data={st.sparkline} positive={pos} height={42} />

                <div
                  className="pt-2.5 border-t border-slate-100 dark:border-[#172133] flex items-center justify-between text-[11px]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-slate-500 dark:text-slate-400">
                    3Y Return:{' '}
                    <strong className="text-emerald-500 font-mono">
                      +{st.returns.threeYear.toFixed(1)}%
                    </strong>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        comparing
                          ? removeFromCompare(st.id)
                          : addToCompare(marketStockToFinancialAsset(st))
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                        comparing
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-[#141e31] text-slate-700 dark:text-slate-300 hover:bg-blue-600/20'
                      }`}
                    >
                      {comparing ? <Check className="h-3 w-3" /> : <ArrowLeftRight className="h-3 w-3" />}
                      <span>{comparing ? 'Comparing' : 'Compare'}</span>
                    </button>

                    <button
                      onClick={() => toggleWatchlist(st.id)}
                      title="Remove from Watchlist"
                      className="p-1.5 rounded-md bg-amber-500/10 text-amber-400 hover:bg-rose-500/15 hover:text-rose-500 transition cursor-pointer"
                    >
                      <Star className="h-3.5 w-3.5 fill-amber-400" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
