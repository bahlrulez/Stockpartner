import React from 'react';
import type { MarketIndex } from '../../types/financial';
import { Tooltip } from '../Tooltip';

interface IndicesCardProps {
  indices: MarketIndex[];
  onViewAll?: () => void;
  onSelectIndex?: (idx: MarketIndex) => void;
}

export const IndicesCard: React.FC<IndicesCardProps> = ({
  indices,
  onViewAll,
  onSelectIndex,
}) => {
  return (
    <div className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4 flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Indices</h2>
          <Tooltip content="Benchmark and sectoral market indices tracking overall equity performance." />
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

      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-[#182235] text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <th className="pb-2 font-medium">Index</th>
              <th className="pb-2 font-medium text-right">Value</th>
              <th className="pb-2 font-medium text-right">Change</th>
              <th className="pb-2 font-medium text-right">% Change</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#151e30]">
            {indices.slice(0, 6).map((idx) => {
              const pos = idx.change >= 0;
              return (
                <tr
                  key={idx.id}
                  onClick={() => onSelectIndex?.(idx)}
                  className="hover:bg-slate-50 dark:hover:bg-[#131c2e] transition-colors cursor-pointer"
                >
                  <td className="py-2.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap pr-2">
                    {idx.name}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {idx.value.toLocaleString(idx.region === 'india' ? 'en-IN' : 'en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td
                    className={`py-2.5 text-right font-mono tabular-nums ${
                      pos
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {pos ? '+' : ''}
                    {idx.change.toFixed(2)}
                  </td>
                  <td
                    className={`py-2.5 text-right font-mono font-semibold tabular-nums ${
                      pos
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {pos ? '+' : ''}
                    {idx.percentChange.toFixed(2)}%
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
