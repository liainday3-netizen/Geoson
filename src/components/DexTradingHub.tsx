import React, { useState, useEffect, useMemo } from 'react';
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
  ArrowDown,
  LineChart,
  CandlestickChart,
  Trash2,
  CheckCircle2,
  Sliders,
  AlertCircle
} from 'lucide-react';
import { TokenAsset, TradeOrder, ChainConfig, WalletTransaction, InfrastructureConfig } from '../types/crypto';
import { ConnectionNotice } from './ConnectionNotice';

interface DexTradingHubProps {
  tokens: TokenAsset[];
  activeChain: ChainConfig;
  infraConfig?: InfrastructureConfig;
  onOpenInfraModal?: () => void;
  onExecuteTrade: (fromToken: TokenAsset, toToken: TokenAsset, amountIn: number, amountOut: number) => void;
  tradeHistory: TradeOrder[];
  transactions?: WalletTransaction[];
  walletAddress: string;
}

interface OpenLimitOrder {
  id: string;
  fromSymbol: string;
  toSymbol: string;
  amountIn: number;
  expectedOut: number;
  triggerPrice: number;
  currentPrice: number;
  status: 'PENDING' | 'FILLED';
  createdAt: string;
}

export const DexTradingHub: React.FC<DexTradingHubProps> = ({
  tokens,
  activeChain,
  infraConfig,
  onOpenInfraModal,
  onExecuteTrade,
  tradeHistory,
  transactions = [],
  walletAddress
}) => {
  // Trade Pair: default GEO (Parent) / USDT
  const [fromSymbol, setFromSymbol] = useState('GEO');
  const [toSymbol, setToSymbol] = useState('USDT');
  const [amountIn, setAmountIn] = useState('1000');
  const [orderTab, setOrderTab] = useState<'SWAP' | 'LIMIT'>('SWAP');
  const [limitPrice, setLimitPrice] = useState('14.85');
  const [slippage, setSlippage] = useState('0.1');
  const [customSlippageOpen, setCustomSlippageOpen] = useState(false);
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [txExecuting, setTxExecuting] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [tradeError, setTradeError] = useState<string | null>(null);

  // Chart Controls
  const [chartTimeframe, setChartTimeframe] = useState<'15M' | '1H' | '4H' | '1D' | '1W'>('1H');
  const [chartType, setChartType] = useState<'LINE' | 'CANDLES'>('CANDLES');
  const [hoveredDataPoint, setHoveredDataPoint] = useState<any>(null);

  // Live order book & Open Limit Orders
  const [orderBookBids, setOrderBookBids] = useState<Array<{price: number, amount: number, total: number}>>([]);
  const [orderBookAsks, setOrderBookAsks] = useState<Array<{price: number, amount: number, total: number}>>([]);
  const [openLimitOrders, setOpenLimitOrders] = useState<OpenLimitOrder[]>([
    {
      id: 'lmt-9821',
      fromSymbol: 'GEO',
      toSymbol: 'USDT',
      amountIn: 2500,
      expectedOut: 39500,
      triggerPrice: 15.80,
      currentPrice: 14.85,
      status: 'PENDING',
      createdAt: '12m ago'
    },
    {
      id: 'lmt-9822',
      fromSymbol: 'TGA',
      toSymbol: 'POOL',
      amountIn: 10000,
      expectedOut: 18500,
      triggerPrice: 3.65,
      currentPrice: 3.42,
      status: 'PENDING',
      createdAt: '45m ago'
    }
  ]);
  const [activityTab, setActivityTab] = useState<'STREAM' | 'LIMIT_ORDERS'>('STREAM');

  const fromToken = tokens.find(t => t.symbol === fromSymbol) || tokens[0];
  const toToken = tokens.find(t => t.symbol === toSymbol) || tokens[1];

  // Calculate simulated output
  const currentRatio = fromToken.priceUsd / toToken.priceUsd;
  const numIn = parseFloat(amountIn) || 0;
  const numLimitPrice = parseFloat(limitPrice) || fromToken.priceUsd;
  const calculatedOut = orderTab === 'LIMIT'
    ? (numIn * numLimitPrice) / toToken.priceUsd
    : numIn * currentRatio * (1 - (parseFloat(slippage) / 100));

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

  // Generate deterministic candlestick / chart data
  const chartCandles = useMemo(() => {
    const base = fromToken.priceUsd;
    const count = 28;
    const items = [];
    let prevClose = base * 0.92;

    for (let i = 0; i < count; i++) {
      // Variance factor based on timeframe
      const seed = Math.sin(i * 0.7 + base) * 0.04;
      const open = prevClose;
      const close = Math.max(0.1, open * (1 + seed));
      const high = Math.max(open, close) * (1 + Math.abs(seed * 0.6) + 0.005);
      const low = Math.min(open, close) * (1 - Math.abs(seed * 0.6) - 0.005);
      const volume = Math.floor(Math.abs(Math.sin(i * 1.2) * 500000) + 120000);

      items.push({
        idx: i,
        time: `${i + 1}`,
        open,
        close,
        high,
        low,
        volume,
        isBullish: close >= open
      });
      prevClose = close;
    }
    // Set final close to current price
    if (items.length > 0) {
      items[items.length - 1].close = base;
      items[items.length - 1].high = Math.max(items[items.length - 1].high, base);
      items[items.length - 1].low = Math.min(items[items.length - 1].low, base);
      items[items.length - 1].isBullish = base >= items[items.length - 1].open;
    }
    return items;
  }, [fromToken.priceUsd, chartTimeframe]);

  // Compute SVG coordinates for the price chart
  const minPrice = useMemo(() => Math.min(...chartCandles.map(c => c.low)) * 0.995, [chartCandles]);
  const maxPrice = useMemo(() => Math.max(...chartCandles.map(c => c.high)) * 1.005, [chartCandles]);
  const maxVolume = useMemo(() => Math.max(...chartCandles.map(c => c.volume)), [chartCandles]);
  const priceRange = maxPrice - minPrice || 1;

  const chartWidth = 560;
  const chartHeight = 200;
  const volumeHeight = 40;

  // Polyline coordinates for line view
  const linePoints = useMemo(() => {
    return chartCandles.map((c, i) => {
      const x = (i / (chartCandles.length - 1)) * chartWidth;
      const y = chartHeight - ((c.close - minPrice) / priceRange) * chartHeight;
      return `${x},${y}`;
    }).join(' ');
  }, [chartCandles, minPrice, priceRange]);

  const areaPoints = useMemo(() => {
    if (!linePoints) return '';
    return `0,${chartHeight} ${linePoints} ${chartWidth},${chartHeight}`;
  }, [linePoints]);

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
          timeFrame: chartTimeframe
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
  }, [fromSymbol, toSymbol, chartTimeframe]);

  const handleSwapTokens = () => {
    const temp = fromSymbol;
    setFromSymbol(toSymbol);
    setToSymbol(temp);
  };

  const handleExecuteTradeAction = () => {
    setTradeError(null);
    if (numIn <= 0) return;
    if (fromSymbol === toSymbol) {
      setTradeError('Select two different assets for a swap pair.');
      return;
    }
    if (numIn > fromToken.balance) {
      setTradeError(`Insufficient ${fromToken.symbol} balance (${fromToken.balance.toLocaleString()} available).`);
      return;
    }

    if (orderTab === 'LIMIT') {
      const newLimitOrder: OpenLimitOrder = {
        id: `lmt-${Date.now().toString().slice(-4)}`,
        fromSymbol,
        toSymbol,
        amountIn: numIn,
        expectedOut: calculatedOut,
        triggerPrice: numLimitPrice,
        currentPrice: fromToken.priceUsd,
        status: 'PENDING',
        createdAt: 'Just now'
      };

      setOpenLimitOrders(prev => [newLimitOrder, ...prev]);
      setSuccessToast(`Limit order queued locally: ${numIn.toLocaleString()} ${fromSymbol} at $${numLimitPrice.toFixed(4)}.`);
      setActivityTab('LIMIT_ORDERS');
      setTimeout(() => setSuccessToast(null), 4000);
      return;
    }

    setTxExecuting(true);
    setTimeout(() => {
      onExecuteTrade(fromToken, toToken, numIn, calculatedOut);
      setTxExecuting(false);
      setSuccessToast(
        infraConfig?.isLiveConnected
          ? `Executed ${numIn.toLocaleString()} ${fromToken.symbol} → ${calculatedOut.toFixed(2)} ${toToken.symbol} via ${activeChain.name}.`
          : `Simulated local swap: ${numIn.toLocaleString()} ${fromToken.symbol} → ${calculatedOut.toFixed(2)} ${toToken.symbol}.`
      );
      setTimeout(() => setSuccessToast(null), 4000);
    }, 200);
  };

  const handleCancelLimitOrder = (orderId: string) => {
    setOpenLimitOrders(prev => prev.filter(o => o.id !== orderId));
    setSuccessToast(`Limit order ${orderId} cancelled.`);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleForceFillLimitOrder = (order: OpenLimitOrder) => {
    setTradeError(null);
    const orderFrom = tokens.find(t => t.symbol === order.fromSymbol) || fromToken;
    const orderTo = tokens.find(t => t.symbol === order.toSymbol) || toToken;
    if (order.amountIn > orderFrom.balance) {
      setTradeError(`Insufficient ${orderFrom.symbol} balance (${orderFrom.balance.toLocaleString()} available) to execute limit order.`);
      return;
    }
    onExecuteTrade(orderFrom, orderTo, order.amountIn, order.expectedOut);
    setOpenLimitOrders(prev => prev.filter(o => o.id !== order.id));
    setSuccessToast(`Order ${order.id} (${order.fromSymbol} → ${order.toSymbol}) executed in local desk.`);
    setTimeout(() => setSuccessToast(null), 4000);
  };

  return (
    <div className="space-y-6">
      <ConnectionNotice
        isConnected={Boolean(infraConfig?.isLiveConnected)}
        targetName="DEX AMM & WebSocket Order Book"
        connectionEndpoint={infraConfig?.wssUrl || 'wss://stream.1stevolved.network/ws'}
        modeLabel={infraConfig?.isLiveConnected ? 'Live RPC Connected' : 'Local Simulated Order Book & Candles'}
        onConfigure={onOpenInfraModal}
      />

      {/* DEX Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#0c111a] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <ArrowRightLeft className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">1stEvolved Lightning DEX & Broker Desk</h2>
            <div className="text-xs text-slate-400">
              Genesis Parent <strong className="text-emerald-400">$GEO</strong> routing · Descendants $TGA &amp; $POOL
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:gap-6 text-xs font-mono tabular-nums pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-800">
          <div>
            <div className="text-[11px] text-slate-400">Feed Source</div>
            <div className={infraConfig?.isLiveConnected ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
              {infraConfig?.isLiveConnected ? 'Live RPC' : 'Not Connected'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">User Swaps</div>
            <div className="text-white font-semibold">{tradeHistory.length} Executed</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Router</div>
            <div className="text-slate-200 font-semibold">Local AMM</div>
          </div>
        </div>
      </div>

      {/* Main Trading Terminal: Chart/OrderBook + Execution Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Left Column: Price Action Chart, AI Market Intelligence & Live Order Book (7 cols) */}
        <div className="lg:col-span-7 space-y-6">

          {/* Interactive Real-Time Price Action Chart */}
          <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              
              {/* Pair Banner & Current Ticker */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 font-bold text-white text-base font-mono">
                  <span>{fromSymbol}</span>
                  <span className="text-slate-500">/</span>
                  <span className="text-slate-400">{toSymbol}</span>
                  {fromToken.isParentToken && (
                    <span className="ml-1 text-[9px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-1 py-0.2 rounded">
                      Parent Anchor
                    </span>
                  )}
                </div>
                <div className="text-lg font-bold font-mono text-emerald-400">
                  ${fromToken.priceUsd.toFixed(4)}
                </div>
                <span className={`text-xs font-mono font-medium ${fromToken.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {fromToken.change24h >= 0 ? '+' : ''}{fromToken.change24h.toFixed(2)}%
                </span>
              </div>

              {/* Timeframe & Chart Style Toggles */}
              <div className="flex items-center gap-2">
                <div className="flex items-center p-0.5 bg-slate-900 rounded-lg border border-slate-800 text-[11px] font-mono">
                  {(['15M', '1H', '4H', '1D', '1W'] as const).map(tf => (
                    <button
                      key={tf}
                      onClick={() => setChartTimeframe(tf)}
                      className={`px-2 py-0.5 rounded transition-colors ${
                        chartTimeframe === tf 
                          ? 'bg-emerald-500 text-slate-950 font-bold' 
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>

                <div className="flex items-center p-0.5 bg-slate-900 rounded-lg border border-slate-800 text-[11px]">
                  <button
                    onClick={() => setChartType('CANDLES')}
                    className={`p-1 rounded ${chartType === 'CANDLES' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'}`}
                    title="Candlestick Chart"
                  >
                    <CandlestickChart className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setChartType('LINE')}
                    className={`p-1 rounded ${chartType === 'LINE' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'}`}
                    title="Line Area Chart"
                  >
                    <LineChart className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

            </div>

            {/* Quick Chart Stats Bar */}
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400 py-2 border-b border-slate-800/60">
              <div className="flex items-center gap-3">
                <span>H: <strong className="text-white">${maxPrice.toFixed(4)}</strong></span>
                <span>L: <strong className="text-white">${minPrice.toFixed(4)}</strong></span>
                <span>Sim Vol: <strong className="text-slate-300">{(maxVolume * 24).toLocaleString()} {fromSymbol}</strong></span>
              </div>
              <div className={infraConfig?.isLiveConnected ? 'text-emerald-400' : 'text-amber-400'}>
                {infraConfig?.isLiveConnected ? 'Connected Feed' : 'Simulated Chart (Not Connected)'}
              </div>
            </div>

            {/* SVG Candlestick / Line Action Visualization */}
            <div className="relative pt-3">
              <svg 
                viewBox={`0 0 ${chartWidth} ${chartHeight + volumeHeight}`} 
                className="w-full h-56 select-none overflow-visible"
              >
                <defs>
                  <linearGradient id="areaGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="candleGreen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>
                  <linearGradient id="candleRed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f87171" />
                    <stop offset="100%" stopColor="#dc2626" />
                  </linearGradient>
                </defs>

                {/* Grid guidelines */}
                <line x1="0" y1={chartHeight * 0.25} x2={chartWidth} y2={chartHeight * 0.25} stroke="#1e293b" strokeDasharray="3 3" />
                <line x1="0" y1={chartHeight * 0.50} x2={chartWidth} y2={chartHeight * 0.50} stroke="#1e293b" strokeDasharray="3 3" />
                <line x1="0" y1={chartHeight * 0.75} x2={chartWidth} y2={chartHeight * 0.75} stroke="#1e293b" strokeDasharray="3 3" />

                {/* Volume histogram bars at bottom */}
                {chartCandles.map((c, i) => {
                  const x = (i / (chartCandles.length - 1)) * (chartWidth - 12);
                  const barH = (c.volume / maxVolume) * volumeHeight;
                  const barY = (chartHeight + volumeHeight) - barH;
                  return (
                    <rect
                      key={`vol-${i}`}
                      x={x}
                      y={barY}
                      width={12}
                      height={barH}
                      fill={c.isBullish ? '#10b981' : '#f43f5e'}
                      opacity={0.3}
                      rx={1}
                    />
                  );
                })}

                {/* Line Area view */}
                {chartType === 'LINE' && (
                  <>
                    <polygon points={areaPoints} fill="url(#areaGlow)" />
                    <polyline
                      points={linePoints}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                )}

                {/* Candlestick view */}
                {chartType === 'CANDLES' && chartCandles.map((c, i) => {
                  const x = (i / (chartCandles.length - 1)) * (chartWidth - 12) + 6;
                  const highY = chartHeight - ((c.high - minPrice) / priceRange) * chartHeight;
                  const lowY = chartHeight - ((c.low - minPrice) / priceRange) * chartHeight;
                  const openY = chartHeight - ((c.open - minPrice) / priceRange) * chartHeight;
                  const closeY = chartHeight - ((c.close - minPrice) / priceRange) * chartHeight;
                  
                  const candleTop = Math.min(openY, closeY);
                  const candleHeight = Math.max(2, Math.abs(openY - closeY));
                  const isBull = c.isBullish;

                  return (
                    <g 
                      key={`candle-${i}`}
                      className="cursor-pointer transition-opacity hover:opacity-80"
                      onMouseEnter={() => setHoveredDataPoint(c)}
                      onMouseLeave={() => setHoveredDataPoint(null)}
                    >
                      {/* Wick */}
                      <line
                        x1={x}
                        y1={highY}
                        x2={x}
                        y2={lowY}
                        stroke={isBull ? '#10b981' : '#f43f5e'}
                        strokeWidth="1.5"
                      />
                      {/* Body */}
                      <rect
                        x={x - 4}
                        y={candleTop}
                        width={8}
                        height={candleHeight}
                        fill={isBull ? 'url(#candleGreen)' : 'url(#candleRed)'}
                        rx={1}
                      />
                    </g>
                  );
                })}

                {/* Current Price Ticker Line */}
                <line
                  x1="0"
                  y1={chartHeight - ((fromToken.priceUsd - minPrice) / priceRange) * chartHeight}
                  x2={chartWidth}
                  y2={chartHeight - ((fromToken.priceUsd - minPrice) / priceRange) * chartHeight}
                  stroke="#10b981"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              </svg>

              {/* Hover Tooltip Overlay */}
              {hoveredDataPoint && (
                <div className="absolute top-2 right-2 rounded-lg bg-slate-900/90 border border-slate-700 p-2 text-[10px] font-mono text-slate-300 shadow-lg">
                  <div>O: <span className="text-white">${hoveredDataPoint.open.toFixed(4)}</span></div>
                  <div>H: <span className="text-emerald-400">${hoveredDataPoint.high.toFixed(4)}</span></div>
                  <div>L: <span className="text-rose-400">${hoveredDataPoint.low.toFixed(4)}</span></div>
                  <div>C: <span className="text-white">${hoveredDataPoint.close.toFixed(4)}</span></div>
                </div>
              )}
            </div>
          </div>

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

                <div className="rounded-xl bg-slate-900/50 p-3 border border-slate-800/80 text-xs text-slate-300 leading-relaxed space-y-1.5">
                  <div>
                    <strong className="text-emerald-400 font-medium">Analysis Rationale: </strong>
                    {aiAnalysis.rationale}
                  </div>
                  {aiAnalysis.connectionEndpoint && (
                    <div className="text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/70">
                      Source: {aiAnalysis.connectionEndpoint}
                    </div>
                  )}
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

          {/* Live Trades Stream vs Open Limit Orders */}
          <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActivityTab('STREAM')}
                  className={`font-semibold transition-colors ${
                    activityTab === 'STREAM' ? 'text-white border-b-2 border-emerald-400 pb-1' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Live Settlement Stream
                </button>
                <button
                  onClick={() => setActivityTab('LIMIT_ORDERS')}
                  className={`font-semibold transition-colors flex items-center gap-1.5 ${
                    activityTab === 'LIMIT_ORDERS' ? 'text-white border-b-2 border-emerald-400 pb-1' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>My Open Limit Orders</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-400">
                    {openLimitOrders.length}
                  </span>
                </button>
              </div>
              <span className="text-[11px] text-emerald-400 font-mono">Zero Slippage Safe Route</span>
            </div>

            {activityTab === 'STREAM' ? (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-800/80">
                      <th className="pb-2">TIME</th>
                      <th className="pb-2">PAIR</th>
                      <th className="pb-2">ACTION</th>
                      <th className="pb-2 text-right">PRICE</th>
                      <th className="pb-2 text-right">AMOUNT</th>
                      <th className="pb-2 text-right">TOTAL (USD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40">
                    {/* Dynamic User Swap History */}
                    {tradeHistory.slice(0, 8).map((trade) => (
                      <tr key={trade.id} className="text-slate-200 bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors">
                        <td className="py-2 text-emerald-400 font-medium">{trade.timestamp}</td>
                        <td className="py-2 text-white font-bold">{trade.pair}</td>
                        <td className={`py-2 font-bold ${trade.type === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {trade.type}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums">${trade.price.toFixed(4)}</td>
                        <td className="py-2 text-right font-mono tabular-nums font-medium">{trade.amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                        <td className="py-2 text-right font-mono tabular-nums text-emerald-300 font-bold">${trade.totalUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                    {/* Simulated Order Stream Sample (Not Connected to Live WebSocket) */}
                    <tr className="text-slate-300">
                      <td className="py-2 text-slate-400">Just now</td>
                      <td className="py-2 text-slate-300">{fromSymbol}/{toSymbol}</td>
                      <td className="py-2 text-emerald-400 font-bold">BUY</td>
                      <td className="py-2 text-right">${fromToken.priceUsd.toFixed(4)}</td>
                      <td className="py-2 text-right">15,000 {fromSymbol}</td>
                      <td className="py-2 text-right">${(15000 * fromToken.priceUsd).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                    </tr>
                    <tr className="text-slate-300">
                      <td className="py-2 text-slate-400">4s ago</td>
                      <td className="py-2 text-slate-300">{fromSymbol}/{toSymbol}</td>
                      <td className="py-2 text-rose-400 font-bold">SELL</td>
                      <td className="py-2 text-right">${(fromToken.priceUsd * 0.999).toFixed(4)}</td>
                      <td className="py-2 text-right">8,400 {fromSymbol}</td>
                      <td className="py-2 text-right">${(8400 * fromToken.priceUsd * 0.999).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                    </tr>
                    <tr className="text-slate-300">
                      <td className="py-2 text-slate-400">12s ago</td>
                      <td className="py-2 text-slate-300">{fromSymbol}/{toSymbol}</td>
                      <td className="py-2 text-emerald-400 font-bold">BUY</td>
                      <td className="py-2 text-right">${(fromToken.priceUsd * 1.001).toFixed(4)}</td>
                      <td className="py-2 text-right">50,000 {fromSymbol}</td>
                      <td className="py-2 text-right">${(50000 * fromToken.priceUsd * 1.001).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {openLimitOrders.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No active broker limit orders. Use the "Broker Limit Order" tab to set trigger prices.
                  </div>
                ) : (
                  openLimitOrders.map(order => (
                    <div key={order.id} className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 flex items-center justify-between text-xs font-mono">
                      <div>
                        <div className="font-bold text-white flex items-center gap-2">
                          <span>{order.fromSymbol}/{order.toSymbol}</span>
                          <span className="text-[10px] text-amber-400 bg-amber-950/60 border border-amber-500/30 px-1 rounded">LIMIT ORDER</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Amount: {order.amountIn.toLocaleString()} {order.fromSymbol} → Trigger: ${order.triggerPrice.toFixed(4)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleForceFillLimitOrder(order)}
                          className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 px-2 py-1 text-[11px]"
                          title="Instant broker execution"
                        >
                          Execute Now
                        </button>
                        <button
                          onClick={() => handleCancelLimitOrder(order.id)}
                          className="rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 p-1"
                          title="Cancel limit order"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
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

            {/* Success Toast & Inline Validation Error */}
            {successToast && (
              <div className="mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-300 font-mono">
                {successToast}
              </div>
            )}
            {tradeError && (
              <div className="mb-4 flex items-center gap-2 rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{tradeError}</span>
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
                <div>
                  <button
                    onClick={() => setAmountIn((fromToken.balance * 0.5).toString())}
                    className="text-emerald-400 hover:underline mr-2"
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
                <span>You Receive {orderTab === 'LIMIT' ? '(At Limit Trigger)' : '(Estimated)'}</span>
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
                  <span>Target Execution Price</span>
                  <span className="font-mono text-emerald-400">Market: ${fromToken.priceUsd.toFixed(4)}</span>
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

            {/* Slippage Selector (for market swaps) */}
            {orderTab === 'SWAP' && (
              <div className="mt-3 flex items-center justify-between text-xs text-slate-400 font-mono">
                <span>Slippage Tolerance:</span>
                <div className="flex items-center gap-1">
                  {['0.1', '0.5', '1.0'].map(val => (
                    <button
                      key={val}
                      onClick={() => {
                        setSlippage(val);
                        setCustomSlippageOpen(false);
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] ${
                        slippage === val && !customSlippageOpen 
                          ? 'bg-emerald-500 text-slate-950 font-bold' 
                          : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {val}%
                    </button>
                  ))}
                  <button
                    onClick={() => setCustomSlippageOpen(!customSlippageOpen)}
                    className={`px-2 py-0.5 rounded text-[11px] ${
                      customSlippageOpen 
                        ? 'bg-emerald-500 text-slate-950 font-bold' 
                        : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
                    }`}
                  >
                    Custom
                  </button>
                </div>
              </div>
            )}

            {customSlippageOpen && orderTab === 'SWAP' && (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  step="0.05"
                  value={slippage}
                  onChange={(e) => setSlippage(e.target.value)}
                  placeholder="0.25"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-mono text-white focus:outline-none"
                />
                <span className="text-xs text-slate-400 font-mono">%</span>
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
                <span>Max Slippage:</span>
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
