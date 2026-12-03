import React, { useEffect, useMemo, useState } from 'react';
import type { MarketStock } from '../types/financial';
import { marketStockToFinancialAsset } from '../services/marketDashboardData';
import { fetchLiveStockSeries, fetchLiveStockUpdate } from '../services/marketApi';
import { useComparison } from '../context/ComparisonContext';
import { useWatchlist } from '../context/WatchlistContext';
import { PriceAreaChart } from './charts/PriceAreaChart';
import { X, Star, ArrowLeftRight, Check, TrendingUp, TrendingDown, Loader2 } from 'lucide-react';

interface StockDetailModalProps {
  stock: MarketStock | null;
  onClose: () => void;
  onRouteToCompare: (shouldOpenModal: boolean) => void;
  onStockLiveUpdate?: (updated: MarketStock) => void;
}

type Timeframe = '1D' | '1W' | '1M' | '1Y' | '3Y' | '5Y';

export const StockDetailModal: React.FC<StockDetailModalProps> = ({
  stock,
  onClose,
  onRouteToCompare,
  onStockLiveUpdate,
}) => {
  const [timeframe, setTimeframe] = useState<Timeframe>('1D');
  const [liveSeries, setLiveSeries] = useState<{
    key: string;
    data: number[];
    labels: string[];
    positive: boolean;
  } | null>(null);
  const [isLoadingSeries, setIsLoadingSeries] = useState(false);

  const { compareList, addToCompare, isComparing } = useComparison();
  const { toggleWatchlist, isWatchlisted } = useWatchlist();

  // Fetch live quote & historical series via Yahoo Finance when stock or timeframe changes
  useEffect(() => {
    if (!stock) return;
    let cancelled = false;
    const seriesKey = `${stock.id}-${timeframe}`;

    const timer = setTimeout(() => {
      if (cancelled) return;
      setIsLoadingSeries(true);

      if (timeframe === '1D' && onStockLiveUpdate) {
        fetchLiveStockUpdate(stock).then((updated) => {
          if (!cancelled && updated.price !== stock.price) {
            onStockLiveUpdate(updated);
          }
        });
      }

      fetchLiveStockSeries(stock, timeframe)
        .then((res) => {
          if (!cancelled && res && res.data.length >= 4) {
            setLiveSeries({ key: seriesKey, ...res });
          }
        })
        .finally(() => {
          if (!cancelled) setIsLoadingSeries(false);
        });
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [stock?.id, timeframe]); // eslint-disable-line react-hooks/exhaustive-deps

  const fallbackSeries = useMemo(() => {
    if (!stock) return { data: [], labels: [], positive: true };
    const base = stock.price;
    if (timeframe === '1D') {
      return {
        data: stock.sparkline,
        labels: stock.sparkline.map(
          (_, i) => `${9 + Math.floor(i / 4)}:${((i % 4) * 15).toString().padStart(2, '0')}`
        ),
        positive: stock.percentChange >= 0,
      };
    }

    const totalReturnPct =
      timeframe === '1W'
        ? stock.percentChange * 2.4
        : timeframe === '1M'
        ? stock.percentChange * 4.5 + 1.8
        : timeframe === '1Y'
        ? stock.returns.oneYear
        : timeframe === '3Y'
        ? stock.returns.threeYear
        : stock.returns.fiveYear;

    const points = 24;
    const safeDenom = 1 + totalReturnPct / 100;
    const startVal = safeDenom > 0.05 ? base / safeDenom : base * 0.5;
    const data: number[] = [];
    const labels: string[] = [];

    for (let i = 0; i < points; i++) {
      const progress = i / (points - 1);
      const wave = Math.sin(i * 0.8 + base) * (base * 0.015) * (1 - progress * 0.5);
      const val = startVal + (base - startVal) * progress + wave;
      data.push(Number(Math.max(1, val).toFixed(2)));
      labels.push(`${timeframe} Pt ${i + 1}`);
    }
    data[data.length - 1] = base;

    return { data, labels, positive: totalReturnPct >= 0 };
  }, [stock, timeframe]);

  if (!stock) return null;

  const activeKey = `${stock.id}-${timeframe}`;
  const chartSeries =
    liveSeries && liveSeries.key === activeKey ? liveSeries : fallbackSeries;

  const sym = stock.currency === 'INR' ? '₹' : '$';
  const locale = stock.currency === 'INR' ? 'en-IN' : 'en-US';
  const pos = stock.percentChange >= 0;
  const comparing = isComparing(stock.id);
  const watchlisted = isWatchlisted(stock.id);

  const handleAddToCompareAndRoute = () => {
    if (comparing) {
      onClose();
      onRouteToCompare(compareList.length >= 2);
      return;
    }
    const added = addToCompare(marketStockToFinancialAsset(stock));
    if (added) {
      const nextCount = compareList.length + 1;
      onClose();
      onRouteToCompare(nextCount >= 2);
    }
  };

  const maxRev = Math.max(...stock.quarterlyRevenue.map((q) => q.revenue), 1);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1e2b42] rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fade-in my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1a2438] flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#090e18]">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{stock.symbol}</h2>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-[#162033] text-slate-600 dark:text-slate-300">
                {stock.sector}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400">
                {stock.marketCapLabel}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{stock.name}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleWatchlist(stock.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                watchlisted
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                  : 'bg-white dark:bg-[#11192a] border-slate-200 dark:border-[#24324b] text-slate-600 dark:text-slate-300 hover:text-amber-500'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${watchlisted ? 'fill-amber-400' : ''}`} />
              <span>{watchlisted ? 'Watchlisted' : 'Watchlist'}</span>
            </button>

            <button
              onClick={handleAddToCompareAndRoute}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                comparing
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-blue-600/15 border border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white'
              }`}
            >
              {comparing ? <Check className="h-3.5 w-3.5" /> : <ArrowLeftRight className="h-3.5 w-3.5" />}
              <span>{comparing ? 'Open Compare' : 'Add to Compare'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-[#162033] transition cursor-pointer"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Price + Timeframe Strip */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
                {sym}
                {stock.price.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div
                className={`mt-1 inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums ${
                  pos ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {pos ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                <span>
                  {pos ? '+' : ''}
                  {stock.change.toFixed(2)} ({pos ? '+' : ''}
                  {stock.percentChange.toFixed(2)}%) Today
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isLoadingSeries && (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-500" />
              )}
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#090e18] border border-slate-200 dark:border-[#1a2438] rounded-lg">
                {(['1D', '1W', '1M', '1Y', '3Y', '5Y'] as Timeframe[]).map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setTimeframe(tf)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                      timeframe === tf
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Area Chart */}
          <div className="bg-slate-50 dark:bg-[#090e18] border border-slate-200 dark:border-[#192338] rounded-xl p-4">
            <PriceAreaChart
              data={chartSeries.data}
              labels={chartSeries.labels}
              positive={chartSeries.positive}
              currency={stock.currency}
              height={180}
            />
          </div>

          {/* Fundamentals + Returns Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Day Range', value: `${sym}${stock.dayLow.toFixed(2)} - ${sym}${stock.dayHigh.toFixed(2)}` },
              { label: '52W Range', value: `${sym}${stock.week52Low.toFixed(0)} - ${sym}${stock.week52High.toFixed(0)}` },
              { label: 'Volume', value: stock.volume },
              { label: 'P/E Ratio', value: `${stock.peRatio}x` },
              { label: 'P/B Ratio', value: `${stock.pbRatio}x` },
              { label: 'ROE', value: `${stock.roe}%` },
              { label: 'Dividend Yield', value: `${stock.dividendYield}%` },
              { label: 'Debt / Equity', value: `${stock.debtToEquity}` },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-slate-50 dark:bg-[#090e18] border border-slate-200 dark:border-[#192338] rounded-lg p-3"
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</div>
                <div className="mt-0.5 text-xs font-semibold font-mono tabular-nums text-slate-900 dark:text-white">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* Historical Returns + Quarterly Financials */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-50 dark:bg-[#090e18] border border-slate-200 dark:border-[#192338] rounded-xl p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Historical Performance
              </h4>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { label: '1 Year', val: stock.returns.oneYear },
                  { label: '3 Year', val: stock.returns.threeYear },
                  { label: '5 Year', val: stock.returns.fiveYear },
                ].map((r) => (
                  <div
                    key={r.label}
                    className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-lg p-2.5"
                  >
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{r.label}</div>
                    <div
                      className={`mt-1 text-sm font-bold font-mono tabular-nums ${
                        r.val >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {r.val >= 0 ? '+' : ''}
                      {r.val.toFixed(1)}%
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {stock.description}
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-[#090e18] border border-slate-200 dark:border-[#192338] rounded-xl p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Quarterly Revenue & Profit ({stock.currency === 'INR' ? '₹ Cr' : '$M'})
              </h4>
              <div className="space-y-2.5">
                {stock.quarterlyRevenue.map((q) => (
                  <div key={q.quarter} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">{q.quarter}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Rev {q.revenue.toLocaleString()} • PAT{' '}
                        <span className="text-emerald-500 font-semibold">{q.profit.toLocaleString()}</span>
                      </span>
                    </div>
                    <div className="h-2 bg-slate-200 dark:bg-[#141d2e] rounded-full overflow-hidden flex gap-0.5">
                      <div
                        className="bg-blue-500 h-full rounded-full"
                        style={{ width: `${(q.revenue / maxRev) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
