import React, { useState } from 'react';
import { 
  Sparkles, 
  Layers, 
  GitBranch, 
  Coins, 
  Cpu, 
  Check, 
  AlertCircle, 
  Plus, 
  Zap, 
  Share2,
  Sliders,
  ShieldCheck
} from 'lucide-react';
import { TokenAsset, ChainConfig, InfrastructureConfig } from '../types/crypto';
import { ConnectionNotice } from './ConnectionNotice';

interface AssetAndChainStudioProps {
  tokens: TokenAsset[];
  chains: ChainConfig[];
  activeChain?: ChainConfig;
  infraConfig?: InfrastructureConfig;
  onOpenInfraModal?: () => void;
  onCreateChildToken: (token: TokenAsset) => void;
  onCreateCustomChain: (chain: ChainConfig) => void;
  walletAddress: string;
}

export const AssetAndChainStudio: React.FC<AssetAndChainStudioProps> = ({
  tokens,
  chains,
  activeChain,
  infraConfig,
  onOpenInfraModal,
  onCreateChildToken,
  onCreateCustomChain,
  walletAddress
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'TOKEN_CREATION' | 'CHAIN_CREATION'>('TOKEN_CREATION');

  // Token Creation Form State
  const [tokenName, setTokenName] = useState('');
  const [tokenSymbol, setTokenSymbol] = useState('');
  const [parentSymbol, setParentSymbol] = useState('GEO');
  const [initialSupply, setInitialSupply] = useState('10000000');
  const [tokenDecimals, setTokenDecimals] = useState(18);
  const [tokenDesc, setTokenDesc] = useState('');
  const [isMintable, setIsMintable] = useState(true);
  const [isBurnable, setIsBurnable] = useState(true);
  const [hasYieldPool, setHasYieldPool] = useState(true);
  const [tokenSuccess, setTokenSuccess] = useState<string | null>(null);

  // Chain Creation Form State
  const [chainName, setChainName] = useState('');
  const [chainTicker, setChainTicker] = useState('');
  const [chainBlockTime, setChainBlockTime] = useState('0.35');
  const [chainTargetTps, setChainTargetTps] = useState('250,000 TPS');
  const [chainConsensus, setChainConsensus] = useState('Proof of Evolution (Zero-Knowledge DAG)');
  const [chainSuccess, setChainSuccess] = useState<string | null>(null);

  const geoToken = tokens.find(t => t.symbol === 'GEO') || tokens[0];

  const handleCreateToken = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenName || !tokenSymbol) return;

    const cleanSymbol = tokenSymbol.toUpperCase().trim();
    const mockContractAddr = '0x' + Array.from({length: 40}, () => Math.floor(Math.random() * 16).toString(16)).join('');

    const newToken: TokenAsset = {
      symbol: cleanSymbol,
      name: tokenName,
      isParentToken: false,
      parentSymbol: parentSymbol, // Linked directly to parent $GEO
      category: '1stEvolved Sovereign',
      balance: parseFloat(initialSupply),
      priceUsd: 1.00,
      change24h: 0.00,
      decimals: tokenDecimals,
      contractAddress: mockContractAddr,
      chain: '1stEvolved L1 Genesis',
      totalSupply: `${parseFloat(initialSupply).toLocaleString()} ${cleanSymbol}`,
      description: tokenDesc || `Decentralized child token derived from sovereign parent $GEO with automated liquidity routes.`,
      iconBg: 'from-cyan-500 to-indigo-600'
    };

    onCreateChildToken(newToken);
    setTokenSuccess(`Digital Asset $${cleanSymbol} minted with parent authority root $${parentSymbol}! Contract: ${mockContractAddr.slice(0, 10)}...`);
    setTokenName('');
    setTokenSymbol('');
    setTokenDesc('');
    setTimeout(() => setTokenSuccess(null), 5000);
  };

  const handleCreateChain = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chainName || !chainTicker) return;

    const newChainId = Math.floor(Math.random() * 90000) + 10000;
    const newChain: ChainConfig = {
      id: `custom-chain-${newChainId}`,
      name: chainName,
      ticker: chainTicker.toUpperCase(),
      category: 'Custom AppChain',
      rpcUrl: `https://rpc.${chainName.toLowerCase().replace(/\s+/g, '')}.1stevolved.network`,
      chainId: newChainId,
      blockTimeSec: parseFloat(chainBlockTime) || 0.4,
      tps: chainTargetTps,
      consensus: chainConsensus,
      status: 'active',
      isCustom: true
    };

    onCreateCustomChain(newChain);
    setChainSuccess(`Custom App-Chain "${chainName}" (Chain ID: ${newChainId}) deployed and registered into wallet network switcher!`);
    setChainName('');
    setChainTicker('');
    setTimeout(() => setChainSuccess(null), 5000);
  };

  const rpcEndpoint = infraConfig?.rpcUrl || activeChain?.rpcUrl || 'https://rpc.1stevolved.network/v1';

  return (
    <div className="space-y-6">
      <ConnectionNotice
        isConnected={Boolean(infraConfig?.isLiveConnected)}
        targetName="1stEvolved Genesis Registry"
        connectionEndpoint={rpcEndpoint}
        modeLabel={infraConfig?.isLiveConnected ? 'Live Registry RPC Connected' : 'Local Registry Simulation'}
        onConfigure={onOpenInfraModal}
      />

      {/* Header and Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0c111a] p-5">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-400" />
            Digital Asset & Sovereign Chain Genesis Studio
          </h2>
          <div className="text-xs text-slate-400 mt-0.5">
            Spawn descendant tokens rooted in parent <strong className="text-emerald-400">$GEO</strong> or deploy independent Layer-1 / Layer-2 AppChains
          </div>
        </div>

        {/* Sub-tab pills */}
        <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveSubTab('TOKEN_CREATION')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeSubTab === 'TOKEN_CREATION'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Spawn Child Token
          </button>
          <button
            onClick={() => setActiveSubTab('CHAIN_CREATION')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              activeSubTab === 'CHAIN_CREATION'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Deploy Custom Chain
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: Token Creation Engine */}
      {activeSubTab === 'TOKEN_CREATION' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0c101a] p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="text-base font-semibold text-white">Token Parameter Specifier</h3>
              <span className="text-xs font-mono text-emerald-400">ERC-20 / Genesis Compatible</span>
            </div>

            {tokenSuccess && (
              <div className="mt-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300">
                ✓ {tokenSuccess}
              </div>
            )}

            <form onSubmit={handleCreateToken} className="mt-4 space-y-4">
              
              {/* Parent Token Anchor */}
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5 space-y-1">
                <label className="block text-xs font-semibold text-emerald-400">
                  Select Parent Genesis Anchor (Root Authority)
                </label>
                <div className="flex items-center gap-2 mt-1">
                  <select
                    value={parentSymbol}
                    onChange={(e) => setParentSymbol(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none"
                  >
                    <option value="GEO">GEO ($GEO) - Supreme Genesis Parent Root</option>
                  </select>
                </div>
                <div className="text-[11px] text-slate-400 pt-1">
                  All ecosystem assets ($TGA, $POOL, and your new token) derive verifiable parent authority from $GEO.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Token Full Name</label>
                  <input
                    type="text"
                    required
                    value={tokenName}
                    onChange={(e) => setTokenName(e.target.value)}
                    placeholder="e.g. Quantum Evolution Token"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-mono text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Ticker Symbol</label>
                  <input
                    type="text"
                    required
                    value={tokenSymbol}
                    onChange={(e) => setTokenSymbol(e.target.value)}
                    placeholder="e.g. QEVO"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-mono text-white placeholder-slate-600 uppercase focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Initial Total Supply</label>
                  <input
                    type="number"
                    required
                    value={initialSupply}
                    onChange={(e) => setInitialSupply(e.target.value)}
                    placeholder="10000000"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-mono text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Decimals</label>
                  <input
                    type="number"
                    value={tokenDecimals}
                    onChange={(e) => setTokenDecimals(parseInt(e.target.value) || 18)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Token Purpose / Description</label>
                <textarea
                  rows={2}
                  value={tokenDesc}
                  onChange={(e) => setTokenDesc(e.target.value)}
                  placeholder="Describe your digital asset utility, reward mechanism, or governance..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-3 gap-2 pt-2">
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-800 bg-slate-900/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isMintable}
                    onChange={(e) => setIsMintable(e.target.checked)}
                    className="rounded text-emerald-500 focus:ring-0"
                  />
                  <span className="text-xs text-slate-300">Mintable</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-800 bg-slate-900/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isBurnable}
                    onChange={(e) => setIsBurnable(e.target.checked)}
                    className="rounded text-emerald-500 focus:ring-0"
                  />
                  <span className="text-xs text-slate-300">Burnable</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-800 bg-slate-900/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasYieldPool}
                    onChange={(e) => setHasYieldPool(e.target.checked)}
                    className="rounded text-emerald-500 focus:ring-0"
                  />
                  <span className="text-xs text-slate-300">Pool Routing</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 text-xs transition-colors shadow-lg shadow-emerald-500/20"
              >
                Compile & Mint Child Token Rooted to $GEO
              </button>
            </form>
          </div>

          {/* Right Preview Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5">
              <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Live Genesis Parent Hierarchy
              </h4>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-950/30">
                  <div className="font-bold text-emerald-400 font-mono flex items-center justify-between tabular-nums">
                    <span>$GEO (Supreme Parent Root)</span>
                    <span>100M GEO</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Supplies cryptographic root keys, global security proofs, and sovereign consensus authority.
                  </div>
                </div>

                <div className="pl-4 space-y-2">
                  <div className="p-2.5 rounded-xl border border-cyan-500/30 bg-cyan-950/20">
                    <div className="font-semibold text-cyan-300 font-mono flex justify-between tabular-nums">
                      <span>↳ $TGA (Descendant 1)</span>
                      <span>500M TGA</span>
                    </div>
                    <div className="text-[10px] text-slate-400">Institutional High-Velocity Settlement Asset</div>
                  </div>

                  <div className="p-2.5 rounded-xl border border-amber-500/30 bg-amber-950/20">
                    <div className="font-semibold text-amber-300 font-mono flex justify-between tabular-nums">
                      <span>↳ $POOL (Descendant 2)</span>
                      <span>250M POOL</span>
                    </div>
                    <div className="text-[10px] text-slate-400">Deep DEX Protocol Liquidity & Yield Backbone</div>
                  </div>

                  {tokenSymbol && (
                    <div className="p-2.5 rounded-xl border border-purple-500/40 bg-purple-950/30">
                      <div className="font-semibold text-purple-300 font-mono flex justify-between tabular-nums">
                        <span>↳ ${tokenSymbol.toUpperCase()} (Pending Child)</span>
                        <span>{parseFloat(initialSupply || '0').toLocaleString()}</span>
                      </div>
                      <div className="text-[10px] text-slate-400">Ready to deploy under $GEO parent branch</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* SUB-TAB 2: Custom Chain Genesis Engine */}
      {activeSubTab === 'CHAIN_CREATION' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0c101a] p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="text-base font-semibold text-white">App-Chain Genesis Generator</h3>
              <span className="text-xs font-mono text-emerald-400">EVM & zkDAG Compatible</span>
            </div>

            {chainSuccess && (
              <div className="mt-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300">
                ✓ {chainSuccess}
              </div>
            )}

            <form onSubmit={handleCreateChain} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Network / Chain Name</label>
                  <input
                    type="text"
                    required
                    value={chainName}
                    onChange={(e) => setChainName(e.target.value)}
                    placeholder="e.g. 1stEvolved Velocity L2"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-mono text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Native Gas Ticker</label>
                  <input
                    type="text"
                    required
                    value={chainTicker}
                    onChange={(e) => setChainTicker(e.target.value)}
                    placeholder="e.g. VELO or GEO"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-mono text-white uppercase placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Target Block Time (seconds)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={chainBlockTime}
                    onChange={(e) => setChainBlockTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Theoretical Throughput</label>
                  <input
                    type="text"
                    value={chainTargetTps}
                    onChange={(e) => setChainTargetTps(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Consensus Engine</label>
                <select
                  value={chainConsensus}
                  onChange={(e) => setChainConsensus(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="Proof of Evolution (Zero-Knowledge DAG)">Proof of Evolution (Zero-Knowledge DAG)</option>
                  <option value="Direct Acyclic State Mesh (Sub-second)">Direct Acyclic State Mesh (Sub-second)</option>
                  <option value="Optimistic Lightning Rollup">Optimistic Lightning Rollup</option>
                  <option value="Decentralized Proof of Stake (dPoS)">Decentralized Proof of Stake (dPoS)</option>
                </select>
              </div>

              <div className="rounded-xl bg-slate-900/60 p-3.5 border border-slate-800 text-[11px] text-slate-400 space-y-1 font-mono">
                <div>Genesis Validator: <span className="text-emerald-400">{walletAddress.slice(0, 16)}...</span></div>
                <div>Native Bridge: <span className="text-white">1stEvolved Sovereign Interoperability Gateway</span></div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 text-xs transition-colors shadow-lg shadow-emerald-500/20"
              >
                Deploy Sovereign Chain & Auto-Register to Wallet
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0c101a] p-5">
            <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-emerald-400" />
              Existing Active Networks ({chains.length})
            </h4>

            <div className="space-y-2.5">
              {chains.map((chain) => (
                <div key={chain.id} className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>{chain.name}</span>
                      <span className="text-[10px] font-mono text-emerald-400 font-normal">({chain.ticker})</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Chain ID: {chain.chainId} · {chain.blockTimeSec}s block
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-mono text-emerald-400 border border-emerald-500/30 bg-emerald-950/40 px-1.5 py-0.5 rounded">
                      {chain.tps}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
