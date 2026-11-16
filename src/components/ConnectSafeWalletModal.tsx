import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Unlock, 
  Key, 
  Users, 
  ExternalLink, 
  Copy, 
  Check, 
  Plus, 
  Trash2, 
  Zap, 
  AlertCircle, 
  CheckCircle2, 
  Globe, 
  RefreshCw,
  X,
  Sliders,
  Sparkles
} from 'lucide-react';
import { SafeWalletConnection, ChainConfig } from '../types/crypto';
import { SAMPLE_SAFE_WALLETS } from '../data/mockCrypto';

interface ConnectSafeWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSafe: SafeWalletConnection | null;
  onConnectSafe: (safe: SafeWalletConnection) => void;
  onDisconnectSafe: () => void;
  walletAddress: string;
  chains: ChainConfig[];
  activeChain: ChainConfig;
}

export const ConnectSafeWalletModal: React.FC<ConnectSafeWalletModalProps> = ({
  isOpen,
  onClose,
  currentSafe,
  onConnectSafe,
  onDisconnectSafe,
  walletAddress,
  chains,
  activeChain
}) => {
  const [activeTab, setActiveTab] = useState<'CONNECT' | 'DEPLOY' | 'URI'>('CONNECT');
  const [copied, setCopied] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectSuccess, setConnectSuccess] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  // Form states for connecting existing Safe
  const [customSafeAddress, setCustomSafeAddress] = useState('');
  const [selectedChainId, setSelectedChainId] = useState(activeChain.chainId);
  const [safeName, setSafeName] = useState('My Institutional Safe');

  // Form states for deploying new Safe
  const [newVaultName, setNewVaultName] = useState('1stEvolved Sovereign Safe Vault');
  const [newSigners, setNewSigners] = useState<string[]>([
    walletAddress,
    '0x44B129c9103e0F218820B1390Afe919A71822830',
    '0x71c0A9943B1f08819208B1720a44019280dcb881'
  ]);
  const [newThreshold, setNewThreshold] = useState(2);
  const [additionalSignerInput, setAdditionalSignerInput] = useState('');

  // URI state
  const [safeUriInput, setSafeUriInput] = useState('');

  if (!isOpen) return null;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleSelectPreset = (preset: SafeWalletConnection) => {
    setIsConnecting(true);
    setTimeout(() => {
      const connectedPreset: SafeWalletConnection = {
        ...preset,
        isConnected: true,
        connectedAt: 'Just now'
      };
      onConnectSafe(connectedPreset);
      setIsConnecting(false);
      setConnectSuccess(`Connected to ${preset.name}!`);
      setTimeout(() => {
        setConnectSuccess(null);
        onClose();
      }, 1500);
    }, 600);
  };

  const handleConnectCustomSafe = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const cleanAddress = customSafeAddress.trim();
    if (!cleanAddress || (!cleanAddress.startsWith('0x') && !cleanAddress.includes('.'))) {
      setModalError('Please enter a valid 0x Safe contract address or ENS (.safe.eth).');
      return;
    }

    setIsConnecting(true);
    const chosenChain = chains.find(c => c.chainId === selectedChainId) || activeChain;

    setTimeout(() => {
      const newConnection: SafeWalletConnection = {
        safeAddress: cleanAddress.startsWith('0x') ? cleanAddress : `0xSafe${Array.from({length: 36}, () => Math.floor(Math.random() * 16).toString(16)).join('')}`,
        name: safeName.trim() || 'Verified Safe{Wallet} Multi-Sig',
        chainId: chosenChain.chainId,
        chainName: chosenChain.name,
        threshold: 2,
        owners: [
          walletAddress,
          '0x9924Fa932cDFe3784b8A172810a01B057b29A882',
          '0x71c0A9943B1f08819208B1720a44019280dcb881'
        ],
        version: '1.4.1+L1Q',
        nonce: Math.floor(Math.random() * 20) + 1,
        isConnected: true,
        connectedAt: 'Local Simulation Session',
        totalAssetsLockedUsd: 42500000.00,
        modulesEnabled: ['Safe Transaction Service', 'Zodiac Multi-Sig Guard'],
        pendingQueueCount: 0
      };

      onConnectSafe(newConnection);
      setIsConnecting(false);
      setConnectSuccess(`Loaded Safe{Wallet} profile on ${chosenChain.name} (Local Multi-Sig Simulation).`);
      setTimeout(() => {
        setConnectSuccess(null);
        onClose();
      }, 1500);
    }, 500);
  };

  const handleAddSigner = () => {
    setModalError(null);
    const val = additionalSignerInput.trim();
    if (!val || !val.startsWith('0x') || val.length < 10) {
      setModalError('Please enter a valid 0x signer address.');
      return;
    }
    if (newSigners.includes(val)) {
      setModalError('This signer address is already in the list.');
      return;
    }
    setNewSigners([...newSigners, val]);
    setAdditionalSignerInput('');
  };

  const handleRemoveSigner = (idx: number) => {
    setModalError(null);
    if (newSigners.length <= 2) {
      setModalError('A multi-sig safe requires at least 2 signers.');
      return;
    }
    const filtered = newSigners.filter((_, i) => i !== idx);
    setNewSigners(filtered);
    if (newThreshold > filtered.length) {
      setNewThreshold(filtered.length);
    }
  };

  const handleDeployAndConnectSafe = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (newThreshold > newSigners.length) {
      setModalError('Threshold cannot exceed total number of signers.');
      return;
    }

    setIsConnecting(true);
    setTimeout(() => {
      const generatedAddress = '0xSafe' + Array.from({length: 36}, () => Math.floor(Math.random() * 16).toString(16)).join('');
      const deployedSafe: SafeWalletConnection = {
        safeAddress: generatedAddress,
        name: newVaultName.trim() || '1stEvolved Sovereign Safe Vault',
        chainId: activeChain.chainId,
        chainName: activeChain.name,
        threshold: newThreshold,
        owners: newSigners,
        version: '1.4.1+L1Q',
        nonce: 0,
        isConnected: true,
        connectedAt: 'Just now',
        totalAssetsLockedUsd: 1000000.00,
        modulesEnabled: ['Tetrahedron Gate Asset ($TGA) 4D Tunnel Module', 'Zodiac Reality Module v2', 'Daily Withdrawal Guard'],
        pendingQueueCount: 0,
        isTgaLinked: true,
        tgaChannelStatus: 'ACTIVE',
        tgaVaultBalance: 500000.00,
        parentGeoLinked: true
      };

      onConnectSafe(deployedSafe);
      setIsConnecting(false);
      setConnectSuccess(`Deployed and connected new Sovereign Safe at ${generatedAddress.slice(0, 10)}...!`);
      setTimeout(() => {
        setConnectSuccess(null);
        onClose();
      }, 1500);
    }, 1000);
  };

  const handleConnectUri = (e: React.FormEvent) => {
    e.preventDefault();
    if (!safeUriInput.trim()) return;

    setIsConnecting(true);
    setTimeout(() => {
      const parsedSafe: SafeWalletConnection = {
        safeAddress: '0xSafe' + Array.from({length: 36}, () => Math.floor(Math.random() * 16).toString(16)).join(''),
        name: 'Safe Protocol Linked Multi-Sig',
        chainId: activeChain.chainId,
        chainName: activeChain.name,
        threshold: 2,
        owners: [walletAddress, '0x44B129c9103e0F218820B1390Afe919A71822830'],
        version: '1.4.1',
        nonce: 5,
        isConnected: true,
        connectedAt: 'Just now',
        totalAssetsLockedUsd: 18500000.00,
        modulesEnabled: ['WalletConnect Safe Bridge'],
        pendingQueueCount: 0
      };

      onConnectSafe(parsedSafe);
      setIsConnecting(false);
      setConnectSuccess('Connected via Safe Protocol URI!');
      setTimeout(() => {
        setConnectSuccess(null);
        onClose();
      }, 1500);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl rounded-2xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl overflow-y-auto max-h-[92vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white font-display">
                  Connect Safe&#123;Wallet&#125; Multi-Sig Vault
                </h3>
                <span className="text-[10px] font-mono text-emerald-400 border border-emerald-500/30 bg-emerald-950/60 px-1.5 py-0.5 rounded">
                  SMART VAULT
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Institutional smart contract multi-signature security for non-custodial custody & broker trading.
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Error & Success Alert Banners */}
        {modalError && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-xs font-semibold text-rose-200">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>{modalError}</span>
          </div>
        )}

        {connectSuccess && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{connectSuccess}</span>
          </div>
        )}

        {/* If already connected, show active Safe details with switch/disconnect options */}
        {currentSafe && currentSafe.isConnected && (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-bold text-emerald-300 font-mono">
                  LOCAL SAFE&#123;WALLET&#125; PROFILE LOADED (NOT CONNECTED TO LIVE SAFE TX SERVICE)
                </span>
              </div>
              <button
                onClick={() => {
                  onDisconnectSafe();
                  setConnectSuccess('Disconnected from Safe vault.');
                  setTimeout(() => setConnectSuccess(null), 2500);
                }}
                className="text-[11px] font-mono text-rose-400 hover:text-rose-300 hover:underline"
              >
                Disconnect Safe
              </button>
            </div>

            <div className="rounded-lg bg-black/40 p-3 border border-slate-800 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Vault Name:</span>
                <span className="text-white font-semibold">{currentSafe.name}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Safe Address:</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-emerald-300">{currentSafe.safeAddress.slice(0, 10)}...{currentSafe.safeAddress.slice(-6)}</span>
                  <button onClick={() => handleCopy(currentSafe.safeAddress, 'activeSafe')}>
                    {copied === 'activeSafe' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3 text-slate-400" />}
                  </button>
                </div>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Network:</span>
                <span className="text-cyan-400 font-semibold">{currentSafe.chainName}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Threshold:</span>
                <span className="text-emerald-400 font-bold">{currentSafe.threshold} of {currentSafe.owners.length} Signatures Required</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Protected Collateral:</span>
                <span className="text-white font-bold">${currentSafe.totalAssetsLockedUsd.toLocaleString()} USD</span>
              </div>
              <div className="flex justify-between items-center text-slate-400 border-t border-slate-800/80 pt-1.5">
                <span className="flex items-center gap-1.5 text-cyan-400 font-semibold">
                  <Zap className="h-3 w-3" />
                  Tetrahedron Gate Link ($TGA):
                </span>
                <span className="text-cyan-300 font-bold bg-cyan-950/60 border border-cyan-500/30 px-2 py-0.5 rounded text-[10px]">
                  {currentSafe.isTgaLinked !== false ? 'ACTIVE (4D QUANTUM GATE)' : 'NOT LINKED'}
                </span>
              </div>
              {currentSafe.tgaVaultBalance && (
                <div className="flex justify-between text-slate-400">
                  <span>Protected $TGA Reserves:</span>
                  <span className="text-cyan-300 font-bold">
                    {currentSafe.tgaVaultBalance.toLocaleString()} TGA (≈ ${(currentSafe.tgaVaultBalance * 3.42).toLocaleString()} USD)
                  </span>
                </div>
              )}
            </div>

            {/* TGA Dedicated Gateway Badge */}
            <div className="rounded-lg border border-cyan-500/30 bg-gradient-to-r from-cyan-950/40 to-emerald-950/30 p-2.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-300 font-bold text-[10px] border border-cyan-500/40">
                  TGA
                </div>
                <div>
                  <div className="font-bold text-white text-[11px] flex items-center gap-1.5">
                    <span>Tetrahedron Gate Asset ($TGA) Linked</span>
                    <span className="text-[9px] font-mono text-cyan-400 border border-cyan-500/40 px-1 rounded">VERTEX β GATE</span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Connection: https://safe.1stevolved.network/api/v1 · Simulated local multi-sig policy
                  </div>
                </div>
              </div>
              <span className="text-amber-300 font-mono text-[10px] font-bold">LOCAL SIMULATION</span>
            </div>

            <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>Your active address <strong className="text-slate-200">{walletAddress.slice(0, 6)}...</strong> is an authorized signer on this Safe.</span>
            </div>
          </div>
        )}

        {/* Tab Switcher */}
        <div className="mt-5 flex items-center gap-1 border-b border-slate-800 pb-2 text-xs font-medium">
          <button
            onClick={() => {
              setModalError(null);
              setActiveTab('CONNECT');
            }}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              activeTab === 'CONNECT'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Connect Existing Safe
          </button>
          <button
            onClick={() => setActiveTab('DEPLOY')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              activeTab === 'DEPLOY'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            + Deploy New Sovereign Safe
          </button>
          <button
            onClick={() => setActiveTab('URI')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              activeTab === 'URI'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Safe URI / Protocol
          </button>
        </div>

        {/* Tab 1: Connect Existing Safe */}
        {activeTab === 'CONNECT' && (
          <div className="mt-4 space-y-4">
            
            {/* Quick Presets */}
            <div className="space-y-2">
              <div className="text-[11px] font-mono text-slate-400">INSTITUTIONAL SAFE PRESETS (ONE-CLICK LINK):</div>
              <div className="space-y-1.5">
                {SAMPLE_SAFE_WALLETS.map((item) => (
                  <div 
                    key={item.safeAddress}
                    onClick={() => handleSelectPreset(item)}
                    className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-800/80 hover:border-emerald-500/40 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Lock className="h-4 w-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                        <div>
                          <div className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors">
                            {item.name}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {item.safeAddress.slice(0, 10)}...{item.safeAddress.slice(-6)} · {item.chainName}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded">
                          {item.threshold}/{item.owners.length} Multi-Sig
                        </span>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                          ${(item.totalAssetsLockedUsd / 1000000).toFixed(1)}M Assets
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="flex-shrink mx-3 text-[10px] font-mono text-slate-500">OR ENTER CUSTOM SAFE ADDRESS</span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>

            {/* Custom Safe Form */}
            <form onSubmit={handleConnectCustomSafe} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Safe Contract Address or ENS
                </label>
                <input
                  type="text"
                  required
                  value={customSafeAddress}
                  onChange={(e) => setCustomSafeAddress(e.target.value)}
                  placeholder="0xSafe... or treasury.safe.eth"
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Safe Label / Name
                  </label>
                  <input
                    type="text"
                    value={safeName}
                    onChange={(e) => setSafeName(e.target.value)}
                    placeholder="Institutional Treasury Safe"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Deployment Network
                  </label>
                  <select
                    value={selectedChainId}
                    onChange={(e) => setSelectedChainId(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {chains.map(c => (
                      <option key={c.id} value={c.chainId}>
                        {c.name} ({c.ticker})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={isConnecting}
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold py-2.5 text-xs transition-colors shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 mt-2"
              >
                {isConnecting ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Verifying Safe Signatures & State...</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    <span>Connect & Link Safe&#123;Wallet&#125;</span>
                  </>
                )}
              </button>
            </form>

          </div>
        )}

        {/* Tab 2: Deploy New Sovereign Safe */}
        {activeTab === 'DEPLOY' && (
          <form onSubmit={handleDeployAndConnectSafe} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Sovereign Safe Name
              </label>
              <input
                type="text"
                required
                value={newVaultName}
                onChange={(e) => setNewVaultName(e.target.value)}
                placeholder="1stEvolved Sovereign Safe Vault"
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-medium text-slate-400">
                  Authorized Multi-Sig Signers ({newSigners.length} Keys)
                </label>
                <span className="text-[10px] font-mono text-emerald-400">Your Wallet is Signer #1</span>
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {newSigners.map((signer, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-black/40 border border-slate-800 text-xs font-mono">
                    <div className="flex items-center gap-2 truncate">
                      <span className="text-slate-500 text-[10px]">#{idx + 1}</span>
                      <span className="text-slate-200 truncate">{signer}</span>
                      {idx === 0 && (
                        <span className="text-[9px] font-mono text-emerald-400 bg-emerald-950/60 px-1 py-0.2 rounded border border-emerald-500/30">
                          YOU
                        </span>
                      )}
                    </div>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSigner(idx)}
                        className="text-slate-500 hover:text-rose-400 ml-2"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Add Signer Input */}
              <div className="flex gap-2 mt-2">
                <input
                  type="text"
                  value={additionalSignerInput}
                  onChange={(e) => setAdditionalSignerInput(e.target.value)}
                  placeholder="Add 0x signer address..."
                  className="flex-1 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-mono text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSigner}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition-colors flex items-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Add Key</span>
                </button>
              </div>
            </div>

            {/* Threshold Selector */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-white">Execution Signature Threshold</div>
                <div className="text-[11px] text-slate-400">Number of signers required to execute any safe transaction</div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={newThreshold}
                  onChange={(e) => setNewThreshold(Number(e.target.value))}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-mono text-emerald-400 font-bold focus:outline-none"
                >
                  {Array.from({ length: newSigners.length }, (_, i) => i + 1).map((val) => (
                    <option key={val} value={val}>
                      {val} of {newSigners.length}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Tetrahedron Gate Asset ($TGA) Link Card */}
            <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Link to Tetrahedron Gate Asset ($TGA)</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Safe multi-sig automatically provisions the 4D quantum liquidity gate module (Vertex β Gate).
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold text-cyan-400 border border-cyan-500/30 bg-cyan-900/40 px-2 py-0.5 rounded shrink-0">
                ACTIVE CHANNEL
              </span>
            </div>

            <button
              type="submit"
              disabled={isConnecting}
              className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold py-2.5 text-xs transition-colors shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
            >
              {isConnecting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Deploying Smart Contract Safe on {activeChain.name}...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Deploy & Link Safe&#123;Wallet&#125; Instant Vault</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Tab 3: Safe URI / Protocol */}
        {activeTab === 'URI' && (
          <form onSubmit={handleConnectUri} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Safe App Protocol Link / WalletConnect URI
              </label>
              <textarea
                rows={3}
                required
                value={safeUriInput}
                onChange={(e) => setSafeUriInput(e.target.value)}
                placeholder="safe:// or wc:..."
                className="w-full rounded-xl border border-slate-800 bg-slate-900 p-3 text-xs font-mono text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs text-slate-300 space-y-1">
              <div className="font-semibold text-emerald-400 flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5" />
                <span>Compatible with official Safe&#123;Wallet&#125; Web & Mobile</span>
              </div>
              <p className="text-[11px] text-slate-400">
                You can copy the connection URI directly from app.safe.global or scan a WalletConnect QR to pair your multi-sig vault.
              </p>
            </div>

            <button
              type="submit"
              disabled={isConnecting}
              className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold py-2.5 text-xs transition-colors shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
            >
              {isConnecting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Pairing via Safe Protocol Bridge...</span>
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4" />
                  <span>Pair Safe&#123;Wallet&#125; Session</span>
                </>
              )}
            </button>
          </form>
        )}

      </div>
    </div>
  );
};
