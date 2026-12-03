import React, { createContext, useContext, useEffect, useState } from 'react';

interface WatchlistContextType {
  watchlistIds: string[];
  toggleWatchlist: (id: string) => void;
  isWatchlisted: (id: string) => boolean;
  clearWatchlist: () => void;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

const DEFAULT_WATCHLIST = [
  'mkt-india-reliance',
  'mkt-india-hdfcbank',
  'mkt-india-tcs',
  'mkt-india-bajfinance',
  'mkt-india-icicibank',
];

export const WatchlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [watchlistIds, setWatchlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('stockpartner_watchlist');
      return saved ? JSON.parse(saved) : DEFAULT_WATCHLIST;
    } catch {
      return DEFAULT_WATCHLIST;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('stockpartner_watchlist', JSON.stringify(watchlistIds));
    } catch {
      // Ignore storage errors
    }
  }, [watchlistIds]);

  const toggleWatchlist = (id: string) => {
    setWatchlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  };

  const isWatchlisted = (id: string) => watchlistIds.includes(id);

  const clearWatchlist = () => setWatchlistIds([]);

  return (
    <WatchlistContext.Provider value={{ watchlistIds, toggleWatchlist, isWatchlisted, clearWatchlist }}>
      {children}
    </WatchlistContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useWatchlist = () => {
  const ctx = useContext(WatchlistContext);
  if (!ctx) {
    throw new Error('useWatchlist must be used within a WatchlistProvider');
  }
  return ctx;
};
