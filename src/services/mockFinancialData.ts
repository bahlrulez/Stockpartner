import type { FinancialAsset, MarketRegion } from '../types/financial';

export const mockFinancialAssets: FinancialAsset[] = [
  // --- INDIAN STOCKS ---
  {
    id: 'in-stock-reliance',
    symbol: 'RELIANCE',
    name: 'Reliance Industries Limited',
    assetType: 'stock',
    region: 'india',
    riskLevel: 'medium',
    returns: {
      oneYear: 14.5,
      threeYear: 42.1,
      fiveYear: 98.4
    },
    description: "India's largest company, dominating oil-to-chemicals, retail, and telecommunications (Jio).",
    tags: ['Blue Chip', 'Conglomerate', 'Energy & Retail'],
    price: 2450.00,
    currency: 'INR',
    peRatio: 26.4,
    lastUpdated: '2026-06-03T12:00:00Z'
  },
  {
    id: 'in-stock-tcs',
    symbol: 'TCS',
    name: 'Tata Consultancy Services Limited',
    assetType: 'stock',
    region: 'india',
    riskLevel: 'low',
    returns: {
      oneYear: 8.2,
      threeYear: 28.5,
      fiveYear: 78.2
    },
    description: "A highly stable global IT leader with robust cash flows and consistent dividend payouts.",
    tags: ['IT Services', 'Tata Group', 'Dividend Payer'],
    price: 3850.00,
    currency: 'INR',
    peRatio: 30.1,
    dividendYield: 2.1,
    lastUpdated: '2026-06-03T12:00:00Z'
  },
  {
    id: 'in-stock-infy',
    symbol: 'INFY',
    name: 'Infosys Limited',
    assetType: 'stock',
    region: 'india',
    riskLevel: 'medium',
    returns: {
      oneYear: -4.5,
      threeYear: 18.2,
      fiveYear: 88.5
    },
    description: "A major digital services provider focusing on enterprise software development and cloud consulting.",
    tags: ['IT Services', 'Tech Growth', 'Global Player'],
    price: 1420.00,
    currency: 'INR',
    peRatio: 24.8,
    dividendYield: 2.4,
    lastUpdated: '2026-06-03T12:00:00Z'
  },
  {
    id: 'in-stock-hdfc',
    symbol: 'HDFCBANK',
    name: 'HDFC Bank Limited',
    assetType: 'stock',
    region: 'india',
    riskLevel: 'low',
    returns: {
      oneYear: 6.8,
      threeYear: 12.4,
      fiveYear: 45.2
    },
    description: "India's largest private bank, famous for its conservative risk-management and steady business credit growth.",
    tags: ['Banking', 'Financial Leader', 'Stable Return'],
    price: 1650.00,
    currency: 'INR',
    peRatio: 18.5,
    lastUpdated: '2026-06-03T12:00:00Z'
  },

  // --- INDIAN MUTUAL FUNDS ---
  {
    id: 'in-fund-ppfas',
    symbol: 'PPFAS_FLEXI',
    name: 'Parag Parikh Flexi Cap Fund',
    assetType: 'mutual_fund',
    region: 'india',
    riskLevel: 'medium',
    returns: {
      oneYear: 24.8,
      threeYear: 78.5,
      fiveYear: 135.2
    },
    description: "A highly rated equity fund investing across small/medium/large cap stocks in India and selective US tech giants.",
    tags: ['Flexi Cap', 'Diversified', 'Global Exposure'],
    price: 68.50,
    currency: 'INR',
    expenseRatio: 0.72,
    lastUpdated: '2026-06-03T12:00:00Z'
  },
  {
    id: 'in-fund-sbiblue',
    symbol: 'SBI_BLUE',
    name: 'SBI Bluechip Fund',
    assetType: 'mutual_fund',
    region: 'india',
    riskLevel: 'low',
    returns: {
      oneYear: 18.2,
      threeYear: 55.4,
      fiveYear: 92.8
    },
    description: "An equity mutual fund focusing primarily on large, established companies in India with strong market positions.",
    tags: ['Large Cap', 'SBI Mutual Fund', 'Beginner Choice'],
    price: 85.20,
    currency: 'INR',
    expenseRatio: 0.85,
    lastUpdated: '2026-06-03T12:00:00Z'
  },

  // --- US STOCKS ---
  {
    id: 'us-stock-apple',
    symbol: 'AAPL',
    name: 'Apple Inc.',
    assetType: 'stock',
    region: 'us',
    riskLevel: 'low',
    returns: {
      oneYear: 18.5,
      threeYear: 52.4,
      fiveYear: 245.8
    },
    description: "A global technology giant known for high-margin consumer electronics, hardware ecosystem, and services.",
    tags: ['Consumer Tech', 'Hardware Leader', 'Mega Cap'],
    price: 182.50,
    currency: 'USD',
    peRatio: 28.5,
    dividendYield: 0.52,
    lastUpdated: '2026-06-03T12:00:00Z'
  },
  {
    id: 'us-stock-microsoft',
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    assetType: 'stock',
    region: 'us',
    riskLevel: 'low',
    returns: {
      oneYear: 28.4,
      threeYear: 72.8,
      fiveYear: 210.5
    },
    description: "A software titan leading in cloud platforms (Azure) and productivity suites, backed by major AI investments.",
    tags: ['Enterprise Software', 'Cloud Leader', 'AI Engine'],
    price: 415.00,
    currency: 'USD',
    peRatio: 36.2,
    dividendYield: 0.72,
    lastUpdated: '2026-06-03T12:00:00Z'
  },
  {
    id: 'us-stock-tesla',
    symbol: 'TSLA',
    name: 'Tesla, Inc.',
    assetType: 'stock',
    region: 'us',
    riskLevel: 'high',
    returns: {
      oneYear: -18.2,
      threeYear: -32.5,
      fiveYear: 480.2
    },
    description: "A clean energy pioneer and market leader in electric vehicles, known for massive price swings and high growth expectations.",
    tags: ['Electric Vehicles', 'Clean Energy', 'High Volatility'],
    price: 175.00,
    currency: 'USD',
    peRatio: 64.1,
    lastUpdated: '2026-06-03T12:00:00Z'
  },
  {
    id: 'us-stock-nvidia',
    symbol: 'NVDA',
    name: 'Nvidia Corporation',
    assetType: 'stock',
    region: 'us',
    riskLevel: 'high',
    returns: {
      oneYear: 195.4,
      threeYear: 480.2,
      fiveYear: 1850.4
    },
    description: "Designers of specialized AI graphics chips and hardware computing platforms that power global artificial intelligence.",
    tags: ['AI Hardware', 'Semiconductors', 'Hyper Growth'],
    price: 900.00,
    currency: 'USD',
    peRatio: 74.9,
    lastUpdated: '2026-06-03T12:00:00Z'
  },

  // --- US ETFS ---
  {
    id: 'us-etf-voo',
    symbol: 'VOO',
    name: 'Vanguard S&P 500 ETF',
    assetType: 'etf',
    region: 'us',
    riskLevel: 'low',
    returns: {
      oneYear: 22.4,
      threeYear: 32.5,
      fiveYear: 85.6
    },
    description: "A low-cost index fund that holds shares in the 500 largest US companies, mirroring US market performance.",
    tags: ['Index Tracker', 'Diversified US', 'Low Expense'],
    price: 475.00,
    currency: 'USD',
    expenseRatio: 0.03,
    dividendYield: 1.34,
    lastUpdated: '2026-06-03T12:00:00Z'
  },
  {
    id: 'us-etf-qqq',
    symbol: 'QQQ',
    name: 'Invesco QQQ Trust',
    assetType: 'etf',
    region: 'us',
    riskLevel: 'medium',
    returns: {
      oneYear: 35.8,
      threeYear: 42.1,
      fiveYear: 138.4
    },
    description: "An ETF tracking the Nasdaq-100 index, delivering strong exposure to top technology and high-growth corporations.",
    tags: ['Nasdaq Tracker', 'Tech Heavy', 'Growth Focused'],
    price: 438.00,
    currency: 'USD',
    expenseRatio: 0.20,
    dividendYield: 0.55,
    lastUpdated: '2026-06-03T12:00:00Z'
  }
];

export const getAssetsByRegion = (region: MarketRegion) => {
  return mockFinancialAssets.filter(asset => asset.region === region);
};

export const getAssetById = (id: string) => {
  return mockFinancialAssets.find(asset => asset.id === id);
};
