export type AssetType = 'stock' | 'mutual_fund' | 'etf';

export type MarketRegion = 'india' | 'us' | 'global';

export type RiskLevel = 'low' | 'medium' | 'high';

export type NavSection =
  | 'dashboard'
  | 'market-overview'
  | 'heatmap'
  | 'top-gainers'
  | 'top-losers'
  | 'sector-analysis'
  | 'stocks'
  | 'financials'
  | 'news'
  | 'insights'
  | 'watchlist';

export interface HistoricalReturns {
  oneYear: number;   // Percentage return (e.g., 15.4 for 15.4%)
  threeYear: number; // Percentage return
  fiveYear: number;  // Percentage return
}

export interface FinancialAsset {
  id: string;
  symbol: string;
  name: string;
  assetType: AssetType;
  region: MarketRegion;
  riskLevel: RiskLevel;
  returns: HistoricalReturns;
  description: string;
  tags: string[];          // Beginner-friendly tags (e.g., "Blue Chip", "High Dividend", "Tech Giants")
  price: number;           // Current price
  currency: string;        // 'INR' or 'USD' or 'EUR'
  expenseRatio?: number;   // For Mutual Funds and ETFs (percentage)
  peRatio?: number;        // For Stocks (Price to Earnings ratio)
  dividendYield?: number;  // For dividend tracking (percentage)
  lastUpdated: string;     // ISO timestamp of last update
}

export interface CompareSlot {
  items: FinancialAsset[];
}

export interface MarketIndex {
  id: string;
  symbol: string;
  name: string;
  region: 'india' | 'us';
  value: number;
  change: number;
  percentChange: number;
  sparkline: number[];
  high: number;
  low: number;
  prevClose: number;
}

export interface MarketStock {
  id: string;
  symbol: string;
  name: string;
  sector: string;
  indexMembership: ('NIFTY 50' | 'NIFTY BANK' | 'NIFTY IT' | 'US TECH')[];
  region: 'india' | 'us';
  currency: 'INR' | 'USD';
  price: number;
  change: number;
  percentChange: number;
  marketCapWeight: number; // Relative size in heatmap (1-10)
  marketCapLabel: string;
  volume: string;
  dayHigh: number;
  dayLow: number;
  week52High: number;
  week52Low: number;
  peRatio: number;
  pbRatio: number;
  roe: number;
  dividendYield: number;
  debtToEquity: number;
  sparkline: number[];
  returns: HistoricalReturns;
  riskLevel: RiskLevel;
  description: string;
  quarterlyRevenue: { quarter: string; revenue: number; profit: number }[];
}

export interface SectorBreadthItem {
  id: string;
  name: string;
  advancing: number;
  declining: number;
  neutral: number;
  changePercent: number;
  marketCapShare: number;
  topStock: string;
}

export interface MarketNewsItem {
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

export interface MarketInsightItem {
  id: string;
  region?: 'india' | 'us';
  title: string;
  category: 'Momentum' | 'Sector Rotation' | 'Valuation' | 'Risk Signal';
  sentiment: 'bullish' | 'bearish' | 'neutral';
  summary: string;
  metricLabel: string;
  metricValue: string;
  symbols: string[];
}
