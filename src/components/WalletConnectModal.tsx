import React, { useState } from 'react';
import {
  useAccount,
  useConnect,
  useConnectors,
  useDisconnect,
  useSwitchChain,
  useChainId,
} from 'wagmi';
import { base, baseSepolia } from 'wagmi/chains';
import { isAddress } from 'viem';
import {
  ShieldCheck,
  X,
  AlertCircle,
  LogOut,
  Copy,
  Check,
  ArrowRight,
  Eye,
  Info,
} from 'lucide-react';
import { WALLETCONNECT_PROJECT_ID } from '../wagmi';
import { RealisticMediaFrame } from './AssetBadge';
import brandMarkImg from '../assets/images/quantifesta_brand_mark_1795798586204.jpg';

const BRAND_MARK_SRC = brandMarkImg;

interface WalletConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  watchAddress?: `0x${string}`;
  onSetWatchAddress: (address?: `0x${string}`) => void;
}

export const WalletConnectModal: React.FC<WalletConnectModalProps> = ({
  isOpen,
  onClose,
  watchAddress,
  onSetWatchAddress,
}) => {
  const { address, isConnected, connector: activeConnector } = useAccount();
  const chainId = useChainId();
  const connectors = useConnectors();
  const { mutate: connectWallet, isPending, error, reset } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();

  const [copied, setCopied] = useState(false);
  const [watchInput, setWatchInput] = useState(watchAddress || '');
  const [watchError, setWatchError] = useState<string | null>(null);

  if (!isOpen) return null;

  const hasInjectedProvider =
    typeof window !== 'undefined' && Boolean((window as unknown as { ethereum?: unknown }).ethereum);
  const inIframe =
    typeof window !== 'undefined' && window.self !== window.top;

  const handleCopy = () => {
    const target = address || watchAddress;
    if (!target) return;
    navigator.clipboard.writeText(target);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleWatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = watchInput.trim();
    if (!isAddress(trimmed)) {
      setWatchError('Enter a valid 0x EVM public address to inspect live on-chain balances and USD values.');
      return;
    }
    setWatchError(null);
    onSetWatchAddress(trimmed as `0x${string}`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-xl border border-[#1a2232] bg-[#0c111a] p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-[#1a2232]">
          <div className="flex items-center gap-2.5">
            <RealisticMediaFrame
              src={BRAND_MARK_SRC}
              alt="Quantifesta brand emblem"
              fallbackTitle="Q"
              className="h-7 w-7 rounded-lg object-cover border border-emerald-500/30 shrink-0"
            />
            <h2 className="text-base font-bold text-white">
              {isConnected
                ? 'Connected Non-Custodial Wallet'
                : watchAddress
                  ? 'Watch-Only Mode & Signer Connect'
                  : 'Connect Non-Custodial Wallet'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              reset();
              onClose();
            }}
            aria-label="Close wallet dialog"
            className="rounded-lg p-1 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#070a0f] p-3 text-xs text-slate-300 flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              Quantifesta is strictly non-custodial. Private keys and seed phrases remain inside your browser wallet or mobile signer—never generated or stored by this application.
            </div>
          </div>

          {!isConnected && inIframe && !hasInjectedProvider && (
            <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/20 p-3 text-xs text-cyan-200 flex items-start gap-2">
              <Info className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                No browser extension wallet detected inside this embedded preview frame. Use <strong>Coinbase Wallet</strong>, open the app directly in a tab with MetaMask installed, or paste any public <span className="font-mono">0x...</span> address below in Watch-Only mode to inspect real on-chain balances &amp; USD values.
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error.message.split('\n')[0]}</span>
            </div>
          )}

          {isConnected && address ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-800 bg-[#070a0f] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Signer via {activeConnector?.name || 'Web3 Wallet'}</span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 text-emerald-400 hover:underline font-mono"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copied ? 'Copied' : 'Copy Address'}</span>
                  </button>
                </div>
                <div className="font-mono text-xs text-white break-all select-all">{address}</div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-400">Target EVM Network</div>
                <div className="grid grid-cols-2 gap-2">
                  {[base, baseSepolia].map((c) => {
                    const active = chainId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={isSwitching || active}
                        onClick={() => switchChain({ chainId: c.id })}
                        className={`rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                          active
                            ? 'border-emerald-500/50 bg-emerald-950/30 text-emerald-300 font-semibold'
                            : 'border-slate-800 bg-[#070a0f] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div>{c.name}</div>
                        <div className="font-mono text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          Chain ID {c.id} {c.testnet ? '· Testnet' : '· Mainnet'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  disconnect();
                  onClose();
                }}
                className="w-full rounded-lg border border-rose-500/40 bg-rose-950/20 hover:bg-rose-950/40 text-rose-300 font-semibold py-2.5 px-4 text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Disconnect Wallet</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                {connectors.map((connector) => (
                  <button
                    key={connector.uid}
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      reset();
                      connectWallet(
                        { connector },
                        {
                          onSuccess: () => {
                            onSetWatchAddress(undefined);
                            onClose();
                          },
                        }
                      );
                    }}
                    className="w-full flex items-center justify-between rounded-lg border border-slate-800 bg-[#070a0f] hover:border-emerald-500/40 hover:bg-slate-900/70 px-4 py-3 text-left transition-colors disabled:opacity-50"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{connector.name}</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {connector.id.includes('coinbase')
                          ? 'Coinbase Smart Wallet & Browser Extension'
                          : connector.id.includes('walletConnect')
                            ? 'QR Mobile Signer via WalletConnect'
                            : 'MetaMask, Rabby, or Browser EVM Extension'}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-500" />
                  </button>
                ))}

                {!WALLETCONNECT_PROJECT_ID && (
                  <div className="rounded-lg border border-slate-800 bg-[#070a0f] px-3 py-2 text-[11px] text-slate-400">
                    WalletConnect QR modal requires setting <span className="font-mono text-slate-300">VITE_WALLETCONNECT_PROJECT_ID</span> in your environment. MetaMask / browser extension &amp; Coinbase Wallet work immediately.
                  </div>
                )}
              </div>

              {/* Read-Only Watch Address Section */}
              <div className="border-t border-[#1a2232] pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    <Eye className="h-3.5 w-3.5 text-cyan-400" />
                    <span>Watch-Only Public Address (Read-Only)</span>
                  </div>
                  {watchAddress && (
                    <button
                      type="button"
                      onClick={() => {
                        onSetWatchAddress(undefined);
                        setWatchInput('');
                      }}
                      className="text-[11px] text-rose-400 hover:underline"
                    >
                      Clear Watch
                    </button>
                  )}
                </div>

                <form onSubmit={handleWatchSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={watchInput}
                    onChange={(e) => setWatchInput(e.target.value)}
                    placeholder="Paste any 0x... wallet address"
                    className="w-full rounded-lg border border-slate-800 bg-[#070a0f] px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 font-semibold px-3 py-2 text-xs whitespace-nowrap transition-colors"
                  >
                    Watch
                  </button>
                </form>

                {watchError && <div className="text-[11px] text-rose-400">{watchError}</div>}

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  <span>Inspect live Base address:</span>
                  <button
                    type="button"
                    onClick={() => {
                      const addr = '0x4200000000000000000000000000000000000011' as `0x${string}`;
                      setWatchInput(addr);
                      onSetWatchAddress(addr);
                      onClose();
                    }}
                    className="font-mono text-cyan-300 hover:underline"
                  >
                    Base Sequencer Fee Vault
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => {
                      const addr = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045' as `0x${string}`;
                      setWatchInput(addr);
                      onSetWatchAddress(addr);
                      onClose();
                    }}
                    className="font-mono text-cyan-300 hover:underline"
                  >
                    vitalik.eth
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
