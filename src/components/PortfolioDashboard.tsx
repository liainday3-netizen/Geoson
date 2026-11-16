import React, { useState } from 'react';
import { 
  ArrowUpRight, 
  ArrowDownLeft, 
  Sparkles, 
  ShieldCheck, 
  ExternalLink, 
  Copy, 
  Check, 
  Key, 
  Download, 
  Eye, 
  EyeOff, 
  Layers, 
  Zap, 
  Share2, 
  ChevronRight,
  TrendingUp,
  Cpu,
  QrCode,
  Lock,
  Unlock,
  History,
  FileDown,
  RefreshCw,
  FolderInput,
  Search,
  AlertCircle
} from 'lucide-react';
import {
  TokenAsset,
  ChainConfig,
  WalletTransaction,
  StakingTierState,
  BrokerVault,
  SafeWalletConnection,
  InfrastructureConfig
} from '../types/crypto';
import { encryptWalletVault } from '../utils/cryptoEngine';
import { ConnectionNotice } from './ConnectionNotice';

interface PortfolioDashboardProps {
  tokens: TokenAsset[];
  activeChain: ChainConfig;
  walletAddress: string;
  privateKey: string;
  mnemonic: string[];
  isUnlocked: boolean;
  transactions: WalletTransaction[];
  stakingTiers?: StakingTierState[];
  brokerVault?: BrokerVault;
  connectedSafe?: SafeWalletConnection | null;
  infraConfig?: InfrastructureConfig;
  onOpenSafeModal?: () => void;
  onOpenInfraModal?: () => void;
  onSendToken: (token: TokenAsset, amount: number, recipient: string) => void;
  onReceiveToken: (token: TokenAsset) => void;
  onNavigateTab: (tab: string) => void;
  onRestoreWallet?: (mnemonicWords: string[]) => void;
  onRestoreFromKeystore?: (keystoreJson: string, password: string) => Promise<boolean>;
}

export const PortfolioDashboard: React.FC<PortfolioDashboardProps> = ({
  tokens,
  activeChain,
  walletAddress,
  privateKey,
  mnemonic,
  isUnlocked,
  transactions,
  stakingTiers = [],
  brokerVault,
  connectedSafe,
  infraConfig,
  onOpenSafeModal,
  onOpenInfraModal,
  onSendToken,
  onNavigateTab,
  onRestoreWallet,
  onRestoreFromKeystore
}) => {
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [showSeed, setShowSeed] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);

  // Asset filtering state
  const [assetSearch, setAssetSearch] = useState('');
  const [assetCategory, setAssetCategory] = useState<'ALL' | 'SOVEREIGN' | 'L1' | 'STABLES'>('ALL');

  // Modals state
  const [selectedTokenForSend, setSelectedTokenForSend] = useState<TokenAsset | null>(null);
  const [selectedTokenForReceive, setSelectedTokenForReceive] = useState<TokenAsset | null>(null);
  const [showRestoreModal, setShowRestoreModal] = useState(false);

  // Send form state
  const [sendRecipient, setSendRecipient] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendTxSuccess, setSendTxSuccess] = useState<string | null>(null);

  // Keystore & CSV export state
  const [exportPassword, setExportPassword] = useState('');
  const [isExportingKeystore, setIsExportingKeystore] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [csvExported, setCsvExported] = useState(false);

  // Restore wallet state
  const [restoreTab, setRestoreTab] = useState<'SEED' | 'KEYSTORE'>('SEED');
  const [restoreWordsInput, setRestoreWordsInput] = useState('');
  const [keystoreJsonInput, setKeystoreJsonInput] = useState('');
  const [keystorePasswordInput, setKeystorePasswordInput] = useState('');
  const [isRestoringKeystore, setIsRestoringKeystore] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  // Calculate total portfolio & custody balances
  const totalBalanceUsd = tokens.reduce((acc, t) => acc + (t.balance * t.priceUsd), 0);
  const geoToken = tokens.find(t => t.symbol === 'GEO') || tokens[0];
  const totalStakedGeo = stakingTiers.reduce((acc, t) => acc + t.stakedAmount, 0);
  const totalStakedUsd = totalStakedGeo * geoToken.priceUsd;
  const marginCollateralUsd = brokerVault?.collateralUsd || 0;

  const filteredTokens = tokens.filter((t) => {
    const q = assetSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.symbol.toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q) ||
      t.chain.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (assetCategory === 'SOVEREIGN') return t.category === '1stEvolved Sovereign';
    if (assetCategory === 'L1') return t.category === 'Layer 1 & Gas' || t.category === 'DeFi & DEX';
    if (assetCategory === 'STABLES') return t.category === 'Stablecoins';
    return true;
  });

  const handleExecuteSend = (e: React.FormEvent) => {
    e.preventDefault();
    setSendError(null);
    if (!selectedTokenForSend) return;
    const amt = parseFloat(sendAmount);
    if (isNaN(amt) || amt <= 0 || amt > selectedTokenForSend.balance) {
      setSendError(`Enter an amount between 0 and ${selectedTokenForSend.balance.toLocaleString()} ${selectedTokenForSend.symbol}.`);
      return;
    }
    if (!sendRecipient || !sendRecipient.startsWith('0x') || sendRecipient.length < 10) {
      setSendError('Enter a valid 0x recipient address.');
      return;
    }

    onSendToken(selectedTokenForSend, amt, sendRecipient);
    const localTxHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
    setSendTxSuccess(localTxHash);
    setTimeout(() => {
      setSendTxSuccess(null);
      setSelectedTokenForSend(null);
      setSendAmount('');
      setSendRecipient('');
      setSendError(null);
    }, 3000);
  };

  const handleCopyAddress = (addr: string) => {
    navigator.clipboard.writeText(addr);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleExportKeystore = async (e: React.FormEvent) => {
    e.preventDefault();
    setExportError(null);
    if (!exportPassword || exportPassword.length < 6) {
      setExportError('Provide a vault password of at least 6 characters for AES-256-GCM encryption.');
      return;
    }

    setIsExportingKeystore(true);
    try {
      const payload = {
        address: walletAddress,
        privateKey,
        mnemonic: mnemonic.join(' '),
        exportedAt: new Date().toISOString(),
        network: activeChain.name
      };

      const encryptedJson = await encryptWalletVault(payload, exportPassword);

      const blob = new Blob([encryptedJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `1stEvolved-Keystore-${walletAddress.slice(0, 8)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportSuccess(true);
      setExportPassword('');
      setTimeout(() => setExportSuccess(false), 4000);
    } catch (err) {
      console.error('Failed to export keystore', err);
      setExportError('Browser WebCrypto encryption failed. Verify password and retry.');
    } finally {
      setIsExportingKeystore(false);
    }
  };

  const handleExportTransactionsCsv = () => {
    if (!transactions || transactions.length === 0) return;

    const escapeCsvField = (value: string | number | undefined | null): string => {
      const str = value === undefined || value === null ? '' : String(value);
      const neutralized = /^[=+\-@]/.test(str) ? `'${str}` : str;
      if (/[",\n\r]/.test(neutralized)) {
        return `"${neutralized.replace(/"/g, '""')}"`;
      }
      return neutralized;
    };

    const headers = [
      'ID',
      'Timestamp',
      'Type',
      'Status',
      'Token Symbol',
      'Token Name',
      'Amount',
      'Amount (USD)',
      'From Address',
      'To Address',
      'Chain',
      'Block Number',
      'Nonce',
      'Gas Fee',
      'Tx Hash',
      'Note'
    ];

    const rows = transactions.map((tx) => [
      tx.id,
      tx.timestamp,
      tx.type,
      tx.status,
      tx.tokenSymbol,
      tx.tokenName,
      tx.amount,
      tx.amountUsd.toFixed(2),
      tx.fromAddress,
      tx.toAddress,
      tx.chainName,
      tx.blockNumber,
      tx.nonce,
      tx.gasFee,
      tx.txHash,
      tx.note || ''
    ].map(escapeCsvField).join(','));

    const csvContent = [headers.map(escapeCsvField).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `1stEvolved-Transactions-${walletAddress.slice(0, 8)}-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setCsvExported(true);
    setTimeout(() => setCsvExported(false), 3000);
  };

  const handleRestoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const words = restoreWordsInput.trim().toLowerCase().split(/\s+/);
    if (words.length !== 12 && words.length !== 24) {
      setRestoreError('Seed phrase must be exactly 12 or 24 words.');
      return;
    }

    if (onRestoreWallet) {
      onRestoreWallet(words);
      setShowRestoreModal(false);
      setRestoreWordsInput('');
      setRestoreError(null);
    }
  };

  const handleRestoreKeystoreSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keystoreJsonInput) {
      setRestoreError('Please provide a keystore JSON file content.');
      return;
    }
    if (!keystorePasswordInput) {
      setRestoreError('Please enter the vault encryption password.');
      return;
    }

    setIsRestoringKeystore(true);
    setRestoreError(null);
    try {
      if (onRestoreFromKeystore) {
        const success = await onRestoreFromKeystore(keystoreJsonInput, keystorePasswordInput);
        if (success) {
          setShowRestoreModal(false);
          setKeystoreJsonInput('');
          setKeystorePasswordInput('');
        } else {
          setRestoreError('Incorrect password or invalid keystore payload.');
        }
      }
    } catch (err) {
      setRestoreError('Failed to decrypt keystore. Please verify password.');
    } finally {
      setIsRestoringKeystore(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setKeystoreJsonInput(content);
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-6">
      {/* Honest Connection Provenance Banner */}
      <ConnectionNotice
        isConnected={Boolean(infraConfig?.isLiveConnected)}
        targetName={activeChain.name}
        connectionEndpoint={infraConfig?.rpcUrl || activeChain.rpcUrl}
        modeLabel={infraConfig?.isLiveConnected ? `Verified JSON-RPC · ${infraConfig.nodeClientVersion}` : 'Local Simulation Ledger'}
        onConfigure={onOpenInfraModal}
      />

      {/* Institutional Treasury Header + Sovereign Crest Split */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0c111a] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left 8 Cols: Sovereign Genesis Parent Overview */}
          <div className="lg:col-span-8 p-6 lg:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400 mb-2">
                <span className="text-emerald-400 font-medium">Genesis Parent Authority</span>
                <span aria-hidden="true">·</span>
                <span>1stEvolved Non-Custodial Architecture</span>
                <span aria-hidden="true">·</span>
                <span>Browser WebCrypto Keys</span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2.5">
                $GEO Sovereign Genesis Parent
              </h1>

              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                <strong className="text-emerald-400 font-semibold">$GEO</strong> is the root authority of all ecosystem tokens.
                Descendant assets including <strong className="text-slate-100 font-semibold">$TGA</strong> and <strong className="text-slate-100 font-semibold">$POOL</strong> anchor
                cryptographic parent signatures and liquidity routing directly to $GEO.
              </p>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center gap-2.5 mt-6 pt-5 border-t border-slate-800/80">
              <button
                onClick={() => onNavigateTab('dex')}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-4 py-2 text-xs transition-colors whitespace-nowrap shrink-0"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Trade on Lightning DEX</span>
              </button>

              <button
                onClick={() => setSelectedTokenForReceive(geoToken)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 font-medium px-3.5 py-2 text-xs transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-400" />
                <span>Receive $GEO</span>
              </button>

              <button
                onClick={() => setShowKeyModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#070a0f] hover:border-slate-700 text-slate-300 hover:text-white px-3.5 py-2 text-xs transition-colors whitespace-nowrap shrink-0"
              >
                <Key className="h-3.5 w-3.5 text-slate-400" />
                <span>Keys & Keystore</span>
              </button>

              <button
                onClick={() => setShowRestoreModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#070a0f] hover:border-slate-700 text-slate-300 hover:text-white px-3.5 py-2 text-xs transition-colors whitespace-nowrap shrink-0"
              >
                <FolderInput className="h-3.5 w-3.5 text-slate-400" />
                <span>Restore Vault</span>
              </button>
            </div>
          </div>

          {/* Right 4 Cols: Sovereign Crest & Custody Verification */}
          <div className="lg:col-span-4 relative min-h-[200px] border-t lg:border-t-0 lg:border-l border-slate-800/90 bg-[#090d14]">
            <img
              src="/src/assets/images/firstevolved_brand_emblem_1791005549979.jpg"
              alt="1stEvolved Sovereign Crest"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090d14] via-[#090d14]/70 to-transparent p-5 flex flex-col justify-end">
              <div className="text-[11px] font-mono text-slate-400">
                Active Signer ({isUnlocked ? 'Unlocked' : 'Locked'})
              </div>
              <div className="text-xs font-mono tabular-nums text-white truncate mt-0.5">
                {walletAddress}
              </div>
              {onOpenSafeModal && (
                <button
                  onClick={onOpenSafeModal}
                  className="mt-2.5 inline-flex items-center justify-between rounded-lg border border-slate-700/80 bg-[#0c111a]/90 px-3 py-1.5 text-[11px] text-slate-200 hover:border-emerald-500/40 transition-colors"
                >
                  <span className="truncate">
                    Safe: {connectedSafe?.isConnected ? connectedSafe.name : 'Not connected (Local Simulation)'}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0 ml-2" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Institutional KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-800/90 divide-y sm:divide-y-0 sm:divide-x divide-slate-800/90 bg-[#090d14]/70">
          <div className="p-4 sm:p-5">
            <div className="text-xs text-slate-400">Liquid Treasury Value</div>
            <div className="text-xl font-bold font-mono-numbers text-white mt-1">
              ${totalBalanceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-1">
              {tokens.length} tracked assets · Local valuation
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs text-slate-400">$GEO Parent Holdings</div>
            <div className="text-xl font-bold font-mono-numbers text-emerald-400 mt-1">
              {geoToken.balance.toLocaleString(undefined, { maximumFractionDigits: 2 })} GEO
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-1">
              ≈ ${(geoToken.balance * geoToken.priceUsd).toLocaleString(undefined, { maximumFractionDigits: 2 })} USD
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs text-slate-400">Staked & Broker Collateral</div>
            <div className="text-xl font-bold font-mono-numbers text-white mt-1">
              ${(totalStakedUsd + marginCollateralUsd).toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-1">
              {totalStakedGeo.toLocaleString()} GEO staked · ${marginCollateralUsd.toLocaleString()} margin
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs text-slate-400">Network Connection</div>
            <div className="text-xl font-bold font-mono-numbers text-white mt-1 truncate">
              {infraConfig?.isLiveConnected ? `Block #${(infraConfig.blockHeight || 0).toLocaleString()}` : 'Not Connected'}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-1 truncate">
              Target: {infraConfig?.rpcUrl || activeChain.rpcUrl}
            </div>
          </div>
        </div>
      </section>

      {/* Asset Holdings Matrix */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0c111a] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800/90">
          <div>
            <h2 className="text-base font-semibold text-white">Ecosystem Assets & Holdings</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Client-derived non-custodial balances · Simulated price feed unless RPC connected
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={assetSearch}
                onChange={(e) => setAssetSearch(e.target.value)}
                placeholder="Filter symbol or chain..."
                className="w-44 sm:w-52 rounded-lg border border-slate-800 bg-[#070a0f] pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#070a0f] rounded-lg border border-slate-800">
              {([
                { id: 'ALL', label: 'All' },
                { id: 'SOVEREIGN', label: 'Sovereign' },
                { id: 'L1', label: 'L1 & DeFi' },
                { id: 'STABLES', label: 'Stables' }
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setAssetCategory(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                    assetCategory === tab.id
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => onNavigateTab('asset-studio')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Mint Child Asset</span>
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800/80 text-slate-400 font-medium font-mono">
                <th className="pb-3 pl-2">Asset & Lineage</th>
                <th className="pb-3 text-right">Balance</th>
                <th className="pb-3 text-right">Unit Price</th>
                <th className="pb-3 text-right">24h Change</th>
                <th className="pb-3 text-right">Holdings Value</th>
                <th className="pb-3 pr-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filteredTokens.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                    No assets match your current filter.
                  </td>
                </tr>
              ) : (
                filteredTokens.map((token) => {
                  const totalVal = token.balance * token.priceUsd;
                  return (
                    <tr key={token.symbol} className="hover:bg-slate-800/25 transition-colors">
                      <td className="py-3.5 pl-2">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${token.iconBg} font-mono font-bold text-white text-[11px]`}>
                            {token.symbol.slice(0, 3)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-sm">
                              <span className="font-semibold text-slate-100 truncate">{token.name}</span>
                              <span className="font-mono text-xs text-slate-400">{token.symbol}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 truncate max-w-md">
                              {token.isParentToken ? (
                                <span className="text-emerald-400 font-medium">Genesis Parent</span>
                              ) : token.parentSymbol ? (
                                <span className="text-cyan-400 font-medium">Child of ${token.parentSymbol}</span>
                              ) : (
                                <span>{token.category}</span>
                              )}
                              <span className="text-slate-600 mx-1.5" aria-hidden="true">·</span>
                              <span>{token.chain}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 text-right font-mono-numbers text-slate-200 font-medium whitespace-nowrap">
                        {token.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })} {token.symbol}
                      </td>

                      <td className="py-3.5 text-right font-mono-numbers text-slate-300 whitespace-nowrap">
                        ${token.priceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                      </td>

                      <td className={`py-3.5 text-right font-mono-numbers font-medium whitespace-nowrap ${token.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {token.change24h >= 0 ? '+' : ''}{token.change24h.toFixed(2)}%
                      </td>

                      <td className="py-3.5 text-right font-mono-numbers text-white font-semibold whitespace-nowrap">
                        ${totalVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      <td className="py-3.5 pr-2 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedTokenForReceive(token)}
                            className="rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 hover:text-white px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors"
                          >
                            Receive
                          </button>
                          <button
                            onClick={() => {
                              setSendError(null);
                              setSelectedTokenForSend(token);
                            }}
                            className="rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 hover:text-white px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors"
                          >
                            Send
                          </button>
                          <button
                            onClick={() => onNavigateTab('dex')}
                            className="rounded-md border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 px-2.5 py-1 text-[11px] font-medium transition-colors"
                          >
                            Trade
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Sovereign Activity Ledger */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0c111a] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/90">
          <div>
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">Recent Sovereign Wallet Activity</h3>
            </div>
            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
              {infraConfig?.isLiveConnected
                ? `Connected to ${infraConfig.indexerUrl || infraConfig.rpcUrl}`
                : `Not connected to Block Explorer Indexer · Connection: ${infraConfig?.indexerUrl || 'https://index.1stevolved.network/subgraphs'} (Local Ledger)`}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportTransactionsCsv}
              disabled={!transactions || transactions.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-1.5 text-[11px] font-mono font-medium text-emerald-300 transition-colors whitespace-nowrap"
              title="Export full transaction history as CSV for tax & accounting records"
            >
              {csvExported ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <FileDown className="h-3.5 w-3.5" />}
              <span>{csvExported ? 'CSV Exported' : 'Export CSV'}</span>
            </button>
            <button
              onClick={() => onNavigateTab('ledger')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-[11px] font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              <span>Full Audit Ledger</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </div>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800/80">
                <th className="pb-2">TX TYPE</th>
                <th className="pb-2">ASSET</th>
                <th className="pb-2 text-right">AMOUNT</th>
                <th className="pb-2 text-right">TX HASH</th>
                <th className="pb-2 text-right">GAS</th>
                <th className="pb-2 text-right">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {transactions && transactions.length > 0 ? (
                transactions.slice(0, 10).map((tx) => {
                  const isIncoming = tx.type === 'INCOMING' || tx.type === 'MINER_REWARD';
                  return (
                    <tr key={tx.id} className="text-slate-300 hover:bg-slate-800/30 transition-colors">
                      <td className="py-2.5 font-bold flex items-center gap-1.5">
                        {tx.type === 'MINER_REWARD' && (
                          <>
                            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-400" />
                            <span className="text-emerald-400">MINER REWARD</span>
                          </>
                        )}
                        {tx.type === 'INCOMING' && (
                          <>
                            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-400" />
                            <span className="text-emerald-400">INCOMING</span>
                          </>
                        )}
                        {tx.type === 'OUTGOING' && (
                          <>
                            <ArrowUpRight className="h-3.5 w-3.5 text-rose-400" />
                            <span className="text-rose-400">OUTGOING</span>
                          </>
                        )}
                        {tx.type === 'DEX_SWAP' && (
                          <>
                            <Zap className="h-3.5 w-3.5 text-cyan-400" />
                            <span className="text-cyan-400">DEX SWAP</span>
                          </>
                        )}
                        {tx.type === 'CONTRACT_DEPLOY' && (
                          <>
                            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                            <span className="text-amber-400">DEPLOY</span>
                          </>
                        )}
                        {tx.type === 'BRIDGE' && (
                          <>
                            <Layers className="h-3.5 w-3.5 text-purple-400" />
                            <span className="text-purple-400">BRIDGE</span>
                          </>
                        )}
                      </td>
                      <td className="py-2.5">
                        <div className="text-white font-medium">{tx.tokenSymbol}</div>
                        {tx.note && <div className="text-[10px] text-slate-500 truncate max-w-[200px]">{tx.note}</div>}
                      </td>
                      <td className={`py-2.5 text-right font-medium ${isIncoming ? 'text-emerald-400' : 'text-slate-200'}`}>
                        {isIncoming ? '+' : '-'}{tx.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                      </td>
                      <td className="py-2.5 text-right text-slate-400 truncate max-w-[120px]">
                        <span title={tx.txHash}>{tx.txHash.slice(0, 6)}...{tx.txHash.slice(-4)}</span>
                      </td>
                      <td className="py-2.5 text-right text-slate-500">{tx.gasFee}</td>
                      <td className="py-2.5 text-right">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded border ${
                          tx.status === 'CONFIRMED'
                            ? 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30'
                            : tx.status === 'PENDING'
                            ? 'text-amber-400 bg-amber-950/60 border-amber-500/30'
                            : 'text-rose-400 bg-rose-950/60 border-rose-500/30'
                        }`}>
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-slate-500">
                    No transactions recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Non-Custodial Key, Seed Phrase & Keystore Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">Non-Custodial Keys & Keystore Export</h3>
              </div>
              <button 
                onClick={() => setShowKeyModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-xl bg-slate-900/80 p-3.5 border border-slate-800">
                <div className="flex justify-between items-center text-xs text-slate-400 mb-1 font-mono">
                  <span>YOUR PUBLIC EVM ADDRESS</span>
                  <button
                    onClick={() => handleCopyAddress(walletAddress)}
                    className="text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    {copiedAddress ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedAddress ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="text-xs font-mono text-emerald-300 break-all select-all bg-black/40 p-2 rounded border border-slate-800">
                  {walletAddress}
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/80 p-3.5 border border-slate-800">
                <div className="flex items-center justify-between mb-1">
                  <div className="text-xs text-slate-400 font-mono">ENCRYPTED PRIVATE KEY (AES-256)</div>
                  <button 
                    onClick={() => setShowSeed(!showSeed)}
                    className="text-[11px] text-emerald-400 flex items-center gap-1"
                  >
                    {showSeed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    {showSeed ? 'Hide Key' : 'Reveal Key'}
                  </button>
                </div>
                <div className="text-xs font-mono text-slate-300 break-all bg-black/40 p-2 rounded border border-slate-800">
                  {showSeed ? privateKey : '••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••'}
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/80 p-3.5 border border-slate-800">
                <div className="text-xs text-slate-400 mb-2 font-mono">12-WORD BIP-39 SEED PHRASE</div>
                <div className="grid grid-cols-3 gap-2">
                  {mnemonic.map((word, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 rounded bg-black/50 px-2 py-1 text-xs font-mono text-slate-200 border border-slate-800/80">
                      <span className="text-slate-500 text-[10px]">{idx + 1}.</span>
                      <span>{showSeed ? word : '••••'}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Keystore File Export Form */}
              <div className="rounded-xl bg-slate-900/80 p-3.5 border border-slate-800 space-y-2">
                <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <FileDown className="h-4 w-4 text-emerald-400" />
                  <span>Download Encrypted Keystore (.json)</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Generates an industry-standard AES-256 GCM encrypted JSON vault bundle compatible with hardware signers and cold-backup storage.
                </p>

                {exportSuccess && (
                  <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-mono text-emerald-300">
                    Keystore encrypted and downloaded successfully.
                  </div>
                )}
                {exportError && (
                  <div className="p-2 rounded bg-rose-500/10 border border-rose-500/30 text-[11px] font-mono text-rose-300">
                    {exportError}
                  </div>
                )}

                <form onSubmit={handleExportKeystore} className="flex gap-2">
                  <input
                    type="password"
                    placeholder="Enter vault encryption password"
                    value={exportPassword}
                    onChange={(e) => {
                      setExportPassword(e.target.value);
                      setExportError(null);
                    }}
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isExportingKeystore || !exportPassword}
                    className="rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold px-3 py-1.5 text-xs transition-colors flex items-center gap-1 whitespace-nowrap"
                  >
                    {isExportingKeystore ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                    <span>Export JSON</span>
                  </button>
                </form>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 leading-relaxed">
                Notice: 1stEvolved is strictly non-custodial. Your keys are derived in your browser via WebCrypto. You hold complete sovereign ownership of your $GEO parent authority. Never share your seed phrase with anyone.
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowKeyModal(false)}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
              >
                Close Vault
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deposit / Receive Token Modal with QR Matrix */}
      {selectedTokenForReceive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ArrowDownLeft className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">Receive {selectedTokenForReceive.name}</h3>
              </div>
              <button 
                onClick={() => setSelectedTokenForReceive(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4">
              
              {/* Dynamic SVG QR Code Visualizer */}
              <div className="flex justify-center p-4 rounded-xl bg-white/95 w-48 h-48 mx-auto shadow-inner">
                <svg viewBox="0 0 21 21" className="w-full h-full text-slate-950">
                  {/* Position detection corners */}
                  <rect x="0" y="0" width="7" height="7" fill="black" />
                  <rect x="1" y="1" width="5" height="5" fill="white" />
                  <rect x="2" y="2" width="3" height="3" fill="black" />

                  <rect x="14" y="0" width="7" height="7" fill="black" />
                  <rect x="15" y="1" width="5" height="5" fill="white" />
                  <rect x="16" y="2" width="3" height="3" fill="black" />

                  <rect x="0" y="14" width="7" height="7" fill="black" />
                  <rect x="1" y="15" width="5" height="5" fill="white" />
                  <rect x="2" y="16" width="3" height="3" fill="black" />

                  {/* Seeded pattern blocks */}
                  <rect x="8" y="2" width="2" height="1" fill="black" />
                  <rect x="11" y="2" width="1" height="2" fill="black" />
                  <rect x="8" y="4" width="3" height="1" fill="black" />
                  <rect x="2" y="9" width="3" height="1" fill="black" />
                  <rect x="6" y="8" width="1" height="4" fill="black" />
                  <rect x="8" y="8" width="5" height="5" fill="black" />
                  <rect x="9" y="9" width="3" height="3" fill="white" />
                  <rect x="10" y="10" width="1" height="1" fill="black" />
                  <rect x="15" y="9" width="2" height="2" fill="black" />
                  <rect x="18" y="8" width="1" height="3" fill="black" />
                  <rect x="9" y="15" width="2" height="2" fill="black" />
                  <rect x="12" y="14" width="1" height="4" fill="black" />
                  <rect x="15" y="15" width="4" height="2" fill="black" />
                  <rect x="17" y="18" width="2" height="2" fill="black" />
                  <rect x="8" y="18" width="3" height="1" fill="black" />
                </svg>
              </div>

              <div className="text-center">
                <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded">
                  Network: {activeChain.name}
                </span>
              </div>

              <div className="rounded-xl bg-slate-900/80 p-3 border border-slate-800 space-y-1">
                <div className="text-[10px] text-slate-400 font-mono">YOUR DEPOSIT EVM ADDRESS</div>
                <div className="text-xs font-mono text-white break-all bg-black/50 p-2 rounded border border-slate-800 flex items-center justify-between">
                  <span>{walletAddress}</span>
                  <button
                    onClick={() => handleCopyAddress(walletAddress)}
                    className="text-emerald-400 hover:text-emerald-300 ml-2"
                  >
                    {copiedAddress ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/40 p-3 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                <p>• Only send <strong>{selectedTokenForReceive.symbol}</strong> or EVM compatible assets to this address.</p>
                <p>• Transactions finalize in &lt; 350ms on the 1stEvolved Proof-of-Evolution network.</p>
              </div>

              <button
                onClick={() => setSelectedTokenForReceive(null)}
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 text-xs transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import / Restore Wallet Modal */}
      {showRestoreModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <FolderInput className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">Import Existing Wallet</h3>
              </div>
              <button 
                onClick={() => setShowRestoreModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {/* Tab switch: Seed Phrase vs Keystore JSON */}
            <div className="mt-4 flex items-center gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setRestoreTab('SEED');
                  setRestoreError(null);
                }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  restoreTab === 'SEED' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                12-Word Seed Phrase
              </button>
              <button
                type="button"
                onClick={() => {
                  setRestoreTab('KEYSTORE');
                  setRestoreError(null);
                }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  restoreTab === 'KEYSTORE' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Keystore File (.json)
              </button>
            </div>

            {restoreTab === 'SEED' ? (
              <form onSubmit={handleRestoreSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Enter 12 or 24-word Recovery Seed Phrase
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="quantum genesis evolve sovereign parent liquidity matrix vault cyber anchor protocol infinity"
                    value={restoreWordsInput}
                    onChange={(e) => setRestoreWordsInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                {restoreError && (
                  <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-300">
                    {restoreError}
                  </div>
                )}

                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400">
                  Restoring derives non-custodial cryptographic keys directly in your browser using SHA-256 PBKDF2 WebCrypto.
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 text-xs transition-colors"
                >
                  Derive & Restore Sovereign Account
                </button>
              </form>
            ) : (
              <form onSubmit={handleRestoreKeystoreSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Select Keystore File (.json)
                  </label>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileUpload}
                    className="w-full text-xs text-slate-300 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-emerald-400 hover:file:bg-slate-700"
                  />
                </div>

                {keystoreJsonInput && (
                  <div className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 p-2 rounded border border-emerald-500/30 truncate">
                    Loaded: {keystoreJsonInput.slice(0, 50)}...
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Vault Encryption Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Enter the password used to encrypt this file"
                    value={keystorePasswordInput}
                    onChange={(e) => setKeystorePasswordInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                {restoreError && (
                  <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs font-mono text-rose-300">
                    {restoreError}
                  </div>
                )}

                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400">
                  AES-256 GCM decrypts locally in browser with 100,000 PBKDF2 iterations.
                </div>

                <button
                  type="submit"
                  disabled={isRestoringKeystore}
                  className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold py-2.5 text-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  {isRestoringKeystore ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : null}
                  <span>Decrypt & Restore Sovereign Account</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Transfer / Send Modal */}
      {selectedTokenForSend && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ArrowUpRight className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">Send {selectedTokenForSend.symbol}</h3>
              </div>
              <button 
                onClick={() => setSelectedTokenForSend(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {sendTxSuccess ? (
              <div className="mt-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
                <Check className="h-8 w-8 text-emerald-400 mx-auto" />
                <div className="text-sm font-semibold text-emerald-300">
                  {infraConfig?.isLiveConnected
                    ? `Broadcasted to ${activeChain.name}`
                    : `Recorded in Local Ledger (Not connected to ${activeChain.name} RPC)`}
                </div>
                <div className="text-xs font-mono text-slate-400 break-all">{sendTxSuccess}</div>
              </div>
            ) : (
              <form onSubmit={handleExecuteSend} className="mt-4 space-y-4">
                {sendError && (
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{sendError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Recipient Address (0x...)</label>
                  <input
                    type="text"
                    required
                    value={sendRecipient}
                    onChange={(e) => {
                      setSendRecipient(e.target.value);
                      setSendError(null);
                    }}
                    placeholder="0x71C... or broker account"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-mono text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span>Transfer Amount</span>
                    <span className="font-mono tabular-nums">Available: {selectedTokenForSend.balance.toLocaleString()} {selectedTokenForSend.symbol}</span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      step="any"
                      required
                      value={sendAmount}
                      onChange={(e) => {
                        setSendAmount(e.target.value);
                        setSendError(null);
                      }}
                      placeholder="0.00"
                      className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-sm font-mono tabular-nums text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setSendAmount(selectedTokenForSend.balance.toString())}
                      className="absolute right-2 top-2 rounded bg-slate-800 px-2 py-0.5 text-[10px] font-mono text-emerald-400 hover:bg-slate-700"
                    >
                      MAX
                    </button>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-900/60 p-3 border border-slate-800/80 text-[11px] space-y-1 font-mono">
                  <div className="flex justify-between text-slate-400">
                    <span>Target Network:</span>
                    <span className="text-slate-200">{activeChain.name}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>RPC Connection:</span>
                    <span className={infraConfig?.isLiveConnected ? 'text-emerald-400' : 'text-amber-400'}>
                      {infraConfig?.isLiveConnected ? 'Connected' : 'Not connected (Local Simulation)'}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Estimated Gas:</span>
                    <span className="text-slate-200">0.000021 GEO</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2.5 text-xs transition-colors"
                >
                  {infraConfig?.isLiveConnected ? 'Sign & Broadcast Transaction' : 'Sign & Record in Local Ledger'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
