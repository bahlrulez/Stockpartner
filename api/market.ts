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

export interface NormalizedQuote {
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
  source: 'realtime' | 'delayed';
}

interface NseAllIndexItem {
  index?: string;
  last?: number;
  previousClose?: number;
  variation?: number;
  percentChange?: number;
  open?: number;
  high?: number;
  low?: number;
  yearHigh?: number;
  yearLow?: number;
}

interface NseEquityItem {
  symbol?: string;
  lastPrice?: number;
  previousClose?: number;
  change?: number;
  pChange?: number;
  dayHigh?: number;
  dayLow?: number;
  yearHigh?: number;
  yearLow?: number;
  totalTradedVolume?: number;
  meta?: {
    companyName?: string;
  };
}

interface BseSensexItem {
  indxnm?: string;
  ltp?: string | number;
  chg?: string | number;
  perchg?: string | number;
  Prev_Close?: string | number;
  High?: string | number;
  Low?: string | number;
}

const parseCommaNumber = (val: unknown): number | undefined => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : undefined;
  if (typeof val === 'string') {
    const cleaned = val.replace(/,/g, '').trim();
    if (!cleaned || cleaned === '-') return undefined;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : undefined;
  }
  return undefined;
};

async function fetchBseSensexRealtime(timeoutMs = 3500): Promise<NormalizedQuote | null> {
  const endpoints = [
    'https://api.bseindia.com/RealTimeBseIndiaAPI/api/GetSensexData/w',
    'https://api.bseindia.com/BseIndiaAPI/api/GetSensexData/w',
  ];

  for (const url of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, {
        headers: {
          'User-Agent': BROWSER_HEADERS['User-Agent'],
          Accept: 'application/json, text/plain, */*',
          Origin: 'https://www.bseindia.com',
          Referer: 'https://www.bseindia.com/',
        },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!resp.ok) continue;

      const text = await resp.text();
      if (!text || text.trim().startsWith('<')) continue;
      const parsed = JSON.parse(text) as BseSensexItem[];
      const row = Array.isArray(parsed) ? parsed[0] : undefined;
      if (!row) continue;

      const price = parseCommaNumber(row.ltp);
      if (!price || price <= 0) continue;

      const prevClose = parseCommaNumber(row.Prev_Close) ?? price;
      const change = parseCommaNumber(row.chg) ?? Number((price - prevClose).toFixed(2));
      const percentChange =
        parseCommaNumber(row.perchg) ??
        (prevClose > 0 ? Number(((change / prevClose) * 100).toFixed(2)) : 0);

      return {
        symbol: '^BSESN',
        name: 'SENSEX',
        currency: 'INR',
        price: Number(price.toFixed(2)),
        previousClose: Number(prevClose.toFixed(2)),
        change: Number(change.toFixed(2)),
        percentChange: Number(percentChange.toFixed(2)),
        dayHigh: parseCommaNumber(row.High),
        dayLow: parseCommaNumber(row.Low),
        sparkline: [Number(prevClose.toFixed(2)), Number(price.toFixed(2))],
        source: 'realtime',
      };
    } catch {
      clearTimeout(timer);
    }
  }

  return null;
}

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
};

const isFiniteNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const isIndianTicker = (symbol: string): boolean => {
  const s = symbol.toUpperCase();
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

const YAHOO_TO_NSE_INDEX: Record<string, string> = {
  '^NSEI': 'NIFTY 50',
  '^NSEBANK': 'NIFTY BANK',
  '^CNXIT': 'NIFTY IT',
  'NIFTY_MIDCAP_100.NS': 'NIFTY MIDCAP 100',
  '^CNXSC': 'NIFTY SMALLCAP 100',
};

async function fetchNseSessionCookie(timeoutMs = 3000): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch('https://www.nseindia.com', {
      headers: {
        'User-Agent': BROWSER_HEADERS['User-Agent'],
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) return null;

    const headersObj = resp.headers as Headers & { getSetCookie?: () => string[] };
    const rawCookies = headersObj.getSetCookie
      ? headersObj.getSetCookie()
      : [resp.headers.get('set-cookie')].filter((c): c is string => Boolean(c));

    const cookieHeader = rawCookies.map((c) => c.split(';')[0].trim()).filter(Boolean).join('; ');
    return cookieHeader || null;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function fetchNseJson<T>(url: string, cookie: string, timeoutMs = 3500): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      headers: {
        'User-Agent': BROWSER_HEADERS['User-Agent'],
        Accept: 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        Referer: 'https://www.nseindia.com/',
        Cookie: cookie,
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) return null;
    const text = await resp.text();
    if (!text || text.trim().startsWith('<')) return null;
    return JSON.parse(text) as T;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function fetchNseRealtimeQuotes(
  requestedSymbols: string[]
): Promise<Record<string, NormalizedQuote>> {
  const quotes: Record<string, NormalizedQuote> = {};
  const needsIndices = requestedSymbols.some((s) => Boolean(YAHOO_TO_NSE_INDEX[s]));
  const nsStocks = requestedSymbols.filter(
    (s) => s.toUpperCase().endsWith('.NS') && s !== 'NIFTY_MIDCAP_100.NS'
  );

  if (!needsIndices && nsStocks.length === 0) return quotes;

  const cookie = await fetchNseSessionCookie(3000);
  if (!cookie) return quotes;

  const requests: Promise<void>[] = [];

  if (needsIndices) {
    requests.push(
      fetchNseJson<{ data?: NseAllIndexItem[] }>(
        'https://www.nseindia.com/api/allIndices',
        cookie,
        3500
      ).then((payload) => {
        const list = payload?.data;
        if (!Array.isArray(list)) return;

        for (const [ySym, nseName] of Object.entries(YAHOO_TO_NSE_INDEX)) {
          if (!requestedSymbols.includes(ySym)) continue;
          const match = list.find((item) => item.index === nseName);
          if (!match || !isFiniteNum(match.last) || match.last <= 0) continue;

          const price = Number(match.last.toFixed(2));
          const prev = isFiniteNum(match.previousClose) && match.previousClose > 0
            ? Number(match.previousClose.toFixed(2))
            : price;
          const change = isFiniteNum(match.variation)
            ? Number(match.variation.toFixed(2))
            : Number((price - prev).toFixed(2));
          const percentChange = isFiniteNum(match.percentChange)
            ? Number(match.percentChange.toFixed(2))
            : prev > 0
            ? Number(((change / prev) * 100).toFixed(2))
            : 0;

          quotes[ySym] = {
            symbol: ySym,
            name: nseName,
            currency: 'INR',
            price,
            previousClose: prev,
            change,
            percentChange,
            dayHigh: isFiniteNum(match.high) ? Number(match.high.toFixed(2)) : undefined,
            dayLow: isFiniteNum(match.low) ? Number(match.low.toFixed(2)) : undefined,
            week52High: isFiniteNum(match.yearHigh) ? Number(match.yearHigh.toFixed(2)) : undefined,
            week52Low: isFiniteNum(match.yearLow) ? Number(match.yearLow.toFixed(2)) : undefined,
            sparkline: [prev, price],
            source: 'realtime',
          };
        }
      })
    );
  }

  if (nsStocks.length > 0) {
    const requestedSet = new Set(nsStocks.map((s) => s.toUpperCase()));
    const nseIndexEndpoints = [
      'https://www.nseindia.com/api/equity-stockIndices?index=NIFTY%2050',
      'https://www.nseindia.com/api/equity-stockIndices?index=NIFTY%20BANK',
      'https://www.nseindia.com/api/equity-stockIndices?index=NIFTY%20IT',
    ];

    for (const url of nseIndexEndpoints) {
      requests.push(
        fetchNseJson<{ data?: NseEquityItem[] }>(url, cookie, 3500).then((payload) => {
          const rows = payload?.data;
          if (!Array.isArray(rows)) return;

          for (const row of rows) {
            if (!row.symbol) continue;
            const ySym = `${row.symbol.toUpperCase()}.NS`;
            if (!requestedSet.has(ySym) || quotes[ySym]) continue;
            if (!isFiniteNum(row.lastPrice) || row.lastPrice <= 0) continue;

            const price = Number(row.lastPrice.toFixed(2));
            const prev = isFiniteNum(row.previousClose) && row.previousClose > 0
              ? Number(row.previousClose.toFixed(2))
              : price;
            const change = isFiniteNum(row.change)
              ? Number(row.change.toFixed(2))
              : Number((price - prev).toFixed(2));
            const percentChange = isFiniteNum(row.pChange)
              ? Number(row.pChange.toFixed(2))
              : prev > 0
              ? Number(((change / prev) * 100).toFixed(2))
              : 0;

            quotes[ySym] = {
              symbol: ySym,
              name: row.meta?.companyName || row.symbol,
              currency: 'INR',
              price,
              previousClose: prev,
              change,
              percentChange,
              dayHigh: isFiniteNum(row.dayHigh) ? Number(row.dayHigh.toFixed(2)) : undefined,
              dayLow: isFiniteNum(row.dayLow) ? Number(row.dayLow.toFixed(2)) : undefined,
              week52High: isFiniteNum(row.yearHigh) ? Number(row.yearHigh.toFixed(2)) : undefined,
              week52Low: isFiniteNum(row.yearLow) ? Number(row.yearLow.toFixed(2)) : undefined,
              volume: isFiniteNum(row.totalTradedVolume) ? row.totalTradedVolume : undefined,
              sparkline: [prev, price],
              source: 'realtime',
            };
          }
        })
      );
    }
  }

  await Promise.allSettled(requests);
  return quotes;
}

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
    // Yahoo Finance Indian tickers carry ~15m exchange delay; US Yahoo tickers are real-time
    source: isIndianTicker(symbol) ? 'delayed' : 'realtime',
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

interface ParsedNewsItem {
  id: string;
  region: 'india' | 'us';
  time: string;
  relativeTime: string;
  title: string;
  summary: string;
  category: 'Markets' | 'Banking' | 'IT' | 'Tech' | 'Global' | 'Pharma' | 'Auto' | 'Economy';
  sentiment: 'bullish' | 'bearish' | 'neutral';
  source: string;
  relatedSymbols: string[];
  url?: string;
}

const decodeXmlEntities = (str: string): string =>
  str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

const formatRelativeTime = (dateMs: number): string => {
  const diffMin = Math.max(1, Math.round((Date.now() - dateMs) / 60000));
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr${diffHr > 1 ? 's' : ''} ago`;
  const diffDay = Math.round(diffHr / 24);
  return diffDay === 1 ? '1 day ago' : `${diffDay} days ago`;
};

const inferCategoryAndSentiment = (
  text: string,
  region: 'india' | 'us'
): {
  category: ParsedNewsItem['category'];
  sentiment: ParsedNewsItem['sentiment'];
} => {
  const lower = text.toLowerCase();

  let category: ParsedNewsItem['category'] = 'Markets';
  if (/bank|rbi|fed|rate|treasury|credit|lender/.test(lower)) {
    category = region === 'india' ? 'Banking' : 'Economy';
  } else if (/\bai\b|nvidia|semiconductor|tech|software|cloud|apple|microsoft|it /.test(lower)) {
    category = region === 'india' ? 'IT' : 'Tech';
  } else if (/inflation|gdp|fii|jobs|payroll|macro|economy/.test(lower)) {
    category = 'Economy';
  } else if (/pharma|health|drug/.test(lower)) {
    category = 'Pharma';
  } else if (/auto|ev|tesla|motors/.test(lower)) {
    category = 'Auto';
  } else if (/global|europe|china|asia/.test(lower)) {
    category = 'Global';
  }

  let sentiment: ParsedNewsItem['sentiment'] = 'neutral';
  if (/surge|gain|rally|rise|jump|higher|record|strong|beat|rebound|upgrade|buy/.test(lower)) {
    sentiment = 'bullish';
  } else if (/fall|drop|decline|slump|pressure|lower|weak|fear|warning|cut|miss|slide/.test(lower)) {
    sentiment = 'bearish';
  }

  return { category, sentiment };
};

async function fetchYahooRssNews(regionParam: 'IN' | 'US'): Promise<ParsedNewsItem[]> {
  const isIndia = regionParam === 'IN';
  const rssUrl = isIndia
    ? 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5ENSEI,%5EBSESN,RELIANCE.NS,TCS.NS,HDFCBANK.NS&region=IN&lang=en-IN'
    : 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5EGSPC,%5EIXIC,%5EDJI,NVDA,AAPL&region=US&lang=en-US';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const resp = await fetch(rssUrl, {
      headers: { ...BROWSER_HEADERS, Accept: 'application/rss+xml, application/xml, text/xml' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) return [];
    const xml = await resp.text();

    const itemMatches = Array.from(xml.matchAll(/<item>([\s\S]*?)<\/item>/g)).slice(0, 8);
    const items: ParsedNewsItem[] = [];

    for (let idx = 0; idx < itemMatches.length; idx++) {
      const block = itemMatches[idx][1];
      const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
      const descMatch = block.match(/<description>([\s\S]*?)<\/description>/);
      const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
      const pubMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);

      const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : '';
      if (!title) continue;

      const summary = descMatch ? decodeXmlEntities(descMatch[1]) : title;
      const link = linkMatch ? decodeXmlEntities(linkMatch[1]) : undefined;
      const pubDateMs = pubMatch ? Date.parse(decodeXmlEntities(pubMatch[1])) : Date.now();
      const validMs = Number.isFinite(pubDateMs) ? pubDateMs : Date.now();

      const tz = isIndia ? 'Asia/Kolkata' : 'America/New_York';
      const timeLabel = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(new Date(validMs));

      const { category, sentiment } = inferCategoryAndSentiment(
        `${title} ${summary}`,
        isIndia ? 'india' : 'us'
      );

      const candidateSymbols = isIndia
        ? ['RELIANCE', 'TCS', 'HDFCBANK', 'ICICIBANK', 'INFY']
        : ['NVDA', 'AAPL', 'MSFT', 'AMZN', 'TSLA'];
      const relatedSymbols = candidateSymbols.filter((sym) =>
        title.toUpperCase().includes(sym)
      );

      items.push({
        id: `rss-${regionParam.toLowerCase()}-${idx}-${validMs}`,
        region: isIndia ? 'india' : 'us',
        time: timeLabel,
        relativeTime: formatRelativeTime(validMs),
        title,
        summary: summary.length > 220 ? `${summary.slice(0, 217)}...` : summary,
        category,
        sentiment,
        source: 'Yahoo Finance',
        relatedSymbols:
          relatedSymbols.length > 0
            ? relatedSymbols
            : isIndia
            ? ['RELIANCE', 'HDFCBANK']
            : ['NVDA', 'AAPL'],
        url: link,
      });
    }

    return items;
  } catch {
    clearTimeout(timer);
    return [];
  }
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Cache-Control', 's-maxage=5, stale-while-revalidate=10');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  const symbolsParam = getQueryParam(req.query, 'symbols');
  const singleSymbol = getQueryParam(req.query, 'symbol');
  const newsParam = getQueryParam(req.query, 'news');

  // Mode 0: Region-aware Live RSS Market News (?news=IN|US)
  if (newsParam) {
    const normalized = newsParam.trim().toUpperCase() === 'US' ? 'US' : 'IN';
    const items = await fetchYahooRssNews(normalized);
    if (items.length === 0) {
      res.status(502).json({
        error: `Unable to fetch ${normalized} news headlines from Yahoo RSS.`,
        news: [],
        fetchedAt: new Date().toISOString(),
      });
      return;
    }
    res.status(200).json({
      region: normalized,
      news: items,
      fetchedAt: new Date().toISOString(),
    });
    return;
  }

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

    const hasIndianSymbols = symbolList.some(isIndianTicker);
    const wantsSensex = symbolList.includes('^BSESN');

    const [nseQuotes, sensexQuote] = await Promise.all([
      hasIndianSymbols ? fetchNseRealtimeQuotes(symbolList) : Promise.resolve({} as Record<string, NormalizedQuote>),
      wantsSensex ? fetchBseSensexRealtime(3500) : Promise.resolve(null),
    ]);

    const quotes: Record<string, NormalizedQuote> = { ...nseQuotes };
    if (sensexQuote) {
      quotes['^BSESN'] = sensexQuote;
    }
    // Still fetch Yahoo sparklines for NSE-matched symbols if missing intraday curve,
    // and full Yahoo quotes for ^BSESN, US tickers, or any Indian ticker NSE didn't cover.
    const remainingSymbols = symbolList.filter((sym) => !quotes[sym]);
    const chunkSize = 8;

    for (let i = 0; i < remainingSymbols.length; i += chunkSize) {
      const chunk = remainingSymbols.slice(i, i + chunkSize);
      const settled = await Promise.allSettled(
        chunk.map(async (sym) => {
          const [dailyResult, intradayResult] = await Promise.all([
            fetchYahooChartRaw(sym, '5d', '1d', 5000),
            fetchYahooChartRaw(sym, '1d', '5m', 4500),
          ]);

          if (!dailyResult) return null;

          let sparkResult = intradayResult;
          const intradayCount = (sparkResult?.indicators?.quote?.[0]?.close || []).filter(
            isFiniteNum
          ).length;
          if (!sparkResult || intradayCount < 4) {
            const hourly5d = await fetchYahooChartRaw(sym, '5d', '1h', 4000);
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
        error: 'Unable to fetch quotes from NSE India or Yahoo Finance upstream.',
        quotes: {},
        fetchedAt: new Date().toISOString(),
      });
      return;
    }

    const realtimeCount = Object.values(quotes).filter((q) => q.source === 'realtime').length;
    const delayedCount = count - realtimeCount;
    const feedSource: 'realtime' | 'delayed' =
      realtimeCount >= delayedCount ? 'realtime' : 'delayed';

    res.status(200).json({
      quotes,
      count,
      feedSource,
      fetchedAt: new Date().toISOString(),
    });
    return;
  }

  // Mode 2: Single Symbol Historical Chart (?symbol=RELIANCE.NS&range=5y&interval=1d)
  if (singleSymbol) {
    const sym = singleSymbol.trim();
    const range = getQueryParam(req.query, 'range') || '1d';
    const interval = getQueryParam(req.query, 'interval') || '15m';

    const [chartResult, dailyResult, nseQuotes, sensexQuote] = await Promise.all([
      fetchYahooChartRaw(sym, range, interval, 6500),
      range === '5d' && interval === '1d'
        ? Promise.resolve(null)
        : fetchYahooChartRaw(sym, '5d', '1d', 4500),
      isIndianTicker(sym) && sym !== '^BSESN'
        ? fetchNseRealtimeQuotes([sym])
        : Promise.resolve({} as Record<string, NormalizedQuote>),
      sym === '^BSESN' ? fetchBseSensexRealtime(3500) : Promise.resolve(null),
    ]);

    const realtimeQuote = sensexQuote || nseQuotes[sym];
    if (!chartResult && !realtimeQuote) {
      res.status(502).json({ error: `Failed to fetch chart data for ${sym}.` });
      return;
    }

    const yahooQuote = chartResult
      ? normalizeDailyQuote(sym, dailyResult || chartResult, chartResult)
      : null;

    const quote = realtimeQuote
      ? {
          ...realtimeQuote,
          sparkline:
            yahooQuote && yahooQuote.sparkline.length >= 4
              ? [...yahooQuote.sparkline.slice(0, -1), realtimeQuote.price]
              : realtimeQuote.sparkline,
        }
      : yahooQuote;

    const timestamps = chartResult?.timestamp || [];
    const closes = chartResult?.indicators?.quote?.[0]?.close || [];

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
      meta: chartResult?.meta,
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
