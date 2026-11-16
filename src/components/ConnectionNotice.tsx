import React from 'react';
import { WifiOff, CheckCircle2, Settings2 } from 'lucide-react';

interface ConnectionNoticeProps {
  isConnected: boolean;
  targetName: string;
  connectionEndpoint: string;
  modeLabel: string;
  onConfigure?: () => void;
}

export const ConnectionNotice: React.FC<ConnectionNoticeProps> = ({
  isConnected,
  targetName,
  connectionEndpoint,
  modeLabel,
  onConfigure
}) => {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border px-4 py-2.5 text-xs ${
        isConnected
          ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300'
          : 'border-amber-500/30 bg-amber-950/15 text-amber-200'
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
        {isConnected ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
        ) : (
          <WifiOff className="h-3.5 w-3.5 text-amber-400 shrink-0" />
        )}
        <span className="font-semibold">
          {isConnected ? `Connected to ${targetName}` : `Not connected to ${targetName}`}
        </span>
        <span className="text-slate-500" aria-hidden="true">·</span>
        <span className="font-mono text-[11px] text-slate-300 truncate max-w-full">
          Connection: <span className="text-slate-100">{connectionEndpoint}</span>
        </span>
        <span className="text-slate-500" aria-hidden="true">·</span>
        <span className="text-[11px] text-slate-400">{modeLabel}</span>
      </div>

      {onConfigure && (
        <button
          onClick={onConfigure}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0c111a] hover:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Settings2 className="h-3 w-3 text-slate-400" />
          <span>{isConnected ? 'Node Settings' : 'Connect Node'}</span>
        </button>
      )}
    </div>
  );
};
