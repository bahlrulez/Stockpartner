import React from 'react';
import type { MarketIndex } from '../../types/financial';
import { SparklineChart } from '../charts/SparklineChart';

interface KpiStripProps {
  indices: MarketIndex[];
  advances: number;
  declines: number;
  region: 'india' | 'us';
  onSelectIndex?: (index: MarketIndex) => void;
}

export const KpiStrip: React.FC<KpiStripProps> = ({
  indices,
  advances,
  declines,
  region,
  onSelectIndex,
}) => {
  const topIndices = indices.filter((i) => i.region === region).slice(0, 4);
  const totalBreadth = advances + declines || 1;
  const advPct = Math.round((advances / totalBreadth) * 100);
  const decPct = 100 - advPct;

  const advSpark = [1420, 1480, 1510, 1495, 1560, 1610, 1590, 1640, 1665, advances];
  const decSpark = [1080, 1045, 1020, 1050, 995, 960, 980, 930, 910, declines];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
      {topIndices.map((idx) => {
        const isPos = idx.change >= 0;
        return (
          <button
            key={idx.id}
            onClick={() => onSelectIndex?.(idx)}
            className="text-left bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] hover:border-slate-300 dark:hover:border-[#2c3b57] rounded-xl p-3.5 transition-all cursor-pointer group"
          >
            <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {idx.name}
            </div>
            <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
              {idx.value.toLocaleString(region === 'india' ? 'en-IN' : 'en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <div
              className={`mt-0.5 text-[11px] font-semibold tabular-nums flex items-center gap-1 ${
                isPos ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              <span>{isPos ? '▲' : '▼'}</span>
              <span>
                {Math.abs(idx.change).toFixed(2)} ({Math.abs(idx.percentChange).toFixed(2)}%)
              </span>
            </div>
            <div className="mt-2">
              <SparklineChart data={idx.sparkline} positive={isPos} height={34} />
            </div>
          </button>
        );
      })}

      {/* ADVANCES Card */}
      <div className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-3.5">
        <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
          ADVANCES
        </div>
        <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
          {advances.toLocaleString('en-US')}
        </div>
        <div className="mt-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
          {advPct}%
        </div>
        <div className="mt-2">
          <SparklineChart data={advSpark} positive={true} height={34} />
        </div>
      </div>

      {/* DECLINES Card */}
      <div className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-3.5">
        <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
          DECLINES
        </div>
        <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
          {declines.toLocaleString('en-US')}
        </div>
        <div className="mt-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
          {decPct}%
        </div>
        <div className="mt-2">
          <SparklineChart data={decSpark} positive={false} height={34} />
        </div>
      </div>
    </div>
  );
};
