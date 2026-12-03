import React from 'react';
import type { SectorBreadthItem } from '../../types/financial';
import { DonutChart } from '../charts/DonutChart';
import { Tooltip } from '../Tooltip';

interface SectorBreadthCardProps {
  sectors: SectorBreadthItem[];
  advancingPercent: number;
  onViewAll?: () => void;
  onSelectSector?: (sectorName: string) => void;
}

export const SectorBreadthCard: React.FC<SectorBreadthCardProps> = ({
  sectors,
  advancingPercent,
  onViewAll,
  onSelectSector,
}) => {
  const topSectors = sectors.slice(0, 6);

  return (
    <div className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4 flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Sector Breadth</h2>
          <Tooltip content="Shows how many stocks inside each sector index are advancing vs declining today." />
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

      <div className="flex flex-col sm:flex-row items-center gap-4 flex-1">
        {/* Donut Gauge */}
        <div className="shrink-0 flex items-center justify-center py-2">
          <DonutChart advancingPercent={advancingPercent} size={128} strokeWidth={13} />
        </div>

        {/* Sector Breakdown Table */}
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#182235] text-[10px] font-medium text-slate-500 dark:text-slate-400">
                <th className="pb-1.5 font-medium">Sector</th>
                <th className="pb-1.5 font-medium text-center">Advancing</th>
                <th className="pb-1.5 font-medium text-center">Declining</th>
                <th className="pb-1.5 font-medium text-center">Neutral</th>
                <th className="pb-1.5 font-medium text-right">%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#151e30]">
              {topSectors.map((sec) => {
                const total = sec.advancing + sec.declining + sec.neutral || 1;
                const advPct = Math.round((sec.advancing / total) * 100);
                const advBar = (sec.advancing / total) * 100;
                const decBar = (sec.declining / total) * 100;

                return (
                  <tr
                    key={sec.id}
                    onClick={() => onSelectSector?.(sec.name)}
                    className="hover:bg-slate-50 dark:hover:bg-[#131c2e] transition-colors cursor-pointer"
                  >
                    <td className="py-2 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap pr-2">
                      {sec.name}
                    </td>
                    <td className="py-2 text-center font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                      {sec.advancing}
                    </td>
                    <td className="py-2 text-center font-mono tabular-nums text-rose-600 dark:text-rose-400 font-semibold">
                      {sec.declining}
                    </td>
                    <td className="py-2 text-center font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {sec.neutral}
                    </td>
                    <td className="py-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <div className="w-10 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden flex">
                          <div
                            className="bg-emerald-500 h-full"
                            style={{ width: `${advBar}%` }}
                          />
                          <div
                            className="bg-rose-500 h-full"
                            style={{ width: `${decBar}%` }}
                          />
                        </div>
                        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300 w-7 text-right">
                          {advPct}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
