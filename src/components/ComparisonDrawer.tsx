import React from 'react';
import { useComparison } from '../context/ComparisonContext';
import { X, ArrowLeftRight, Sparkles } from 'lucide-react';

interface ComparisonDrawerProps {
  onOpenCompare: () => void;
}

export const ComparisonDrawer: React.FC<ComparisonDrawerProps> = ({ onOpenCompare }) => {
  const { compareList, removeFromCompare, clearCompare } = useComparison();

  if (compareList.length === 0) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-slate-900 border-t border-slate-800 shadow-2xl p-4 animate-fade-in">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Left section: count & info */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-900/30 text-blue-400 rounded-lg hidden sm:block">
            <ArrowLeftRight className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-semibold text-white text-sm flex items-center gap-1.5">
              Comparison Queue
              <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                {compareList.length}/3
              </span>
            </h4>
            <p className="text-xs text-slate-400">Select up to 3 assets for side-by-side comparison</p>
          </div>
        </div>

        {/* Middle section: selected asset tags */}
        <div className="flex flex-wrap justify-center gap-2 max-w-xl">
          {compareList.map((asset) => (
            <div 
              key={asset.id} 
              className="flex items-center gap-2 bg-slate-800 border border-slate-700 text-slate-200 px-3 py-1.5 rounded-xl text-xs font-medium hover:border-slate-600 transition"
            >
              <div className="flex flex-col items-start">
                <span className="font-bold text-white leading-tight">{asset.symbol}</span>
                <span className="text-[9px] text-slate-400 leading-tight truncate max-w-[100px]">{asset.name}</span>
              </div>
              <button 
                onClick={() => removeFromCompare(asset.id)}
                className="p-0.5 hover:bg-slate-700 text-slate-400 hover:text-white rounded-full transition cursor-pointer"
                title={`Remove ${asset.symbol}`}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          
          {compareList.length < 3 && (
            <div className="border border-dashed border-slate-700 text-slate-500 rounded-xl px-4 py-2 text-xs flex items-center justify-center font-medium">
              + Add {3 - compareList.length} more
            </div>
          )}
        </div>

        {/* Right section: actions */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button 
            onClick={clearCompare} 
            className="flex-1 sm:flex-initial text-xs text-slate-400 hover:text-slate-200 py-2.5 px-3 transition cursor-pointer"
          >
            Clear
          </button>
          
          <button 
            onClick={onOpenCompare}
            disabled={compareList.length < 2}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition shadow-md cursor-pointer ${
              compareList.length >= 2 
                ? 'bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer hover:shadow-blue-900/30' 
                : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Compare Assets
          </button>
        </div>

      </div>
    </div>
  );
};
