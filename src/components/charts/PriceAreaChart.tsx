import React, { useId, useState } from 'react';

interface PriceAreaChartProps {
  data: number[];
  labels?: string[];
  positive: boolean;
  currency: string;
  height?: number;
}

export const PriceAreaChart: React.FC<PriceAreaChartProps> = ({
  data,
  labels,
  positive,
  currency,
  height = 200,
}) => {
  const gradientId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length < 2) return null;

  const width = 560;
  const padX = 8;
  const padY = 16;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((val, i) => {
    const x = padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = height - padY - ((val - min) / range) * (height - padY * 2);
    return { x, y, val };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;
  const strokeColor = positive ? '#22c55e' : '#ef4444';

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];
  const sym = currency === 'INR' ? '₹' : '$';

  return (
    <div className="relative w-full select-none">
      <div className="flex items-center justify-between text-xs mb-2">
        <span className="text-slate-500 dark:text-slate-400">
          {hoverIdx !== null && labels?.[hoverIdx] ? labels[hoverIdx] : 'Latest'}
        </span>
        <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
          {sym}{activePoint.val.toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible cursor-crosshair"
        style={{ height }}
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = (e.clientX - rect.left) / rect.width;
          const idx = Math.max(0, Math.min(data.length - 1, Math.round(relX * (data.length - 1))));
          setHoverIdx(idx);
        }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.32" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {[0.2, 0.5, 0.8].map((ratio) => (
          <line
            key={ratio}
            x1={padX}
            y1={height * ratio}
            x2={width - padX}
            y2={height * ratio}
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800/80"
            strokeDasharray="3 3"
          />
        ))}

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {hoverIdx !== null && (
          <>
            <line
              x1={activePoint.x}
              y1={padY / 2}
              x2={activePoint.x}
              y2={height}
              stroke={strokeColor}
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity={0.7}
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="4.5"
              fill={strokeColor}
              stroke="#070b13"
              strokeWidth="2"
            />
          </>
        )}
      </svg>
    </div>
  );
};
