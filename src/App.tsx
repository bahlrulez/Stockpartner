import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ComparisonProvider, useComparison } from './context/ComparisonContext';
import { WatchlistProvider, useWatchlist } from './context/WatchlistContext';
import {
  INITIAL_INDICES,
  INITIAL_STOCKS,
  SECTOR_BREADTH_DATA,
  US_SECTOR_BREADTH_DATA,
  MARKET_NEWS_DATA,
  US_MARKET_NEWS_DATA,
  MARKET_INSIGHTS_DATA,
  US_MARKET_INSIGHTS_DATA,
} from './services/marketDashboardData';
import {
  INDEX_YAHOO_SYMBOLS,
  mapTickerSymbol,
  fetchLiveBatchQuotes,
  fetchLiveMarketNews,
  applyQuoteToIndex,
  applyQuoteToStock,
} from './services/marketApi';
import type { MarketIndex, MarketNewsItem, MarketStock, NavSection } from './types/financial';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { KpiStrip } from './components/dashboard/KpiStrip';
import { MarketHeatmap } from './components/dashboard/MarketHeatmap';
import { MoversTable } from './components/dashboard/MoversTable';
import { SectorBreadthCard } from './components/dashboard/SectorBreadthCard';
import { IndicesCard } from './components/dashboard/IndicesCard';
import { MarketNewsCard } from './components/dashboard/MarketNewsCard';
import { StockDetailModal } from './components/StockDetailModal';
import { ComparisonDrawer } from './components/ComparisonDrawer';
import { ComparisonView } from './components/ComparisonView';
import { MarketOverviewView } from './components/views/MarketOverviewView';
import { MoversFullView } from './components/views/MoversFullView';
import { SectorAnalysisView } from './components/views/SectorAnalysisView';
import { StocksExplorerView } from './components/views/StocksExplorerView';
import { FinancialsView } from './components/views/FinancialsView';
import { NewsView } from './components/views/NewsView';
import { InsightsView } from './components/views/InsightsView';
import { WatchlistView } from './components/views/WatchlistView';
import './App.css';

// Compute region-aware Market Status:
// - India ('india'): Asia/Kolkata (9:15 AM - 3:30 PM IST, Mon-Fri)
// - US ('us'): America/New_York (9:30 AM - 4:00 PM ET, Mon-Fri)
const getRegionMarketStatus = (
  date: Date,
  region: 'india' | 'us'
): { isMarketOpen: boolean; label: string } => {
  const isIndia = region === 'india';
  const timeZone = isIndia ? 'Asia/Kolkata' : 'America/New_York';
  const tzSuffix = isIndia ? 'IST' : 'ET';

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
  const weekday = get('weekday');
  const hour24 = Number(get('hour'));
  const minute = Number(get('minute'));

  const isWeekday = weekday !== 'Sat' && weekday !== 'Sun';
  const totalMinutes = hour24 * 60 + minute;

  const openMinutes = isIndia ? 9 * 60 + 15 : 9 * 60 + 30;
  const closeMinutes = isIndia ? 15 * 60 + 30 : 16 * 60;
  const isMarketOpen = isWeekday && totalMinutes >= openMinutes && totalMinutes <= closeMinutes;

  const formattedTime = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);

  return {
    isMarketOpen,
    label: `${formattedTime} ${tzSuffix}`,
  };
};

const TerminalApp: React.FC = () => {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [region, setRegion] = useState<'india' | 'us'>('india');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Theme state (default dark to match institutional terminal design)
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('stockpartner_theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('stockpartner_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  // Live Market Data State
  const [indices, setIndices] = useState<MarketIndex[]>(INITIAL_INDICES);
  const [stocks, setStocks] = useState<MarketStock[]>(INITIAL_STOCKS);
  const [newsByRegion, setNewsByRegion] = useState<{
    india: MarketNewsItem[];
    us: MarketNewsItem[];
  }>({
    india: MARKET_NEWS_DATA,
    us: US_MARKET_NEWS_DATA,
  });
  const [isLive, setIsLive] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dataStatus, setDataStatus] = useState<'syncing' | 'live' | 'delayed'>('syncing');
  const [feedSource, setFeedSource] = useState<'realtime' | 'delayed'>('realtime');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // Modals / Drawers
  const [selectedStock, setSelectedStock] = useState<MarketStock | null>(null);
  const [selectedSectorForView, setSelectedSectorForView] = useState<string | null>(null);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  // Live Region-Aware Clock & Market Status (IST for India, ET for US)
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  const marketStatus = useMemo(() => getRegionMarketStatus(now, region), [now, region]);

  // Batch sync live market quotes & news via Vercel `/api/market`
  const syncLiveYahooMarket = useCallback(async (targetRegion: 'india' | 'us') => {
    setIsRefreshing(true);
    try {
      const regionIndexIds = INITIAL_INDICES.filter((i) => i.region === targetRegion).map(
        (i) => i.id
      );
      const indexYahooSyms = regionIndexIds
        .map((id) => INDEX_YAHOO_SYMBOLS[id])
        .filter(Boolean);

      const regionStockTargets = INITIAL_STOCKS.filter((s) => s.region === targetRegion);
      const stockYahooSyms = regionStockTargets.map((s) =>
        mapTickerSymbol(s.symbol, s.region)
      );

      const allSymbols = [...indexYahooSyms, ...stockYahooSyms];
      const [batchResult, liveNews] = await Promise.all([
        fetchLiveBatchQuotes(allSymbols),
        fetchLiveMarketNews(targetRegion).catch(() => null),
      ]);

      if (liveNews && liveNews.length > 0) {
        setNewsByRegion((prev) => ({
          ...prev,
          [targetRegion]: liveNews,
        }));
      }

      if (Object.keys(batchResult.quotes).length === 0) {
        setDataStatus('delayed');
        return;
      }

      setIndices((prev) =>
        prev.map((idx) => {
          const ySym = INDEX_YAHOO_SYMBOLS[idx.id];
          const quote = ySym ? batchResult.quotes[ySym] : undefined;
          return quote ? applyQuoteToIndex(idx, quote) : idx;
        })
      );

      setStocks((prev) =>
        prev.map((st) => {
          const ySym = mapTickerSymbol(st.symbol, st.region);
          const quote = batchResult.quotes[ySym];
          return quote ? applyQuoteToStock(st, quote) : st;
        })
      );

      setDataStatus('live');
      setFeedSource(batchResult.feedSource);
      setLastSyncedAt(batchResult.fetchedAt);
    } catch {
      // Never overwrite existing live quotes with static mock data on failure
      setDataStatus('delayed');
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  // Sync live market quotes on initial mount and whenever region switches (if Live is active)
  useEffect(() => {
    if (!isLive) return;
    const timer = setTimeout(() => {
      void syncLiveYahooMarket(region);
    }, 0);
    return () => clearTimeout(timer);
  }, [region, isLive, syncLiveYahooMarket]);

  // Periodic refresh: 15s (15000ms) when market is open, 60s when closed
  useEffect(() => {
    if (!isLive) return;
    const pollMs = marketStatus.isMarketOpen ? 15000 : 60000;
    const interval = setInterval(() => {
      void syncLiveYahooMarket(region);
    }, pollMs);
    return () => clearInterval(interval);
  }, [isLive, region, marketStatus.isMarketOpen, syncLiveYahooMarket]);

  const handleManualRefresh = () => {
    void syncLiveYahooMarket(region);
  };

  // Filtered data for active region
  const regionStocks = useMemo(
    () => stocks.filter((s) => s.region === region),
    [stocks, region]
  );

  const regionIndices = useMemo(
    () => indices.filter((i) => i.region === region),
    [indices, region]
  );

  const regionSectors = useMemo(
    () => (region === 'india' ? SECTOR_BREADTH_DATA : US_SECTOR_BREADTH_DATA),
    [region]
  );

  const regionNews = newsByRegion[region];
  const regionInsights = useMemo(
    () => (region === 'india' ? MARKET_INSIGHTS_DATA : US_MARKET_INSIGHTS_DATA),
    [region]
  );

  const topGainers = useMemo(
    () =>
      [...regionStocks]
        .filter((s) => s.percentChange >= 0)
        .sort((a, b) => b.percentChange - a.percentChange),
    [regionStocks]
  );

  const topLosers = useMemo(
    () =>
      [...regionStocks]
        .filter((s) => s.percentChange < 0)
        .sort((a, b) => a.percentChange - b.percentChange),
    [regionStocks]
  );

  // Market-wide Advances / Declines scaled from live constituent breadth
  const { advances, declines, advancingPercent } = useMemo(() => {
    const posCount = regionStocks.filter((s) => s.percentChange >= 0).length;
    const total = regionStocks.length || 1;
    const ratio = posCount / total;
    const universeSize = region === 'india' ? 2576 : 3120;
    const adv = Math.round(universeSize * ratio);
    const dec = universeSize - adv;
    const pct = Math.round(ratio * 100);
    return { advances: adv, declines: dec, advancingPercent: pct };
  }, [regionStocks, region]);

  // Keep selectedStock synchronized with latest live updates
  const activeModalStock = useMemo(() => {
    if (!selectedStock) return null;
    return stocks.find((s) => s.id === selectedStock.id) || selectedStock;
  }, [selectedStock, stocks]);

  const handleStockLiveUpdate = useCallback((updated: MarketStock) => {
    setStocks((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  }, []);

  const handleRouteToCompare = useCallback((shouldOpenModal: boolean) => {
    setActiveSection('stocks');
    if (shouldOpenModal) {
      setIsCompareOpen(true);
    }
  }, []);

  const { watchlistIds } = useWatchlist();
  const { compareList } = useComparison();

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#070b13] text-slate-900 dark:text-slate-100 flex">
      {/* Left Navigation Sidebar */}
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        watchlistCount={watchlistIds.length}
        isLive={isLive}
        isMarketOpen={marketStatus.isMarketOpen}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        currentTimeLabel={marketStatus.label}
      />

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          stocks={stocks}
          indices={indices}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectStock={setSelectedStock}
          onNavigate={setActiveSection}
          region={region}
          onRegionChange={setRegion}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onRefresh={handleManualRefresh}
          isRefreshing={isRefreshing}
          isLive={isLive}
          onToggleLive={() => setIsLive((l) => !l)}
          dataStatus={dataStatus}
          feedSource={feedSource}
          lastSyncedAt={lastSyncedAt}
          compareCount={compareList.length}
          onOpenCompare={() => setIsCompareOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main
          className={`flex-1 p-4 lg:p-5 max-w-[1600px] w-full mx-auto ${compareList.length > 0 ? 'pb-28' : ''
            }`}
        >
          {/* Subtle Mobile/Inline Data Delayed Banner if live endpoint is unreachable */}
          {dataStatus === 'delayed' && (
            <div className="mb-3 px-3.5 py-2 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-300 text-xs flex flex-wrap items-center justify-between gap-2">
              <span>
                {lastSyncedAt
                  ? `Showing last live quotes synced at ${new Date(lastSyncedAt).toLocaleTimeString()} — latest refresh delayed.`
                  : 'Live market feed delayed — showing baseline snapshot until connection succeeds.'}
              </span>
              <button
                onClick={handleManualRefresh}
                className="font-semibold underline hover:no-underline cursor-pointer"
              >
                Retry now
              </button>
            </div>
          )}

          {activeSection === 'dashboard' && (
            <div className="space-y-4 animate-fade-in">
              {/* Row 1: 6 Sparkline KPI Cards */}
              <KpiStrip
                indices={indices}
                advances={advances}
                declines={declines}
                region={region}
                onSelectIndex={() => setActiveSection('market-overview')}
              />

              {/* Row 2: Market Heatmap + Top Gainers + Top Losers */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
                <div className="xl:col-span-6">
                  <MarketHeatmap
                    key={`dash-heatmap-${region}`}
                    stocks={stocks}
                    onSelectStock={setSelectedStock}
                    onExpandToFull={() => setActiveSection('heatmap')}
                    defaultIndexFilter={region === 'india' ? 'NIFTY 50' : 'US TECH'}
                  />
                </div>
                <div className="xl:col-span-3">
                  <MoversTable
                    title="Top Gainers"
                    tooltip="Stocks recording the highest percentage price gain in today's session."
                    stocks={topGainers}
                    variant="gainers"
                    onViewAll={() => setActiveSection('top-gainers')}
                    onSelectStock={setSelectedStock}
                    maxRows={5}
                  />
                </div>
                <div className="xl:col-span-3">
                  <MoversTable
                    title="Top Losers"
                    tooltip="Stocks recording the steepest percentage decline in today's session."
                    stocks={topLosers}
                    variant="losers"
                    onViewAll={() => setActiveSection('top-losers')}
                    onSelectStock={setSelectedStock}
                    maxRows={5}
                  />
                </div>
              </div>

              {/* Row 3: Sector Breadth + Indices + Market News */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-5 xl:col-span-4">
                  <SectorBreadthCard
                    sectors={regionSectors}
                    advancingPercent={advancingPercent}
                    onViewAll={() => setActiveSection('sector-analysis')}
                    onSelectSector={(secName) => {
                      setSelectedSectorForView(secName);
                      setActiveSection('sector-analysis');
                    }}
                  />
                </div>
                <div className="lg:col-span-4 xl:col-span-4">
                  <IndicesCard
                    indices={regionIndices}
                    onViewAll={() => setActiveSection('market-overview')}
                    onSelectIndex={() => setActiveSection('market-overview')}
                  />
                </div>
                <div className="lg:col-span-3 xl:col-span-4">
                  <MarketNewsCard
                    news={regionNews}
                    onViewAll={() => setActiveSection('news')}
                    onSelectNews={() => setActiveSection('news')}
                  />
                </div>
              </div>
            </div>
          )}

          {activeSection === 'market-overview' && (
            <MarketOverviewView
              indices={indices}
              stocks={stocks}
              advances={advances}
              declines={declines}
              region={region}
              onSelectStock={setSelectedStock}
            />
          )}

          {activeSection === 'heatmap' && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                  Interactive Market Heatmap
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Explore all index constituents weighted by market capitalization and intraday momentum.
                </p>
              </div>
              <MarketHeatmap
                key={`full-heatmap-${region}`}
                stocks={stocks}
                onSelectStock={setSelectedStock}
                onExpandToFull={() => setActiveSection('dashboard')}
                fullMode={true}
                defaultIndexFilter={region === 'india' ? 'NIFTY 50' : 'US TECH'}
              />
            </div>
          )}

          {activeSection === 'top-gainers' && (
            <MoversFullView
              mode="gainers"
              stocks={regionStocks}
              onSelectStock={setSelectedStock}
            />
          )}

          {activeSection === 'top-losers' && (
            <MoversFullView
              mode="losers"
              stocks={regionStocks}
              onSelectStock={setSelectedStock}
            />
          )}

          {activeSection === 'sector-analysis' && (
            <SectorAnalysisView
              key={`sector-${region}`}
              sectors={regionSectors}
              stocks={stocks}
              onSelectStock={setSelectedStock}
              initialSector={selectedSectorForView}
            />
          )}

          {activeSection === 'stocks' && (
            <StocksExplorerView
              region={region}
              onRegionChange={setRegion}
              onOpenCompare={() => setIsCompareOpen(true)}
              compareCount={compareList.length}
            />
          )}

          {activeSection === 'financials' && (
            <FinancialsView
              stocks={regionStocks}
              onSelectStock={setSelectedStock}
            />
          )}

          {activeSection === 'news' && (
            <NewsView
              news={regionNews}
              stocks={stocks}
              region={region}
              onSelectStock={setSelectedStock}
            />
          )}

          {activeSection === 'insights' && (
            <InsightsView
              insights={regionInsights}
              stocks={stocks}
              advancingPercent={advancingPercent}
              onSelectStock={setSelectedStock}
            />
          )}

          {activeSection === 'watchlist' && (
            <WatchlistView
              stocks={stocks}
              onSelectStock={setSelectedStock}
              onExploreMore={() => setActiveSection('stocks')}
            />
          )}
        </main>
      </div>

      {/* Stock Detail Modal */}
      <StockDetailModal
        stock={activeModalStock}
        onClose={() => setSelectedStock(null)}
        onRouteToCompare={handleRouteToCompare}
        onStockLiveUpdate={handleStockLiveUpdate}
      />

      {/* Global Side-by-Side Comparison Drawer & Modal */}
      <ComparisonDrawer onOpenCompare={() => setIsCompareOpen(true)} />
      {isCompareOpen && (
        <ComparisonView onClose={() => setIsCompareOpen(false)} />
      )}
    </div>
  );
};

function App() {
  return (
    <WatchlistProvider>
      <ComparisonProvider>
        <TerminalApp />
      </ComparisonProvider>
    </WatchlistProvider>
  );
}

export default App;
