import React from 'react';
import type { MarketInsightItem, MarketStock } from '../../types/financial';
import { Lightbulb, TrendingUp, AlertTriangle, Compass } from 'lucide-react';

interface InsightsViewProps {
  insights: MarketInsightItem[];
  stocks: MarketStock[];
  advancingPercent: number;
  onSelectStock: (stock: MarketStock) => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  insights,
  stocks,
  advancingPercent,
  onSelectStock,
}) => {
  const handleSymbolClick = (sym: string) => {
    const found = stocks.find((s) => s.symbol === sym);
    if (found) onSelectStock(found);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          Market Insights & Signals
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Quantitative breadth signals, sector rotation themes, and beginner-friendly valuation takeaways.
        </p>
      </div>

      {/* Market Mood Banner */}
      <div className="bg-gradient-to-r from-[#0e1c36] to-[#0d1422] border border-blue-500/30 rounded-xl p-5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 shrink-0">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-300">
              Market Mood Indicator
            </div>
            <h2 className="text-lg font-bold mt-0.5">
              {advancingPercent >= 60
                ? 'Constructive Bullish Breadth'
                : advancingPercent >= 45
                ? 'Balanced / Range-Bound Tape'
                : 'Defensive / Risk-Off Session'}
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              {advancingPercent}% of tracked equities are advancing today with banking and energy heavyweights anchoring index stability.
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-3xl font-extrabold font-mono tabular-nums text-emerald-400">
            {advancingPercent}%
          </div>
          <div className="text-[11px] text-slate-400">Advance Ratio</div>
        </div>
      </div>

      {/* Insight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((ins) => {
          const Icon =
            ins.sentiment === 'bullish'
              ? TrendingUp
              : ins.sentiment === 'bearish'
              ? AlertTriangle
              : Lightbulb;
          const badgeColor =
            ins.sentiment === 'bullish'
              ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30'
              : ins.sentiment === 'bearish'
              ? 'text-rose-500 bg-rose-500/10 border-rose-500/30'
              : 'text-amber-500 bg-amber-500/10 border-amber-500/30';

          return (
            <div
              key={ins.id}
              className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${badgeColor}`}>
                    <Icon className="h-3.5 w-3.5" />
                    {ins.category}
                  </span>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">{ins.metricLabel}</span>
                    <span className="text-xs font-bold font-mono text-slate-900 dark:text-white">
                      {ins.metricValue}
                    </span>
                  </div>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{ins.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {ins.summary}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-[#172133] flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400 mr-1">Focus Tickers:</span>
                {ins.symbols.map((sym) => (
                  <button
                    key={sym}
                    onClick={() => handleSymbolClick(sym)}
                    className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-[#131d30] text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
