import React, { useMemo, useState } from 'react';
import type { MarketNewsItem, MarketStock } from '../../types/financial';
import { Newspaper, Clock, ExternalLink } from 'lucide-react';

interface NewsViewProps {
  news: MarketNewsItem[];
  stocks: MarketStock[];
  region: 'india' | 'us';
  onSelectStock: (stock: MarketStock) => void;
}

export const NewsView: React.FC<NewsViewProps> = ({
  news,
  stocks,
  region,
  onSelectStock,
}) => {
  const [category, setCategory] = useState<string>('All');

  const categories = useMemo(() => {
    const present = new Set(news.map((n) => n.category));
    return ['All', ...Array.from(present)];
  }, [news]);

  const activeCategory = categories.includes(category) ? category : 'All';

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return news;
    return news.filter((n) => n.category === activeCategory);
  }, [news, activeCategory]);

  const handleSymbolClick = (sym: string) => {
    const found = stocks.find((s) => s.symbol === sym);
    if (found) onSelectStock(found);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            {region === 'india' ? 'India Market News & Briefs' : 'US Market News & Briefs'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {region === 'india'
              ? 'Headlines, FII/DII flows, and NSE/BSE sector catalysts.'
              : 'Wall Street headlines, Fed macro signals, and S&P 500 / Nasdaq catalysts.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                activeCategory === cat
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white dark:bg-[#0d1422] border-slate-200 dark:border-[#1b2538] text-slate-600 dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => {
          const sentimentStyle =
            item.sentiment === 'bullish'
              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
              : item.sentiment === 'bearish'
              ? 'bg-rose-500/10 text-rose-500 border-rose-500/30'
              : 'bg-slate-500/10 text-slate-400 border-slate-500/30';

          return (
            <article
              key={item.id}
              className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <Newspaper className="h-3.5 w-3.5 text-blue-500" />
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {item.source}
                    </span>
                    <span>•</span>
                    <span>{item.category}</span>
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded border ${sentimentStyle}`}
                  >
                    {item.sentiment}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-blue-500 transition inline-flex items-start gap-1.5"
                    >
                      <span>{item.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-70" />
                    </a>
                  ) : (
                    item.title
                  )}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  {item.summary}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-[#172133] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
                  <Clock className="h-3 w-3" />
                  <span>{item.time}</span>
                  <span>({item.relativeTime})</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {item.relatedSymbols.map((sym) => (
                    <button
                      key={sym}
                      onClick={() => handleSymbolClick(sym)}
                      className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-[#131d30] text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white transition cursor-pointer"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
