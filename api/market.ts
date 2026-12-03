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
  timeoutMs = 6000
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

function normalizeQuote(symbol: string, result: YahooChartResult): NormalizedQuote | null {
  const meta = result.meta;
  if (!meta) return null;

  const rawCloses = (result.indicators?.quote?.[0]?.close || []).filter(isFiniteNum);
  const lastClose = rawCloses.length > 0 ? rawCloses[rawCloses.length - 1] : undefined;

  const price = isFiniteNum(meta.regularMarketPrice) ? meta.regularMarketPrice : lastClose;
  if (!isFiniteNum(price) || price <= 0) return null;

  const prevCloseRaw = isFiniteNum(meta.chartPreviousClose)
    ? meta.chartPreviousClose
    : isFiniteNum(meta.previousClose)
    ? meta.previousClose
    : rawCloses.length > 1
    ? rawCloses[0]
    : price;

  const previousClose = prevCloseRaw > 0 ? prevCloseRaw : price;
  const change = Number((price - previousClose).toFixed(2));
  const percentChange =
    previousClose > 0 ? Number((((price - previousClose) / previousClose) * 100).toFixed(2)) : 0;

  const sparkline =
    rawCloses.length >= 4
      ? rawCloses.slice(-26).map((v) => Number(v.toFixed(2)))
      : [Number(previousClose.toFixed(2)), Number(price.toFixed(2))];

  return {
    symbol,
    name: meta.longName || meta.shortName,
    currency: meta.currency,
    price: Number(price.toFixed(2)),
    previousClose: Number(previousClose.toFixed(2)),
    change: Number.isFinite(change) ? change : 0,
    percentChange: Number.isFinite(percentChange) ? percentChange : 0,
    dayHigh: isFiniteNum(meta.regularMarketDayHigh) ? Number(meta.regularMarketDayHigh.toFixed(2)) : undefined,
    dayLow: isFiniteNum(meta.regularMarketDayLow) ? Number(meta.regularMarketDayLow.toFixed(2)) : undefined,
    week52High: isFiniteNum(meta.fiftyTwoWeekHigh) ? Number(meta.fiftyTwoWeekHigh.toFixed(2)) : undefined,
    week52Low: isFiniteNum(meta.fiftyTwoWeekLow) ? Number(meta.fiftyTwoWeekLow.toFixed(2)) : undefined,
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
    const chunkSize = 10;

    for (let i = 0; i < symbolList.length; i += chunkSize) {
      const chunk = symbolList.slice(i, i + chunkSize);
      const settled = await Promise.allSettled(
        chunk.map(async (sym) => {
          // Fetch 1d intraday; if sparse (e.g. market closed/holiday), fallback to 5d 1h
          let result = await fetchYahooChartRaw(sym, '1d', '15m', 5500);
          const closesCount = (result?.indicators?.quote?.[0]?.close || []).filter(isFiniteNum).length;
          if (!result || closesCount < 2) {
            const fallback5d = await fetchYahooChartRaw(sym, '5d', '1h', 5500);
            if (fallback5d) result = fallback5d;
          }
          if (!result) return null;
          return normalizeQuote(sym, result);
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
    const range = getQueryParam(req.query, 'range') || '1d';
    const interval = getQueryParam(req.query, 'interval') || '15m';

    const result = await fetchYahooChartRaw(singleSymbol.trim(), range, interval, 7000);
    if (!result || !result.meta) {
      res.status(502).json({ error: `Failed to fetch chart data for ${singleSymbol}.` });
      return;
    }

    const quote = normalizeQuote(singleSymbol.trim(), result);
    const timestamps = result.timestamp || [];
    const closes = result.indicators?.quote?.[0]?.close || [];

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
      symbol: singleSymbol.trim(),
      quote,
      meta: result.meta,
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
