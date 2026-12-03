import React, { useState } from 'react';
import type { MarketStock } from '../../types/financial';
import { PriceAreaChart } from '../charts/PriceAreaChart';

interface FinancialsViewProps {
  stocks: MarketStock[];
  onSelectStock: (stock: MarketStock) => void;
}

export const FinancialsView: React.FC<FinancialsViewProps> = ({ stocks, onSelectStock }) => {
  const [selectedId, setSelectedId] = useState(stocks[0]?.id || '');
  const activeStock = stocks.find((s) => s.id === selectedId) || stocks[0];

  if (!activeStock) return null;

  const sym = activeStock.currency === 'INR' ? '₹' : '$';
  const maxRev = Math.max(...activeStock.quarterlyRevenue.map((q) => q.revenue), 1);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Financials & Valuation</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Analyze quarterly revenue, net profit margins, return ratios, and valuation multiples.
          </p>
        </div>

        <select
          value={activeStock.id}
          onChange={(e) => setSelectedId(e.target.value)}
          className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:border-blue-500 cursor-pointer"
        >
          {stocks.map((s) => (
            <option key={s.id} value={s.id}>
              {s.symbol} — {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {[
          { label: 'Market Cap', value: activeStock.marketCapLabel },
          { label: 'P/E Ratio', value: `${activeStock.peRatio}x` },
          { label: 'P/B Ratio', value: `${activeStock.pbRatio}x` },
          { label: 'ROE', value: `${activeStock.roe}%` },
          { label: 'Dividend Yield', value: `${activeStock.dividendYield}%` },
          { label: 'Debt / Equity', value: `${activeStock.debtToEquity}` },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-3.5"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {item.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Price Trend */}
        <div className="lg:col-span-6 bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {activeStock.symbol} Price Trajectory
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{activeStock.name}</p>
            </div>
            <button
              onClick={() => onSelectStock(activeStock)}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Open Full Profile
            </button>
          </div>
          <PriceAreaChart
            data={activeStock.sparkline}
            positive={activeStock.percentChange >= 0}
            currency={activeStock.currency}
            height={190}
          />
        </div>

        {/* Quarterly Revenue & Profit Bars */}
        <div className="lg:col-span-6 bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Quarterly Revenue vs Net Profit ({activeStock.currency === 'INR' ? '₹ Cr' : '$M'})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            4-quarter operational progression
          </p>

          <div className="space-y-4">
            {activeStock.quarterlyRevenue.map((q) => {
              const margin = ((q.profit / (q.revenue || 1)) * 100).toFixed(1);
              return (
                <div key={q.quarter} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {q.quarter}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      Rev: <strong className="text-slate-900 dark:text-white">{sym}{q.revenue.toLocaleString()}</strong> • PAT:{' '}
                      <strong className="text-emerald-500">{sym}{q.profit.toLocaleString()}</strong> ({margin}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 dark:bg-[#141d2e] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full"
                      style={{ width: `${(q.revenue / maxRev) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Valuation Table across top stocks */}
      <div className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-[#182235]">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Valuation Screener
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#182235] bg-slate-50 dark:bg-[#0a101c] text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4">Stock</th>
                <th className="py-2.5 px-3">Market Cap</th>
                <th className="py-2.5 px-3 text-right">P/E</th>
                <th className="py-2.5 px-3 text-right">P/B</th>
                <th className="py-2.5 px-3 text-right">ROE</th>
                <th className="py-2.5 px-3 text-right">Div Yield</th>
                <th className="py-2.5 px-4 text-right">3Y CAGR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#151e30]">
              {stocks.slice(0, 12).map((st) => (
                <tr
                  key={st.id}
                  onClick={() => setSelectedId(st.id)}
                  className={`hover:bg-slate-50 dark:hover:bg-[#131c2e] cursor-pointer transition ${
                    st.id === activeStock.id ? 'bg-blue-500/5 dark:bg-blue-500/10' : ''
                  }`}
                >
                  <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">
                    {st.symbol}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 font-mono">
                    {st.marketCapLabel}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{st.peRatio}x</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{st.pbRatio}x</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-500">
                    {st.roe}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {st.dividendYield}%
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-500 font-semibold">
                    +{st.returns.threeYear.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
