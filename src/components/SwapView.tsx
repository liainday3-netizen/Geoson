import React, { useEffect, useMemo, useState } from 'react';
import {
  useBalance,
  useReadContracts,
  useSendTransaction,
  useWaitForTransactionReceipt,
  useWriteContract,
} from 'wagmi';
import { formatUnits, parseUnits } from 'viem';
import {
  ArrowDownUp,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { ERC20_ABI } from '../config/contracts';
import { CHAIN_METADATA, getDefaultTokensForChain } from '../config/tokens';
import { PriceFeedResponse, SupportedChainId, SwapQuoteResponse, TokenDefinition } from '../types/quantifesta';
import { AssetBadge, RealisticMediaFrame } from './AssetBadge';
import liquidityDeskImg from '../assets/images/quantifesta_liquidity_desk_1795798584590.jpg';

interface SwapViewProps {
  address?: `0x${string}`;
  isConnected: boolean;
  isSignerConnected: boolean;
  activeChainId: SupportedChainId;
  customTokens: TokenDefinition[];
  primaryToken?: TokenDefinition | null;
  priceFeed: PriceFeedResponse | null;
  onOpenWalletModal: () => void;
}

const SLIPPAGE_PRESETS = [
  { label: '0.1%', bps: 10 },
  { label: '0.5%', bps: 50 },
  { label: '1.0%', bps: 100 },
];

export const SwapView: React.FC<SwapViewProps> = ({
  address,
  isConnected,
  isSignerConnected,
  activeChainId,
  customTokens,
  primaryToken = null,
  priceFeed,
  onOpenWalletModal,
}) => {
  const chainMeta = CHAIN_METADATA[activeChainId];
  const isTestnet = chainMeta.isTestnet;

  const tokens = useMemo(() => {
    const defaults = getDefaultTokensForChain(activeChainId, primaryToken);
    const extras = customTokens.filter(
      (t) =>
        t.chainId === activeChainId &&
        !defaults.some((d) => d.address.toLowerCase() === t.address.toLowerCase())
    );
    return [...defaults, ...extras];
  }, [activeChainId, customTokens, primaryToken]);

  const [sellAddr, setSellAddr] = useState<string>(tokens[0]?.address || '');
  const [buyAddr, setBuyAddr] = useState<string>(tokens[2]?.address || tokens[1]?.address || '');
  const [sellAmountStr, setSellAmountStr] = useState<string>('');
  const [slippageBps, setSlippageBps] = useState<number>(50);
  const [customSlippage, setCustomSlippage] = useState<string>('');

  const [quote, setQuote] = useState<SwapQuoteResponse | null>(null);
  const [quoteLoading, setQuoteLoading] = useState<boolean>(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false);

  // Reset token pair on chain change
  useEffect(() => {
    setSellAddr(tokens[0]?.address || '');
    setBuyAddr(tokens[2]?.address || tokens[1]?.address || '');
    setQuote(null);
    setQuoteError(null);
    setSellAmountStr('');
  }, [activeChainId, tokens]);

  const sellToken = useMemo(
    () => tokens.find((t) => t.address.toLowerCase() === sellAddr.toLowerCase()) || tokens[0],
    [tokens, sellAddr]
  );
  const buyToken = useMemo(
    () => tokens.find((t) => t.address.toLowerCase() === buyAddr.toLowerCase()) || tokens[1],
    [tokens, buyAddr]
  );

  // Balances for sell and buy tokens
  const { data: ethBal, refetch: refetchEth } = useBalance({
    address,
    chainId: activeChainId,
    query: { enabled: Boolean(isConnected && address) },
  });

  const allowanceTarget = quote?.allowanceTarget || undefined;
  const { data: erc20Reads, refetch: refetchErc20 } = useReadContracts({
    contracts: [
      ...(address && !sellToken.isNative
        ? [
            {
              address: sellToken.address,
              abi: ERC20_ABI,
              functionName: 'balanceOf' as const,
              args: [address],
              chainId: activeChainId,
            },
          ]
        : []),
      ...(address && !buyToken.isNative
        ? [
            {
              address: buyToken.address,
              abi: ERC20_ABI,
              functionName: 'balanceOf' as const,
              args: [address],
              chainId: activeChainId,
            },
          ]
        : []),
      ...(address && !sellToken.isNative && allowanceTarget
        ? [
            {
              address: sellToken.address,
              abi: ERC20_ABI,
              functionName: 'allowance' as const,
              args: [address, allowanceTarget],
              chainId: activeChainId,
            },
          ]
        : []),
    ],
    query: { enabled: Boolean(isConnected && address) },
  });

  const { sellBalanceRaw, buyBalanceRaw, currentAllowance } = useMemo(() => {
    let idx = 0;
    let sellBal = 0n;
    let buyBal = 0n;
    let allowance = 0n;

    if (sellToken.isNative) {
      sellBal = ethBal?.value ?? 0n;
    } else {
      const r = erc20Reads?.[idx++];
      if (r?.status === 'success' && typeof r.result === 'bigint') sellBal = r.result;
    }

    if (buyToken.isNative) {
      buyBal = ethBal?.value ?? 0n;
    } else {
      const r = erc20Reads?.[idx++];
      if (r?.status === 'success' && typeof r.result === 'bigint') buyBal = r.result;
    }

    if (!sellToken.isNative && allowanceTarget) {
      const r = erc20Reads?.[idx++];
      if (r?.status === 'success' && typeof r.result === 'bigint') allowance = r.result;
    }

    return { sellBalanceRaw: sellBal, buyBalanceRaw: buyBal, currentAllowance: allowance };
  }, [sellToken, buyToken, ethBal, erc20Reads, allowanceTarget]);

  const parsedSellAmount = useMemo(() => {
    if (!sellAmountStr.trim()) return 0n;
    try {
      const val = parseUnits(sellAmountStr.trim(), sellToken.decimals);
      return val > 0n ? val : 0n;
    } catch {
      return 0n;
    }
  }, [sellAmountStr, sellToken.decimals]);

  // Debounced quote fetch via backend proxy (/api/swap/quote)
  useEffect(() => {
    if (parsedSellAmount <= 0n || sellToken.address.toLowerCase() === buyToken.address.toLowerCase()) {
      setQuote(null);
      setQuoteError(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setQuoteLoading(true);
      setQuoteError(null);
      try {
        const qs = new URLSearchParams({
          chainId: String(activeChainId),
          sellToken: sellToken.address,
          buyToken: buyToken.address,
          sellAmount: parsedSellAmount.toString(),
          slippageBps: String(slippageBps),
          allowSimulation: String(activeChainId === 84532),
          ...(address ? { taker: address } : {}),
        });
        const res = await fetch(`/api/swap/quote?${qs.toString()}`);
        const json = (await res.json()) as SwapQuoteResponse;
        if (cancelled) return;

        if (!res.ok || !json.ok) {
          setQuote(null);
          setQuoteError(json.error || 'No live swap route available for this pair.');
        } else {
          setQuote(json);
        }
      } catch (err: any) {
        if (!cancelled) {
          setQuote(null);
          setQuoteError(err?.message || 'Failed to fetch quote from Quantifesta backend.');
        }
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeChainId, sellToken.address, buyToken.address, parsedSellAmount, slippageBps, address]);

  // Approve & Swap wallet execution
  const {
    writeContract: writeApprove,
    data: approveHash,
    isPending: isApproving,
    error: approveError,
    reset: resetApprove,
  } = useWriteContract();

  const { isLoading: isConfirmingApprove, isSuccess: isApproveConfirmed } = useWaitForTransactionReceipt({
    hash: approveHash,
    chainId: activeChainId,
  });

  const {
    sendTransaction: sendSwapTx,
    data: swapHash,
    isPending: isSwapping,
    error: swapError,
    reset: resetSwap,
  } = useSendTransaction();

  const { isLoading: isConfirmingSwap, isSuccess: isSwapConfirmed } = useWaitForTransactionReceipt({
    hash: swapHash,
    chainId: activeChainId,
  });

  useEffect(() => {
    if (isApproveConfirmed) {
      refetchErc20();
    }
  }, [isApproveConfirmed, refetchErc20]);

  useEffect(() => {
    if (isSwapConfirmed) {
      refetchEth();
      refetchErc20();
    }
  }, [isSwapConfirmed, refetchEth, refetchErc20]);

  const needsApproval = Boolean(
    isSignerConnected &&
      quote &&
      !quote.isSimulated &&
      !sellToken.isNative &&
      quote.allowanceTarget &&
      currentAllowance < parsedSellAmount
  );

  const insufficientBalance = Boolean(isConnected && parsedSellAmount > sellBalanceRaw);

  const handleFlipPair = () => {
    const prevSell = sellAddr;
    setSellAddr(buyAddr);
    setBuyAddr(prevSell);
    setQuote(null);
  };

  const handleApprove = () => {
    if (!quote?.allowanceTarget || sellToken.isNative || !isSignerConnected) return;
    resetApprove();
    writeApprove({
      chainId: activeChainId,
      address: sellToken.address,
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [quote.allowanceTarget, parsedSellAmount],
    });
  };

  const handleConfirmSwap = () => {
    if (!quote?.transaction || quote.isSimulated || !isSignerConnected) return;
    resetSwap();
    sendSwapTx({
      chainId: activeChainId,
      to: quote.transaction.to,
      data: quote.transaction.data,
      value: BigInt(quote.transaction.value || '0'),
    });
  };

  const expectedBuyFormatted = useMemo(() => {
    if (!quote || quote.isSimulated) return '0.0';
    return formatUnits(BigInt(quote.buyAmount), buyToken.decimals);
  }, [quote, buyToken.decimals]);

  const minBuyFormatted = useMemo(() => {
    if (!quote || quote.isSimulated) return '0.0';
    return formatUnits(BigInt(quote.minBuyAmount), buyToken.decimals);
  }, [quote, buyToken.decimals]);

  // Live USD valuations from CoinGecko / DexScreener feed
  const sellPriceUsd = isTestnet
    ? 0
    : priceFeed?.prices?.[sellToken.address.toLowerCase()]?.priceUsd ??
      priceFeed?.prices?.[sellToken.symbol]?.priceUsd ??
      null;
  const buyPriceUsd = isTestnet
    ? 0
    : priceFeed?.prices?.[buyToken.address.toLowerCase()]?.priceUsd ??
      priceFeed?.prices?.[buyToken.symbol]?.priceUsd ??
      null;

  const sellNum = Number(sellAmountStr) || 0;
  const expectedBuyNum = quote && !quote.isSimulated ? Number(expectedBuyFormatted) : 0;
  const sellUsdTotal = sellPriceUsd !== null && sellNum > 0 ? sellNum * sellPriceUsd : null;
  const buyUsdTotal = buyPriceUsd !== null && expectedBuyNum > 0 ? expectedBuyNum * buyPriceUsd : null;
  const executionRate = sellNum > 0 && expectedBuyNum > 0 ? expectedBuyNum / sellNum : null;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Realistic Architectural Execution Banner */}
      <div className="relative rounded-xl border border-[#1a2232] bg-[#0c111a] overflow-hidden">
        <RealisticMediaFrame
          src={liquidityDeskImg}
          alt="Institutional quantitative liquidity desk surface"
          fallbackTitle="Quantifesta Liquidity Router"
          className="h-32 w-full object-cover opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070a0f]/95 via-[#070a0f]/75 to-[#070a0f]/35" />
        <div className="absolute inset-0 p-5 flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-lg font-bold text-white">Non-Custodial Swap Router</h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Live execution quotes via Uniswap V3 QuoterV2 &amp; 0x v2 on {chainMeta.name}
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-200 bg-[#070a0f]/80 border border-slate-700/80 rounded-lg px-3 py-1.5 shrink-0">
            <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-mono tabular-nums">{(slippageBps / 100).toFixed(2)}% slippage</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#1a2232] bg-[#0c111a] p-5 space-y-4">
        {/* Slippage Tolerance Selector */}
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#070a0f] p-2.5 text-xs">
          <span className="text-slate-400 mr-1">Slippage:</span>
          {SLIPPAGE_PRESETS.map((preset) => (
            <button
              key={preset.bps}
              type="button"
              onClick={() => {
                setSlippageBps(preset.bps);
                setCustomSlippage('');
              }}
              className={`rounded-md px-2.5 py-1 font-mono transition-colors ${
                slippageBps === preset.bps && !customSlippage
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {preset.label}
            </button>
          ))}
          <div className="flex items-center gap-1 ml-auto">
            <input
              type="text"
              value={customSlippage}
              onChange={(e) => {
                const v = e.target.value;
                setCustomSlippage(v);
                const num = Number(v);
                if (Number.isFinite(num) && num > 0 && num <= 20) {
                  setSlippageBps(Math.round(num * 100));
                }
              }}
              placeholder="Custom %"
              className="w-20 rounded-md border border-slate-800 bg-[#0c111a] px-2 py-1 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none tabular-nums"
            />
          </div>
        </div>

        {/* Sell Box */}
        <div className="rounded-xl border border-slate-800 bg-[#070a0f] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>You Pay</span>
            <button
              type="button"
              disabled={!isConnected}
              onClick={() => setSellAmountStr(formatUnits(sellBalanceRaw, sellToken.decimals))}
              className="font-mono hover:text-emerald-400 disabled:hover:text-slate-400 tabular-nums"
            >
              Balance: {isConnected ? Number(formatUnits(sellBalanceRaw, sellToken.decimals)).toLocaleString(undefined, { maximumFractionDigits: 6 }) : 'Not connected'}
            </button>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={sellAmountStr}
              onChange={(e) => setSellAmountStr(e.target.value)}
              placeholder="0.0"
              className="w-full bg-transparent font-mono text-2xl font-bold text-white placeholder-slate-600 focus:outline-none tabular-nums"
            />
            <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0c111a] px-2.5 py-1.5 shrink-0">
              <AssetBadge symbol={sellToken.symbol} size="sm" />
              <select
                value={sellToken.address}
                onChange={(e) => setSellAddr(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none"
              >
                {tokens.map((t) => (
                  <option key={t.address} value={t.address} className="bg-[#0c111a]">
                    {t.symbol}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
            <span>
              {isTestnet
                ? '$0.00 (Testnet)'
                : sellUsdTotal !== null
                  ? `≈ ${sellUsdTotal.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })}`
                  : sellPriceUsd !== null
                    ? `1 ${sellToken.symbol} = $${sellPriceUsd.toLocaleString(undefined, { maximumFractionDigits: 4 })}`
                    : 'Spot price unavailable'}
            </span>
          </div>
        </div>

        {/* Flip Button */}
        <div className="flex justify-center -my-2 relative z-10">
          <button
            type="button"
            onClick={handleFlipPair}
            aria-label="Invert swap pair"
            className="rounded-lg border border-slate-700 bg-[#0c111a] hover:border-emerald-500 p-2 text-slate-300 hover:text-emerald-400 transition-colors"
          >
            <ArrowDownUp className="h-4 w-4" />
          </button>
        </div>

        {/* Buy Box */}
        <div className="rounded-xl border border-slate-800 bg-[#070a0f] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>You Receive (Estimated)</span>
            <span className="font-mono tabular-nums">
              Balance: {isConnected ? Number(formatUnits(buyBalanceRaw, buyToken.decimals)).toLocaleString(undefined, { maximumFractionDigits: 6 }) : 'Not connected'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-full font-mono text-2xl font-bold text-white tabular-nums truncate">
              {quoteLoading
                ? 'Quoting...'
                : quote && !quote.isSimulated
                  ? Number(expectedBuyFormatted).toLocaleString(undefined, { maximumFractionDigits: 6 })
                  : '0.0'}
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0c111a] px-2.5 py-1.5 shrink-0">
              <AssetBadge symbol={buyToken.symbol} size="sm" />
              <select
                value={buyToken.address}
                onChange={(e) => setBuyAddr(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none"
              >
                {tokens.map((t) => (
                  <option key={t.address} value={t.address} className="bg-[#0c111a]">
                    {t.symbol}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
            <span>
              {isTestnet
                ? '$0.00 (Testnet)'
                : buyUsdTotal !== null
                  ? `≈ ${buyUsdTotal.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })}`
                  : buyPriceUsd !== null
                    ? `1 ${buyToken.symbol} = $${buyPriceUsd.toLocaleString(undefined, { maximumFractionDigits: 4 })}`
                    : 'Spot price unavailable'}
            </span>
          </div>
        </div>

        {/* Quote Details / Warnings */}
        {quote && (
          <div className="rounded-lg border border-slate-800 bg-[#070a0f] p-3.5 text-xs space-y-1.5 tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-400">Execution Source</span>
              <span className="font-mono text-emerald-300">{quote.sourceLabel}</span>
            </div>
            {!quote.isSimulated && (
              <>
                {executionRate !== null && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Execution Rate</span>
                    <span className="font-mono text-slate-200">
                      1 {sellToken.symbol} = {executionRate.toLocaleString(undefined, { maximumFractionDigits: 6 })} {buyToken.symbol}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-400">Minimum Received</span>
                  <span className="font-mono text-white">
                    {Number(minBuyFormatted).toLocaleString(undefined, { maximumFractionDigits: 6 })} {buyToken.symbol}
                  </span>
                </div>
                {quote.estimatedGas && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Estimated Gas Units</span>
                    <span className="font-mono text-slate-300">{Number(quote.estimatedGas).toLocaleString()}</span>
                  </div>
                )}
              </>
            )}
            {quote.warning && (
              <div className="pt-1.5 text-amber-300 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
                <span>{quote.warning}</span>
              </div>
            )}
          </div>
        )}

        {quoteError && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200 flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{quoteError}</span>
          </div>
        )}

        {approveError && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
            Approval error: {approveError.message.split('\n')[0]}
          </div>
        )}

        {/* Primary Action Buttons */}
        {!isSignerConnected ? (
          <button
            type="button"
            onClick={onOpenWalletModal}
            className="w-full rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-3 text-sm transition-colors"
          >
            {isConnected ? 'Connect Signer Wallet to Swap (Watch-Only)' : 'Connect Wallet to Swap'}
          </button>
        ) : insufficientBalance ? (
          <button
            type="button"
            disabled
            className="w-full rounded-lg bg-slate-800 text-slate-400 font-semibold py-3 text-sm cursor-not-allowed"
          >
            Insufficient {sellToken.symbol} Balance
          </button>
        ) : needsApproval ? (
          <button
            type="button"
            onClick={handleApprove}
            disabled={isApproving || isConfirmingApprove}
            className="w-full rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold py-3 text-sm transition-colors disabled:opacity-50"
          >
            {isApproving
              ? `Sign ${sellToken.symbol} Approval...`
              : isConfirmingApprove
                ? 'Confirming Approval On-Chain...'
                : `Approve ${sellToken.symbol} for Router`}
          </button>
        ) : (
          <button
            type="button"
            disabled={!quote || quote.isSimulated || !quote.transaction || quoteLoading}
            onClick={() => {
              resetSwap();
              setConfirmOpen(true);
            }}
            className="w-full rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-3 text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {quote?.isSimulated
              ? 'Simulation Only (No Testnet Pool for Execution)'
              : 'Review & Confirm Swap'}
          </button>
        )}
      </div>

      {/* Explicit Swap Confirmation Modal */}
      {confirmOpen && quote && quote.transaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl border border-[#1a2232] bg-[#0c111a] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#1a2232] pb-3">
              <h2 className="text-base font-bold text-white">Confirm Swap Transaction</h2>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#070a0f] p-4 space-y-3 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">Paying</span>
                <span className="font-mono font-bold text-white">
                  {sellAmountStr} {sellToken.symbol}
                  {!isTestnet && sellUsdTotal !== null ? ` ($${sellUsdTotal.toFixed(2)})` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Expected Output</span>
                <span className="font-mono font-bold text-emerald-400">
                  {Number(expectedBuyFormatted).toLocaleString(undefined, { maximumFractionDigits: 6 })} {buyToken.symbol}
                  {!isTestnet && buyUsdTotal !== null ? ` ($${buyUsdTotal.toFixed(2)})` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Minimum Guaranteed ({(slippageBps / 100).toFixed(2)}%)</span>
                <span className="font-mono text-slate-200">
                  {Number(minBuyFormatted).toLocaleString(undefined, { maximumFractionDigits: 6 })} {buyToken.symbol}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-2">
                <span className="text-slate-400">Router Contract</span>
                <span className="font-mono text-slate-300">
                  {quote.transaction.to.slice(0, 8)}...{quote.transaction.to.slice(-6)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Quote Engine</span>
                <span className="font-mono text-slate-300">{quote.sourceLabel}</span>
              </div>
            </div>

            {swapError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
                {swapError.message.split('\n')[0]}
              </div>
            )}

            {swapHash && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs text-emerald-200 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>
                    {isSwapConfirmed
                      ? 'Swap Confirmed On-Chain'
                      : isConfirmingSwap
                        ? 'Waiting for Base confirmation...'
                        : 'Transaction Submitted'}
                  </span>
                </div>
                <a
                  href={`${chainMeta.explorerBaseUrl}/tx/${swapHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[11px] underline text-emerald-300"
                >
                  <span>View on Explorer ({swapHash.slice(0, 12)}...)</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="flex-1 rounded-lg border border-slate-700 bg-[#070a0f] py-2.5 text-xs font-medium text-slate-300 hover:text-white"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleConfirmSwap}
                disabled={isSwapping || isConfirmingSwap || isSwapConfirmed}
                className="flex-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2.5 text-xs transition-colors disabled:opacity-50"
              >
                {isSwapping
                  ? 'Confirm in Wallet...'
                  : isConfirmingSwap
                    ? 'Executing On-Chain...'
                    : isSwapConfirmed
                      ? 'Swap Complete'
                      : 'Sign Swap Transaction'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
