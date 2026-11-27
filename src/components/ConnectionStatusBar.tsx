import React from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Radio } from 'lucide-react';
import { PriceFeedResponse, RpcHealthResponse } from '../types/quantifesta';

interface ConnectionStatusBarProps {
  chainId: number;
  chainName: string;
  isSupportedChain: boolean;
  blockNumber: number | null;
  rpcHealth: RpcHealthResponse | null;
  priceFeed: PriceFeedResponse | null;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSwitchToBase: () => void;
  onSwitchToSepolia: () => void;
}

export const ConnectionStatusBar: React.FC<ConnectionStatusBarProps> = ({
  chainId,
  chainName,
  isSupportedChain,
  blockNumber,
  rpcHealth,
  priceFeed,
  isRefreshing,
  onRefresh,
  onSwitchToBase,
  onSwitchToSepolia,
}) => {
  const displayBlock = blockNumber ?? rpcHealth?.blockNumber ?? null;
  const rpcOk = rpcHealth?.ok ?? false;

  return (
    <div className="border-b border-[#1a2232] bg-[#0a0e16] px-4 sm:px-6 lg:px-8 py-2 text-xs">
      <div className="mx-auto max-w-[1280px] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
          <span className="font-semibold text-slate-300">Connection status:</span>

          {/* Real Chain ID */}
          {isSupportedChain ? (
            <span className="font-mono text-slate-200">
              Chain <strong className="text-white">{chainId}</strong> ({chainName})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              <span>Unsupported chain ({chainId})</span>
              <button
                type="button"
                onClick={onSwitchToBase}
                className="underline text-emerald-400 hover:text-emerald-300 ml-1"
              >
                Switch to Base
              </button>
              <button
                type="button"
                onClick={onSwitchToSepolia}
                className="underline text-cyan-300 hover:text-cyan-200 ml-1"
              >
                Base Sepolia
              </button>
            </span>
          )}

          <span className="text-slate-600" aria-hidden="true">·</span>

          {/* Live Block Number */}
          <span className="font-mono text-slate-300">
            Block:{' '}
            <strong className="text-white">
              {displayBlock !== null ? `#${displayBlock.toLocaleString()}` : 'Not connected'}
            </strong>
          </span>

          <span className="text-slate-600" aria-hidden="true">·</span>

          {/* Live RPC Health */}
          <span className="inline-flex items-center gap-1.5 font-mono">
            {rpcOk ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span className="text-emerald-300">
                  RPC Healthy ({rpcHealth?.latencyMs ?? '--'}ms)
                </span>
              </>
            ) : (
              <>
                <Radio className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span className="text-amber-300">
                  RPC Degraded / Unreachable
                </span>
              </>
            )}
            {rpcHealth?.providerLabel && (
              <span className="text-slate-500 hidden md:inline">
                ({rpcHealth.providerLabel})
              </span>
            )}
          </span>

          <span className="text-slate-600" aria-hidden="true">·</span>

          {/* Price Feed Freshness & Stale Warning */}
          {priceFeed ? (
            priceFeed.isStale || priceFeed.sourcesUsed.length === 0 ? (
              <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span>
                  Stale price data ({Math.round(priceFeed.ageMs / 1000)}s old)
                </span>
              </span>
            ) : (
              <span className="font-mono text-slate-400">
                Prices: {priceFeed.sourcesUsed.join(' + ')} (Live)
              </span>
            )
          ) : (
            <span className="font-mono text-slate-500">Prices: Loading...</span>
          )}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-[#0c111a] hover:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Refresh Feeds</span>
        </button>
      </div>
    </div>
  );
};
