import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Copy, 
  Check, 
  ExternalLink, 
  RefreshCw, 
  Layers, 
  KeyRound, 
  Lock, 
  Unlock, 
  Cpu, 
  TrendingUp, 
  ArrowRightLeft, 
  Coins, 
  GitBranch, 
  Code2, 
  Pickaxe, 
  Zap, 
  Vault, 
  Bot, 
  Activity,
  Flame,
  ChevronDown
} from 'lucide-react';
import { ChainConfig, TokenAsset } from '../types/crypto';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  activeChain: ChainConfig;
  chains: ChainConfig[];
  onSelectChain: (chain: ChainConfig) => void;
  walletAddress: string;
  isUnlocked: boolean;
  onLockToggle: () => void;
  parentGeoBalance: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  activeChain,
  chains,
  onSelectChain,
  walletAddress,
  isUnlocked,
  onLockToggle,
  parentGeoBalance
}) => {
  const [copied, setCopied] = useState(false);
  const [chainDropdownOpen, setChainDropdownOpen] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const navLinks = [
    { id: 'dashboard', label: 'Portfolio Hub' },
    { id: 'dex', label: 'Lightning DEX' },
    { id: 'miner', label: 'Miner & Rewards' },
    { id: 'asset-studio', label: 'Token & Chain Studio' },
    { id: 'contracts', label: 'Contract Deployer' },
    { id: 'broker', label: 'Safe Broker' }
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-[#080b11]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Zone 1: Single text element wordmark as per Top Bar Contract */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setCurrentTab('dashboard')} 
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
              </span>
            </div>
            <div>
              <div className="font-display text-base font-bold tracking-tight text-white flex items-center gap-1.5">
                1stEvolved <span className="text-emerald-400 text-xs font-mono font-normal border border-emerald-500/30 px-1 py-0.2 rounded bg-emerald-950/40">DEX L1</span>
              </div>
            </div>
          </button>
        </div>

        {/* Zone 2: 4-6 clean text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          {navLinks.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`transition-colors text-sm font-medium whitespace-nowrap hover:text-white ${
                currentTab === item.id 
                  ? 'text-emerald-400 font-semibold border-b-2 border-emerald-400 py-1' 
                  : 'text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Primary Actions (Network Switcher & Non-Custodial Wallet Status) */}
        <div className="flex items-center gap-2.5">
          
          {/* Network Selector */}
          <div className="relative">
            <button
              onClick={() => setChainDropdownOpen(!chainDropdownOpen)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs font-mono text-slate-200 hover:border-slate-700 transition-colors"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="hidden sm:inline max-w-[120px] truncate">{activeChain.name}</span>
              <span className="sm:hidden">{activeChain.ticker}</span>
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>

            {chainDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-800 bg-[#0c101a] p-1.5 shadow-2xl backdrop-blur-xl z-50">
                <div className="px-2 py-1.5 text-[11px] font-semibold text-slate-400 border-b border-slate-800/80 flex items-center justify-between">
                  <span>Available Networks</span>
                  <span className="text-[10px] text-emerald-400">185k TPS</span>
                </div>
                <div className="mt-1 space-y-0.5">
                  {chains.map((chain) => (
                    <button
                      key={chain.id}
                      onClick={() => {
                        onSelectChain(chain);
                        setChainDropdownOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                        activeChain.id === chain.id
                          ? 'bg-emerald-500/10 text-emerald-300 font-medium'
                          : 'text-slate-300 hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="truncate pr-2">
                        <div className="font-medium text-slate-200">{chain.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{chain.consensus.split(' ')[0]} · {chain.blockTimeSec}s block</div>
                      </div>
                      <span className="text-[10px] font-mono text-emerald-400 whitespace-nowrap">{chain.tps}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Non-custodial Address & Lock Control */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/80 p-1">
            <button
              onClick={handleCopy}
              title="Copy non-custodial address"
              className="flex items-center gap-1.5 px-2 py-1 text-xs font-mono text-slate-300 hover:text-emerald-400 transition-colors"
            >
              <span>{walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}</span>
              {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3 text-slate-400" />}
            </button>

            <button
              onClick={onLockToggle}
              title={isUnlocked ? 'Lock Vault (AES-256)' : 'Unlock Vault'}
              className={`rounded p-1 text-xs transition-colors ${
                isUnlocked 
                  ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30' 
                  : 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30'
              }`}
            >
              {isUnlocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
