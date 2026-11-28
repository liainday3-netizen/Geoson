import React, { useState } from 'react';

interface AssetBadgeProps {
  symbol: string;
  size?: 'sm' | 'md' | 'lg';
}

export const AssetBadge: React.FC<AssetBadgeProps> = ({ symbol, size = 'md' }) => {
  const sym = symbol.toUpperCase();
  const dims =
    size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';

  if (sym === 'ETH') {
    return (
      <div className={`${dims} rounded-lg border border-slate-700/80 bg-[#0d1420] flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <polygon points="12,2 5.5,12.2 12,16 18.5,12.2" fill="#94a3b8" />
          <polygon points="12,2 12,16 18.5,12.2" fill="#cbd5e1" />
          <polygon points="12,17.4 5.5,13.6 12,22 18.5,13.6" fill="#64748b" />
          <polygon points="12,17.4 12,22 18.5,13.6" fill="#94a3b8" />
        </svg>
      </div>
    );
  }

  if (sym === 'WETH') {
    return (
      <div className={`${dims} rounded-lg border border-cyan-500/30 bg-[#0a1622] flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="none" stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="3 1.5" />
          <polygon points="12,5 7.5,12 12,14.7 16.5,12" fill="#38bdf8" />
          <polygon points="12,16 7.5,13.3 12,19 16.5,13.3" fill="#0284c7" />
        </svg>
      </div>
    );
  }

  if (sym === 'USDC') {
    return (
      <div className={`${dims} rounded-lg border border-blue-500/30 bg-[#0a162c] flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#2563eb" />
          <path
            d="M12 6.5v11M14.5 9.2c0-1.1-1.1-1.9-2.5-1.9s-2.5.8-2.5 1.9c0 1.2 1.1 1.6 2.5 2s2.5.8 2.5 2c0 1.1-1.1 1.9-2.5 1.9s-2.5-.8-2.5-1.9"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  if (sym === 'CBBTC') {
    return (
      <div className={`${dims} rounded-lg border border-amber-500/35 bg-[#1b1408] flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#f59e0b" />
          <path
            d="M10 8h3.5a2 2 0 0 1 0 4H10zm0 4h4a2 2 0 0 1 0 4H10zM11.5 6.5v11M13.5 6.5v1.5M13.5 16v1.5"
            fill="none"
            stroke="#0f172a"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  if (sym === 'AERO') {
    return (
      <div className={`${dims} rounded-lg border border-sky-500/30 bg-[#09182b] flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path d="M4 15c3.5-5.5 7.5-7 16-6-4.5 2.5-7.5 6.5-10 9.5L4 15z" fill="#38bdf8" />
          <path d="M9 17.5c2.5-2.5 6-4 10-4.5-2.5 2.2-5 4-7.5 5.2L9 17.5z" fill="#0284c7" />
        </svg>
      </div>
    );
  }

  if (sym === 'DAI') {
    return (
      <div className={`${dims} rounded-lg border border-yellow-500/30 bg-[#1a1607] flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <polygon points="12,3 20,12 12,21 4,12" fill="none" stroke="#eab308" strokeWidth="1.6" />
          <line x1="6.5" y1="10.5" x2="17.5" y2="10.5" stroke="#facc15" strokeWidth="1.5" />
          <line x1="6.5" y1="13.5" x2="17.5" y2="13.5" stroke="#facc15" strokeWidth="1.5" />
        </svg>
      </div>
    );
  }

  if (sym === 'QFT') {
    return (
      <div className={`${dims} rounded-lg border border-emerald-500/40 bg-[#071a14] flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <polygon points="12,3 19.8,7.5 19.8,16.5 12,21 4.2,16.5 4.2,7.5" fill="none" stroke="#10b981" strokeWidth="1.6" />
          <polygon points="12,7 16,12 12,17 8,12" fill="#34d399" />
        </svg>
      </div>
    );
  }

  return (
    <div className={`${dims} rounded-lg border border-slate-700 bg-[#0a1019] flex items-center justify-center font-mono text-[11px] font-bold text-emerald-400 shrink-0`}>
      {symbol.slice(0, 4)}
    </div>
  );
};

interface RealisticMediaFrameProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const RealisticMediaFrame: React.FC<RealisticMediaFrameProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle = 'Quantifesta',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#0e1726] via-[#0a111b] to-[#06241b] text-xs font-mono text-emerald-400/80 ${className}`}
      >
        {fallbackTitle}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
