import React, { useState } from 'react';
import { useComparison } from '../context/ComparisonContext';
import { formatCurrency, formatPercentage, getRiskStyle } from '../utils/formatters';
import { Tooltip } from './Tooltip';
import { X, Trophy, AlertTriangle, ArrowLeftRight, Calculator, Landmark } from 'lucide-react';

interface ComparisonViewProps {
  onClose: () => void;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({ onClose }) => {
  const { compareList, removeFromCompare, clearCompare } = useComparison();

  // Determine initial simulation investment amount based on currency of compared items
  const isINR = compareList[0]?.currency === 'INR';
  const [investAmount, setInvestAmount] = useState<number>(isINR ? 50000 : 1000);

  if (compareList.length === 0) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full p-6 text-center">
          <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">No assets selected</h3>
          <p className="text-slate-500 dark:text-slate-400 mt-2">Select up to 3 assets to compare them side-by-side.</p>
          <button 
            onClick={onClose} 
            className="mt-6 w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // Helper to find the maximum return among compared items
  const getMaxReturn = (period: 'oneYear' | 'threeYear' | 'fiveYear'): number => {
    return Math.max(...compareList.map(item => item.returns[period]));
  };

  // Helper to find the lowest expense ratio
  const getMinExpenseRatio = (): number => {
    const ratios = compareList
      .map(item => item.expenseRatio)
      .filter((ratio): ratio is number => ratio !== undefined);
    return ratios.length > 0 ? Math.min(...ratios) : -1;
  };

  // Helper to find the lowest PE ratio
  const getMinPeRatio = (): number => {
    const pes = compareList
      .map(item => item.peRatio)
      .filter((pe): pe is number => pe !== undefined);
    return pes.length > 0 ? Math.min(...pes) : -1;
  };

  const maxOneYear = getMaxReturn('oneYear');
  const maxThreeYear = getMaxReturn('threeYear');
  const maxFiveYear = getMaxReturn('fiveYear');
  const minExpense = getMinExpenseRatio();
  const minPe = getMinPeRatio();

  // Slider specs based on currency
  const sliderMin = isINR ? 5000 : 100;
  const sliderMax = isINR ? 500000 : 10000;
  const sliderStep = isINR ? 5000 : 100;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex flex-col justify-end md:justify-center p-0 md:p-6 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-t-3xl md:rounded-3xl shadow-2xl w-full max-w-6xl mx-auto flex flex-col max-h-[95vh] overflow-hidden animate-fade-in">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-900/30 text-blue-400 rounded-lg">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Compare Overview</h2>
              <p className="text-xs text-slate-400">Comparing {compareList.length} asset{compareList.length > 1 ? 's' : ''} side-by-side</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={clearCompare} 
              className="text-xs text-slate-400 hover:text-rose-400 transition cursor-pointer"
            >
              Clear All
            </button>
            <button 
              onClick={onClose} 
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Container */}
        <div className="flex-1 overflow-auto p-6 scroll-smooth">
          
          {/* 1. Comparison Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-6">
            
            {/* Metric Labels (Visible on Desktop) */}
            <div className="hidden md:flex flex-col justify-between py-4 text-slate-400 text-sm font-medium pr-4 border-r border-slate-800">
              <div className="h-28 flex flex-col justify-center">
                <span className="text-xs tracking-wider uppercase text-slate-500">Asset Info</span>
              </div>
              <div className="py-4 border-b border-slate-800">Price</div>
              
              <div className="py-4 border-b border-slate-800 flex items-center justify-between">
                <span>Risk Level</span>
                <Tooltip content="How much the asset's price fluctuates. Low risk means steady but smaller gains. High risk means high potential growth but large price swings." />
              </div>
              
              <div className="py-4 border-b border-slate-800 flex items-center justify-between">
                <span>1-Year Return</span>
                <Tooltip content="The total percentage return over the last 1 year. Positive means you made money; negative means you lost value." />
              </div>
              
              <div className="py-4 border-b border-slate-800 flex items-center justify-between">
                <span>3-Year Return</span>
                <Tooltip content="The total percentage return over the last 3 years. Excellent gauge for medium-term performance." />
              </div>
              
              <div className="py-4 border-b border-slate-800 flex items-center justify-between">
                <span>5-Year Return</span>
                <Tooltip content="The total percentage return over the last 5 years. Shows long-term consistency." />
              </div>
              
              <div className="py-4 border-b border-slate-800 flex items-center justify-between">
                <span>Expense / P/E Ratio</span>
                <Tooltip content="Expense ratio is the annual management fee for funds (lower is better). P/E ratio is price-to-earnings ratio for stocks (lower can indicate better value)." />
              </div>
              
              <div className="py-4">Beginner Description</div>
            </div>

            {/* Compared Assets Grid */}
            {compareList.map((asset) => {
              const risk = getRiskStyle(asset.riskLevel);
              const isOneYearBest = asset.returns.oneYear === maxOneYear && compareList.length > 1;
              const isThreeYearBest = asset.returns.threeYear === maxThreeYear && compareList.length > 1;
              const isFiveYearBest = asset.returns.fiveYear === maxFiveYear && compareList.length > 1;
              const isExpenseBest = asset.expenseRatio !== undefined && asset.expenseRatio === minExpense && compareList.length > 1;
              const isPeBest = asset.peRatio !== undefined && asset.peRatio === minPe && compareList.length > 1;

              return (
                <div 
                  key={asset.id} 
                  className="relative bg-slate-900/40 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col text-slate-100 transition animate-fade-in group"
                >
                  {/* Remove button */}
                  <button 
                    onClick={() => removeFromCompare(asset.id)}
                    className="absolute top-4 right-4 p-1 hover:bg-rose-950/30 hover:text-rose-400 text-slate-500 rounded-full transition cursor-pointer"
                    title="Remove from comparison"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  {/* Product Header */}
                  <div className="h-28 flex flex-col justify-center mb-6">
                    <span className="text-xs uppercase px-2 py-0.5 bg-slate-800 text-slate-400 rounded-md w-fit mb-2 font-semibold">
                      {asset.assetType === 'stock' ? 'Stock' : asset.assetType === 'etf' ? 'ETF' : 'Mutual Fund'}
                    </span>
                    <h3 className="font-bold text-lg leading-snug group-hover:text-blue-400 transition">{asset.name}</h3>
                    <span className="text-sm font-mono text-slate-400 mt-1">{asset.symbol}</span>
                  </div>

                  {/* Price */}
                  <div className="py-4 border-b border-slate-800 flex justify-between items-center">
                    <span className="md:hidden text-slate-400 text-xs font-semibold">Price:</span>
                    <span className="font-bold text-lg">{formatCurrency(asset.price, asset.currency)}</span>
                  </div>

                  {/* Risk Profile */}
                  <div className="py-4 border-b border-slate-800 flex justify-between items-center">
                    <span className="md:hidden text-slate-400 text-xs font-semibold flex items-center gap-1">
                      Risk Level
                      <Tooltip content="How much the asset's price fluctuates. Low risk means steady but smaller gains. High risk means high potential growth but large price swings." />
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${risk.bg} ${risk.text} ${risk.border}`}>
                      {risk.label}
                    </span>
                  </div>

                  {/* 1-Year Returns */}
                  <div className={`py-4 border-b border-slate-800 flex justify-between items-center ${isOneYearBest ? 'bg-emerald-950/15 border-l-2 border-l-emerald-500 px-2' : ''}`}>
                    <span className="md:hidden text-slate-400 text-xs font-semibold flex items-center gap-1">
                      1-Year Return
                      <Tooltip content="The total percentage return over the last 1 year." />
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className={`font-bold ${asset.returns.oneYear >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatPercentage(asset.returns.oneYear)}
                      </span>
                      {isOneYearBest && (
                        <span className="inline-flex items-center text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-semibold gap-0.5">
                          <Trophy className="h-3 w-3 text-amber-400" /> Best
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 3-Year Returns */}
                  <div className={`py-4 border-b border-slate-800 flex justify-between items-center ${isThreeYearBest ? 'bg-emerald-950/15 border-l-2 border-l-emerald-500 px-2' : ''}`}>
                    <span className="md:hidden text-slate-400 text-xs font-semibold flex items-center gap-1">
                      3-Year Return
                      <Tooltip content="The total percentage return over the last 3 years." />
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className={`font-bold ${asset.returns.threeYear >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatPercentage(asset.returns.threeYear)}
                      </span>
                      {isThreeYearBest && (
                        <span className="inline-flex items-center text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-semibold gap-0.5">
                          <Trophy className="h-3 w-3 text-amber-400" /> Best
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 5-Year Returns */}
                  <div className={`py-4 border-b border-slate-800 flex justify-between items-center ${isFiveYearBest ? 'bg-emerald-950/15 border-l-2 border-l-emerald-500 px-2' : ''}`}>
                    <span className="md:hidden text-slate-400 text-xs font-semibold flex items-center gap-1">
                      5-Year Return
                      <Tooltip content="The total percentage return over the last 5 years." />
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className={`font-bold ${asset.returns.fiveYear >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatPercentage(asset.returns.fiveYear)}
                      </span>
                      {isFiveYearBest && (
                        <span className="inline-flex items-center text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-semibold gap-0.5">
                          <Trophy className="h-3 w-3 text-amber-400" /> Best
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Ratios (Expense Ratio or PE Ratio) */}
                  <div className="py-4 border-b border-slate-800 flex justify-between items-center">
                    <span className="md:hidden text-slate-400 text-xs font-semibold flex items-center gap-1">
                      Ratios
                      <Tooltip content="Expense ratio is the annual fee for funds. P/E ratio is price-to-earnings ratio for stocks." />
                    </span>
                    <div>
                      {asset.expenseRatio !== undefined ? (
                        <div className="flex items-center gap-1">
                          <span className="text-slate-400 text-xs mr-1">Expense:</span>
                          <span className={`font-bold text-sm ${isExpenseBest ? 'text-emerald-400' : ''}`}>
                            {asset.expenseRatio}%
                          </span>
                        </div>
                      ) : asset.peRatio !== undefined ? (
                        <div className="flex items-center gap-1">
                          <span className="text-slate-400 text-xs mr-1">P/E:</span>
                          <span className={`font-bold text-sm ${isPeBest ? 'text-emerald-400' : ''}`}>
                            {asset.peRatio}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-500 text-sm">—</span>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  <div className="pt-4 flex flex-col justify-start flex-grow">
                    <span className="md:hidden text-slate-400 text-xs font-semibold mb-1">About:</span>
                    <p className="text-xs text-slate-300 leading-relaxed italic">{asset.description}</p>
                    
                    {/* Beginner tags */}
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {asset.tags.map(tag => (
                        <span key={tag} className="text-[9px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 2. Beginner Math Calculator Slider Panel */}
          <div className="mt-12 pt-8 border-t border-slate-800">
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-3xl p-6">
              
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-950/40 text-emerald-400 rounded-xl">
                    <Calculator className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2 flex-wrap">
                      <span>If I invested Amount 3 Years Ago...</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded-md border border-blue-500/20">
                        Beginner Math Simulator
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Drag the slider to see what your investment would have grown into today based on 3-year performance.
                    </p>
                  </div>
                </div>
                
                <div className="text-right w-full lg:w-auto">
                  <span className="text-xs font-semibold text-slate-400 block lg:inline">Simulation Principal:</span>
                  <span className="text-2xl font-black text-blue-400 ml-2 block lg:inline mt-1 lg:mt-0">
                    {formatCurrency(investAmount, compareList[0]?.currency || 'USD')}
                  </span>
                </div>
              </div>

              {/* Slider Input */}
              <div className="mb-8 px-1">
                <input
                  type="range"
                  min={sliderMin}
                  max={sliderMax}
                  step={sliderStep}
                  value={investAmount}
                  onChange={(e) => setInvestAmount(Number(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 focus:outline-none"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-bold mt-2">
                  <span>{formatCurrency(sliderMin, compareList[0]?.currency || 'USD')}</span>
                  <span>{formatCurrency(sliderMax, compareList[0]?.currency || 'USD')}</span>
                </div>
              </div>

              {/* Calculator Output Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-6">
                
                {/* Labels Column (Desktop) */}
                <div className="hidden md:flex flex-col justify-between py-4 text-slate-400 text-xs font-bold pr-4 border-r border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <Landmark className="h-4.5 w-4.5 text-slate-500" />
                    <span>Selected Asset</span>
                  </div>
                  <div className="py-2 border-b border-slate-800/60">3-Year Growth Rate</div>
                  <div className="py-2 border-b border-slate-800/60">Total Cash Growth</div>
                  <div className="py-2">Final Portfolio Value</div>
                </div>

                {/* Simulated Assets Values */}
                {compareList.map((asset) => {
                  const finalValue = investAmount * (1 + asset.returns.threeYear / 100);
                  const netGain = finalValue - investAmount;
                  const multiplier = (1 + asset.returns.threeYear / 100).toFixed(2);

                  return (
                    <div 
                      key={asset.id} 
                      className="bg-slate-950/30 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between"
                    >
                      {/* Name header */}
                      <div>
                        <span className="text-[10px] font-mono text-slate-500 font-bold uppercase">{asset.symbol}</span>
                        <h4 className="font-bold text-sm text-slate-200 line-clamp-1 mt-0.5">{asset.name}</h4>
                      </div>

                      {/* Return percentage */}
                      <div className="py-2.5 border-b border-slate-800/60 flex justify-between items-center text-xs mt-4">
                        <span className="text-slate-400 md:hidden font-medium">3Y Total Return:</span>
                        <span className="font-extrabold text-emerald-400">
                          {formatPercentage(asset.returns.threeYear)}
                        </span>
                      </div>

                      {/* Cash profit */}
                      <div className="py-2.5 border-b border-slate-800/60 flex justify-between items-center text-xs">
                        <span className="text-slate-400 md:hidden font-medium">Cash Profit:</span>
                        <span className={`font-bold ${netGain >= 0 ? 'text-slate-200' : 'text-rose-400'}`}>
                          {formatCurrency(netGain, asset.currency)}
                        </span>
                      </div>

                      {/* Final amount */}
                      <div className="pt-4 flex justify-between items-baseline md:flex-col md:items-start md:gap-1.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase md:block">Value Today:</span>
                        <div className="text-right md:text-left w-full">
                          <span className="text-xl font-black text-emerald-400 block leading-tight">
                            {formatCurrency(finalValue, asset.currency)}
                          </span>
                          <span className="inline-block text-[9px] font-bold text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded mt-1.5">
                            {multiplier}x multiplier
                          </span>
                        </div>
                      </div>

                    </div>
                  );
                })}

                {/* Placeholder slots for empty columns on desktop */}
                {compareList.length < 3 && Array.from({ length: 3 - compareList.length }).map((_, idx) => (
                  <div 
                    key={idx} 
                    className="hidden md:flex border border-dashed border-slate-800/40 rounded-2xl items-center justify-center p-4 text-xs text-slate-600 font-semibold"
                  >
                    Slot Empty
                  </div>
                ))}

              </div>

            </div>
          </div>

        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/40 flex justify-end">
          <button 
            onClick={onClose} 
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition cursor-pointer"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
