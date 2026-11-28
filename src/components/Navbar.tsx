import React from 'react';
import {
  LayoutDashboard,
  ArrowRightLeft,
  History,
  Landmark,
  Wallet,
  Archive,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { base, baseSepolia } from 'wagmi/chains';
import { RpcHealthResponse } from '../types/quantifesta';
import { RealisticMediaFrame } from './AssetBadge';
import brandMarkImg from '../assets/images/quantifesta_brand_mark_1795798586204.jpg';

const BRAND_MARK_SRC = brandMarkImg;

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  address?: `0x${string}`;
  isConnected: boolean;
  isReadOnly?: boolean;
  activeChainId: number;
  rpcHealth: RpcHealthResponse | null;
  onOpenWalletModal: () => void;
}

const NAV_ITEMS = [
  { id: 'portfolio', label: 'Portfolio & Balances', icon: LayoutDashboard },
  { id: 'swap', label: 'Swap Router', icon: ArrowRightLeft },
  { id: 'history', label: 'On-Chain History', icon: History },
  { id: 'contracts', label: 'Token & Staking', icon: Landmark },
];

export const QuantifestaSidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  mobileOpen,
  onCloseMobile,
  address,
  isConnected,
  isReadOnly = false,
  activeChainId,
  rpcHealth,
  onOpenWalletModal,
}) => {
  const content = (
    <div className="flex h-full flex-col justify-between bg-[#090d14] border-r border-[#1a2232] w-64 select-none">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between px-5 h-14 border-b border-[#1a2232]">
          <div className="flex items-center gap-2.5">
            <RealisticMediaFrame
              src={BRAND_MARK_SRC}
              alt="Quantifesta metallic hexagonal emblem"
              fallbackTitle="Q"
              className="h-7 w-7 rounded-lg object-cover border border-emerald-500/30 shrink-0"
            />
            <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
              Quantifesta
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-5 space-y-1">
          <div className="px-2 pb-2 text-[11px] font-medium text-slate-500">
            Base DeFi Workspace
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCurrentTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500/12 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </span>
                {active && <ChevronRight className="h-3.5 w-3.5 text-emerald-400" />}
              </button>
            );
          })}
        </nav>

        {/* Wallet Summary Card */}
        <div className="px-4 pt-2">
          <button
            type="button"
            onClick={() => {
              onOpenWalletModal();
              onCloseMobile();
            }}
            className="w-full rounded-xl border border-[#1a2232] bg-[#0c111a] hover:border-slate-700 p-3.5 text-left transition-colors space-y-1.5"
          >
            <div className="text-[11px] text-slate-400">
              {isConnected ? 'Connected Signer' : isReadOnly ? 'Watch-Only (Read-Only)' : 'Signer Status'}
            </div>
            <div className="text-xs font-semibold text-white font-mono truncate">
              {address
                ? `${address.slice(0, 6)}...${address.slice(-4)}`
                : 'Not Connected'}
            </div>
            <div className="text-[11px] text-slate-500 font-mono tabular-nums">
              {activeChainId === 8453
                ? 'Base Mainnet (8453)'
                : activeChainId === 84532
                  ? 'Base Sepolia (84532)'
                  : `Chain ${activeChainId}`}
              {rpcHealth?.ok ? ` · RPC ${rpcHealth.latencyMs}ms` : ' · RPC Offline'}
            </div>
          </button>
        </div>
      </div>

      {/* Source Export Footer */}
      <div className="p-4 border-t border-[#1a2232] space-y-2">
        <a
          href="/api/export/project.zip"
          download="Quantifesta-Source.zip"
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#0c111a] hover:bg-slate-800 text-slate-200 font-medium px-3 py-2 text-xs transition-colors whitespace-nowrap"
        >
          <Archive className="h-3.5 w-3.5 text-emerald-400" />
          <span>Download Source (.zip)</span>
        </a>
        <div className="text-[11px] text-slate-500 text-center">
          Non-custodial wagmi / viem
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};

interface NavbarProps {
  currentTab: string;
  activeChainId: number;
  isConnected: boolean;
  isReadOnly?: boolean;
  address?: `0x${string}`;
  onSwitchChain: (chainId: 8453 | 84532) => void;
  onOpenWalletModal: () => void;
  onOpenMobileMenu: () => void;
}

const TAB_TITLES: Record<string, string> = {
  portfolio: 'Portfolio & Balances',
  swap: 'Swap Router',
  history: 'On-Chain History',
  contracts: 'Token & Staking',
};

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  activeChainId,
  isConnected,
  isReadOnly = false,
  address,
  onSwitchChain,
  onOpenWalletModal,
  onOpenMobileMenu,
}) => {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#1a2232] bg-[#070a0f]/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Zone 1: Mobile toggle + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-lg border border-slate-800 bg-[#0c111a] p-2 text-slate-300 hover:text-white"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-xs min-w-0 truncate">
          <span className="text-slate-500 hidden sm:inline">Quantifesta</span>
          <span className="text-slate-600 hidden sm:inline">/</span>
          <span className="font-semibold text-white truncate">
            {TAB_TITLES[currentTab] || 'Portfolio'}
          </span>
        </div>
      </div>

      {/* Zone 2: Network Switcher + Primary Connect Wallet Button */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="hidden sm:flex items-center rounded-lg border border-[#1a2232] bg-[#0c111a] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => onSwitchChain(base.id)}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
              activeChainId === base.id
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Base (8453)
          </button>
          <button
            type="button"
            onClick={() => onSwitchChain(baseSepolia.id)}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
              activeChainId === baseSepolia.id
                ? 'bg-cyan-500 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Sepolia (84532)
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenWalletModal}
          className={`inline-flex items-center gap-2 rounded-lg font-semibold px-3.5 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 ${
            isReadOnly && !isConnected
              ? 'border border-cyan-500/50 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200'
              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
          }`}
        >
          <Wallet className="h-3.5 w-3.5" />
          <span className="font-mono">
            {isConnected && address
              ? `${address.slice(0, 6)}...${address.slice(-4)}`
              : isReadOnly && address
                ? `Watch ${address.slice(0, 6)}...${address.slice(-4)}`
                : 'Connect Wallet'}
          </span>
        </button>
      </div>
    </header>
  );
};
