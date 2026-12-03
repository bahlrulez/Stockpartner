import React from 'react';

interface DonutChartProps {
  advancingPercent: number;
  size?: number;
  strokeWidth?: number;
}

export const DonutChart: React.FC<DonutChartProps> = ({
  advancingPercent,
  size = 136,
  strokeWidth = 14,
}) => {
  const clamped = Math.max(0, Math.min(100, advancingPercent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const advLength = (clamped / 100) * circumference;
  const decLength = circumference - advLength;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        {/* Declining segment (background ring in crisp red) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#dc2626"
          strokeWidth={strokeWidth}
          strokeDasharray={`${decLength} ${circumference}`}
          strokeDashoffset={-advLength}
          strokeLinecap="butt"
        />
        {/* Advancing segment (vibrant emerald green) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#16a34a"
          strokeWidth={strokeWidth}
          strokeDasharray={`${advLength} ${circumference}`}
          strokeLinecap="butt"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
          {clamped}%
        </span>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Advancing
        </span>
      </div>
    </div>
  );
};
