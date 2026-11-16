import React, { useState, useMemo } from 'react';
import { 
  ArrowDownLeft, 
  ArrowUpRight, 
  ArrowRightLeft, 
  Pickaxe, 
  Zap, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Search, 
  Copy, 
  Check, 
  ShieldCheck, 
  ChevronRight,
  TrendingDown,
  TrendingUp,
  Activity,
  Layers,
  FileText,
  Download,
  X,
  BarChart2,
  Calendar
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from 'recharts';
import { WalletTransaction, TransactionType, TransactionStatus, ChainConfig, InfrastructureConfig } from '../types/crypto';
import { ConnectionNotice } from './ConnectionNotice';

interface TransactionHistoryViewProps {
  transactions: WalletTransaction[];
  chains: ChainConfig[];
  activeChain: ChainConfig;
  infraConfig?: InfrastructureConfig;
  onOpenInfraModal?: () => void;
  walletAddress: string;
  onOpenDepositModal: () => void;
  onOpenWithdrawModal: () => void;
}

export const TransactionHistoryView: React.FC<TransactionHistoryViewProps> = ({
  transactions,
  chains,
  activeChain,
  infraConfig,
  onOpenInfraModal,
  walletAddress,
  onOpenDepositModal,
  onOpenWithdrawModal
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedChainFilter, setSelectedChainFilter] = useState<string>('ALL');
  const [inspectedTx, setInspectedTx] = useState<WalletTransaction | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<'SPLIT' | 'TOTAL'>('SPLIT');

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedHash(id);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  // Filtered transactions based on search bar (asset symbol, address, hash, notes)
  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchesSearch = !q || (
        tx.tokenSymbol.toLowerCase().includes(q) ||
        tx.tokenName.toLowerCase().includes(q) ||
        tx.fromAddress.toLowerCase().includes(q) ||
        tx.toAddress.toLowerCase().includes(q) ||
        tx.txHash.toLowerCase().includes(q) ||
        (tx.note && tx.note.toLowerCase().includes(q))
      );

      const matchesType = 
        selectedType === 'ALL' || tx.type === selectedType;

      const matchesStatus = 
        selectedStatus === 'ALL' || tx.status === selectedStatus;

      const matchesChain = 
        selectedChainFilter === 'ALL' || tx.chainName.toLowerCase().includes(selectedChainFilter.toLowerCase());

      return matchesSearch && matchesType && matchesStatus && matchesChain;
    });
  }, [transactions, searchQuery, selectedType, selectedStatus, selectedChainFilter]);

  // Aggregate telemetry
  const totalInflowUsd = useMemo(() => {
    return transactions
      .filter(t => t.type === 'INCOMING' || t.type === 'MINER_REWARD')
      .reduce((acc, t) => acc + t.amountUsd, 0);
  }, [transactions]);

  const totalOutflowUsd = useMemo(() => {
    return transactions
      .filter(t => t.type === 'OUTGOING')
      .reduce((acc, t) => acc + t.amountUsd, 0);
  }, [transactions]);

  const incomingCount = transactions.filter(t => t.type === 'INCOMING').length;
  const outgoingCount = transactions.filter(t => t.type === 'OUTGOING').length;
  const swapCount = transactions.filter(t => t.type === 'DEX_SWAP').length;
  const rewardCount = transactions.filter(t => t.type === 'MINER_REWARD').length;
  const bridgeCount = transactions.filter(t => t.type === 'BRIDGE').length;

  const typeTabs = [
    { id: 'ALL', label: `All Activity (${transactions.length})` },
    { id: 'INCOMING', label: `Deposits & Inbound (${incomingCount})` },
    { id: 'OUTGOING', label: `Withdrawals & Outbound (${outgoingCount})` },
    { id: 'DEX_SWAP', label: `DEX Swaps (${swapCount})` },
    { id: 'MINER_REWARD', label: `Mining Rewards (${rewardCount})` },
    { id: 'BRIDGE', label: `Bridges (${bridgeCount})` },
  ];

  // Recharts Chronological Volume Series
  const chartData = useMemo(() => {
    const map: Record<string, { date: string; inflow: number; outflow: number; swaps: number; totalVolume: number; count: number }> = {};
    
    // Reverse so oldest appears first on the X-axis
    const chronological = [...transactions].reverse();
    
    chronological.forEach(tx => {
      let dateLabel = tx.timestamp.split(',')[0].trim();
      if (dateLabel.toLowerCase().includes('just now')) {
        dateLabel = 'Today';
      }
      
      if (!map[dateLabel]) {
        map[dateLabel] = {
          date: dateLabel,
          inflow: 0,
          outflow: 0,
          swaps: 0,
          totalVolume: 0,
          count: 0
        };
      }
      
      if (tx.type === 'INCOMING' || tx.type === 'MINER_REWARD') {
        map[dateLabel].inflow += tx.amountUsd;
      } else if (tx.type === 'OUTGOING') {
        map[dateLabel].outflow += tx.amountUsd;
      } else {
        map[dateLabel].swaps += tx.amountUsd;
      }
      map[dateLabel].totalVolume += tx.amountUsd;
      map[dateLabel].count += 1;
    });

    return Object.values(map);
  }, [transactions]);

  // CSV Export Handler
  const handleExportCSV = () => {
    setExportError(null);
    if (filteredTransactions.length === 0) {
      setExportError('No transactions match the current filter criteria to export.');
      return;
    }

    // RFC 4180 CSV Header Specification
    const headers = [
      'Transaction ID',
      'Timestamp (UTC)',
      'Type',
      'Status',
      'Asset Symbol',
      'Asset Name',
      'Amount',
      'Amount (USD)',
      'From Address',
      'To Address',
      'Blockchain Network',
      'Block Number',
      'Gas Fee',
      'Nonce',
      'Tx Hash',
      'Purpose / Note'
    ];

    const escapeCell = (val: string | number | undefined | null) => {
      if (val === undefined || val === null) return '""';
      let raw = String(val);
      if (/^[=+\-@\t\r]/.test(raw)) {
        raw = `'${raw}`;
      }
      const str = raw.replace(/"/g, '""');
      return `"${str}"`;
    };

    const csvRows = filteredTransactions.map(tx => [
      escapeCell(tx.id),
      escapeCell(tx.timestamp),
      escapeCell(tx.type),
      escapeCell(tx.status),
      escapeCell(tx.tokenSymbol),
      escapeCell(tx.tokenName),
      escapeCell(tx.amount),
      escapeCell(tx.amountUsd.toFixed(2)),
      escapeCell(tx.fromAddress),
      escapeCell(tx.toAddress),
      escapeCell(tx.chainName),
      escapeCell(tx.blockNumber),
      escapeCell(tx.gasFee),
      escapeCell(tx.nonce),
      escapeCell(tx.txHash),
      escapeCell(tx.note || '')
    ].join(','));

    const csvContent = [headers.join(','), ...csvRows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const downloadLink = document.createElement('a');
    const today = new Date().toISOString().split('T')[0];
    downloadLink.setAttribute('href', url);
    downloadLink.setAttribute('download', `1stEvolved_Wallet_Transactions_${today}.csv`);
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(url);

    setExportNotice(`Exported ${filteredTransactions.length} transaction records to CSV successfully!`);
    setTimeout(() => setExportNotice(null), 4000);
  };

  const renderTypeIcon = (type: TransactionType) => {
    switch (type) {
      case 'INCOMING':
        return (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <ArrowDownLeft className="h-4 w-4" />
          </div>
        );
      case 'OUTGOING':
        return (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        );
      case 'DEX_SWAP':
        return (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10 border border-purple-500/30 text-purple-400">
            <ArrowRightLeft className="h-4 w-4" />
          </div>
        );
      case 'MINER_REWARD':
        return (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <Pickaxe className="h-4 w-4" />
          </div>
        );
      case 'BRIDGE':
        return (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400">
            <Zap className="h-4 w-4" />
          </div>
        );
      default:
        return (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-400">
            <FileText className="h-4 w-4" />
          </div>
        );
    }
  };

  const renderStatusBadge = (status: TransactionStatus) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Confirmed</span>
          </div>
        );
      case 'PENDING':
        return (
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
            <Clock className="h-3.5 w-3.5 animate-spin" />
            <span>Pending</span>
          </div>
        );
      case 'FAILED':
        return (
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400">
            <AlertCircle className="h-3.5 w-3.5" />
            <span>Failed</span>
          </div>
        );
    }
  };

  const indexerEndpoint = infraConfig?.indexerUrl || 'https://index.1stevolved.network/subgraphs';

  return (
    <div className="space-y-6">
      <ConnectionNotice
        isConnected={Boolean(infraConfig?.isLiveConnected)}
        targetName="Block Explorer & Subgraph Indexer"
        connectionEndpoint={indexerEndpoint}
        modeLabel={infraConfig?.isLiveConnected ? 'Live Indexer Synced' : 'Local Ledger + CSV Audit Export'}
        onConfigure={onOpenInfraModal}
      />

      {/* Top Banner: Transaction Volume Telemetry & Quick Deposit/Withdraw Actions */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c111a] p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Activity className="h-5 w-5 text-emerald-400" />
                Wallet Transaction History & Ledger
              </h2>
              <span className="text-[10px] font-mono text-slate-300 border border-slate-700 bg-slate-900 px-1.5 py-0.5 rounded">
                {infraConfig?.isLiveConnected ? 'INDEXER SYNCED' : 'LOCAL AUDIT LOG'}
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Non-custodial audit trail of incoming deposits, outgoing withdrawals, DEX swaps, and miner block rewards.
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onOpenDepositModal}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-400 hover:bg-emerald-500/20 transition-colors shadow-sm"
            >
              <ArrowDownLeft className="h-4 w-4" />
              <span>Deposit Funds</span>
            </button>
            <button
              onClick={onOpenWithdrawModal}
              className="flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20 transition-colors shadow-sm"
            >
              <ArrowUpRight className="h-4 w-4" />
              <span>Withdraw Funds</span>
            </button>
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 px-3.5 py-2 text-xs font-semibold transition-colors shadow-sm"
              title="Download CSV export for taxes and accounting"
            >
              <Download className="h-4 w-4 text-emerald-400" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Aggregate Flow Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-xs font-mono">
          <div>
            <div className="text-slate-400">TOTAL INFLOW (LIFETIME)</div>
            <div className="text-base sm:text-lg font-bold text-emerald-400 mt-0.5">
              +${totalInflowUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500">
              {incomingCount + rewardCount} Incoming Receipts
            </div>
          </div>

          <div>
            <div className="text-slate-400">TOTAL OUTFLOW (LIFETIME)</div>
            <div className="text-base sm:text-lg font-bold text-cyan-400 mt-0.5">
              -${totalOutflowUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500">
              {outgoingCount} Outgoing Broadcasts
            </div>
          </div>

          <div>
            <div className="text-slate-400">CONFIRMATION SPEED</div>
            <div className="text-base sm:text-lg font-bold text-white mt-0.5">
              &lt; 0.35s Finality
            </div>
            <div className="text-[11px] text-emerald-400">
              Lightning PoA / PoE DAG
            </div>
          </div>

          <div>
            <div className="text-slate-400">SECURITY AUDIT STATUS</div>
            <div className="text-base sm:text-lg font-bold text-emerald-400 mt-0.5 flex items-center gap-1">
              <ShieldCheck className="h-4 w-4" />
              <span>100% Cryptographic</span>
            </div>
            <div className="text-[11px] text-slate-500">
              Deterministic WebCrypto Nonces
            </div>
          </div>
        </div>
      </div>

      {/* Export Confirmation & Error Alerts */}
      {exportError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200 flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-400" />
            <span className="font-semibold">{exportError}</span>
          </div>
          <button onClick={() => setExportError(null)} className="text-rose-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {exportNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-300 flex items-center justify-between shadow-lg animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span className="font-semibold">{exportNotice}</span>
          </div>
          <button onClick={() => setExportNotice(null)} className="text-emerald-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Recharts Transaction Volume Over Time Section */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <BarChart2 className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Transaction Volume Over Time</h3>
            <span className="text-[10px] font-mono text-slate-400 border border-slate-800 bg-slate-900 px-2 py-0.5 rounded">
              Recharts Analytics Engine
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-slate-400">View Mode:</span>
            <button
              onClick={() => setChartMode('SPLIT')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                chartMode === 'SPLIT' 
                  ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold' 
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Inflow vs Outflow
            </button>
            <button
              onClick={() => setChartMode('TOTAL')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                chartMode === 'TOTAL' 
                  ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-bold' 
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Gross Volume
            </button>
          </div>
        </div>

        {/* Volume Area Chart */}
        <div className="h-56 sm:h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="inflowGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="outflowGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis 
                dataKey="date" 
                stroke="#64748b" 
                fontSize={11} 
                tickLine={false}
                axisLine={{ stroke: '#334155' }}
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={11} 
                tickLine={false}
                axisLine={{ stroke: '#334155' }}
                tickFormatter={(val) => {
                  if (val >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
                  if (val >= 1000) return `$${(val / 1000).toFixed(0)}k`;
                  return `$${val}`;
                }}
              />
              <Tooltip 
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="rounded-xl border border-slate-700 bg-[#090d16] p-3 shadow-2xl text-xs font-mono space-y-1.5 min-w-[210px]">
                        <div className="font-bold text-white flex items-center justify-between border-b border-slate-800 pb-1">
                          <span>{label}</span>
                          <span className="text-[10px] text-slate-400">{data.count} transactions</span>
                        </div>
                        <div className="flex justify-between text-emerald-400">
                          <span>+ Inflow:</span>
                          <span className="font-bold">${data.inflow.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between text-cyan-400">
                          <span>- Outflow:</span>
                          <span className="font-bold">${data.outflow.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between text-purple-400">
                          <span>⚡ Swaps/Bridges:</span>
                          <span className="font-bold">${data.swaps.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div className="border-t border-slate-800 pt-1 flex justify-between text-slate-200 font-semibold">
                          <span>Total Volume:</span>
                          <span>${data.totalVolume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              {chartMode === 'SPLIT' ? (
                <>
                  <Area 
                    type="monotone" 
                    dataKey="inflow" 
                    name="Inflow (USD)" 
                    stroke="#10b981" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#inflowGrad)" 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="outflow" 
                    name="Outflow (USD)" 
                    stroke="#06b6d4" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#outflowGrad)" 
                  />
                </>
              ) : (
                <Area 
                  type="monotone" 
                  dataKey="totalVolume" 
                  name="Gross Volume (USD)" 
                  stroke="#8b5cf6" 
                  strokeWidth={2.5}
                  fillOpacity={1} 
                  fill="url(#totalGrad)" 
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filter Bar & Search */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5 shadow-xl space-y-4">
        
        {/* Search Bar & Status Dropdowns */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Enhanced Search Bar */}
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by asset symbol (GEO, TGA, USDT), address (0x...), TxID, or note..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900/90 pl-9 pr-8 py-2 text-xs font-mono text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
                title="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            {/* Status Filter */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-slate-200 focus:border-emerald-500 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="CONFIRMED">Confirmed Only</option>
              <option value="PENDING">Pending Only</option>
              <option value="FAILED">Failed Only</option>
            </select>

            {/* Chain Filter */}
            <select
              value={selectedChainFilter}
              onChange={(e) => setSelectedChainFilter(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-slate-200 focus:border-emerald-500 focus:outline-none"
            >
              <option value="ALL">All Networks</option>
              {chains.map(c => (
                <option key={c.id} value={c.name}>{c.name.split(' ')[0]}</option>
              ))}
            </select>

            {/* Export CSV Button */}
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-400 hover:bg-emerald-500/20 transition-colors shadow-sm whitespace-nowrap"
              title="Export filtered records to CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Direction / Type Tabs with Match Counter */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 text-xs">
          <div className="flex items-center gap-1.5">
            {typeTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedType(tab.id)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition-colors ${
                  selectedType === tab.id
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800/80'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-[11px] font-mono text-slate-400 whitespace-nowrap pl-2">
            Showing <strong className="text-emerald-400">{filteredTransactions.length}</strong> of {transactions.length}
          </div>
        </div>

        {/* Transactions Data Table */}
        <div className="mt-4 overflow-x-auto">
          {filteredTransactions.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400 font-mono space-y-2">
              <FileText className="h-8 w-8 text-slate-600 mx-auto" />
              <div>No transactions found matching "{searchQuery || selectedType}".</div>
              <div className="text-slate-500">Try refining your search terms or resetting filters.</div>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-emerald-400 underline hover:text-emerald-300 mt-2 block mx-auto"
                >
                  Clear search query
                </button>
              )}
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800/80 text-slate-400 font-medium font-mono">
                  <th className="pb-3 pl-2">TRANSACTION & ASSET</th>
                  <th className="pb-3">STATUS</th>
                  <th className="pb-3 text-right">AMOUNT</th>
                  <th className="pb-3 text-right">VALUE (USD)</th>
                  <th className="pb-3">COUNTERPARTY</th>
                  <th className="pb-3">NETWORK & BLOCK</th>
                  <th className="pb-3 pr-2 text-right">RECEIPT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filteredTransactions.map((tx) => {
                  const isIncoming = tx.type === 'INCOMING' || tx.type === 'MINER_REWARD';
                  const isOutgoing = tx.type === 'OUTGOING';

                  return (
                    <tr 
                      key={tx.id} 
                      className="hover:bg-slate-800/30 transition-colors group cursor-pointer"
                      onClick={() => setInspectedTx(tx)}
                    >
                      {/* Transaction & Asset */}
                      <td className="py-3.5 pl-2">
                        <div className="flex items-center gap-3">
                          {renderTypeIcon(tx.type)}
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white font-mono">{tx.tokenSymbol}</span>
                              <span className="text-[11px] text-slate-400">{tx.type.replace('_', ' ')}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 max-w-xs truncate mt-0.5">
                              {tx.note || tx.tokenName}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5">
                        {renderStatusBadge(tx.status)}
                      </td>

                      {/* Amount */}
                      <td className={`py-3.5 text-right font-mono-numbers font-bold ${
                        isIncoming ? 'text-emerald-400' : isOutgoing ? 'text-cyan-400' : 'text-slate-200'
                      }`}>
                        {isIncoming ? '+' : isOutgoing ? '-' : ''}
                        {tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                      </td>

                      {/* USD Value */}
                      <td className="py-3.5 text-right font-mono-numbers text-slate-300 font-medium">
                        ${tx.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      {/* Counterparty Address */}
                      <td className="py-3.5 font-mono text-[11px] text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <span>
                            {isIncoming ? `From: ${tx.fromAddress.slice(0, 8)}...` : `To: ${tx.toAddress.slice(0, 8)}...`}
                          </span>
                        </div>
                      </td>

                      {/* Network & Block */}
                      <td className="py-3.5 font-mono text-[11px]">
                        <div className="text-slate-300">{tx.chainName.split(' ')[0]}</div>
                        <div className="text-slate-500">Block #{tx.blockNumber.toLocaleString()}</div>
                      </td>

                      {/* Receipt Action */}
                      <td className="py-3.5 pr-2 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInspectedTx(tx);
                          }}
                          className="rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 hover:text-white px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors inline-flex items-center gap-1"
                        >
                          <span>Receipt</span>
                          <ChevronRight className="h-3 w-3 text-slate-500" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Detailed Transaction Receipt Modal */}
      {inspectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="relative w-full max-w-xl rounded-2xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl overflow-y-auto max-h-[92vh]">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                {renderTypeIcon(inspectedTx.type)}
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Transaction Details & Cryptographic Receipt</span>
                  </h3>
                  <div className="text-xs text-slate-400">Verified on-chain state transition record</div>
                </div>
              </div>
              <button 
                onClick={() => setInspectedTx(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div className="mt-5 space-y-4">
              
              {/* Status Banner */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-400">VERIFIED STATE</div>
                  <div className="mt-0.5">{renderStatusBadge(inspectedTx.status)}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400">EXECUTION TIME</div>
                  <div className="text-xs font-mono text-white mt-0.5">{inspectedTx.timestamp}</div>
                </div>
              </div>

              {/* Amount & Value */}
              <div className="rounded-xl border border-slate-800 bg-[#090d15] p-4 text-center">
                <div className="text-xs text-slate-400 font-mono">TRANSACTION VALUE</div>
                <div className="text-2xl font-extrabold font-mono text-white mt-1">
                  {inspectedTx.type === 'OUTGOING' ? '-' : '+'}{inspectedTx.amount.toLocaleString()} {inspectedTx.tokenSymbol}
                </div>
                <div className="text-xs font-mono text-emerald-400 mt-0.5">
                  ≈ ${inspectedTx.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                </div>
              </div>

              {/* Transaction Hash */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-1">
                <div className="flex justify-between items-center text-xs text-slate-400 font-mono">
                  <span>TRANSACTION HASH (TXID)</span>
                  <button
                    onClick={() => handleCopy(inspectedTx.txHash, inspectedTx.id)}
                    className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    {copiedHash === inspectedTx.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedHash === inspectedTx.id ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="font-mono text-xs text-emerald-300 break-all select-all bg-black/40 p-2 rounded border border-slate-800">
                  {inspectedTx.txHash}
                </div>
              </div>

              {/* Addresses */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                  <div className="text-slate-400 text-[10px]">FROM ADDRESS</div>
                  <div className="text-slate-200 mt-1 break-all select-all">{inspectedTx.fromAddress}</div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                  <div className="text-slate-400 text-[10px]">TO ADDRESS</div>
                  <div className="text-slate-200 mt-1 break-all select-all">{inspectedTx.toAddress}</div>
                </div>
              </div>

              {/* Technical Block Metrics */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs font-mono space-y-2">
                <div className="flex justify-between text-slate-400">
                  <span>Blockchain Network:</span>
                  <span className="text-emerald-400 font-semibold">{inspectedTx.chainName}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Block Height:</span>
                  <span className="text-white">#{inspectedTx.blockNumber.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Network Gas Fee:</span>
                  <span className="text-slate-200">{inspectedTx.gasFee}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Nonce:</span>
                  <span className="text-slate-300">{inspectedTx.nonce}</span>
                </div>
                {inspectedTx.note && (
                  <div className="flex justify-between text-slate-400 border-t border-slate-800 pt-2">
                    <span>Purpose / Note:</span>
                    <span className="text-slate-200 text-right">{inspectedTx.note}</span>
                  </div>
                )}
              </div>

              {/* Close Button */}
              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setInspectedTx(null)}
                  className="rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold px-5 py-2 text-xs transition-colors"
                >
                  Close Receipt
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
};
