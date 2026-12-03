import React from 'react';
import type { MarketIndex, MarketStock } from '../../types/financial';
import { SparklineChart } from '../charts/SparklineChart';
import { DonutChart } from '../charts/DonutChart';

interface MarketOverviewViewProps {
  indices: MarketIndex[];
  stocks: MarketStock[];
  advances: number;
  declines: number;
  region: 'india' | 'us';
  onSelectStock: (stock: MarketStock) => void;
}

export const MarketOverviewView: React.FC<MarketOverviewViewProps> = ({
  indices,
  stocks,
  advances,
  declines,
  region,
  onSelectStock,
}) => {
  const regionIndices = indices.filter((i) => i.region === region);
  const otherIndices = indices.filter((i) => i.region !== region);
  const total = advances + declines || 1;
  const advPct = Math.round((advances / total) * 100);

  const mostActive = [...stocks]
    .filter((s) => s.region === region)
    .sort((a, b) => Math.abs(b.percentChange) - Math.abs(a.percentChange))
    .slice(0, 8);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            Market Overview ({region === 'india' ? 'NSE / BSE India' : 'US Equities'})
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Benchmark indices, intraday ranges, breadth distribution, and most active leaders.
          </p>
        </div>
      </div>

      {/* Primary Indices Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {regionIndices.map((idx) => {
          const pos = idx.change >= 0;
          const rangeSpan = idx.high - idx.low || 1;
          const posRatio = Math.max(0, Math.min(100, ((idx.value - idx.low) / rangeSpan) * 100));

          return (
            <div
              key={idx.id}
              className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {idx.name}
                  </div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {idx.value.toLocaleString(region === 'india' ? 'en-IN' : 'en-US', {
                      minimumFractionDigits: 2,
                    })}
                  </div>
                  <div
                    className={`text-xs font-semibold tabular-nums mt-0.5 ${
                      pos ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {pos ? '▲' : '▼'} {Math.abs(idx.change).toFixed(2)} (
                    {Math.abs(idx.percentChange).toFixed(2)}%)
                  </div>
                </div>
                <div className="w-28">
                  <SparklineChart data={idx.sparkline} positive={pos} height={46} />
                </div>
              </div>

              {/* Intraday Range Bar */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#172133]">
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mb-1.5">
                  <span>Low: {idx.low.toLocaleString()}</span>
                  <span>Prev: {idx.prevClose.toLocaleString()}</span>
                  <span>High: {idx.high.toLocaleString()}</span>
                </div>
                <div className="h-1.5 bg-slate-200 dark:bg-[#162033] rounded-full relative">
                  <div
                    className={`h-full rounded-full ${pos ? 'bg-emerald-500' : 'bg-rose-500'}`}
                    style={{ width: `${posRatio}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Market Breadth + Global Indices + Active Movers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Overall Market Breadth
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Advance vs decline participation across active equities
            </p>
          </div>
          <div className="my-5 flex items-center justify-center">
            <DonutChart advancingPercent={advPct} size={150} strokeWidth={15} />
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2.5">
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                Advancing
              </div>
              <div className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {advances.toLocaleString()}
              </div>
            </div>
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-2.5">
              <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                Declining
              </div>
              <div className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {declines.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            {region === 'india' ? 'Global Benchmarks (US)' : 'Indian Benchmarks (NSE/BSE)'}
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-[#151e30]">
            {otherIndices.map((idx) => {
              const pos = idx.change >= 0;
              return (
                <div key={idx.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{idx.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {idx.value.toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className={pos ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                      {pos ? '+' : ''}
                      {idx.percentChange.toFixed(2)}%
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {pos ? '+' : ''}
                      {idx.change.toFixed(2)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Most Active Movers
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-[#151e30]">
            {mostActive.map((st) => {
              const pos = st.percentChange >= 0;
              const sym = st.currency === 'INR' ? '₹' : '$';
              return (
                <button
                  key={st.id}
                  onClick={() => onSelectStock(st)}
                  className="w-full py-2.5 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-[#131c2e] px-1.5 -mx-1.5 rounded-lg transition cursor-pointer"
                >
                  <div className="text-left">
                    <div className="font-semibold text-slate-900 dark:text-white">{st.symbol}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{st.sector}</div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-slate-800 dark:text-slate-200">
                      {sym}
                      {st.price.toFixed(2)}
                    </div>
                    <div className={pos ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                      {pos ? '+' : ''}
                      {st.percentChange.toFixed(2)}%
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
