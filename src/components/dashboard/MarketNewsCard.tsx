import React from 'react';
import type { MarketNewsItem } from '../../types/financial';
import { Tooltip } from '../Tooltip';

interface MarketNewsCardProps {
  news: MarketNewsItem[];
  onViewAll?: () => void;
  onSelectNews?: (item: MarketNewsItem) => void;
}

export const MarketNewsCard: React.FC<MarketNewsCardProps> = ({
  news,
  onViewAll,
  onSelectNews,
}) => {
  return (
    <div className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4 flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Market News</h2>
          <Tooltip content="Curated real-time headlines impacting Indian and global equity markets." />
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

      <div className="divide-y divide-slate-100 dark:divide-[#151e30] flex-1">
        {news.slice(0, 4).map((item) => (
          <button
            key={item.id}
            onClick={() => onSelectNews?.(item)}
            className="w-full text-left py-2.5 first:pt-1 last:pb-0 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-[#131c2e]/70 px-1.5 -mx-1.5 rounded-lg transition-colors cursor-pointer group"
          >
            <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 whitespace-nowrap w-16 shrink-0 pt-0.5 tabular-nums">
              {item.time}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                {item.title}
              </p>
              <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 block">
                {item.relativeTime}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
