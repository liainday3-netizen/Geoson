import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  RefreshCw,
  Search,
  Wallet,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownLeft,
  Cpu,
} from 'lucide-react';
import { CHAIN_METADATA } from '../config/tokens';
import { OnChainTransaction, PriceFeedResponse, SupportedChainId, TxHistoryResponse } from '../types/quantifesta';

interface TransactionHistoryViewProps {
  address?: `0x${string}`;
  isConnected: boolean;
  activeChainId: SupportedChainId;
  priceFeed: PriceFeedResponse | null;
  onOpenWalletModal: () => void;
}

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const TransactionHistoryView: React.FC<TransactionHistoryViewProps> = ({
  address,
  isConnected,
  activeChainId,
  priceFeed,
  onOpenWalletModal,
}) => {
  const chainMeta = CHAIN_METADATA[activeChainId];
  const isTestnet = chainMeta.isTestnet;

  const [transactions, setTransactions] = useState<OnChainTransaction[]>([]);
  const [sourceLabel, setSourceLabel] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const fetchHistory = useCallback(async () => {
    if (!address) return;
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/tx/history?address=${encodeURIComponent(address)}&chainId=${activeChainId}`);
      const json = (await res.json()) as TxHistoryResponse;
      if (!res.ok || !json.ok) {
        setTransactions([]);
        setError(json.error || 'Unable to load on-chain transaction history.');
      } else {
        setTransactions(json.transactions || []);
        setSourceLabel(json.source);
      }
    } catch (err: any) {
      setError(err?.message || 'Explorer API proxy error.');
    } finally {
      setLoading(false);
    }
  }, [address, activeChainId]);

  useEffect(() => {
    if (isConnected && address) {
      fetchHistory();
    } else {
      setTransactions([]);
    }
  }, [isConnected, address, fetchHistory]);

  const getSpotUsdValue = useCallback(
    (tx: OnChainTransaction): number | null => {
      if (isTestnet) return 0;
      const entry =
        (tx.tokenAddress ? priceFeed?.prices?.[tx.tokenAddress.toLowerCase()] : undefined) ||
        priceFeed?.prices?.[tx.tokenSymbol];
      if (!entry) return null;
      return tx.amountNumber * entry.priceUsd;
    },
    [isTestnet, priceFeed]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (!q) return true;
      return (
        tx.hash.toLowerCase().includes(q) ||
        tx.tokenSymbol.toLowerCase().includes(q) ||
        tx.from.toLowerCase().includes(q) ||
        tx.to.toLowerCase().includes(q) ||
        (tx.method || '').toLowerCase().includes(q)
      );
    });
  }, [transactions, searchQuery, typeFilter]);

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      setNotice('No on-chain transactions match the current filter to export.');
      return;
    }

    const headers = [
      'Date (UTC)',
      'Chain ID',
      'Network',
      'Type',
      'Method',
      'Status',
      'Token Symbol',
      'Amount',
      'Spot Value (USD)',
      'From Address',
      'To Address',
      'Gas Fee (ETH)',
      'Transaction Hash',
      'Explorer URL',
    ];

    const rows = filtered.map((tx) => {
      const usd = getSpotUsdValue(tx);
      return [
        tx.timestamp,
        tx.chainId,
        chainMeta.name,
        tx.type,
        tx.method || '',
        tx.status,
        tx.tokenSymbol,
        tx.amount,
        usd !== null ? usd.toFixed(2) : '',
        tx.from,
        tx.to,
        tx.gasFeeEth,
        tx.hash,
        tx.explorerUrl,
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csvString = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const shortAddr = address ? address.slice(0, 8) : 'wallet';
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `quantifesta-${chainMeta.shortName.toLowerCase().replace(/\s+/g, '-')}-${shortAddr}-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setNotice(`Exported ${filtered.length} on-chain transaction${filtered.length === 1 ? '' : 's'} to CSV.`);
  };

  if (!isConnected || !address) {
    return (
      <div className="rounded-xl border border-[#1a2232] bg-[#0c111a] p-8 text-center max-w-2xl mx-auto mt-6">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
          <Wallet className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-white">Connect Wallet for On-Chain History</h1>
        <p className="mt-2 text-sm text-slate-400">
          Transaction logs are queried live from {chainMeta.name} explorer indexers. Connect a non-custodial wallet or watch a public 0x address to inspect and export your ledger to CSV.
        </p>
        <button
          type="button"
          onClick={onOpenWalletModal}
          className="mt-5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-5 py-2.5 text-sm transition-colors"
        >
          Connect Wallet / Watch Address
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1a2232] bg-[#0c111a] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-base font-bold text-white">
            On-Chain Transaction Ledger ({chainMeta.name})
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {sourceLabel || `Live indexer via ${chainMeta.name}`} · Real block explorer records &amp; spot USD reference
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchHistory}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070a0f] hover:border-slate-600 px-3 py-2 text-xs font-medium text-slate-200 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-3.5 py-2 text-xs transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV ({filtered.length})</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by tx hash, token, address, or method..."
            className="w-full rounded-lg border border-[#1a2232] bg-[#0c111a] pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {['ALL', 'NATIVE_SEND', 'NATIVE_RECEIVE', 'ERC20_TRANSFER', 'CONTRACT_CALL'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
              typeFilter === t
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-[#1a2232] bg-[#0c111a] text-slate-400 hover:text-white'
            }`}
          >
            {t === 'ALL'
              ? 'All'
              : t === 'NATIVE_SEND'
                ? 'ETH Sent'
                : t === 'NATIVE_RECEIVE'
                  ? 'ETH Received'
                  : t === 'ERC20_TRANSFER'
                    ? 'ERC-20'
                    : 'Contracts'}
          </button>
        ))}
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-4 py-2.5 text-xs text-emerald-200">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border border-[#1a2232] bg-[#0c111a] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1a2232] bg-[#090d14] text-slate-400">
                <th className="py-3 px-4 font-medium">Timestamp (UTC)</th>
                <th className="py-3 px-4 font-medium">Type / Method</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-4 font-medium text-right">Spot Value</th>
                <th className="py-3 px-4 font-medium">Counterparty</th>
                <th className="py-3 px-4 font-medium text-right">Gas Fee</th>
                <th className="py-3 px-4 font-medium text-right">Tx Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a2232] tabular-nums">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Fetching live transactions from {chainMeta.name}...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No on-chain transactions found on {chainMeta.name} for this address.
                  </td>
                </tr>
              ) : (
                filtered.map((tx, idx) => {
                  const isOutbound = tx.from.toLowerCase() === address.toLowerCase();
                  const spotUsd = getSpotUsdValue(tx);
                  return (
                    <tr key={`${tx.hash}-${idx}`} className="hover:bg-slate-900/40 transition-colors">
                      <td className="py-3 px-4 font-mono text-slate-300 whitespace-nowrap">
                        {tx.timestamp ? tx.timestamp.replace('T', ' ').slice(0, 19) : `Block #${tx.blockNumber}`}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          {tx.type === 'CONTRACT_CALL' ? (
                            <Cpu className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                          ) : isOutbound ? (
                            <ArrowUpRight className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                          ) : (
                            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          )}
                          <div>
                            <div className="font-medium text-white">{tx.method || tx.type}</div>
                            <div
                              className={`text-[10px] font-mono ${
                                tx.status === 'FAILED' ? 'text-rose-400' : 'text-slate-500'
                              }`}
                            >
                              {tx.status} · Block #{tx.blockNumber}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-white whitespace-nowrap">
                        {tx.amountNumber.toLocaleString(undefined, { maximumFractionDigits: 6 })} {tx.tokenSymbol}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-300 whitespace-nowrap">
                        {isTestnet
                          ? '$0.00'
                          : spotUsd !== null
                            ? spotUsd.toLocaleString(undefined, {
                                style: 'currency',
                                currency: 'USD',
                                maximumFractionDigits: 2,
                              })
                            : '--'}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400">
                        {isOutbound
                          ? `To ${tx.to ? `${tx.to.slice(0, 6)}...${tx.to.slice(-4)}` : 'Contract Create'}`
                          : `From ${tx.from.slice(0, 6)}...${tx.from.slice(-4)}`}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-400 whitespace-nowrap">
                        {Number(tx.gasFeeEth).toFixed(6)} ETH
                      </td>
                      <td className="py-3 px-4 text-right">
                        <a
                          href={tx.explorerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-emerald-400 hover:underline"
                        >
                          <span>
                            {tx.hash.slice(0, 8)}...{tx.hash.slice(-6)}
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
