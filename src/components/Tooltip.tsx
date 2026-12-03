import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface TooltipProps {
  content: string;
}

export const Tooltip: React.FC<TooltipProps> = ({ content }) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <span className="relative inline-flex items-center ml-1">
      <button
        type="button"
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        onClick={() => setIsVisible(!isVisible)}
        className="text-slate-500 hover:text-blue-400 transition focus:outline-none cursor-help p-0.5"
        aria-label="More information"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {isVisible && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl shadow-xl z-50 pointer-events-none animate-fade-in text-center leading-relaxed font-normal">
          {content}
          <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-950" />
        </span>
      )}
    </span>
  );
};
