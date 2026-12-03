import React from 'react';
import type { MarketStock } from '../../types/financial';
import { Tooltip } from '../Tooltip';

interface MoversTableProps {
  title: string;
  tooltip: string;
  stocks: MarketStock[];
  variant: 'gainers' | 'losers';
  onViewAll?: () => void;
  onSelectStock: (stock: MarketStock) => void;
  maxRows?: number;
}

export const MoversTable: React.FC<MoversTableProps> = ({
  title,
  tooltip,
  stocks,
  variant,
  onViewAll,
  onSelectStock,
  maxRows = 5,
}) => {
  const isGain = variant === 'gainers';
  const rows = stocks.slice(0, maxRows);

  return (
    <div className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h2>
          <Tooltip content={tooltip} />
        </div>
        {onViewAll && (
          <button
            onClick={onViewAll}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 transition cursor-pointer"
          >
            View all
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-[#182235] text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <th className="pb-2 font-medium">Stock</th>
              <th className="pb-2 font-medium text-right">Price</th>
              <th className="pb-2 font-medium text-right">Change</th>
              <th className="pb-2 font-medium text-right">% Change</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#151e30] text-xs">
            {rows.map((st) => {
              const sym = st.currency === 'INR' ? '₹' : '$';
              const pos = st.percentChange >= 0;
              const symbolColor = isGain
                ? 'text-slate-800 dark:text-slate-200'
                : 'text-rose-600 dark:text-rose-400';

              return (
                <tr
                  key={st.id}
                  onClick={() => onSelectStock(st)}
                  className="hover:bg-slate-50 dark:hover:bg-[#131c2e] transition-colors cursor-pointer"
                >
                  <td className={`py-3 font-semibold ${symbolColor}`}>{st.symbol}</td>
                  <td className="py-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {sym}
                    {st.price.toLocaleString(st.currency === 'INR' ? 'en-IN' : 'en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td
                    className={`py-3 text-right font-mono tabular-nums ${
                      pos
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {pos ? '+' : ''}
                    {st.change.toFixed(2)}
                  </td>
                  <td
                    className={`py-3 text-right font-mono font-semibold tabular-nums ${
                      pos
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {pos ? '+' : ''}
                    {st.percentChange.toFixed(2)}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
