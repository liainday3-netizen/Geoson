import React, { useMemo, useState } from 'react';
import { useBalance, useReadContracts, useSendTransaction, useWaitForTransactionReceipt, useWriteContract } from 'wagmi';
import { formatUnits, isAddress, parseUnits } from 'viem';
import {
  Wallet,
  AlertTriangle,
  Plus,
  Send,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  X,
  Trash2,
  Eye,
  TrendingUp,
} from 'lucide-react';
import { ERC20_ABI } from '../config/contracts';
import { CHAIN_METADATA, getDefaultTokensForChain } from '../config/tokens';
import { PriceFeedResponse, SupportedChainId, TokenBalanceRow, TokenDefinition } from '../types/quantifesta';

interface PortfolioViewProps {
  address?: `0x${string}`;
  isConnected: boolean;
  isSignerConnected: boolean;
  isReadOnly?: boolean;
  activeChainId: SupportedChainId;
  priceFeed: PriceFeedResponse | null;
  onRefreshPrices: () => void;
  onOpenWalletModal: () => void;
  onNavigateTab: (tab: string) => void;
  customTokens: TokenDefinition[];
  onAddCustomToken: (token: TokenDefinition) => void;
  onRemoveCustomToken: (address: string) => void;
}

interface EnrichedBalanceRow extends TokenBalanceRow {
  volume24h: number | null;
  allocationPct: number;
}

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  address,
  isConnected,
  isSignerConnected,
  isReadOnly = false,
  activeChainId,
  priceFeed,
  onRefreshPrices,
  onOpenWalletModal,
  onNavigateTab,
  customTokens,
  onAddCustomToken,
  onRemoveCustomToken,
}) => {
  const chainMeta = CHAIN_METADATA[activeChainId];
  const isTestnet = chainMeta.isTestnet;

  const [customInput, setCustomInput] = useState('');
  const [customLookupError, setCustomLookupError] = useState<string | null>(null);
  const [lookupAddress, setLookupAddress] = useState<`0x${string}` | undefined>(undefined);

  // Send Token Modal state
  const [sendToken, setSendToken] = useState<TokenBalanceRow | null>(null);
  const [recipient, setRecipient] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [sendValidationError, setSendValidationError] = useState<string | null>(null);

  const tokensForChain = useMemo(() => {
    const defaults = getDefaultTokensForChain(activeChainId);
    const extras = customTokens.filter(
      (t) =>
        t.chainId === activeChainId &&
        !defaults.some((d) => d.address.toLowerCase() === t.address.toLowerCase())
    );
    return [...defaults, ...extras];
  }, [activeChainId, customTokens]);

  const erc20Tokens = useMemo(() => tokensForChain.filter((t) => !t.isNative), [tokensForChain]);

  // Live Native ETH Balance
  const {
    data: ethBalanceData,
    isLoading: ethLoading,
    refetch: refetchEth,
  } = useBalance({
    address,
    chainId: activeChainId,
    query: { enabled: Boolean(isConnected && address) },
  });

  // Live ERC-20 Balances via multicall
  const {
    data: erc20BalancesData,
    isLoading: erc20Loading,
    refetch: refetchErc20,
  } = useReadContracts({
    contracts: erc20Tokens.map((t) => ({
      address: t.address,
      abi: ERC20_ABI,
      functionName: 'balanceOf',
      args: [address as `0x${string}`],
      chainId: activeChainId,
    })),
    query: { enabled: Boolean(isConnected && address && erc20Tokens.length > 0) },
  });

  // Lookup custom ERC-20 metadata on-chain
  const { data: lookupData, isFetching: isLookingUp } = useReadContracts({
    contracts: lookupAddress
      ? [
          { address: lookupAddress, abi: ERC20_ABI, functionName: 'symbol', chainId: activeChainId },
          { address: lookupAddress, abi: ERC20_ABI, functionName: 'name', chainId: activeChainId },
          { address: lookupAddress, abi: ERC20_ABI, functionName: 'decimals', chainId: activeChainId },
        ]
      : [],
    query: { enabled: Boolean(lookupAddress) },
  });

  React.useEffect(() => {
    if (!lookupAddress || !lookupData || isLookingUp) return;
    const [symRes, nameRes, decRes] = lookupData;
    if (symRes?.status === 'success' && decRes?.status === 'success') {
      const symbol = String(symRes.result);
      const name = nameRes?.status === 'success' ? String(nameRes.result) : symbol;
      const decimals = Number(decRes.result);
      onAddCustomToken({
        symbol,
        name,
        address: lookupAddress,
        decimals,
        chainId: activeChainId,
        isTestnet,
        isCustom: true,
      });
      setCustomInput('');
      setLookupAddress(undefined);
      setCustomLookupError(null);
    } else if (lookupData.length === 3) {
      setCustomLookupError(`Address ${lookupAddress} did not return valid ERC-20 metadata on ${chainMeta.name}.`);
      setLookupAddress(undefined);
    }
  }, [lookupAddress, lookupData, isLookingUp, activeChainId, isTestnet, chainMeta.name, onAddCustomToken]);

  // Native & ERC-20 transfer mutations
  const {
    sendTransaction,
    data: nativeTxHash,
    isPending: isSendingNative,
    error: nativeSendError,
    reset: resetNativeSend,
  } = useSendTransaction();

  const {
    writeContract,
    data: erc20TxHash,
    isPending: isSendingErc20,
    error: erc20SendError,
    reset: resetErc20Send,
  } = useWriteContract();

  const activeTxHash = nativeTxHash || erc20TxHash;
  const { isLoading: isConfirmingTx, isSuccess: isConfirmedTx } = useWaitForTransactionReceipt({
    hash: activeTxHash,
    chainId: activeChainId,
  });

  React.useEffect(() => {
    if (isConfirmedTx) {
      refetchEth();
      refetchErc20();
    }
  }, [isConfirmedTx, refetchEth, refetchErc20]);

  const baseRows = useMemo(() => {
    return tokensForChain.map((token) => {
      let rawBalance = 0n;
      if (isConnected && address) {
        if (token.isNative) {
          rawBalance = ethBalanceData?.value ?? 0n;
        } else {
          const idx = erc20Tokens.findIndex((t) => t.address.toLowerCase() === token.address.toLowerCase());
          const res = idx >= 0 ? erc20BalancesData?.[idx] : undefined;
          if (res?.status === 'success' && typeof res.result === 'bigint') {
            rawBalance = res.result;
          }
        }
      }

      const formatted = formatUnits(rawBalance, token.decimals);
      const numericBalance = Number(formatted);
      const priceEntry =
        priceFeed?.prices?.[token.address.toLowerCase()] || priceFeed?.prices?.[token.symbol];

      if (isTestnet) {
        return {
          ...token,
          rawBalance,
          formattedBalance: formatted,
          numericBalance,
          priceUsd: 0,
          change24h: priceEntry?.change24h ?? null,
          volume24h: priceEntry?.volume24h ?? null,
          usdValue: isConnected ? 0 : null,
          priceSource: 'testnet_zero' as const,
        };
      }

      const priceUsd = priceEntry ? priceEntry.priceUsd : null;
      const usdValue = isConnected && priceUsd !== null ? numericBalance * priceUsd : null;

      return {
        ...token,
        rawBalance,
        formattedBalance: formatted,
        numericBalance,
        priceUsd,
        change24h: priceEntry?.change24h ?? null,
        volume24h: priceEntry?.volume24h ?? null,
        usdValue,
        priceSource: priceEntry ? priceEntry.source : ('unavailable' as const),
      };
    });
  }, [tokensForChain, erc20Tokens, ethBalanceData, erc20BalancesData, isConnected, address, isTestnet, priceFeed]);

  const totalUsdValue = useMemo(() => {
    if (isTestnet || !isConnected) return 0;
    return baseRows.reduce((acc, r) => acc + (r.usdValue ?? 0), 0);
  }, [baseRows, isTestnet, isConnected]);

  const portfolio24hDelta = useMemo(() => {
    if (isTestnet || !isConnected || totalUsdValue <= 0) return null;
    let weightedDelta = 0;
    for (const row of baseRows) {
      if (row.usdValue && row.change24h !== null) {
        const prevVal = row.usdValue / (1 + row.change24h / 100);
        weightedDelta += row.usdValue - prevVal;
      }
    }
    const pct = (weightedDelta / Math.max(totalUsdValue - weightedDelta, 0.0001)) * 100;
    return { usdDelta: weightedDelta, pctDelta: pct };
  }, [baseRows, totalUsdValue, isTestnet, isConnected]);

  const rows: EnrichedBalanceRow[] = useMemo(() => {
    return baseRows.map((row) => ({
      ...row,
      allocationPct:
        !isTestnet && isConnected && totalUsdValue > 0 && row.usdValue !== null
          ? (row.usdValue / totalUsdValue) * 100
          : 0,
    }));
  }, [baseRows, isTestnet, isConnected, totalUsdValue]);

  const ethSpot = priceFeed?.prices?.['ETH']?.priceUsd ?? null;

  const handleTrackCustomToken = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customInput.trim();
    if (!isAddress(cleaned)) {
      setCustomLookupError('Enter a valid 0x EVM ERC-20 contract address.');
      return;
    }
    if (tokensForChain.some((t) => t.address.toLowerCase() === cleaned.toLowerCase())) {
      setCustomLookupError('This token is already tracked on the current network.');
      return;
    }
    setCustomLookupError(null);
    setLookupAddress(cleaned as `0x${string}`);
  };

  const handleExecuteSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sendToken || !isSignerConnected) return;
    setSendValidationError(null);
    resetNativeSend();
    resetErc20Send();

    if (!isAddress(recipient.trim())) {
      setSendValidationError('Recipient must be a valid 0x EVM address.');
      return;
    }

    let parsedAmount: bigint;
    try {
      parsedAmount = parseUnits(sendAmount.trim(), sendToken.decimals);
      if (parsedAmount <= 0n) {
        setSendValidationError('Amount must be greater than zero.');
        return;
      }
      if (parsedAmount > sendToken.rawBalance) {
        setSendValidationError(`Insufficient ${sendToken.symbol} balance.`);
        return;
      }
    } catch {
      setSendValidationError('Invalid token amount format.');
      return;
    }

    if (sendToken.isNative) {
      sendTransaction({
        chainId: activeChainId,
        to: recipient.trim() as `0x${string}`,
        value: parsedAmount,
      });
    } else {
      writeContract({
        chainId: activeChainId,
        address: sendToken.address,
        abi: ERC20_ABI,
        functionName: 'transfer',
        args: [recipient.trim() as `0x${string}`, parsedAmount],
      });
    }
  };

  const txError = sendValidationError || nativeSendError?.message || erc20SendError?.message;

  return (
    <div className="space-y-6">
      {/* Mode / Feed Notices */}
      {isReadOnly && address && (
        <div className="rounded-xl border border-cyan-500/35 bg-cyan-950/20 px-4 py-3 text-xs text-cyan-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Eye className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <strong>Watch-Only Mode (Read-Only):</strong> Inspecting live on-chain balances and USD values for <span className="font-mono text-white">{address}</span>. Signing swaps, transfers, or staking requires connecting a wallet signer.
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenWalletModal}
            className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-3 py-1.5 text-xs shrink-0 transition-colors"
          >
            Connect Wallet Signer
          </button>
        </div>
      )}

      {isTestnet && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 px-4 py-3 text-xs text-cyan-200 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            <strong>Testnet Mode ({chainMeta.name}):</strong> Balances shown below are real on-chain Base Sepolia testnet tokens and carry <strong>$0.00 real-world USD value</strong>.
          </div>
        </div>
      )}

      {priceFeed?.isStale && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 px-4 py-3 text-xs text-amber-200 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Stale Price Feed Warning:</strong> {priceFeed.staleReason || 'Price feed has exceeded freshness threshold.'}
            </span>
          </div>
          <button
            type="button"
            onClick={onRefreshPrices}
            className="rounded-md border border-amber-500/40 px-2.5 py-1 text-[11px] font-semibold hover:bg-amber-900/40 shrink-0"
          >
            Retry Feed
          </button>
        </div>
      )}

      {/* Top Institutional Overview Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-[#1a2232] bg-[#0c111a] p-5 flex flex-col justify-between space-y-4">
          {isConnected && address ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-slate-400 flex items-center gap-2">
                    <span>{isTestnet ? 'Testnet Portfolio Valuation' : 'Live Net Worth (Base On-Chain)'}</span>
                    {portfolio24hDelta && (
                      <span
                        className={`font-mono text-[11px] font-semibold tabular-nums ${
                          portfolio24hDelta.usdDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {portfolio24hDelta.usdDelta >= 0 ? '+' : ''}
                        {portfolio24hDelta.usdDelta.toLocaleString(undefined, {
                          style: 'currency',
                          currency: 'USD',
                          maximumFractionDigits: 2,
                        })}{' '}
                        ({portfolio24hDelta.pctDelta >= 0 ? '+' : ''}
                        {portfolio24hDelta.pctDelta.toFixed(2)}% 24h)
                      </span>
                    )}
                  </div>
                  <div className="mt-1 font-mono text-3xl font-bold text-white tabular-nums">
                    {isTestnet
                      ? '$0.00 (Testnet)'
                      : totalUsdValue.toLocaleString(undefined, {
                          style: 'currency',
                          currency: 'USD',
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
                    <span className="break-all">
                      Address: <span className="text-slate-200">{address}</span>
                    </span>
                    {!isTestnet && ethSpot && ethSpot > 0 && totalUsdValue > 0 && (
                      <span>
                        ≈ {(totalUsdValue / ethSpot).toFixed(4)} ETH equivalent
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      refetchEth();
                      refetchErc20();
                      onRefreshPrices();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070a0f] hover:border-slate-600 px-3 py-2 text-xs font-medium text-slate-200 transition-colors"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${ethLoading || erc20Loading ? 'animate-spin' : ''}`} />
                    <span>Sync RPC</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('swap')}
                    className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-3.5 py-2 text-xs transition-colors"
                  >
                    Swap on {chainMeta.shortName}
                  </button>
                </div>
              </div>

              {/* Allocation Bar */}
              {!isTestnet && totalUsdValue > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Live Asset Allocation</span>
                    <span className="font-mono">{rows.filter((r) => (r.usdValue ?? 0) > 0).length} Priced Holdings</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#070a0f] overflow-hidden flex border border-slate-800">
                    {rows
                      .filter((r) => r.allocationPct >= 1)
                      .map((r, i) => {
                        const colors = ['bg-emerald-500', 'bg-cyan-500', 'bg-indigo-400', 'bg-amber-400', 'bg-slate-400'];
                        return (
                          <div
                            key={r.address}
                            style={{ width: `${r.allocationPct}%` }}
                            title={`${r.symbol}: ${r.allocationPct.toFixed(1)}%`}
                            className={colors[i % colors.length]}
                          />
                        );
                      })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-xl">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400">
                  <TrendingUp className="h-4 w-4" />
                  <span>Live Base Market Values &amp; Non-Custodial Wallet Terminal</span>
                </div>
                <h1 className="font-display text-xl font-bold text-white">
                  Not Connected to a Wallet
                </h1>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Live USD market prices below stream directly from CoinGecko and DexScreener. Connect MetaMask, Coinbase Wallet, WalletConnect, or watch any public 0x address to inspect real on-chain balances and portfolio values on {chainMeta.name}.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenWalletModal}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-4 py-2.5 text-xs transition-colors"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span>Connect Wallet / Watch Address</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Add Custom ERC-20 Token */}
        <form
          onSubmit={handleTrackCustomToken}
          className="rounded-xl border border-[#1a2232] bg-[#0c111a] p-5 flex flex-col justify-between space-y-3"
        >
          <div>
            <div className="text-xs font-semibold text-white">Track Custom Base ERC-20</div>
            <p className="mt-1 text-[11px] text-slate-400">
              Query live symbol, decimals, balance, and DexScreener USD value from any {chainMeta.shortName} ERC-20 contract.
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="0x... ERC-20 address"
              className="w-full rounded-lg border border-slate-800 bg-[#070a0f] px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isLookingUp}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-2 text-xs font-semibold text-emerald-300 shrink-0 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isLookingUp ? 'Loading...' : 'Add'}</span>
            </button>
          </div>
          {customLookupError && <div className="text-[11px] text-rose-400">{customLookupError}</div>}
        </form>
      </div>

      {/* Live Balances & Market Values Table (always rendered with live market values) */}
      <div className="rounded-xl border border-[#1a2232] bg-[#0c111a] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a2232]">
          <div>
            <h2 className="text-sm font-bold text-white">
              {isConnected ? `Live On-Chain Balances & Values (${chainMeta.name})` : `Live Base Asset Market Values (${chainMeta.name})`}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Balances via proxied Base JSON-RPC · Live spot values &amp; 24h market metrics via CoinGecko &amp; DexScreener
            </p>
          </div>
          {address ? (
            <a
              href={`${chainMeta.explorerBaseUrl}/address/${address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:underline"
            >
              <span>Explorer</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : (
            <button
              type="button"
              onClick={onRefreshPrices}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:underline"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Refresh Market Values</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1a2232] bg-[#090d14] text-slate-400">
                <th className="py-3 px-5 font-medium">Asset</th>
                <th className="py-3 px-4 font-medium text-right">Spot Price</th>
                <th className="py-3 px-4 font-medium text-right">24h</th>
                <th className="py-3 px-4 font-medium text-right">24h Volume</th>
                <th className="py-3 px-4 font-medium text-right">Balance</th>
                <th className="py-3 px-4 font-medium text-right">USD Value</th>
                <th className="py-3 px-5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a2232] tabular-nums">
              {rows.map((row) => {
                const displayBalance = !isConnected
                  ? 'Not connected'
                  : row.numericBalance === 0
                    ? `0 ${row.symbol}`
                    : row.numericBalance < 0.0001
                      ? `${row.formattedBalance.slice(0, 10)} ${row.symbol}`
                      : `${row.numericBalance.toLocaleString(undefined, { maximumFractionDigits: 6 })} ${row.symbol}`;

                return (
                  <tr key={row.address} className="hover:bg-slate-900/40 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#070a0f] font-mono text-[11px] font-bold text-emerald-400">
                          {row.symbol.slice(0, 4)}
                        </div>
                        <div>
                          <div className="font-semibold text-white flex items-center gap-1.5">
                            <span>{row.symbol}</span>
                            {row.isTestnet && (
                              <span className="text-[10px] font-mono text-cyan-300 border border-cyan-500/30 px-1.5 py-0.5 rounded">
                                Testnet
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">{row.name}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-slate-200">
                      {row.priceSource === 'testnet_zero'
                        ? '$0.00 (Testnet)'
                        : row.priceUsd !== null
                          ? `$${row.priceUsd.toLocaleString(undefined, { maximumFractionDigits: 4 })}`
                          : 'Loading...'}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono">
                      {row.change24h !== null ? (
                        <span className={row.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {row.change24h >= 0 ? '+' : ''}
                          {row.change24h.toFixed(2)}%
                        </span>
                      ) : (
                        <span className="text-slate-500">--</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-slate-400">
                      {row.volume24h !== null
                        ? `$${Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(row.volume24h)}`
                        : '--'}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono font-medium text-white">
                      {displayBalance}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-white">
                      {!isConnected ? (
                        <span className="text-slate-500">--</span>
                      ) : row.priceSource === 'testnet_zero' ? (
                        '$0.00'
                      ) : row.usdValue !== null ? (
                        <div>
                          <div>
                            {row.usdValue.toLocaleString(undefined, {
                              style: 'currency',
                              currency: 'USD',
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </div>
                          {row.allocationPct > 0.1 && (
                            <div className="text-[10px] font-normal text-slate-400">
                              {row.allocationPct.toFixed(1)}%
                            </div>
                          )}
                        </div>
                      ) : (
                        '--'
                      )}
                    </td>

                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {isSignerConnected ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSendToken(row);
                              setSendAmount('');
                              setRecipient('');
                              setSendValidationError(null);
                              resetNativeSend();
                              resetErc20Send();
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#070a0f] hover:border-emerald-500/50 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors"
                          >
                            <Send className="h-3 w-3" />
                            <span>Send</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={onOpenWalletModal}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#070a0f] hover:border-emerald-500/40 px-2.5 py-1 text-[11px] font-medium text-slate-400 hover:text-emerald-300 transition-colors"
                          >
                            <span>Connect Signer</span>
                          </button>
                        )}
                        {row.isCustom && (
                          <button
                            type="button"
                            onClick={() => onRemoveCustomToken(row.address)}
                            aria-label={`Remove custom token ${row.symbol}`}
                            className="rounded-md border border-slate-800 p-1 text-slate-400 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Non-Custodial Send Modal */}
      {sendToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl border border-[#1a2232] bg-[#0c111a] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#1a2232] pb-3">
              <h3 className="text-base font-bold text-white">
                Send {sendToken.symbol} ({chainMeta.shortName})
              </h3>
              <button
                type="button"
                onClick={() => setSendToken(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleExecuteSend} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Recipient EVM Address
                </label>
                <input
                  type="text"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="0x..."
                  className="w-full rounded-lg border border-slate-800 bg-[#070a0f] px-3 py-2.5 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-400">Amount ({sendToken.symbol})</span>
                  <button
                    type="button"
                    onClick={() => setSendAmount(sendToken.formattedBalance)}
                    className="font-mono text-emerald-400 hover:underline tabular-nums"
                  >
                    Available: {sendToken.numericBalance.toLocaleString(undefined, { maximumFractionDigits: 6 })}
                  </button>
                </div>
                <input
                  type="text"
                  value={sendAmount}
                  onChange={(e) => setSendAmount(e.target.value)}
                  placeholder="0.0"
                  className="w-full rounded-lg border border-slate-800 bg-[#070a0f] px-3 py-2.5 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none tabular-nums"
                />
                {!isTestnet && sendToken.priceUsd !== null && Number(sendAmount) > 0 && (
                  <div className="mt-1 text-[11px] font-mono text-slate-400 tabular-nums">
                    ≈ {(Number(sendAmount) * sendToken.priceUsd).toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })} USD
                  </div>
                )}
              </div>

              {txError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
                  {txError.split('\n')[0]}
                </div>
              )}

              {activeTxHash && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs text-emerald-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>
                      {isConfirmedTx
                        ? 'Transaction Confirmed On-Chain'
                        : isConfirmingTx
                          ? 'Confirming on Base...'
                          : 'Transaction Submitted'}
                    </span>
                  </div>
                  <a
                    href={`${chainMeta.explorerBaseUrl}/tx/${activeTxHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] underline text-emerald-300"
                  >
                    <span>{activeTxHash.slice(0, 14)}...{activeTxHash.slice(-8)}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSendToken(null)}
                  className="flex-1 rounded-lg border border-slate-700 bg-[#070a0f] py-2.5 text-xs font-medium text-slate-300 hover:text-white"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isSendingNative || isSendingErc20 || isConfirmingTx}
                  className="flex-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2.5 text-xs transition-colors disabled:opacity-50"
                >
                  {isSendingNative || isSendingErc20
                    ? 'Sign in Wallet...'
                    : isConfirmingTx
                      ? 'Confirming...'
                      : `Sign & Send ${sendToken.symbol}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
