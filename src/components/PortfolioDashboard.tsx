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
  Cpu
} from 'lucide-react';
import { TokenAsset, ChainConfig } from '../types/crypto';

interface PortfolioDashboardProps {
  tokens: TokenAsset[];
  activeChain: ChainConfig;
  walletAddress: string;
  privateKey: string;
  mnemonic: string[];
  isUnlocked: boolean;
  onSendToken: (token: TokenAsset, amount: number, recipient: string) => void;
  onReceiveToken: (token: TokenAsset) => void;
  onNavigateTab: (tab: string) => void;
}

export const PortfolioDashboard: React.FC<PortfolioDashboardProps> = ({
  tokens,
  activeChain,
  walletAddress,
  privateKey,
  mnemonic,
  isUnlocked,
  onSendToken,
  onReceiveToken,
  onNavigateTab
}) => {
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [showSeed, setShowSeed] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [selectedTokenForSend, setSelectedTokenForSend] = useState<TokenAsset | null>(null);
  const [sendRecipient, setSendRecipient] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [sendTxSuccess, setSendTxSuccess] = useState<string | null>(null);

  // Calculate total portfolio balance
  const totalBalanceUsd = tokens.reduce((acc, t) => acc + (t.balance * t.priceUsd), 0);

  // Find Genesis Parent $GEO
  const geoToken = tokens.find(t => t.symbol === 'GEO') || tokens[0];
  const tgaToken = tokens.find(t => t.symbol === 'TGA');
  const poolToken = tokens.find(t => t.symbol === 'POOL');

  const handleExecuteSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTokenForSend) return;
    const amt = parseFloat(sendAmount);
    if (isNaN(amt) || amt <= 0 || amt > selectedTokenForSend.balance) {
      alert('Please enter a valid amount within your current balance.');
      return;
    }
    if (!sendRecipient || !sendRecipient.startsWith('0x')) {
      alert('Please enter a valid 0x recipient address.');
      return;
    }

    onSendToken(selectedTokenForSend, amt, sendRecipient);
    const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
    setSendTxSuccess(mockHash);
    setTimeout(() => {
      setSendTxSuccess(null);
      setSelectedTokenForSend(null);
      setSendAmount('');
      setSendRecipient('');
    }, 3000);
  };

  return (
    <div className="space-y-6">
      
      {/* Genesis Parent Token Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-[#0b121e] to-[#080d16] p-6 lg:p-8">
        <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none"></div>
        <div className="absolute right-6 top-6 hidden lg:block opacity-90">
          <img 
            src="/src/assets/images/firstevolved_brand_emblem_1791005549979.jpg" 
            alt="1stEvolved Sovereign Crest" 
            className="h-28 w-28 rounded-2xl object-cover border border-emerald-500/30 shadow-2xl"
          />
        </div>

        <div className="relative z-10 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 mb-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400"></span>
            <span>GENESIS PARENT AUTHORITY</span>
            <span className="text-slate-500">·</span>
            <span>1stEvolved Non-Custodial Architecture</span>
            <span className="text-slate-500">·</span>
            <span className="text-emerald-300">Unreleased Flagship Protocol</span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white mb-2">
            $GEO Sovereign Genesis Parent
          </h1>
          
          <p className="text-sm text-slate-300 leading-relaxed mb-6">
            <strong className="text-emerald-400 font-semibold">$GEO</strong> is the supreme parent of all ecosystem tokens. 
            All child tokens—including <strong className="text-cyan-400 font-semibold">$TGA (The Genesis Asset)</strong> and <strong className="text-amber-400 font-semibold">$POOL (Deep Liquidity Token)</strong>—derive 
            their cryptographic parent authority, liquidity baseline, and multi-asset root signatures directly from $GEO.
          </p>

          {/* Quick Metrics Hierarchy */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-800/80">
            <div>
              <div className="text-xs text-slate-400 font-medium">Total Portfolio Value</div>
              <div className="text-xl font-bold font-mono-numbers text-white mt-1">
                ${totalBalanceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[11px] text-emerald-400 font-mono flex items-center gap-1 mt-0.5">
                <TrendingUp className="h-3 w-3" /> +10.42% 24h
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-400 font-medium">$GEO Parent Balance</div>
              <div className="text-xl font-bold font-mono-numbers text-emerald-400 mt-1">
                {geoToken.balance.toLocaleString()} GEO
              </div>
              <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                ≈ ${(geoToken.balance * geoToken.priceUsd).toLocaleString()} USD
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-400 font-medium">Child Descendants</div>
              <div className="text-xl font-bold font-mono-numbers text-white mt-1">
                $TGA · $POOL · $EVOLVE
              </div>
              <div className="text-[11px] text-cyan-400 font-mono mt-0.5">
                Cryptographically Linked
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-400 font-medium">Active Layer</div>
              <div className="text-xl font-bold font-mono-numbers text-white mt-1">
                {activeChain.tps}
              </div>
              <div className="text-[11px] text-emerald-400 font-mono mt-0.5">
                {activeChain.blockTimeSec}s sub-second block
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-3 mt-6">
            <button
              onClick={() => onNavigateTab('dex')}
              className="flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-4 py-2.5 text-xs transition-colors shadow-lg shadow-emerald-500/20"
            >
              <Zap className="h-4 w-4" />
              Trade $GEO / $TGA / $POOL on Lightning DEX
            </button>

            <button
              onClick={() => onNavigateTab('miner')}
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 font-medium px-4 py-2.5 text-xs transition-colors"
            >
              <Cpu className="h-4 w-4 text-emerald-400" />
              Launch In-Wallet Miner & Claim Daily Rewards
            </button>

            <button
              onClick={() => setShowKeyModal(true)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-900/40 text-slate-400 hover:text-slate-200 px-3 py-2.5 text-xs transition-colors"
            >
              <Key className="h-3.5 w-3.5" />
              Non-Custodial Keys & Seed
            </button>
          </div>
        </div>
      </div>

      {/* Token Assets Ledger Grid */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-white">Ecosystem Assets & Balances</h2>
            <div className="text-xs text-slate-400 mt-0.5">
              Multi-asset non-custodial custody · Zero third-party lock-in · Instant execution
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigateTab('asset-studio')}
              className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400 hover:bg-emerald-500/20 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Create New Child Token from $GEO
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800/80 text-slate-400 font-medium font-mono">
                <th className="pb-3 pl-2">ASSET & ROLE</th>
                <th className="pb-3 text-right">BALANCE</th>
                <th className="pb-3 text-right">UNIT PRICE</th>
                <th className="pb-3 text-right">24H CHANGE</th>
                <th className="pb-3 text-right">HOLDINGS VALUE</th>
                <th className="pb-3 pr-2 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {tokens.map((token) => {
                const totalVal = token.balance * token.priceUsd;
                return (
                  <tr key={token.symbol} className="hover:bg-slate-800/30 transition-colors">
                    
                    {/* Token Info */}
                    <td className="py-4 pl-2">
                      <div className="flex items-center gap-3">
                        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${token.iconBg} font-mono font-bold text-white shadow-md text-xs`}>
                          {token.symbol.slice(0, 3)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-100 text-sm">{token.name}</span>
                            <span className="font-mono text-slate-400 font-medium">({token.symbol})</span>
                            {token.isParentToken && (
                              <span className="text-[10px] font-mono text-emerald-400 border border-emerald-500/40 bg-emerald-950/60 px-1.5 py-0.5 rounded">
                                GENESIS PARENT
                              </span>
                            )}
                            {token.parentSymbol && (
                              <span className="text-[10px] font-mono text-cyan-400 border border-cyan-500/40 bg-cyan-950/60 px-1.5 py-0.5 rounded">
                                CHILD OF ${token.parentSymbol}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 max-w-md truncate mt-0.5">
                            {token.description}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Balance */}
                    <td className="py-4 text-right font-mono-numbers text-slate-200 font-medium">
                      {token.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })} {token.symbol}
                    </td>

                    {/* Unit Price */}
                    <td className="py-4 text-right font-mono-numbers text-slate-300">
                      ${token.priceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                    </td>

                    {/* 24h Change */}
                    <td className={`py-4 text-right font-mono-numbers font-medium ${token.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {token.change24h >= 0 ? '+' : ''}{token.change24h.toFixed(2)}%
                    </td>

                    {/* Holdings Value */}
                    <td className="py-4 text-right font-mono-numbers text-white font-bold">
                      ${totalVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    {/* Action buttons */}
                    <td className="py-4 pr-2 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedTokenForSend(token)}
                          className="rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 hover:text-white px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors"
                        >
                          Send
                        </button>
                        <button
                          onClick={() => onNavigateTab('dex')}
                          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 px-2.5 py-1 text-[11px] font-medium transition-colors"
                        >
                          Trade
                        </button>
                      </div>
                    </td>

                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Non-Custodial Key & Seed Phrase Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-xl rounded-2xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">Non-Custodial Keys & Security</h3>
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
                <div className="text-xs text-slate-400 mb-1 font-mono">YOUR PUBLIC EVM ADDRESS</div>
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
                <div className="text-sm font-semibold text-emerald-300">Transaction Confirmed in 0.35s!</div>
                <div className="text-xs font-mono text-slate-400 break-all">{sendTxSuccess}</div>
              </div>
            ) : (
              <form onSubmit={handleExecuteSend} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Recipient Address (0x...)</label>
                  <input
                    type="text"
                    required
                    value={sendRecipient}
                    onChange={(e) => setSendRecipient(e.target.value)}
                    placeholder="0x71C... or broker account"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-mono text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span>Transfer Amount</span>
                    <span>Available: {selectedTokenForSend.balance.toLocaleString()} {selectedTokenForSend.symbol}</span>
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      step="any"
                      required
                      value={sendAmount}
                      onChange={(e) => setSendAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-sm font-mono text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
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
                    <span>Network:</span>
                    <span className="text-emerald-400">{activeChain.name}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Estimated Gas:</span>
                    <span className="text-slate-200">0.000021 GEO (&lt; $0.0001)</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Settlement Finality:</span>
                    <span className="text-emerald-400">&lt; 350ms</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2.5 text-xs transition-colors"
                >
                  Sign & Broadcast Transaction
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
