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
  RefreshCw
} from 'lucide-react';
import { BrokerVault, TokenAsset } from '../types/crypto';

interface SafeBrokerAccountProps {
  brokerVault: BrokerVault;
  tokens: TokenAsset[];
  walletAddress: string;
}

export const SafeBrokerAccount: React.FC<SafeBrokerAccountProps> = ({
  brokerVault,
  tokens,
  walletAddress
}) => {
  const [botActive, setBotActive] = useState(brokerVault.automatedTradingBotActive);
  const [dailyLimit, setDailyLimit] = useState(brokerVault.dailyWithdrawalLimitUsd);
  const [isConsultingAi, setIsConsultingAi] = useState(false);
  const [aiBrokerAdvice, setAiBrokerAdvice] = useState<any>(null);
  const [hedgeToast, setHedgeToast] = useState<string | null>(null);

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
    setHedgeToast('Automated volatility hedge activated across $GEO and $POOL vaults!');
    setTimeout(() => setHedgeToast(null), 4000);
  };

  return (
    <div className="space-y-6">

      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0c101a] p-6 lg:p-8">
        <div className="absolute right-6 top-6 hidden lg:block opacity-80">
          <img 
            src="/src/assets/images/broker_safe_vault_1791005587136.jpg" 
            alt="Broker Safe Vault" 
            className="h-28 w-28 rounded-2xl object-cover border border-emerald-500/30 shadow-2xl"
          />
        </div>

        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 mb-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400"></span>
            <span>INSTITUTIONAL SAFE VAULT & BROKER DESK</span>
            <span className="text-slate-500">·</span>
            <span>Segregated Non-Custodial Collateral</span>
          </div>

          <h2 className="text-2xl lg:text-3xl font-bold font-display text-white mb-2">
            Safe Wallet & Prime Broker Account
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
            Combines multi-signature cryptographic cold storage with algorithmic high-frequency trading execution. 
            Isolate your core <strong className="text-emerald-400">$GEO</strong> holdings behind hardware-grade safe policies while deploying automated 
            market making strategies on child assets <strong className="text-cyan-400">$TGA</strong> and <strong className="text-amber-400">$POOL</strong>.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800">
            <div>
              <div className="text-xs text-slate-400">ACCOUNT NUMBER</div>
              <div className="text-sm font-bold font-mono text-white mt-0.5">{brokerVault.accountNumber}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">AVAILABLE BROKER MARGIN</div>
              <div className="text-sm font-bold font-mono text-emerald-400 mt-0.5">${brokerVault.availableMarginUsd.toLocaleString()} USD</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">MULTI-SIG THRESHOLD</div>
              <div className="text-sm font-bold font-mono text-cyan-400 mt-0.5">{brokerVault.requiredSignatures} of {brokerVault.multiSigSigners.length} Keys Required</div>
            </div>
          </div>
        </div>
      </div>

      {hedgeToast && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300">
          ✓ {hedgeToast}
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
                <div className="grid grid-cols-2 gap-3 text-xs font-mono">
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
        </div>

        {/* Safe Wallet Signers & Protection Parameters (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-6">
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
                <div className="text-slate-400 mb-1">Daily Safe Withdrawal Limit</div>
                <div className="text-base font-bold font-mono text-white">
                  ${dailyLimit.toLocaleString()} USD
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Transactions exceeding limit require second-key authorization.
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <div className="text-slate-400 font-mono text-[11px]">AUTHORIZED SIGNING KEYS:</div>
                {brokerVault.multiSigSigners.map((signer, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-black/40 border border-slate-800 font-mono text-[10px] text-slate-300 truncate">
                    {signer}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
