import React, { useState, useEffect } from 'react';
import { 
  Vault, 
  ShieldCheck, 
  Bot, 
  Lock, 
  Unlock, 
  Sliders, 
  Check, 
  TrendingUp, 
  AlertCircle, 
  Key, 
  Users, 
  DollarSign, 
  Zap,
  RefreshCw,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  XCircle,
  CheckCircle2
} from 'lucide-react';
import { BrokerVault, TokenAsset, SafeWalletConnection, InfrastructureConfig } from '../types/crypto';
import { ConnectionNotice } from './ConnectionNotice';

interface SafeBrokerAccountProps {
  brokerVault: BrokerVault;
  tokens: TokenAsset[];
  walletAddress: string;
  connectedSafe?: SafeWalletConnection | null;
  infraConfig?: InfrastructureConfig;
  onOpenSafeModal?: () => void;
  onOpenInfraModal?: () => void;
  onDepositCollateral: (assetSymbol: string, amount: number) => void;
  onWithdrawCollateral: (assetSymbol: string, amount: number) => void;
}

interface PendingMultiSigOrder {
  id: string;
  description: string;
  amountUsd: number;
  initiator: string;
  requiredSignatures: number;
  currentSignatures: number;
  hasUserSigned: boolean;
  status: 'PENDING' | 'EXECUTED' | 'REJECTED';
}

export const SafeBrokerAccount: React.FC<SafeBrokerAccountProps> = ({
  brokerVault,
  tokens,
  walletAddress,
  connectedSafe,
  infraConfig,
  onOpenSafeModal,
  onOpenInfraModal,
  onDepositCollateral,
  onWithdrawCollateral
}) => {
  const [botActive, setBotActive] = useState(brokerVault.automatedTradingBotActive);
  const [dailyLimit, setDailyLimit] = useState(brokerVault.dailyWithdrawalLimitUsd);
  const [editingLimit, setEditingLimit] = useState(false);
  const [limitInput, setLimitInput] = useState(brokerVault.dailyWithdrawalLimitUsd.toString());
  const [availableMargin, setAvailableMargin] = useState(brokerVault.availableMarginUsd);
  const [collateralTotal, setCollateralTotal] = useState(brokerVault.collateralUsd);
  const [signersList, setSignersList] = useState<string[]>(brokerVault.multiSigSigners);
  const [requiredSignatures, setRequiredSignatures] = useState(brokerVault.requiredSignatures);

  // Modals state
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositAsset, setDepositAsset] = useState('GEO');
  const [depositMode, setDepositMode] = useState<'DEPOSIT' | 'WITHDRAW'>('DEPOSIT');
  const [depositError, setDepositError] = useState<string | null>(null);

  const [showAddSignerModal, setShowAddSignerModal] = useState(false);
  const [newSignerAddress, setNewSignerAddress] = useState('');
  const [signerError, setSignerError] = useState<string | null>(null);

  // Pending Multi-Sig Orders
  const [pendingOrders, setPendingOrders] = useState<PendingMultiSigOrder[]>([
    {
      id: 'tx-ms-8910',
      description: 'Institutional Block OTC Transfer: 25,000 $GEO to Cold Broker Custody',
      amountUsd: 371250,
      initiator: '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
      requiredSignatures: 2,
      currentSignatures: 1,
      hasUserSigned: false,
      status: 'PENDING'
    },
    {
      id: 'tx-ms-8911',
      description: 'Protocol Liquidity Injection into $POOL AMM Core Vault',
      amountUsd: 500000,
      initiator: '0x9924Fa932cDFe3784b8A172810a01B057b29A882',
      requiredSignatures: 2,
      currentSignatures: 1,
      hasUserSigned: false,
      status: 'PENDING'
    }
  ]);

  const [isConsultingAi, setIsConsultingAi] = useState(false);
  const [aiBrokerAdvice, setAiBrokerAdvice] = useState<any>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  const fetchBrokerAdvice = async () => {
    setIsConsultingAi(true);
    try {
      const response = await fetch('/api/ai/broker-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          balances: tokens.map(t => ({ symbol: t.symbol, balance: t.balance, usd: t.balance * t.priceUsd })),
          activeOrders: [{ pair: 'GEO/USDT', type: 'BUY', amount: 50000 }],
          riskTolerance: 'Institutional Safe Segregation'
        })
      });
      const data = await response.json();
      setAiBrokerAdvice(data);
    } catch (err) {
      console.error('Broker AI advice failed', err);
    } finally {
      setIsConsultingAi(false);
    }
  };

  useEffect(() => {
    fetchBrokerAdvice();
  }, []);

  const handleApplyHedge = () => {
    setFeedbackToast('Automated volatility hedge activated across $GEO and $POOL vaults!');
    setTimeout(() => setFeedbackToast(null), 4000);
  };

  useEffect(() => {
    setCollateralTotal(brokerVault.collateralUsd);
    setAvailableMargin(brokerVault.availableMarginUsd);
  }, [brokerVault.collateralUsd, brokerVault.availableMarginUsd]);

  const handleDepositOrWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    setDepositError(null);
    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt <= 0) {
      setDepositError('Please enter a valid positive collateral amount.');
      return;
    }

    if (depositMode === 'DEPOSIT') {
      const assetToken = tokens.find(t => t.symbol === depositAsset);
      if (assetToken && assetToken.balance < amt) {
        setDepositError(`Insufficient ${depositAsset} balance (Available: ${assetToken.balance.toLocaleString()} ${depositAsset})`);
        return;
      }
      onDepositCollateral(depositAsset, amt);
      const addedUsd = depositAsset === 'GEO' ? amt * 14.85 : amt;
      setFeedbackToast(`Deposited ${amt.toLocaleString()} ${depositAsset} ($${addedUsd.toLocaleString()} USD) into Prime Broker Vault!`);
    } else {
      const removedUsd = depositAsset === 'GEO' ? amt * 14.85 : amt;
      if (removedUsd > availableMargin) {
        setDepositError(`Withdrawal ($${removedUsd.toLocaleString()}) exceeds available margin ($${availableMargin.toLocaleString()}).`);
        return;
      }
      onWithdrawCollateral(depositAsset, amt);
      setFeedbackToast(`Withdrew ${amt.toLocaleString()} ${depositAsset} to sovereign non-custodial balance!`);
    }

    setShowDepositModal(false);
    setDepositAmount('');
    setDepositError(null);
    setTimeout(() => setFeedbackToast(null), 4000);
  };

  const handleAddSigner = (e: React.FormEvent) => {
    e.preventDefault();
    setSignerError(null);
    const trimmed = newSignerAddress.trim();
    if (!trimmed || !trimmed.startsWith('0x') || trimmed.length < 10) {
      setSignerError('Please enter a valid 0x co-signer address.');
      return;
    }

    setSignersList(prev => [...prev, `${trimmed} (Authorized Signer)`]);
    setFeedbackToast(`Co-signer ${trimmed.slice(0, 10)}... registered to Safe Multi-Sig policy!`);
    setShowAddSignerModal(false);
    setNewSignerAddress('');
    setSignerError(null);
    setTimeout(() => setFeedbackToast(null), 4000);
  };

  const handleSignOrder = (orderId: string) => {
    setPendingOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        const nextSigCount = o.currentSignatures + 1;
        const isFilled = nextSigCount >= o.requiredSignatures;
        return {
          ...o,
          currentSignatures: nextSigCount,
          hasUserSigned: true,
          status: isFilled ? 'EXECUTED' : 'PENDING'
        };
      }
      return o;
    }));
    setFeedbackToast(`Order ${orderId} cryptographically signed with your non-custodial key!`);
    setTimeout(() => setFeedbackToast(null), 4000);
  };

  const handleRejectOrder = (orderId: string) => {
    setPendingOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return { ...o, status: 'REJECTED' };
      }
      return o;
    }));
    setFeedbackToast(`Multi-sig order ${orderId} rejected.`);
    setTimeout(() => setFeedbackToast(null), 4000);
  };

  const safeEndpoint = infraConfig?.safeServiceUrl || 'https://safe.1stevolved.network/api/v1';
  const isSafeLive = Boolean(infraConfig?.isLiveConnected && connectedSafe?.isConnected);

  return (
    <div className="space-y-6">
      <ConnectionNotice
        isConnected={isSafeLive}
        targetName="Safe Transaction Service"
        connectionEndpoint={safeEndpoint}
        modeLabel={isSafeLive && connectedSafe ? `Connected (${connectedSafe.name})` : 'Local Multi-Sig Vault Simulation'}
        onConfigure={onOpenInfraModal}
      />

      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0c111a] p-6 lg:p-8 shadow-xl">
        <div className="absolute right-6 top-6 hidden lg:block opacity-80">
          <img 
            src="/src/assets/images/broker_safe_vault_1791005587136.jpg" 
            alt="Broker Safe Vault" 
            className="h-28 w-28 rounded-2xl object-cover border border-emerald-500/30 shadow-2xl"
          />
        </div>

        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 mb-2">
            <span>INSTITUTIONAL SAFE VAULT & BROKER DESK</span>
            <span className="text-slate-500">·</span>
            <span>Segregated Non-Custodial Collateral</span>
          </div>

          <h2 className="text-2xl lg:text-3xl font-bold font-display text-white mb-2">
            Safe Wallet & Prime Broker Account
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
            Combines multi-signature cryptographic cold storage with algorithmic execution policies. 
            Isolate core <strong className="text-emerald-400">$GEO</strong> holdings behind multi-sig rules while managing margin positions on child assets <strong className="text-cyan-400">$TGA</strong> and <strong className="text-amber-400">$POOL</strong>.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-800 tabular-nums">
            <div>
              <div className="text-xs text-slate-400">ACCOUNT NUMBER</div>
              <div className="text-sm font-bold font-mono text-white mt-0.5">{brokerVault.accountNumber}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">AVAILABLE BROKER MARGIN</div>
              <div className="text-sm font-bold font-mono text-emerald-400 mt-0.5">${availableMargin.toLocaleString()} USD</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">MULTI-SIG THRESHOLD</div>
              <div className="text-sm font-bold font-mono text-cyan-400 mt-0.5">
                {connectedSafe ? `${connectedSafe.threshold} of ${connectedSafe.owners.length}` : `${requiredSignatures} of ${signersList.length}`} Keys
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">SAFE{"{WALLET}"} LINK</div>
              <div className="text-xs font-mono mt-0.5 text-slate-200 truncate">
                {connectedSafe?.isConnected ? connectedSafe.name : 'Not connected (Local Vault)'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-5">
            <button
              onClick={() => {
                setDepositError(null);
                setDepositAmount('');
                setDepositMode('DEPOSIT');
                setShowDepositModal(true);
              }}
              className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 text-xs transition-colors flex items-center gap-1.5 shadow-lg shadow-emerald-500/20"
            >
              <ArrowDownLeft className="h-4 w-4" />
              Deposit Margin Collateral
            </button>
            <button
              onClick={() => {
                setDepositError(null);
                setDepositAmount('');
                setDepositMode('WITHDRAW');
                setShowDepositModal(true);
              }}
              className="rounded-xl border border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 font-medium px-4 py-2 text-xs transition-colors flex items-center gap-1.5"
            >
              <ArrowUpRight className="h-4 w-4" />
              Withdraw Collateral
            </button>
            <button
              onClick={() => {
                setSignerError(null);
                setNewSignerAddress('');
                setShowAddSignerModal(true);
              }}
              className="rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/40 text-slate-300 hover:text-white px-3 py-2 text-xs transition-colors flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Co-Signer
            </button>
            {onOpenSafeModal && (
              <button
                onClick={onOpenSafeModal}
                className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-medium px-3 py-2 text-xs transition-colors flex items-center gap-1.5"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Configure Safe&#123;Wallet&#125;
              </button>
            )}
          </div>
        </div>
      </div>

      {feedbackToast && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300">
          ✓ {feedbackToast}
        </div>
      )}

      {/* Grid: AI Risk Hedging & Safe Configuration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* AI Broker Engine Recommendations (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">AI Broker Portfolio & Risk Hedging Agent</h3>
              </div>
              <button
                onClick={fetchBrokerAdvice}
                disabled={isConsultingAi}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-emerald-400"
              >
                <RefreshCw className={`h-3 w-3 ${isConsultingAi ? 'animate-spin' : ''}`} />
                <span>Update Advice</span>
              </button>
            </div>

            {aiBrokerAdvice ? (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 font-mono text-[10px]">
                  <span className={aiBrokerAdvice.isLiveAi ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                    {aiBrokerAdvice.isLiveAi ? 'Connected to Gemini Live AI' : 'Not connected to Gemini Live API (Deterministic Advisory)'}
                  </span>
                  <span className="text-slate-400">
                    Connection: {aiBrokerAdvice.connectionEndpoint || '/api/ai/broker-advice'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
                  <div className="rounded-xl bg-slate-900/80 p-3 border border-slate-800">
                    <div className="text-[10px] text-slate-400">PORTFOLIO HEALTH SCORE</div>
                    <div className="text-xl font-bold text-emerald-400 mt-1">
                      {aiBrokerAdvice.portfolioHealthScore}/100
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-900/80 p-3 border border-slate-800">
                    <div className="text-[10px] text-slate-400">DIVERSIFICATION STATUS</div>
                    <div className="text-xl font-bold text-white mt-1">
                      {aiBrokerAdvice.diversificationStatus}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
                  <div className="text-xs font-semibold text-emerald-400 font-mono mb-1">RECOMMENDED HEDGE STRATEGY</div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {aiBrokerAdvice.hedgeSuggestion}
                  </p>
                  <button
                    onClick={handleApplyHedge}
                    className="mt-3 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
                  >
                    Execute Algorithmic Hedge Position
                  </button>
                </div>

                {aiBrokerAdvice.actionItems && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-300">Safe Broker Action Directives:</div>
                    {aiBrokerAdvice.actionItems.map((item: string, i: number) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-slate-400">
                        <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-400">
                <RefreshCw className="h-4 w-4 animate-spin text-emerald-400 mx-auto mb-2" />
                Calculating institutional capital efficiency models...
              </div>
            )}
          </div>

          {/* Pending Multi-Sig Approvals Queue */}
          <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Key className="h-4 w-4 text-emerald-400" />
                <h4 className="text-sm font-semibold text-white">Pending Multi-Sig Queue ({pendingOrders.filter(o => o.status === 'PENDING').length})</h4>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Hardware & Safe Co-Signed</span>
            </div>

            <div className="mt-3 space-y-3">
              {pendingOrders.map(order => (
                <div key={order.id} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 text-xs font-mono space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-semibold text-white">{order.description}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">Value: ${order.amountUsd.toLocaleString()} USD · Initiator: {order.initiator.slice(0, 10)}...</div>
                    </div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                      order.status === 'EXECUTED' 
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
                        : order.status === 'REJECTED'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}>
                      {order.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[11px]">
                    <div className="text-slate-400">
                      Signatures: <strong className="text-white">{order.currentSignatures}/{order.requiredSignatures}</strong>
                    </div>

                    {order.status === 'PENDING' && (
                      <div className="flex items-center gap-2">
                        {!order.hasUserSigned ? (
                          <button
                            onClick={() => handleSignOrder(order.id)}
                            className="rounded-lg bg-emerald-500 text-slate-950 font-bold px-2.5 py-1 text-[11px] hover:bg-emerald-400"
                          >
                            Sign with Primary Key
                          </button>
                        ) : (
                          <span className="text-emerald-400 text-[11px] font-semibold flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Signed
                          </span>
                        )}
                        <button
                          onClick={() => handleRejectOrder(order.id)}
                          className="rounded-lg bg-slate-800 text-rose-400 hover:bg-rose-950/40 px-2 py-1 text-[11px]"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Safe Wallet Signers & Protection Parameters (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-6 shadow-xl">
            <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Multi-Signature Safe Authority
            </h4>

            <div className="space-y-3 text-xs">
              <div className="rounded-xl bg-slate-900/80 p-3 border border-slate-800">
                <div className="flex justify-between text-slate-400 mb-1">
                  <span>Automated Arbitrage Bot</span>
                  <button
                    onClick={() => setBotActive(!botActive)}
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded transition-colors ${
                      botActive ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {botActive ? 'ACTIVE' : 'PAUSED'}
                  </button>
                </div>
                <div className="text-[11px] text-slate-500">
                  Continuously captures micro-spread arbitrage between DEX pools and external broker liquidity.
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/80 p-3 border border-slate-800">
                <div className="flex justify-between text-slate-400 mb-1">
                  <span>Daily Safe Withdrawal Limit</span>
                  <button
                    onClick={() => {
                      setLimitInput(dailyLimit.toString());
                      setEditingLimit(!editingLimit);
                    }}
                    className="text-[10px] text-emerald-400 hover:underline"
                  >
                    {editingLimit ? 'Cancel' : 'Adjust'}
                  </button>
                </div>
                {editingLimit ? (
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={limitInput}
                      onChange={(e) => setLimitInput(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-700 bg-black/50 px-2.5 py-1 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const parsed = parseFloat(limitInput);
                        if (!isNaN(parsed) && parsed >= 0) {
                          setDailyLimit(parsed);
                          setEditingLimit(false);
                          setFeedbackToast(`Daily withdrawal cap updated to $${parsed.toLocaleString()} USD`);
                          setTimeout(() => setFeedbackToast(null), 3000);
                        }
                      }}
                      className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-2.5 py-1 text-[11px]"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <div className="text-base font-bold font-mono text-white tabular-nums">
                    ${dailyLimit.toLocaleString()} USD
                  </div>
                )}
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Transactions exceeding limit require second-key authorization.
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between items-center text-slate-400 font-mono text-[11px]">
                  <span>AUTHORIZED SIGNING KEYS ({signersList.length}):</span>
                  <button
                    onClick={() => setShowAddSignerModal(true)}
                    className="text-emerald-400 hover:underline flex items-center gap-0.5 text-[10px]"
                  >
                    <Plus className="h-3 w-3" /> Add
                  </button>
                </div>
                {signersList.map((signer, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-black/40 border border-slate-800 font-mono text-[10px] text-slate-300 truncate">
                    {signer}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Margin Deposit / Withdraw Modal */}
      {showDepositModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Vault className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">
                  {depositMode === 'DEPOSIT' ? 'Deposit Margin Collateral' : 'Withdraw Collateral'}
                </h3>
              </div>
              <button 
                onClick={() => setShowDepositModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleDepositOrWithdraw} className="mt-4 space-y-4">
              {depositError && (
                <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-950/30 text-xs text-rose-200 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
                  <span>{depositError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Select Collateral Asset</label>
                <select
                  value={depositAsset}
                  onChange={(e) => {
                    setDepositAsset(e.target.value);
                    if (depositError) setDepositError(null);
                  }}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="GEO">GEO ($GEO) - Genesis Parent ($14.85)</option>
                  <option value="USDT">USDT - Institutional Dollar ($1.00)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Amount</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={depositAmount}
                  onChange={(e) => {
                    setDepositAmount(e.target.value);
                    if (depositError) setDepositError(null);
                  }}
                  placeholder="1000"
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-mono text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400">
                Collateral state: {isSafeLive ? `Synced with ${safeEndpoint}` : `Local Simulation · Connection: ${safeEndpoint}`}
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 text-xs transition-colors"
              >
                {depositMode === 'DEPOSIT' ? 'Confirm Margin Deposit' : 'Confirm Collateral Withdrawal'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Co-Signer Modal */}
      {showAddSignerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">Add Safe Co-Signer</h3>
              </div>
              <button 
                onClick={() => {
                  setShowAddSignerModal(false);
                  setSignerError(null);
                }}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSigner} className="mt-4 space-y-4">
              {signerError && (
                <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-950/30 text-xs text-rose-200 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
                  <span>{signerError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Co-Signer Address (0x...)</label>
                <input
                  type="text"
                  required
                  value={newSignerAddress}
                  onChange={(e) => {
                    setNewSignerAddress(e.target.value);
                    if (signerError) setSignerError(null);
                  }}
                  placeholder="0x9924Fa932cDFe3784b8A172810a01B057b29A882"
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Required Signatures Threshold
                </label>
                <select
                  value={requiredSignatures}
                  onChange={(e) => setRequiredSignatures(parseInt(e.target.value))}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value={2}>2 Signatures Required</option>
                  <option value={3}>3 Signatures Required</option>
                  <option value={4}>4 Signatures Required</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 text-xs transition-colors"
              >
                Authorize & Register Signer
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
