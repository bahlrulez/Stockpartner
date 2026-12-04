import type { FinancialAsset, RiskLevel, AssetType, MarketIndex, MarketStock, MarketNewsItem } from '../types/financial';

// Map user-friendly ticker suffix to Yahoo Finance symbols
export const mapTickerSymbol = (ticker: string, region: 'india' | 'us'): string => {
  const cleanTicker = ticker.trim().toUpperCase();

  if (region === 'india') {
    if (cleanTicker.startsWith('^') || cleanTicker === 'NIFTY_MIDCAP_100.NS') return cleanTicker;
    if (cleanTicker.endsWith('.NSE')) {
      return cleanTicker.replace('.NSE', '.NS');
    }
    if (cleanTicker.endsWith('NSE')) {
      return cleanTicker.slice(0, -3) + '.NS';
    }
    if (cleanTicker.endsWith('.BSE')) {
      return cleanTicker.replace('.BSE', '.BO');
    }
    if (cleanTicker.endsWith('BSE')) {
      return cleanTicker.slice(0, -3) + '.BO';
    }
    if (!cleanTicker.includes('.')) {
      return `${cleanTicker}.NS`;
    }
  }

  return cleanTicker;
};

// Map dashboard Index IDs to verified Yahoo Finance index tickers
export const INDEX_YAHOO_SYMBOLS: Record<string, string> = {
  'nifty-50': '^NSEI',
  'sensex': '^BSESN',
  'nifty-bank': '^NSEBANK',
  'nifty-it': '^CNXIT',
  'nifty-midcap-100': 'NIFTY_MIDCAP_100.NS',
  'nifty-smallcap-100': '^CNXSC',
  'sp500': '^GSPC',
  'nasdaq': '^NDX',
  'dow': '^DJI',
  'russell': '^RUT',
};

export interface ServerQuote {
  symbol: string;
  name?: string;
  currency?: string;
  price: number;
  previousClose: number;
  change: number;
  percentChange: number;
  dayHigh?: number;
  dayLow?: number;
  week52High?: number;
  week52Low?: number;
  volume?: number;
  sparkline: number[];
  source?: 'realtime' | 'delayed';
}

export interface BatchQuotesResponse {
  quotes: Record<string, ServerQuote>;
  fetchedAt: string;
  source: 'api' | 'proxy';
  feedSource: 'realtime' | 'delayed';
}

const determineAssetType = (symbol: string): AssetType => {
  const s = symbol.toUpperCase();
  if (s.includes('ETF') || s === 'VOO' || s === 'QQQ' || s === 'SPY' || s === 'IWM' || s === 'DIA') {
    return 'etf';
  }
  return 'stock';
};

const determineRiskLevel = (symbol: string, assetType: AssetType): RiskLevel => {
  const s = symbol.split('.')[0].toUpperCase();

  if (assetType === 'etf') {
    if (s === 'VOO' || s === 'SPY' || s === 'DIA') return 'low';
    return 'medium';
  }

  const lowRiskStocks = ['AAPL', 'MSFT', 'TCS', 'HDFCBANK', 'PG', 'KO', 'JNJ', 'WMT'];
  const mediumRiskStocks = ['RELIANCE', 'INFY', 'GOOGL', 'AMZN', 'META', 'BRK-B'];

  if (lowRiskStocks.includes(s)) return 'low';
  if (mediumRiskStocks.includes(s)) return 'medium';

  return 'high';
};

const generateTags = (symbol: string, assetType: AssetType, region: 'india' | 'us'): string[] => {
  const tags: string[] = [];
  const s = symbol.split('.')[0].toUpperCase();

  tags.push(region === 'india' ? 'Indian Market' : 'US Market');

  if (assetType === 'etf') {
    tags.push('Index Tracker', 'Diversified');
    if (s === 'VOO' || s === 'SPY') tags.push('Low Expense');
    if (s === 'QQQ') tags.push('Tech Heavy');
  } else {
    tags.push('Individual Stock');
    if (['AAPL', 'MSFT', 'NVDA', 'TCS', 'INFY'].includes(s)) {
      tags.push('Tech Leader');
    }
    if (['TCS', 'HDFCBANK', 'RELIANCE', 'AAPL', 'MSFT'].includes(s)) {
      tags.push('Blue Chip');
    }
    if (['TCS', 'KO', 'PG'].includes(s)) {
      tags.push('Dividend Payer');
    }
  }

  if (tags.length < 3) {
    tags.push('Popular choice');
  }

  return tags;
};

const generateDescription = (name: string, symbol: string, assetType: AssetType): string => {
  const s = symbol.split('.')[0].toUpperCase();
  if (assetType === 'etf') {
    return `An exchange-traded fund tracking leading indices, providing diversified market exposure under ${s}.`;
  }
  return `A public corporation representing a leading share in the ${name || s} business.`;
};

const findPriceClosestToTimestamp = (
  timestamps: number[],
  prices: number[],
  targetTimestamp: number
): number | null => {
  if (!timestamps || timestamps.length === 0) return null;

  let closestIndex = 0;
  let minDiff = Math.abs(timestamps[0] - targetTimestamp);

  for (let i = 1; i < timestamps.length; i++) {
    const diff = Math.abs(timestamps[i] - targetTimestamp);
    if (diff < minDiff) {
      minDiff = diff;
      closestIndex = i;
    }
  }

  let price = prices[closestIndex];
  let walk = closestIndex;
  while ((price === null || price === undefined || !Number.isFinite(price)) && walk >= 0) {
    price = prices[walk];
    walk--;
  }
  return price && Number.isFinite(price) ? price : null;
};

interface YahooChartMeta {
  regularMarketPrice?: number;
  chartPreviousClose?: number;
  previousClose?: number;
  regularMarketDayHigh?: number;
  regularMarketDayLow?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  regularMarketVolume?: number;
  currency?: string;
  longName?: string;
  shortName?: string;
}

interface YahooChartResult {
  meta: YahooChartMeta;
  timestamp?: number[];
  indicators?: {
    quote?: Array<{
      close?: Array<number | null>;
    }>;
  };
}

interface ApiSingleChartResponse {
  symbol: string;
  quote?: ServerQuote;
  meta?: YahooChartMeta;
  timestamps?: number[];
  closes?: number[];
  fetchedAt?: string;
  error?: string;
}

const safeNumber = (val: unknown, fallback: number): number => {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
};

// Direct browser CORS proxy fallback (only used if /api/market is unavailable locally, e.g. plain `vite dev`)
const fetchYahooChartViaProxy = async (
  yahooSymbol: string,
  range = '1d',
  interval = '15m',
  timeoutMs = 5500
): Promise<YahooChartResult> => {
  const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    yahooSymbol
  )}?range=${range}&interval=${interval}`;
  const proxyUrls = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(yahooUrl)}`,
    `https://corsproxy.io/?${encodeURIComponent(yahooUrl)}`,
  ];

  let lastError: Error = new Error(`Failed to fetch ${yahooSymbol}`);

  for (const url of proxyUrls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!response.ok) {
        lastError = new Error(`HTTP ${response.status} for ${yahooSymbol}`);
        continue;
      }
      const data = await response.json();
      const result = data?.chart?.result?.[0] as YahooChartResult | undefined;
      if (result && result.meta) {
        return result;
      }
      if (data?.chart?.error?.description) {
        lastError = new Error(data.chart.error.description);
      }
    } catch (err) {
      clearTimeout(timer);
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError;
};

// Check if /api/market is unavailable (e.g. local `vite dev` returning 404 or index.html)
const tryFetchApiSingleChart = async (
  yahooSymbol: string,
  range: string,
  interval: string
): Promise<{ unavailable: boolean; data?: ApiSingleChartResponse }> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(
      `/api/market?symbol=${encodeURIComponent(yahooSymbol)}&range=${encodeURIComponent(
        range
      )}&interval=${encodeURIComponent(interval)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    const contentType = resp.headers.get('content-type') || '';
    if (resp.status === 404 || !contentType.includes('application/json')) {
      return { unavailable: true };
    }

    const data = (await resp.json()) as ApiSingleChartResponse;
    if (!resp.ok || data.error) {
      throw new Error(data.error || `API returned ${resp.status}`);
    }
    return { unavailable: false, data };
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof SyntaxError) {
      return { unavailable: true };
    }
    throw err;
  }
};

// Batch fetch live quotes via Vercel Serverless `/api/market?symbols=...` first (auto-chunks >30 symbols)
export const fetchLiveBatchQuotes = async (
  yahooSymbols: string[]
): Promise<BatchQuotesResponse> => {
  const uniqueSymbols = Array.from(new Set(yahooSymbols.filter(Boolean)));
  if (uniqueSymbols.length === 0) {
    return { quotes: {}, fetchedAt: new Date().toISOString(), source: 'api', feedSource: 'realtime' };
  }

  const chunks: string[][] = [];
  for (let i = 0; i < uniqueSymbols.length; i += 30) {
    chunks.push(uniqueSymbols.slice(i, i + 30));
  }

  const fetchChunk = async (chunk: string[]): Promise<BatchQuotesResponse> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);

    try {
      const resp = await fetch(
        `/api/market?symbols=${encodeURIComponent(chunk.join(','))}`,
        { signal: controller.signal }
      );
      clearTimeout(timer);

      const contentType = resp.headers.get('content-type') || '';
      if (resp.status === 404 || !contentType.includes('application/json')) {
        return fetchBatchViaProxyFallback(chunk);
      }

      const data = (await resp.json()) as {
        quotes?: Record<string, ServerQuote>;
        fetchedAt?: string;
        feedSource?: 'realtime' | 'delayed';
        error?: string;
      };

      if (!resp.ok || !data.quotes || Object.keys(data.quotes).length === 0) {
        throw new Error(data.error || 'Upstream market quote fetch failed');
      }

      return {
        quotes: data.quotes,
        fetchedAt: data.fetchedAt || new Date().toISOString(),
        source: 'api',
        feedSource: data.feedSource || 'realtime',
      };
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof SyntaxError) {
        return fetchBatchViaProxyFallback(chunk);
      }
      throw err;
    }
  };

  const settled = await Promise.allSettled(chunks.map((c) => fetchChunk(c)));
  const mergedQuotes: Record<string, ServerQuote> = {};
  let latestTimestamp = new Date().toISOString();
  let source: 'api' | 'proxy' = 'api';

  for (const res of settled) {
    if (res.status === 'fulfilled') {
      Object.assign(mergedQuotes, res.value.quotes);
      latestTimestamp = res.value.fetchedAt;
      source = res.value.source;
    }
  }

  const quoteVals = Object.values(mergedQuotes);
  if (quoteVals.length === 0) {
    throw new Error('Upstream market quote fetch failed');
  }

  const realtimeCount = quoteVals.filter((q) => q.source === 'realtime').length;
  const feedSource: 'realtime' | 'delayed' =
    realtimeCount >= quoteVals.length - realtimeCount ? 'realtime' : 'delayed';

  return {
    quotes: mergedQuotes,
    fetchedAt: latestTimestamp,
    source,
    feedSource,
  };
};

const isIndianYahooSym = (sym: string): boolean => {
  const s = sym.toUpperCase();
  return (
    s === '^NSEI' ||
    s === '^BSESN' ||
    s === '^NSEBANK' ||
    s === '^CNXIT' ||
    s === '^CNXSC' ||
    s === 'NIFTY_MIDCAP_100.NS' ||
    s.endsWith('.NS') ||
    s.endsWith('.BO')
  );
};

const fetchBatchViaProxyFallback = async (
  yahooSymbols: string[]
): Promise<BatchQuotesResponse> => {
  const quotes: Record<string, ServerQuote> = {};
  const chunk = yahooSymbols.slice(0, 12);

  await Promise.allSettled(
    chunk.map(async (sym) => {
      const result = await fetchYahooChartViaProxy(sym, '1d', '15m', 4500);
      const rawCloses = (result.indicators?.quote?.[0]?.close || []).filter(
        (n): n is number => typeof n === 'number' && Number.isFinite(n)
      );
      const price = safeNumber(
        result.meta.regularMarketPrice,
        rawCloses[rawCloses.length - 1] ?? 0
      );
      const prev = safeNumber(
        result.meta.chartPreviousClose ?? result.meta.previousClose,
        price
      );
      if (price > 0 && prev > 0) {
        const change = Number((price - prev).toFixed(2));
        const percentChange = Number(((change / prev) * 100).toFixed(2));
        quotes[sym] = {
          symbol: sym,
          name: result.meta.longName || result.meta.shortName,
          currency: result.meta.currency,
          price: Number(price.toFixed(2)),
          previousClose: Number(prev.toFixed(2)),
          change,
          percentChange,
          dayHigh: result.meta.regularMarketDayHigh,
          dayLow: result.meta.regularMarketDayLow,
          week52High: result.meta.fiftyTwoWeekHigh,
          week52Low: result.meta.fiftyTwoWeekLow,
          volume: result.meta.regularMarketVolume,
          sparkline: rawCloses.length >= 4 ? rawCloses.slice(-26) : [prev, price],
          source: isIndianYahooSym(sym) ? 'delayed' : 'realtime',
        };
      }
    })
  );

  const vals = Object.values(quotes);
  if (vals.length === 0) {
    throw new Error('Market data unavailable locally and via proxy fallback.');
  }

  const rtCount = vals.filter((q) => q.source === 'realtime').length;

  return {
    quotes,
    fetchedAt: new Date().toISOString(),
    source: 'proxy',
    feedSource: rtCount >= vals.length - rtCount ? 'realtime' : 'delayed',
  };
};

// Merge incoming sparkline cleanly: if quote only carries [prev, price] (e.g. NSE snapshot),
// preserve existing intraday shape while updating the live latest tick.
const mergeSparkline = (existing: number[], incoming: number[], latestPrice: number): number[] => {
  if (incoming && incoming.length >= 4) return incoming;
  if (existing && existing.length >= 6) {
    return [...existing.slice(1), latestPrice];
  }
  return incoming && incoming.length >= 2 ? incoming : existing;
};

// Apply a ServerQuote onto a MarketIndex cleanly (never writing NaN)
export const applyQuoteToIndex = (index: MarketIndex, quote: ServerQuote): MarketIndex => {
  if (!Number.isFinite(quote.price) || quote.price <= 0) return index;
  return {
    ...index,
    value: quote.price,
    prevClose: Number.isFinite(quote.previousClose) ? quote.previousClose : index.prevClose,
    change: Number.isFinite(quote.change) ? quote.change : index.change,
    percentChange: Number.isFinite(quote.percentChange) ? quote.percentChange : index.percentChange,
    high: safeNumber(quote.dayHigh, index.high),
    low: safeNumber(quote.dayLow, index.low),
    sparkline: mergeSparkline(index.sparkline, quote.sparkline, quote.price),
  };
};

// Apply a ServerQuote onto a MarketStock cleanly (never writing NaN)
export const applyQuoteToStock = (stock: MarketStock, quote: ServerQuote): MarketStock => {
  if (!Number.isFinite(quote.price) || quote.price <= 0) return stock;
  const rawVol = quote.volume;
  const volumeLabel =
    typeof rawVol === 'number' && Number.isFinite(rawVol) && rawVol > 0
      ? rawVol >= 1_000_000
        ? `${(rawVol / 1_000_000).toFixed(2)}M`
        : `${(rawVol / 1_000).toFixed(1)}K`
      : stock.volume;

  return {
    ...stock,
    price: quote.price,
    change: Number.isFinite(quote.change) ? quote.change : stock.change,
    percentChange: Number.isFinite(quote.percentChange) ? quote.percentChange : stock.percentChange,
    dayHigh: safeNumber(quote.dayHigh, stock.dayHigh),
    dayLow: safeNumber(quote.dayLow, stock.dayLow),
    week52High: safeNumber(quote.week52High, stock.week52High),
    week52Low: safeNumber(quote.week52Low, stock.week52Low),
    volume: volumeLabel,
    sparkline: mergeSparkline(stock.sparkline, quote.sparkline, quote.price),
  };
};

// Main Asynchronous fetch function for StocksExplorerView (routes through /api/market first)
export const fetchLiveAsset = async (
  ticker: string,
  region: 'india' | 'us'
): Promise<FinancialAsset> => {
  const mappedSymbol = mapTickerSymbol(ticker, region);

  let meta: YahooChartMeta | undefined;
  let timestamps: number[];
  let closePrices: number[];

  const apiAttempt = await tryFetchApiSingleChart(mappedSymbol, '5y', '1d');
  if (!apiAttempt.unavailable && apiAttempt.data) {
    meta = apiAttempt.data.meta;
    timestamps = apiAttempt.data.timestamps || [];
    closePrices = apiAttempt.data.closes || [];
  } else {
    const result = await fetchYahooChartViaProxy(mappedSymbol, '5y', '1d', 7000);
    meta = result.meta;
    timestamps = result.timestamp || [];
    closePrices = (result.indicators?.quote?.[0]?.close || []).map((p) =>
      typeof p === 'number' && Number.isFinite(p) ? p : NaN
    );
  }

  if (!meta || timestamps.length === 0 || closePrices.length === 0) {
    throw new Error(`No price timeline history found for "${ticker}".`);
  }

  const validCloses = closePrices.filter((n) => Number.isFinite(n));
  const latestClose = validCloses[validCloses.length - 1] || 0;
  const currentPrice = safeNumber(meta.regularMarketPrice, latestClose);
  if (currentPrice <= 0) {
    throw new Error(`Invalid market price returned for "${ticker}".`);
  }

  const currency = meta.currency || (region === 'india' ? 'INR' : 'USD');
  const assetName = meta.longName || meta.shortName || mappedSymbol.split('.')[0];
  const assetType = determineAssetType(mappedSymbol);

  const nowInSeconds = Math.floor(Date.now() / 1000);
  const p1y = findPriceClosestToTimestamp(timestamps, closePrices, nowInSeconds - 365 * 24 * 60 * 60);
  const p3y = findPriceClosestToTimestamp(timestamps, closePrices, nowInSeconds - 3 * 365 * 24 * 60 * 60);
  const p5y = findPriceClosestToTimestamp(timestamps, closePrices, nowInSeconds - 5 * 365 * 24 * 60 * 60);

  const calculateCagr = (current: number, historical: number | null, years: number): number => {
    if (!historical || historical <= 0 || current <= 0) return 0;
    const ratio = current / historical;
    const cagr = Math.pow(ratio, 1 / years) - 1;
    const pct = Number((cagr * 100).toFixed(2));
    return Number.isFinite(pct) ? pct : 0;
  };

  return {
    id: `live-${region}-${mappedSymbol.toLowerCase().replace('.', '-')}`,
    symbol: mappedSymbol,
    name: assetName,
    assetType,
    region,
    riskLevel: determineRiskLevel(mappedSymbol, assetType),
    returns: {
      oneYear: calculateCagr(currentPrice, p1y, 1),
      threeYear: calculateCagr(currentPrice, p3y, 3),
      fiveYear: calculateCagr(currentPrice, p5y, 5),
    },
    description: generateDescription(assetName, mappedSymbol, assetType),
    tags: generateTags(mappedSymbol, assetType, region),
    price: Number(currentPrice.toFixed(2)),
    currency,
    peRatio: assetType === 'stock' ? 25.0 : undefined,
    expenseRatio: assetType === 'etf' ? 0.15 : undefined,
    lastUpdated: new Date().toISOString(),
  };
};

// Fetch live quote & daily % change for a single MarketStock via /api/market first
export const fetchLiveStockUpdate = async (stock: MarketStock): Promise<MarketStock> => {
  const yahooSym = mapTickerSymbol(stock.symbol, stock.region);
  try {
    const batch = await fetchLiveBatchQuotes([yahooSym]);
    const quote = batch.quotes[yahooSym];
    if (quote) {
      return applyQuoteToStock(stock, quote);
    }
    return stock;
  } catch {
    return stock;
  }
};

// Fetch historical price series for StockDetailModal (1D, 1W, 1M, 1Y, 3Y, 5Y) via /api/market first
export const fetchLiveStockSeries = async (
  stock: MarketStock,
  timeframe: '1D' | '1W' | '1M' | '1Y' | '3Y' | '5Y'
): Promise<{ data: number[]; labels: string[]; positive: boolean } | null> => {
  const yahooSym = mapTickerSymbol(stock.symbol, stock.region);
  const rangeMap: Record<typeof timeframe, { range: string; interval: string }> = {
    '1D': { range: '1d', interval: '15m' },
    '1W': { range: '5d', interval: '1h' },
    '1M': { range: '1mo', interval: '1d' },
    '1Y': { range: '1y', interval: '1wk' },
    '3Y': { range: '3y', interval: '1wk' },
    '5Y': { range: '5y', interval: '1mo' },
  };

  const cfg = rangeMap[timeframe];
  try {
    let timestamps: number[] = [];
    let closes: Array<number | null> = [];

    const apiAttempt = await tryFetchApiSingleChart(yahooSym, cfg.range, cfg.interval);
    if (!apiAttempt.unavailable && apiAttempt.data) {
      timestamps = apiAttempt.data.timestamps || [];
      closes = apiAttempt.data.closes || [];
    } else {
      const result = await fetchYahooChartViaProxy(yahooSym, cfg.range, cfg.interval, 5000);
      timestamps = result.timestamp || [];
      closes = result.indicators?.quote?.[0]?.close || [];
    }

    const points: { t: number; v: number }[] = [];
    for (let i = 0; i < Math.min(timestamps.length, closes.length); i++) {
      const val = closes[i];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        points.push({ t: timestamps[i], v: Number(val.toFixed(2)) });
      }
    }

    if (points.length < 4) return null;

    const data = points.map((p) => p.v);
    const labels = points.map((p) => {
      const d = new Date(p.t * 1000);
      if (timeframe === '1D' || timeframe === '1W') {
        return d.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          month: 'short',
          day: 'numeric',
        });
      }
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });
    });

    return {
      data,
      labels,
      positive: data[data.length - 1] >= data[0],
    };
  } catch {
    return null;
  }
};

// Fetch region-aware live market news via `/api/market?news=IN|US`
export const fetchLiveMarketNews = async (
  region: 'india' | 'us'
): Promise<MarketNewsItem[] | null> => {
  const param = region === 'us' ? 'US' : 'IN';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);

  try {
    const resp = await fetch(`/api/market?news=${param}`, { signal: controller.signal });
    clearTimeout(timer);

    const contentType = resp.headers.get('content-type') || '';
    if (!resp.ok || !contentType.includes('application/json')) {
      return null;
    }

    const data = (await resp.json()) as { news?: MarketNewsItem[] };
    if (Array.isArray(data.news) && data.news.length > 0) {
      return data.news;
    }
    return null;
  } catch {
    clearTimeout(timer);
    return null;
  }
};
