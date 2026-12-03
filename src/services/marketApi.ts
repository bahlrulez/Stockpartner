import type { FinancialAsset, RiskLevel, AssetType, MarketIndex, MarketStock } from '../types/financial';

// Map user-friendly ticker suffix to Yahoo Finance symbols
export const mapTickerSymbol = (ticker: string, region: 'india' | 'us'): string => {
  const cleanTicker = ticker.trim().toUpperCase();

  if (region === 'india') {
    if (cleanTicker.startsWith('^')) return cleanTicker;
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

// Map dashboard Index IDs to Yahoo Finance index tickers
export const INDEX_YAHOO_SYMBOLS: Record<string, string> = {
  'nifty-50': '^NSEI',
  'sensex': '^BSESN',
  'nifty-bank': '^NSEBANK',
  'nifty-it': '^CNXIT',
  'nifty-midcap-100': '^CRSMID',
  'nifty-smallcap-100': '^CNXSC',
  'sp500': '^GSPC',
  'nasdaq': '^NDX',
  'dow': '^DJI',
  'russell': '^RUT',
};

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

interface YahooChartResult {
  meta: {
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
  };
  timestamp?: number[];
  indicators?: {
    quote?: Array<{
      close?: Array<number | null>;
    }>;
  };
}

// Resilient Yahoo Finance chart fetcher with CORS proxy fallback and timeout
const fetchYahooChart = async (
  yahooSymbol: string,
  range = '5d',
  interval = '15m',
  timeoutMs = 5500
): Promise<YahooChartResult> => {
  const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?range=${range}&interval=${interval}`;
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

const safeNumber = (val: unknown, fallback: number): number => {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
};

// Main Asynchronous fetch function for StocksExplorerView
export const fetchLiveAsset = async (
  ticker: string,
  region: 'india' | 'us'
): Promise<FinancialAsset> => {
  const mappedSymbol = mapTickerSymbol(ticker, region);
  const result = await fetchYahooChart(mappedSymbol, '5y', '1d', 7000);

  const meta = result.meta;
  const timestamps = result.timestamp || [];
  const rawCloses = result.indicators?.quote?.[0]?.close || [];
  const closePrices = rawCloses.map((p) => (typeof p === 'number' && Number.isFinite(p) ? p : NaN));

  if (timestamps.length === 0 || closePrices.length === 0) {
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

// Fetch live quote & intraday sparkline for a MarketIndex (gracefully falls back if rate-limited)
export const fetchLiveIndexUpdate = async (index: MarketIndex): Promise<MarketIndex> => {
  const yahooSym = INDEX_YAHOO_SYMBOLS[index.id];
  if (!yahooSym) return index;

  try {
    const result = await fetchYahooChart(yahooSym, '1d', '15m', 4500);
    const meta = result.meta;
    const rawCloses = (result.indicators?.quote?.[0]?.close || []).filter(
      (n): n is number => typeof n === 'number' && Number.isFinite(n)
    );
    const liveVal = safeNumber(meta.regularMarketPrice, rawCloses[rawCloses.length - 1] ?? index.value);
    const prevClose = safeNumber(meta.chartPreviousClose ?? meta.previousClose, index.prevClose);
    if (liveVal <= 0 || prevClose <= 0) return index;

    const change = Number((liveVal - prevClose).toFixed(2));
    const percentChange = Number(((change / prevClose) * 100).toFixed(2));
    const sparkline = rawCloses.length >= 6 ? rawCloses.slice(-26) : index.sparkline;

    return {
      ...index,
      value: Number(liveVal.toFixed(2)),
      prevClose: Number(prevClose.toFixed(2)),
      change: Number.isFinite(change) ? change : index.change,
      percentChange: Number.isFinite(percentChange) ? percentChange : index.percentChange,
      high: safeNumber(meta.regularMarketDayHigh, index.high),
      low: safeNumber(meta.regularMarketDayLow, index.low),
      sparkline,
    };
  } catch {
    return index;
  }
};

// Fetch live quote & daily % change for a MarketStock via the Yahoo Finance pipeline
export const fetchLiveStockUpdate = async (stock: MarketStock): Promise<MarketStock> => {
  const yahooSym = mapTickerSymbol(stock.symbol, stock.region);
  try {
    const result = await fetchYahooChart(yahooSym, '1d', '15m', 4500);
    const meta = result.meta;
    const rawCloses = (result.indicators?.quote?.[0]?.close || []).filter(
      (n): n is number => typeof n === 'number' && Number.isFinite(n)
    );
    const livePrice = safeNumber(meta.regularMarketPrice, rawCloses[rawCloses.length - 1] ?? stock.price);
    const prevClose = safeNumber(meta.chartPreviousClose ?? meta.previousClose, stock.price / (1 + stock.percentChange / 100));
    if (livePrice <= 0 || prevClose <= 0) return stock;

    const change = Number((livePrice - prevClose).toFixed(2));
    const percentChange = Number(((change / prevClose) * 100).toFixed(2));
    const sparkline = rawCloses.length >= 6 ? rawCloses.slice(-24) : stock.sparkline;

    const rawVol = meta.regularMarketVolume;
    const volumeLabel =
      typeof rawVol === 'number' && Number.isFinite(rawVol) && rawVol > 0
        ? rawVol >= 1_000_000
          ? `${(rawVol / 1_000_000).toFixed(2)}M`
          : `${(rawVol / 1_000).toFixed(1)}K`
        : stock.volume;

    return {
      ...stock,
      price: Number(livePrice.toFixed(2)),
      change: Number.isFinite(change) ? change : stock.change,
      percentChange: Number.isFinite(percentChange) ? percentChange : stock.percentChange,
      dayHigh: safeNumber(meta.regularMarketDayHigh, stock.dayHigh),
      dayLow: safeNumber(meta.regularMarketDayLow, stock.dayLow),
      week52High: safeNumber(meta.fiftyTwoWeekHigh, stock.week52High),
      week52Low: safeNumber(meta.fiftyTwoWeekLow, stock.week52Low),
      volume: volumeLabel,
      sparkline,
    };
  } catch {
    return stock;
  }
};

// Fetch historical price series for StockDetailModal (1D, 1W, 1M, 1Y, 3Y, 5Y)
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
    const result = await fetchYahooChart(yahooSym, cfg.range, cfg.interval, 5000);
    const timestamps = result.timestamp || [];
    const closes = result.indicators?.quote?.[0]?.close || [];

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
        return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' });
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
