import React, { useMemo, useState } from 'react';
import type { AssetType, FinancialAsset, MarketRegion, RiskLevel } from '../../types/financial';
import { mockFinancialAssets } from '../../services/mockFinancialData';
import { fetchLiveAsset } from '../../services/marketApi';
import { AssetCard } from '../AssetCard';
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  ChevronDown,
  Loader2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface StocksExplorerViewProps {
  region: MarketRegion;
  onRegionChange: (r: 'india' | 'us') => void;
  onOpenCompare: () => void;
  compareCount: number;
}

export const StocksExplorerView: React.FC<StocksExplorerViewProps> = ({
  region,
  onRegionChange,
  onOpenCompare,
  compareCount,
}) => {
  const [selectedAssetType, setSelectedAssetType] = useState<AssetType | 'all'>('all');
  const [selectedRisk, setSelectedRisk] = useState<RiskLevel | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'oneYear' | 'threeYear' | 'fiveYear'>('threeYear');

  const [liveAssets, setLiveAssets] = useState<FinancialAsset[]>([]);
  const [isFetchingLive, setIsFetchingLive] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiSuccess, setApiSuccess] = useState<string | null>(null);

  const combinedAssets = useMemo(() => [...liveAssets, ...mockFinancialAssets], [liveAssets]);

  const filteredAssets = useMemo(() => {
    return combinedAssets
      .filter((asset) => {
        if (asset.region !== region) return false;
        if (selectedAssetType !== 'all' && asset.assetType !== selectedAssetType) return false;
        if (selectedRisk !== 'all' && asset.riskLevel !== selectedRisk) return false;
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          return (
            asset.name.toLowerCase().includes(q) ||
            asset.symbol.toLowerCase().includes(q) ||
            asset.description.toLowerCase().includes(q) ||
            asset.tags.some((t) => t.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return b.returns[sortBy] - a.returns[sortBy];
      });
  }, [combinedAssets, region, selectedAssetType, selectedRisk, searchQuery, sortBy]);

  const handleLoadLiveTicker = async () => {
    if (!searchQuery.trim()) return;
    setIsFetchingLive(true);
    setApiError(null);
    setApiSuccess(null);

    try {
      const rawTicker = searchQuery.trim();
      const targetRegion = region === 'us' ? 'us' : 'india';
      const exists = combinedAssets.some(
        (a) => a.symbol.toUpperCase() === rawTicker.toUpperCase() && a.region === targetRegion
      );
      if (exists) {
        setApiError(`Ticker "${rawTicker.toUpperCase()}" is already in your current list.`);
        setIsFetchingLive(false);
        return;
      }

      const newAsset = await fetchLiveAsset(rawTicker, targetRegion);
      setLiveAssets((prev) => [newAsset, ...prev]);
      setApiSuccess(`Imported live Yahoo Finance data for ${newAsset.name} (${newAsset.symbol}).`);
      setSearchQuery('');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch live ticker.';
      setApiError(message);
    } finally {
      setIsFetchingLive(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            Stocks, Mutual Funds & ETFs Explorer
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Filter assets, import live tickers from Yahoo Finance, and add up to 3 assets for side-by-side comparison.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex p-0.5 bg-slate-200/70 dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-lg text-xs font-semibold">
            <button
              onClick={() => {
                onRegionChange('india');
                setSelectedAssetType('all');
              }}
              className={`px-3 py-1.5 rounded-md cursor-pointer transition ${
                region === 'india'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              India Market
            </button>
            <button
              onClick={() => {
                onRegionChange('us');
                setSelectedAssetType('all');
              }}
              className={`px-3 py-1.5 rounded-md cursor-pointer transition ${
                region === 'us' ? 'bg-blue-600 text-white' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              US Market
            </button>
          </div>

          {compareCount >= 2 && (
            <button
              onClick={onOpenCompare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Open Comparison ({compareCount})</span>
            </button>
          )}
        </div>
      </div>

      {apiError && (
        <div className="bg-rose-500/10 border border-rose-500/30 text-rose-500 p-3 rounded-xl flex items-center justify-between text-xs">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {apiError}
          </span>
          <button onClick={() => setApiError(null)} className="font-semibold underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {apiSuccess && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 p-3 rounded-xl flex items-center justify-between text-xs">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {apiSuccess}
          </span>
          <button onClick={() => setApiSuccess(null)} className="font-semibold underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex-1 max-w-md space-y-2">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                region === 'india'
                  ? 'Search or enter NSE ticker (e.g. ZOMATO, TATAPOWER)...'
                  : 'Search or enter US ticker (e.g. AMD, NFLX, SPY)...'
              }
              className="w-full bg-slate-50 dark:bg-[#090e18] border border-slate-200 dark:border-[#1d293e] rounded-lg py-2 pl-9 pr-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          {searchQuery.trim().length > 0 && (
            <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-[#090e18] border border-slate-200 dark:border-[#1d293e] rounded-lg px-3 py-1.5 text-[11px]">
              <span className="text-slate-500 dark:text-slate-400 truncate">
                Fetch live quote for <strong className="text-slate-900 dark:text-white">{searchQuery.toUpperCase()}</strong>?
              </span>
              <button
                onClick={handleLoadLiveTicker}
                disabled={isFetchingLive}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {isFetchingLive ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                <span>{isFetchingLive ? 'Fetching...' : 'Fetch Live'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All Assets' },
              { id: 'stock', label: 'Stocks' },
              {
                id: region === 'india' ? 'mutual_fund' : 'etf',
                label: region === 'india' ? 'Mutual Funds' : 'ETFs',
              },
            ] as const
          ).map((tab) => {
            const active = selectedAssetType === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedAssetType(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-slate-50 dark:bg-[#090e18] border-slate-200 dark:border-[#1d293e] text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            );
          })}

          <div className="relative">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedRisk}
              onChange={(e) => setSelectedRisk(e.target.value as RiskLevel | 'all')}
              className="appearance-none bg-slate-50 dark:bg-[#090e18] border border-slate-200 dark:border-[#1d293e] rounded-lg py-1.5 pl-8 pr-7 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <option value="all">Risk: All</option>
              <option value="low">Low Risk</option>
              <option value="medium">Medium Risk</option>
              <option value="high">High Risk</option>
            </select>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="relative">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="appearance-none bg-slate-50 dark:bg-[#090e18] border border-slate-200 dark:border-[#1d293e] rounded-lg py-1.5 pl-8 pr-7 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <option value="threeYear">Sort: 3Y Return</option>
              <option value="oneYear">Sort: 1Y Return</option>
              <option value="fiveYear">Sort: 5Y Return</option>
              <option value="name">Sort: Name</option>
            </select>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredAssets.map((asset) => (
          <AssetCard key={asset.id} asset={asset} />
        ))}
      </div>
    </div>
  );
};
