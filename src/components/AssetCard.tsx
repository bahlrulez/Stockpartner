import React from 'react';
import type { FinancialAsset } from '../types/financial';
import { useComparison } from '../context/ComparisonContext';
import { formatCurrency, formatPercentage, getRiskStyle, getReturnColor } from '../utils/formatters';
import { ArrowLeftRight, Check, TrendingUp } from 'lucide-react';

interface AssetCardProps {
  asset: FinancialAsset;
}

export const AssetCard: React.FC<AssetCardProps> = ({ asset }) => {
  const { addToCompare, removeFromCompare, isComparing } = useComparison();
  const comparing = isComparing(asset.id);
  const risk = getRiskStyle(asset.riskLevel);

  const handleCompareClick = () => {
    if (comparing) {
      removeFromCompare(asset.id);
    } else {
      addToCompare(asset);
    }
  };

  return (
    <div className={`glass-panel border-slate-200 bg-white/75 dark:bg-slate-900/60 dark:border-slate-800 rounded-2xl p-5 hover:shadow-xl transition-all duration-300 flex flex-col justify-between group relative overflow-hidden ${comparing ? 'ring-2 ring-blue-500 border-transparent dark:ring-blue-500' : ''
      }`}>

      {/* Glow highlight for selected */}
      {comparing && (
        <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 blur-2xl rounded-full -mr-6 -mt-6 pointer-events-none" />
      )}

      <div>
        {/* Header tags: Asset Type & Risk */}
        <div className="flex justify-between items-center mb-3.5">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-md">
            {asset.assetType === 'stock' ? 'Stock' : asset.assetType === 'etf' ? 'ETF' : 'Mutual Fund'}
          </span>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${risk.bg} ${risk.text} ${risk.border}`}>
            {risk.label}
          </span>
        </div>

        {/* Ticker & Name */}
        <div className="mb-3">
          <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-lg leading-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
            {asset.name}
          </h3>
          <span className="text-xs font-mono font-bold text-slate-400 mt-1 block">
            {asset.symbol}
          </span>
        </div>

        {/* Price & Primary return preview */}
        <div className="flex items-baseline justify-between mb-4 mt-2">
          <span className="text-xl font-black text-slate-800 dark:text-slate-200">
            {formatCurrency(asset.price, asset.currency)}
          </span>
          <span className={`text-sm font-bold flex items-center gap-1 ${getReturnColor(asset.returns.threeYear)}`}>
            <TrendingUp className="h-3.5 w-3.5 inline" /> {formatPercentage(asset.returns.threeYear)} <span className="text-[10px] font-medium text-slate-400">3Y</span>
          </span>
        </div>

        {/* Description (Beginner-friendly) */}
        <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed mb-5 min-h-[40px] italic">
          {asset.description}
        </p>

        {/* Dynamic returns grid (1y, 3y, 5y) */}
        <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-950/20 border border-slate-200 dark:border-slate-800/40 rounded-xl p-2.5 mb-5 text-center">
          <div>
            <div className="text-[9px] text-slate-400 font-bold uppercase mb-0.5">1-Year</div>
            <div className={`text-xs font-extrabold ${getReturnColor(asset.returns.oneYear)}`}>
              {formatPercentage(asset.returns.oneYear)}
            </div>
          </div>
          <div className="border-x border-slate-200 dark:border-slate-800/40">
            <div className="text-[9px] text-slate-400 font-bold uppercase mb-0.5">3-Year</div>
            <div className={`text-xs font-extrabold ${getReturnColor(asset.returns.threeYear)}`}>
              {formatPercentage(asset.returns.threeYear)}
            </div>
          </div>
          <div>
            <div className="text-[9px] text-slate-400 font-bold uppercase mb-0.5">5-Year</div>
            <div className={`text-xs font-extrabold ${getReturnColor(asset.returns.fiveYear)}`}>
              {formatPercentage(asset.returns.fiveYear)}
            </div>
          </div>
        </div>
      </div>

      <div>
        {/* Beginner tags */}
        <div className="flex flex-wrap gap-1 mb-4">
          {asset.tags.map(tag => (
            <span
              key={tag}
              className="text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded font-medium"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Compare / Queue Button */}
        <button
          onClick={handleCompareClick}
          className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${comparing
              ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-500/20'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
        >
          {comparing ? (
            <>
              <Check className="h-3.5 w-3.5 stroke-[3px]" />
              Added to Compare
            </>
          ) : (
            <>
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Compare
            </>
          )}
        </button>
      </div>

    </div>
  );
};
