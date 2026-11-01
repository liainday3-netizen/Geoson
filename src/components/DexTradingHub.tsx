import React, { useState, useEffect } from 'react';
import { 
  ArrowRightLeft, 
  TrendingUp, 
  TrendingDown, 
  Zap, 
  Bot, 
  ShieldCheck, 
  BarChart3, 
  Clock, 
  ChevronDown, 
  SlidersHorizontal,
  RefreshCw,
  Sparkles,
  Layers,
  ArrowDown
} from 'lucide-react';
import { TokenAsset, TradeOrder, ChainConfig } from '../types/crypto';

interface DexTradingHubProps {
  tokens: TokenAsset[];
  activeChain: ChainConfig;
  onExecuteTrade: (fromToken: TokenAsset, toToken: TokenAsset, amountIn: number, amountOut: number) => void;
  tradeHistory: TradeOrder[];
  walletAddress: string;
}

export const DexTradingHub: React.FC<DexTradingHubProps> = ({
  tokens,
  activeChain,
  onExecuteTrade,
  tradeHistory,
  walletAddress
}) => {
  // Trade Pair: default GEO (Parent) / USDT or TGA / POOL
  const [fromSymbol, setFromSymbol] = useState('GEO');
  const [toSymbol, setToSymbol] = useState('USDT');
  const [amountIn, setAmountIn] = useState('1000');
  const [orderTab, setOrderTab] = useState<'SWAP' | 'LIMIT'>('SWAP');
  const [limitPrice, setLimitPrice] = useState('14.85');
  const [slippage, setSlippage] = useState('0.1');
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [txExecuting, setTxExecuting] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Live order book simulation
  const [orderBookBids, setOrderBookBids] = useState<Array<{price: number, amount: number, total: number}>>([]);
  const [orderBookAsks, setOrderBookAsks] = useState<Array<{price: number, amount: number, total: number}>>([]);

  const fromToken = tokens.find(t => t.symbol === fromSymbol) || tokens[0];
  const toToken = tokens.find(t => t.symbol === toSymbol) || tokens[1];

  // Calculate simulated output
  const currentRatio = fromToken.priceUsd / toToken.priceUsd;
  const numIn = parseFloat(amountIn) || 0;
  const calculatedOut = numIn * currentRatio * (1 - (parseFloat(slippage) / 100));

  // Populate dynamic order book
  useEffect(() => {
    const basePrice = fromToken.priceUsd;
    const bids = [
      { price: basePrice * 0.998, amount: 24500, total: 24500 * basePrice * 0.998 },
      { price: basePrice * 0.995, amount: 62000, total: 62000 * basePrice * 0.995 },
      { price: basePrice * 0.991, amount: 154000, total: 154000 * basePrice * 0.991 },
      { price: basePrice * 0.985, amount: 380000, total: 380000 * basePrice * 0.985 },
      { price: basePrice * 0.980, amount: 890000, total: 890000 * basePrice * 0.980 },
    ];
    const asks = [
      { price: basePrice * 1.002, amount: 18200, total: 18200 * basePrice * 1.002 },
      { price: basePrice * 1.005, amount: 48900, total: 48900 * basePrice * 1.005 },
      { price: basePrice * 1.010, amount: 125000, total: 125000 * basePrice * 1.010 },
      { price: basePrice * 1.015, amount: 410000, total: 410000 * basePrice * 1.015 },
      { price: basePrice * 1.022, amount: 920000, total: 920000 * basePrice * 1.022 },
    ];
    setOrderBookBids(bids);
    setOrderBookAsks(asks);
    setLimitPrice(basePrice.toFixed(4));
  }, [fromSymbol, toSymbol, fromToken.priceUsd]);

  // Trigger Gemini AI Trading System Analysis
  const runAiMarketAnalysis = async () => {
    setIsAiAnalyzing(true);
    try {
      const response = await fetch('/api/ai/market-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pair: `${fromSymbol}/${toSymbol}`,
          currentPrice: fromToken.priceUsd,
          high24h: fromToken.priceUsd * 1.08,
          low24h: fromToken.priceUsd * 0.94,
          volume24h: 348200000,
          timeFrame: '1H'
        })
      });
      const data = await response.json();
      setAiAnalysis(data);
    } catch (err) {
      console.error('Failed to run AI market analysis', err);
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  useEffect(() => {
    runAiMarketAnalysis();
  }, [fromSymbol, toSymbol]);

  const handleSwapTokens = () => {
    const temp = fromSymbol;
    setFromSymbol(toSymbol);
    setToSymbol(temp);
  };

  const handleExecuteTradeAction = () => {
    if (numIn <= 0) return;
    if (numIn > fromToken.balance) {
      alert(`Insufficient ${fromToken.symbol} balance.`);
      return;
    }

    setTxExecuting(true);
    setTimeout(() => {
      onExecuteTrade(fromToken, toToken, numIn, calculatedOut);
      setTxExecuting(false);
      setSuccessToast(`Swapped ${numIn.toLocaleString()} ${fromToken.symbol} for ${calculatedOut.toFixed(2)} ${toToken.symbol} on Lightning L1!`);
      setTimeout(() => setSuccessToast(null), 4000);
    }, 400); // 400ms lightning settlement
  };

  return (
    <div className="space-y-6">

      {/* DEX Header & Volume Highlights */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0c101a] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/30 text-emerald-400">
            <ArrowRightLeft className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">1stEvolved Lightning DEX & Broker Hub</h2>
              <span className="text-[10px] font-mono text-emerald-400 border border-emerald-500/30 bg-emerald-950/40 px-1.5 py-0.5 rounded">
                SUB-SECOND AMM
              </span>
            </div>
            <div className="text-xs text-slate-400">
              Direct routing for Genesis Parent <strong className="text-emerald-400">$GEO</strong> and child assets <strong className="text-cyan-400">$TGA</strong> & <strong className="text-amber-400">$POOL</strong>
            </div>
          </div>
        </div>

        {/* 24h Global Volume Telemetry */}
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="border-l border-slate-800 pl-4">
            <div className="text-[10px] text-slate-400">24H DEX VOLUME</div>
            <div className="text-emerald-400 font-bold">$2,841,920,400</div>
          </div>
          <div className="border-l border-slate-800 pl-4">
            <div className="text-[10px] text-slate-400">SETTLEMENT SPEED</div>
            <div className="text-white font-bold">&lt; 350ms (Lightning)</div>
          </div>
          <div className="border-l border-slate-800 pl-4">
            <div className="text-[10px] text-slate-400">LP TOTAL LIQUIDITY</div>
            <div className="text-cyan-400 font-bold">$948.5M POOL</div>
          </div>
        </div>
      </div>

      {/* Main Trading Terminal: Chart/OrderBook + Execution Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Left Column: AI Market Intelligence & Live Order Book (7 cols) */}
        <div className="lg:col-span-7 space-y-6">

          {/* AI Trading Strategist & Technical Intelligence */}
          <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">AI Trading Systems Broker Agent</h3>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                  Gemini 3.8 Flash
                </span>
              </div>
              <button
                onClick={runAiMarketAnalysis}
                disabled={isAiAnalyzing}
                className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-emerald-400 transition-colors"
              >
                <RefreshCw className={`h-3 w-3 ${isAiAnalyzing ? 'animate-spin text-emerald-400' : ''}`} />
                <span>Refresh AI Signal</span>
              </button>
            </div>

            {aiAnalysis ? (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl bg-slate-900/80 p-2.5 border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-mono">RECOMMENDED ACTION</div>
                    <div className="text-sm font-bold font-mono text-emerald-400 mt-0.5">
                      {aiAnalysis.signal}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-900/80 p-2.5 border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-mono">CONFIDENCE</div>
                    <div className="text-sm font-bold font-mono text-white mt-0.5">
                      {aiAnalysis.confidence}%
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-900/80 p-2.5 border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-mono">SUPPORT LEVEL</div>
                    <div className="text-sm font-bold font-mono text-emerald-300 mt-0.5">
                      ${aiAnalysis.supportLevel}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-900/80 p-2.5 border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-mono">RESISTANCE</div>
                    <div className="text-sm font-bold font-mono text-amber-300 mt-0.5">
                      ${aiAnalysis.resistanceLevel}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-900/50 p-3 border border-slate-800/80 text-xs text-slate-300 leading-relaxed">
                  <strong className="text-emerald-400 font-medium">Algorithmic Rationale: </strong>
                  {aiAnalysis.rationale}
                </div>
              </div>
            ) : (
              <div className="mt-4 flex items-center justify-center p-6 text-xs text-slate-400">
                <RefreshCw className="h-4 w-4 animate-spin text-emerald-400 mr-2" />
                Querying institutional neural broker models...
              </div>
            )}
          </div>

          {/* Deep Order Book Ladder */}
          <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs">
              <div className="font-semibold text-white flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-emerald-400" />
                <span>Institutional Order Book Depth ({fromSymbol}/{toSymbol})</span>
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                Spread: 0.004 USDT (0.02%)
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 text-xs font-mono">
              {/* Asks (Sell Orders) */}
              <div>
                <div className="text-[11px] font-medium text-rose-400 pb-1.5 border-b border-slate-800 flex justify-between">
                  <span>ASK PRICE</span>
                  <span>SIZE ({fromSymbol})</span>
                </div>
                <div className="mt-1 space-y-1">
                  {orderBookAsks.map((ask, idx) => (
                    <div key={idx} className="flex justify-between py-0.5 text-slate-300 hover:bg-rose-500/10 px-1 rounded transition-colors">
                      <span className="text-rose-400 font-semibold">${ask.price.toFixed(4)}</span>
                      <span>{ask.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bids (Buy Orders) */}
              <div>
                <div className="text-[11px] font-medium text-emerald-400 pb-1.5 border-b border-slate-800 flex justify-between">
                  <span>BID PRICE</span>
                  <span>SIZE ({fromSymbol})</span>
                </div>
                <div className="mt-1 space-y-1">
                  {orderBookBids.map((bid, idx) => (
                    <div key={idx} className="flex justify-between py-0.5 text-slate-300 hover:bg-emerald-500/10 px-1 rounded transition-colors">
                      <span className="text-emerald-400 font-semibold">${bid.price.toFixed(4)}</span>
                      <span>{bid.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Trades Table */}
          <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs">
              <h4 className="font-semibold text-white">Live On-Chain Settlement Stream</h4>
              <span className="text-[11px] text-emerald-400 font-mono">Zero Slippage Safe Route</span>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-800/80">
                    <th className="pb-2">TIME</th>
                    <th className="pb-2">TYPE</th>
                    <th className="pb-2 text-right">PRICE</th>
                    <th className="pb-2 text-right">AMOUNT</th>
                    <th className="pb-2 text-right">TOTAL (USD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  <tr className="text-slate-300">
                    <td className="py-2 text-slate-400">Just now</td>
                    <td className="py-2 text-emerald-400 font-bold">BUY</td>
                    <td className="py-2 text-right">${fromToken.priceUsd.toFixed(4)}</td>
                    <td className="py-2 text-right">15,000 {fromSymbol}</td>
                    <td className="py-2 text-right">${(15000 * fromToken.priceUsd).toLocaleString()}</td>
                  </tr>
                  <tr className="text-slate-300">
                    <td className="py-2 text-slate-400">4s ago</td>
                    <td className="py-2 text-rose-400 font-bold">SELL</td>
                    <td className="py-2 text-right">${(fromToken.priceUsd * 0.999).toFixed(4)}</td>
                    <td className="py-2 text-right">8,400 {fromSymbol}</td>
                    <td className="py-2 text-right">${(8400 * fromToken.priceUsd * 0.999).toLocaleString()}</td>
                  </tr>
                  <tr className="text-slate-300">
                    <td className="py-2 text-slate-400">12s ago</td>
                    <td className="py-2 text-emerald-400 font-bold">BUY</td>
                    <td className="py-2 text-right">${(fromToken.priceUsd * 1.001).toFixed(4)}</td>
                    <td className="py-2 text-right">50,000 {fromSymbol}</td>
                    <td className="py-2 text-right">${(50000 * fromToken.priceUsd * 1.001).toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Right Column: Execution Swap & Limit Desk (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0d121c] p-5 sm:p-6 shadow-xl">
            
            {/* Tab: Swap vs Limit */}
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800 mb-5">
              <button
                onClick={() => setOrderTab('SWAP')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  orderTab === 'SWAP'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Instant DEX Swap
              </button>
              <button
                onClick={() => setOrderTab('LIMIT')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  orderTab === 'LIMIT'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Broker Limit Order
              </button>
            </div>

            {/* Success Toast */}
            {successToast && (
              <div className="mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-300 text-center font-mono">
                ✓ {successToast}
              </div>
            )}

            {/* Token Pay (In) Box */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2">
              <div className="flex justify-between text-xs text-slate-400">
                <span>You Pay</span>
                <span className="font-mono">
                  Balance: {fromToken.balance.toLocaleString()} {fromToken.symbol}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <input
                  type="number"
                  step="any"
                  value={amountIn}
                  onChange={(e) => setAmountIn(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-transparent text-xl font-bold font-mono text-white placeholder-slate-600 focus:outline-none"
                />
                <select
                  value={fromSymbol}
                  onChange={(e) => setFromSymbol(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-mono font-bold text-white focus:outline-none"
                >
                  {tokens.map((t) => (
                    <option key={t.symbol} value={t.symbol}>
                      {t.symbol} {t.isParentToken ? '★ Parent' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                <span>≈ ${(numIn * fromToken.priceUsd).toLocaleString(undefined, { maximumFractionDigits: 2 })} USD</span>
                <button
                  onClick={() => setAmountIn((fromToken.balance * 0.5).toString())}
                  className="text-emerald-400 hover:underline mr-1"
                >
                  50%
                </button>
                <button
                  onClick={() => setAmountIn(fromToken.balance.toString())}
                  className="text-emerald-400 hover:underline"
                >
                  MAX
                </button>
              </div>
            </div>

            {/* Swap direction toggle */}
            <div className="flex justify-center -my-2 relative z-10">
              <button
                onClick={handleSwapTokens}
                className="rounded-full border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:border-emerald-500 hover:text-emerald-400 transition-colors shadow-lg"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>

            {/* Token Receive (Out) Box */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2">
              <div className="flex justify-between text-xs text-slate-400">
                <span>You Receive (Estimated)</span>
                <span className="font-mono">
                  Balance: {toToken.balance.toLocaleString()} {toToken.symbol}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="text-xl font-bold font-mono text-emerald-400">
                  {calculatedOut > 0 ? calculatedOut.toLocaleString(undefined, { maximumFractionDigits: 4 }) : '0.00'}
                </div>
                <select
                  value={toSymbol}
                  onChange={(e) => setToSymbol(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-mono font-bold text-white focus:outline-none"
                >
                  {tokens.map((t) => (
                    <option key={t.symbol} value={t.symbol}>
                      {t.symbol} {t.isParentToken ? '★ Parent' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                ≈ ${(calculatedOut * toToken.priceUsd).toLocaleString(undefined, { maximumFractionDigits: 2 })} USD
              </div>
            </div>

            {/* Limit Order Price Trigger (if limit mode) */}
            {orderTab === 'LIMIT' && (
              <div className="mt-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3 space-y-1">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Limit Execution Price</span>
                  <span className="font-mono text-emerald-400">Current: ${fromToken.priceUsd}</span>
                </div>
                <input
                  type="number"
                  step="any"
                  value={limitPrice}
                  onChange={(e) => setLimitPrice(e.target.value)}
                  className="w-full bg-transparent text-sm font-mono text-white focus:outline-none"
                />
              </div>
            )}

            {/* Slippage & Routing Info */}
            <div className="mt-4 rounded-xl bg-slate-900/40 p-3 border border-slate-800 text-[11px] space-y-1.5 font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Execution Route:</span>
                <span className="text-white font-medium">1stEvolved Lightning Engine (Direct)</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Price Impact:</span>
                <span className="text-emerald-400">&lt; 0.01%</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Slippage Tolerance:</span>
                <span className="text-slate-200">{slippage}%</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Network Gas:</span>
                <span className="text-emerald-400">0.000012 GEO ($0.00018)</span>
              </div>
            </div>

            {/* Execute Button */}
            <button
              onClick={handleExecuteTradeAction}
              disabled={txExecuting || numIn <= 0}
              className="mt-5 w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold py-3 text-sm transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
            >
              {txExecuting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Broadcasting to Lightning L1...
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4" />
                  {orderTab === 'SWAP' ? `Instant Swap ${fromSymbol} to ${toSymbol}` : `Place Broker Limit Order`}
                </>
              )}
            </button>

            <div className="mt-3 text-center text-[10px] text-slate-500 font-mono">
              Signed by non-custodial address {walletAddress.slice(0, 8)}...
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
