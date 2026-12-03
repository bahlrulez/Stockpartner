import React, { useMemo, useState } from 'react';
import type { MarketStock, SectorBreadthItem } from '../../types/financial';
import { DonutChart } from '../charts/DonutChart';

interface SectorAnalysisViewProps {
  sectors: SectorBreadthItem[];
  stocks: MarketStock[];
  onSelectStock: (stock: MarketStock) => void;
  initialSector?: string | null;
}

export const SectorAnalysisView: React.FC<SectorAnalysisViewProps> = ({
  sectors,
  stocks,
  onSelectStock,
  initialSector,
}) => {
  const [selectedSector, setSelectedSector] = useState<string>(initialSector || sectors[0]?.name || 'Nifty Bank');

  const overallAdvancingPct = useMemo(() => {
    const totals = sectors.reduce(
      (acc, s) => {
        acc.adv += s.advancing;
        acc.all += s.advancing + s.declining + s.neutral;
        return acc;
      },
      { adv: 0, all: 0 }
    );
    return Math.round((totals.adv / (totals.all || 1)) * 100);
  }, [sectors]);

  const sectorStocks = useMemo(() => {
    const key = selectedSector.toLowerCase();
    return stocks.filter(
      (s) =>
        s.sector.toLowerCase().includes(key) ||
        key.includes(s.sector.toLowerCase()) ||
        (key.includes('energy') && s.sector.toLowerCase().includes('energy')) ||
        (key.includes('financial') && s.sector.toLowerCase().includes('financial'))
    );
  }, [stocks, selectedSector]);

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">Sector Analysis</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Inspect advance/decline breadth, index weights, and constituent stocks across major sectors.
        </p>
      </div>

      {/* Top Sector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {sectors.map((sec) => {
          const total = sec.advancing + sec.declining + sec.neutral || 1;
          const advPct = Math.round((sec.advancing / total) * 100);
          const pos = sec.changePercent >= 0;
          const active = selectedSector === sec.name;

          return (
            <button
              key={sec.id}
              onClick={() => setSelectedSector(sec.name)}
              className={`text-left rounded-xl p-4 border transition cursor-pointer ${
                active
                  ? 'bg-blue-600/10 border-blue-500/60 dark:bg-[#10203d]'
                  : 'bg-white dark:bg-[#0d1422] border-slate-200 dark:border-[#1b2538] hover:border-slate-300 dark:hover:border-[#2a3954]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white">{sec.name}</span>
                <span
                  className={`text-xs font-mono font-bold tabular-nums ${
                    pos ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {pos ? '+' : ''}
                  {sec.changePercent.toFixed(2)}%
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="text-emerald-500">{sec.advancing} Adv</span>
                <span className="text-rose-500">{sec.declining} Dec</span>
                <span className="text-slate-400">{advPct}% Bullish</span>
              </div>

              <div className="mt-2 h-1.5 bg-slate-200 dark:bg-[#172133] rounded-full overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full"
                  style={{ width: `${(sec.advancing / total) * 100}%` }}
                />
                <div
                  className="bg-rose-500 h-full"
                  style={{ width: `${(sec.declining / total) * 100}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Sector Constituents + Aggregate Breadth */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-5 flex flex-col items-center justify-center text-center">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
            Aggregate Sector Breadth
          </h3>
          <DonutChart advancingPercent={overallAdvancingPct} size={156} strokeWidth={15} />
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
            Select any sector card above to filter constituent stocks and inspect intraday leadership.
          </p>
        </div>

        <div className="lg:col-span-8 bg-white dark:bg-[#0d1422] border border-slate-200 dark:border-[#1b2538] rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {selectedSector} Constituents ({sectorStocks.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {sectorStocks.map((st) => {
              const pos = st.percentChange >= 0;
              const sym = st.currency === 'INR' ? '₹' : '$';
              return (
                <button
                  key={st.id}
                  onClick={() => onSelectStock(st)}
                  className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-[#090e18] border border-slate-200 dark:border-[#192338] hover:border-blue-500/50 transition text-left cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{st.symbol}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                      {st.name}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums text-xs">
                    <div className="text-slate-900 dark:text-white font-semibold">
                      {sym}
                      {st.price.toFixed(2)}
                    </div>
                    <div className={pos ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                      {pos ? '+' : ''}
                      {st.percentChange.toFixed(2)}%
                    </div>
                  </div>
                </button>
              );
            })}
            {sectorStocks.length === 0 && (
              <p className="text-xs text-slate-500 col-span-2 py-6 text-center">
                No constituents loaded for this sector filter.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
