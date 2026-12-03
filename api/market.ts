interface ServerlessRequest {
  query?: Record<string, string | string[] | undefined>;
  method?: string;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
  end: (body?: string) => void;
}

interface YahooChartMeta {
  regularMarketPrice?: number;
  chartPreviousClose?: number;
  previousClose?: number;
  regularMarketPreviousClose?: number;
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
  meta?: YahooChartMeta;
  timestamp?: number[];
  indicators?: {
    quote?: Array<{
      close?: Array<number | null>;
    }>;
  };
}

interface NormalizedQuote {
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
}

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
};

const isFiniteNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

async function fetchYahooChartRaw(
  symbol: string,
  range: string,
  interval: string,
  timeoutMs = 5500
): Promise<YahooChartResult | null> {
  const hosts = ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com'];

  for (const host of hosts) {
    const url = `${host}/v8/finance/chart/${encodeURIComponent(symbol)}?range=${encodeURIComponent(
      range
    )}&interval=${encodeURIComponent(interval)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const resp = await fetch(url, {
        headers: BROWSER_HEADERS,
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!resp.ok) continue;
      const json = (await resp.json()) as {
        chart?: { result?: YahooChartResult[] };
      };
      const result = json?.chart?.result?.[0];
      if (result?.meta) {
        return result;
      }
    } catch {
      clearTimeout(timer);
    }
  }

  return null;
}

// Compute accurate 1-day quote using `range=5d&interval=1d` daily closes (yesterday = closes[length - 2])
// while keeping `sparklineResult` strictly for the sparkline curve.
function normalizeDailyQuote(
  symbol: string,
  dailyResult: YahooChartResult,
  sparklineResult?: YahooChartResult | null
): NormalizedQuote | null {
  const meta = dailyResult.meta;
  if (!meta) return null;

  const dailyCloses = (dailyResult.indicators?.quote?.[0]?.close || []).filter(isFiniteNum);
  const lastDailyClose = dailyCloses.length > 0 ? dailyCloses[dailyCloses.length - 1] : undefined;

  const price = isFiniteNum(meta.regularMarketPrice) ? meta.regularMarketPrice : lastDailyClose;
  if (!isFiniteNum(price) || price <= 0) return null;

  // Use yesterday's session close from daily bars whenever >= 2 daily closes exist;
  // only fall back to meta fields if fewer than 2 daily closes are present.
  let previousClose: number | undefined;
  if (dailyCloses.length >= 2) {
    previousClose = dailyCloses[dailyCloses.length - 2];
  } else {
    previousClose = isFiniteNum(meta.previousClose)
      ? meta.previousClose
      : isFiniteNum(meta.regularMarketPreviousClose)
      ? meta.regularMarketPreviousClose
      : isFiniteNum(meta.chartPreviousClose)
      ? meta.chartPreviousClose
      : price;
  }

  if (!isFiniteNum(previousClose) || previousClose <= 0) {
    previousClose = price;
  }

  const change = price - previousClose;
  const percentChange = previousClose > 0 ? (change / previousClose) * 100 : 0;

  const intradayCloses = (sparklineResult?.indicators?.quote?.[0]?.close || []).filter(isFiniteNum);
  const sparkSource = intradayCloses.length >= 4 ? intradayCloses : dailyCloses;
  const sparkline =
    sparkSource.length >= 2
      ? sparkSource.slice(-26).map((v) => Number(v.toFixed(2)))
      : [Number(previousClose.toFixed(2)), Number(price.toFixed(2))];

  return {
    symbol,
    name: meta.longName || meta.shortName,
    currency: meta.currency,
    price: Number(price.toFixed(2)),
    previousClose: Number(previousClose.toFixed(2)),
    change: Number.isFinite(change) ? Number(change.toFixed(2)) : 0,
    percentChange: Number.isFinite(percentChange) ? Number(percentChange.toFixed(2)) : 0,
    dayHigh: isFiniteNum(meta.regularMarketDayHigh)
      ? Number(meta.regularMarketDayHigh.toFixed(2))
      : undefined,
    dayLow: isFiniteNum(meta.regularMarketDayLow)
      ? Number(meta.regularMarketDayLow.toFixed(2))
      : undefined,
    week52High: isFiniteNum(meta.fiftyTwoWeekHigh)
      ? Number(meta.fiftyTwoWeekHigh.toFixed(2))
      : undefined,
    week52Low: isFiniteNum(meta.fiftyTwoWeekLow)
      ? Number(meta.fiftyTwoWeekLow.toFixed(2))
      : undefined,
    volume: isFiniteNum(meta.regularMarketVolume) ? meta.regularMarketVolume : undefined,
    sparkline,
  };
}

const getQueryParam = (
  query: ServerlessRequest['query'],
  key: string
): string | undefined => {
  const val = query?.[key];
  if (Array.isArray(val)) return val[0];
  return val;
};

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  const symbolsParam = getQueryParam(req.query, 'symbols');
  const singleSymbol = getQueryParam(req.query, 'symbol');

  // Mode 1: Batch Quotes (?symbols=^NSEI,^BSESN,RELIANCE.NS,...)
  if (symbolsParam) {
    const symbolList = Array.from(
      new Set(
        symbolsParam
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).slice(0, 40);

    if (symbolList.length === 0) {
      res.status(400).json({ error: 'No valid symbols provided.' });
      return;
    }

    const quotes: Record<string, NormalizedQuote> = {};
    const chunkSize = 8;

    for (let i = 0; i < symbolList.length; i += chunkSize) {
      const chunk = symbolList.slice(i, i + chunkSize);
      const settled = await Promise.allSettled(
        chunk.map(async (sym) => {
          // Fetch 5d/1d for accurate 1-day previousClose AND 1d/5m (or 5d/1h) strictly for sparkline
          const [dailyResult, intradayResult] = await Promise.all([
            fetchYahooChartRaw(sym, '5d', '1d', 5500),
            fetchYahooChartRaw(sym, '1d', '5m', 5000),
          ]);

          if (!dailyResult) return null;

          let sparkResult = intradayResult;
          const intradayCount = (sparkResult?.indicators?.quote?.[0]?.close || []).filter(
            isFiniteNum
          ).length;
          if (!sparkResult || intradayCount < 4) {
            const hourly5d = await fetchYahooChartRaw(sym, '5d', '1h', 4500);
            if (hourly5d) sparkResult = hourly5d;
          }

          return normalizeDailyQuote(sym, dailyResult, sparkResult);
        })
      );

      for (const item of settled) {
        if (item.status === 'fulfilled' && item.value) {
          quotes[item.value.symbol] = item.value;
        }
      }
    }

    const count = Object.keys(quotes).length;
    if (count === 0) {
      res.status(502).json({
        error: 'Unable to fetch quotes from Yahoo Finance upstream.',
        quotes: {},
        fetchedAt: new Date().toISOString(),
      });
      return;
    }

    res.status(200).json({
      quotes,
      count,
      fetchedAt: new Date().toISOString(),
    });
    return;
  }

  // Mode 2: Single Symbol Historical Chart (?symbol=RELIANCE.NS&range=5y&interval=1d)
  if (singleSymbol) {
    const sym = singleSymbol.trim();
    const range = getQueryParam(req.query, 'range') || '1d';
    const interval = getQueryParam(req.query, 'interval') || '15m';

    const [chartResult, dailyResult] = await Promise.all([
      fetchYahooChartRaw(sym, range, interval, 7000),
      range === '5d' && interval === '1d'
        ? Promise.resolve(null)
        : fetchYahooChartRaw(sym, '5d', '1d', 5000),
    ]);

    if (!chartResult || !chartResult.meta) {
      res.status(502).json({ error: `Failed to fetch chart data for ${sym}.` });
      return;
    }

    const quote = normalizeDailyQuote(sym, dailyResult || chartResult, chartResult);
    const timestamps = chartResult.timestamp || [];
    const closes = chartResult.indicators?.quote?.[0]?.close || [];

    const validTimestamps: number[] = [];
    const validCloses: number[] = [];
    for (let i = 0; i < Math.min(timestamps.length, closes.length); i++) {
      const c = closes[i];
      if (isFiniteNum(c) && c > 0 && isFiniteNum(timestamps[i])) {
        validTimestamps.push(timestamps[i]);
        validCloses.push(Number(c.toFixed(2)));
      }
    }

    res.status(200).json({
      symbol: sym,
      quote,
      meta: chartResult.meta,
      timestamps: validTimestamps,
      closes: validCloses,
      fetchedAt: new Date().toISOString(),
    });
    return;
  }

  res.status(400).json({
    error: 'Provide either ?symbols=SYM1,SYM2 or ?symbol=SYM&range=1d&interval=15m',
  });
}
