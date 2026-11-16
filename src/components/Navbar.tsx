import React, { useState } from 'react';
import {
  ShieldCheck,
  Copy,
  Check,
  Lock,
  Unlock,
  ChevronDown,
  Menu,
  X,
  LayoutDashboard,
  ArrowRightLeft,
  Vault,
  FileSpreadsheet,
  Pickaxe,
  Layers,
  Code2,
  Server,
  KeyRound,
  ChevronRight,
  Download
} from 'lucide-react';
import { ChainConfig, SafeWalletConnection, InfrastructureConfig } from '../types/crypto';

export interface NavItem {
  id: string;
  label: string;
  group: 'treasury' | 'protocol';
  icon: React.ComponentType<{ className?: string }>;
}

export const WORKSPACE_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Portfolio Hub', group: 'treasury', icon: LayoutDashboard },
  { id: 'dex', label: 'Lightning DEX', group: 'treasury', icon: ArrowRightLeft },
  { id: 'broker', label: 'Safe Broker', group: 'treasury', icon: Vault },
  { id: 'ledger', label: 'Audit Ledger', group: 'treasury', icon: FileSpreadsheet },
  { id: 'miner', label: 'Miner & Validator', group: 'protocol', icon: Pickaxe },
  { id: 'asset-studio', label: 'Asset & Chain Studio', group: 'protocol', icon: Layers },
  { id: 'contracts', label: 'Smart Contracts', group: 'protocol', icon: Code2 }
];

interface InstitutionalSidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  parentGeoBalance: number;
  connectedSafe: SafeWalletConnection | null;
  onOpenSafeModal: () => void;
  infraConfig: InfrastructureConfig;
  isLiveStreamActive: boolean;
  currentBlockNumber: number;
  onOpenInfraModal: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const InstitutionalSidebar: React.FC<InstitutionalSidebarProps> = ({
  currentTab,
  setCurrentTab,
  parentGeoBalance,
  connectedSafe,
  onOpenSafeModal,
  infraConfig,
  isLiveStreamActive,
  currentBlockNumber,
  onOpenInfraModal,
  mobileOpen,
  onCloseMobile
}) => {
  const treasuryItems = WORKSPACE_NAV_ITEMS.filter((i) => i.group === 'treasury');
  const protocolItems = WORKSPACE_NAV_ITEMS.filter((i) => i.group === 'protocol');

  const handleSelect = (id: string) => {
    setCurrentTab(id);
    onCloseMobile();
  };

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-[#090d14] border-r border-slate-800/90 px-4 py-5">
      <div className="space-y-6">
        {/* Clean Single-Line Institutional Brand Wordmark */}
        <div className="flex items-center justify-between px-2">
          <button
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-white">
              1stEvolved
            </span>
          </button>
          <button
            onClick={onCloseMobile}
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Section 1: Treasury & Markets */}
        <div className="space-y-1">
          <div className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-500">
            Treasury & Execution
          </div>
          {treasuryItems.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500/12 text-emerald-300 border border-emerald-500/25'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100 border border-transparent'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Navigation Section 2: Protocol & Build */}
        <div className="space-y-1">
          <div className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-500">
            Protocol & Infrastructure
          </div>
          {protocolItems.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500/12 text-emerald-300 border border-emerald-500/25'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100 border border-transparent'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Institutional Custody & Node Infrastructure Controls */}
      <div className="space-y-2.5 pt-4 border-t border-slate-800/80">
        <div className="px-2 text-[11px] font-medium text-slate-500">
          Sovereign Custody & Node
        </div>

        <button
          onClick={() => {
            onOpenSafeModal();
            onCloseMobile();
          }}
          className="w-full rounded-lg border border-slate-800 bg-[#0c111a] hover:border-slate-700 px-3 py-2.5 text-left transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-200">
            <span className="flex items-center gap-1.5 truncate">
              <KeyRound className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">Safe&#123;Wallet&#125; Custody</span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-500 shrink-0" />
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-400 truncate">
            {connectedSafe
              ? connectedSafe.isConnected
                ? `${connectedSafe.threshold}/${connectedSafe.owners.length} Connected`
                : `Not connected · ${infraConfig.safeServiceUrl}`
              : 'Not connected · Configure Safe'}
          </div>
        </button>

        <button
          onClick={() => {
            onOpenInfraModal();
            onCloseMobile();
          }}
          className="w-full rounded-lg border border-slate-800 bg-[#0c111a] hover:border-slate-700 px-3 py-2.5 text-left transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-200">
            <span className="flex items-center gap-1.5 truncate">
              <Server className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="truncate">RPC & Telemetry</span>
            </span>
            <span className={`text-[10px] font-mono ${infraConfig.isLiveConnected ? 'text-emerald-400' : 'text-amber-400'}`}>
              {infraConfig.isLiveConnected ? 'Connected' : isLiveStreamActive ? 'Sim Stream' : 'Not Connected'}
            </span>
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-400 truncate">
            {infraConfig.rpcUrl}
          </div>
        </button>

        <a
          href="/api/export/project.zip"
          download="1stEvolved-Sovereign-DEX-Source.zip"
          className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-[#0c111a] hover:border-emerald-500/40 hover:text-emerald-300 px-3 py-2 text-xs font-medium text-slate-300 transition-colors"
        >
          <span className="flex items-center gap-1.5 truncate">
            <Download className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">Download Full Source (.zip)</span>
          </span>
          <span className="text-[10px] font-mono text-slate-500">ZIP</span>
        </a>

        <div className="px-2 pt-1 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
          <span>Parent $GEO</span>
          <span className="text-emerald-400 font-medium">{parentGeoBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })} GEO</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Institutional Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
};

interface NavbarProps {
  currentTab: string;
  activeChain: ChainConfig;
  chains: ChainConfig[];
  onSelectChain: (chain: ChainConfig) => void;
  walletAddress: string;
  isUnlocked: boolean;
  onLockToggle: () => void;
  onOpenMobileMenu: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  activeChain,
  chains,
  onSelectChain,
  walletAddress,
  isUnlocked,
  onLockToggle,
  onOpenMobileMenu
}) => {
  const [copied, setCopied] = useState(false);
  const [chainDropdownOpen, setChainDropdownOpen] = useState(false);

  const currentNav = WORKSPACE_NAV_ITEMS.find((i) => i.id === currentTab);
  const sectionLabel = currentNav?.label || 'Portfolio Hub';

  const handleCopy = () => {
    navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-[#070a0f]/95 backdrop-blur-md">
      <div className="flex h-14 items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Left Zone: Mobile Trigger + Contextual Breadcrumb Trail */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden rounded-lg border border-slate-800 bg-[#0c111a] p-2 text-slate-300 hover:text-white transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-400 truncate">
            <span className="lg:hidden font-display font-bold text-sm text-white whitespace-nowrap shrink-0">
              1stEvolved
            </span>
            <span className="hidden lg:inline whitespace-nowrap shrink-0 text-slate-400">
              1stEvolved Sovereign Workspace
            </span>
            <span className="text-slate-600" aria-hidden="true">/</span>
            <span className="font-medium text-slate-100 truncate">{sectionLabel}</span>
            <span className="hidden md:inline text-slate-600" aria-hidden="true">·</span>
            <span className="hidden md:inline font-mono tabular-nums text-slate-400 whitespace-nowrap shrink-0">
              Chain {activeChain.chainId}
            </span>
          </div>
        </div>

        {/* Right Zone: Network Switcher + Non-Custodial Signer Lock Control */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Network Selector */}
          <div className="relative">
            <button
              onClick={() => setChainDropdownOpen(!chainDropdownOpen)}
              className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0c111a] px-3 py-1.5 text-xs font-mono text-slate-200 hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="hidden sm:inline max-w-[160px] truncate">{activeChain.name}</span>
              <span className="sm:hidden">{activeChain.ticker}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            </button>

            {chainDropdownOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-800 bg-[#0c111a] p-1.5 shadow-2xl z-50 max-h-80 overflow-y-auto">
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-400 border-b border-slate-800/80 flex items-center justify-between">
                  <span>Select Active Network</span>
                  <span className="font-mono text-emerald-400 tabular-nums">{chains.length} Chains</span>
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
                          ? 'bg-emerald-500/12 text-emerald-300 font-medium'
                          : 'text-slate-300 hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="truncate pr-2">
                        <div className="font-medium text-slate-200 truncate">{chain.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                          ID {chain.chainId} · {chain.blockTimeSec}s block
                        </div>
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-emerald-400 whitespace-nowrap shrink-0">
                        {chain.tps}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Non-custodial Address & Lock Control */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0c111a] p-1 shrink-0">
            <button
              onClick={handleCopy}
              title="Copy non-custodial signer address"
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono tabular-nums text-slate-300 hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}</span>
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
            </button>

            <button
              onClick={onLockToggle}
              title={isUnlocked ? 'Lock Non-Custodial Vault (AES-256)' : 'Unlock Non-Custodial Vault'}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isUnlocked
                  ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                  : 'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25'
              }`}
            >
              {isUnlocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isUnlocked ? 'Unlocked' : 'Locked'}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
