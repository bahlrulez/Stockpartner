import React, { createContext, useContext, useState } from 'react';
import type { FinancialAsset } from '../types/financial';

interface ComparisonContextType {
  compareList: FinancialAsset[];
  addToCompare: (asset: FinancialAsset) => boolean; // returns true if added successfully
  removeFromCompare: (id: string) => void;
  clearCompare: () => void;
  isComparing: (id: string) => boolean;
}

const ComparisonContext = createContext<ComparisonContextType | undefined>(undefined);

export const ComparisonProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [compareList, setCompareList] = useState<FinancialAsset[]>(() => {
    try {
      const saved = localStorage.getItem('stockpartner_compare');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Save to local storage on change
  const saveCompareList = (newList: FinancialAsset[]) => {
    setCompareList(newList);
    localStorage.setItem('stockpartner_compare', JSON.stringify(newList));
  };

  const addToCompare = (asset: FinancialAsset): boolean => {
    // Check if already in the list
    if (compareList.some(item => item.id === asset.id)) {
      return false;
    }
    // Limit to 3 items maximum for side-by-side comparison
    if (compareList.length >= 3) {
      alert("You can compare up to 3 items at a time.");
      return false;
    }
    // Ensure comparing same currency/region for fairness (optional, but let's allow multi-region with clear warning or restrict)
    if (compareList.length > 0 && compareList[0].region !== asset.region) {
      const confirmDiff = window.confirm(
        `You are comparing a ${asset.region.toUpperCase()} asset with a ${compareList[0].region.toUpperCase()} asset. Note that they use different currencies (${asset.currency} vs ${compareList[0].currency}). Proceed?`
      );
      if (!confirmDiff) return false;
    }

    const newList = [...compareList, asset];
    saveCompareList(newList);
    return true;
  };

  const removeFromCompare = (id: string) => {
    const newList = compareList.filter(item => item.id !== id);
    saveCompareList(newList);
  };

  const clearCompare = () => {
    saveCompareList([]);
  };

  const isComparing = (id: string) => {
    return compareList.some(item => item.id === id);
  };

  return (
    <ComparisonContext.Provider value={{
      compareList,
      addToCompare,
      removeFromCompare,
      clearCompare,
      isComparing
    }}>
      {children}
    </ComparisonContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useComparison = () => {
  const context = useContext(ComparisonContext);
  if (!context) {
    throw new Error('useComparison must be used within a ComparisonProvider');
  }
  return context;
};
