import React, { useState } from 'react';
import { 
  Server, 
  Wifi, 
  Activity, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Sliders, 
  Terminal, 
  Zap, 
  Layers, 
  Cpu, 
  ShieldCheck, 
  ExternalLink, 
  X,
  Play,
  Pause,
  ArrowRight
} from 'lucide-react';
import { InfrastructureConfig } from '../types/crypto';
import { SAMPLE_INFRASTRUCTURE_PROFILES } from '../data/mockCrypto';

interface LiveInfrastructureModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeConfig: InfrastructureConfig;
  onUpdateConfig: (newConfig: InfrastructureConfig) => void;
  isStreamActive: boolean;
  onToggleStream: () => void;
  currentBlockNumber: number;
  liveTps: number;
  latencyMs: number;
}

export const LiveInfrastructureModal: React.FC<LiveInfrastructureModalProps> = ({
  isOpen,
  onClose,
  activeConfig,
  onUpdateConfig,
  isStreamActive,
  onToggleStream,
  currentBlockNumber,
  liveTps,
  latencyMs
}) => {
  const [activeTab, setActiveTab] = useState<'NODE' | 'FEEDS' | 'TERMINAL'>('NODE');

  // Form states initialized with activeConfig
  const [name, setName] = useState(activeConfig.name);
  const [rpcUrl, setRpcUrl] = useState(activeConfig.rpcUrl);
  const [wssUrl, setWssUrl] = useState(activeConfig.wssUrl);
  const [safeServiceUrl, setSafeServiceUrl] = useState(activeConfig.safeServiceUrl);
  const [indexerUrl, setIndexerUrl] = useState(activeConfig.indexerUrl || '');
  const [chainId, setChainId] = useState(activeConfig.chainId);
  const [networkTicker, setNetworkTicker] = useState(activeConfig.networkTicker);
  const [feedFrequencyMs, setFeedFrequencyMs] = useState(activeConfig.feedFrequencyMs || 1500);

  // Diagnostic state
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  // Terminal state
  const [rpcMethod, setRpcMethod] = useState('eth_blockNumber');
  const [rpcParams, setRpcParams] = useState('[]');
  const [terminalOutput, setTerminalOutput] = useState<string | null>(null);
  const [terminalLoading, setTerminalLoading] = useState(false);

  if (!isOpen) return null;

  const handleSelectProfile = (profile: InfrastructureConfig) => {
    setName(profile.name);
    setRpcUrl(profile.rpcUrl);
    setWssUrl(profile.wssUrl);
    setSafeServiceUrl(profile.safeServiceUrl);
    setIndexerUrl(profile.indexerUrl || '');
    setChainId(profile.chainId);
    setNetworkTicker(profile.networkTicker);
    setTestResult(null);
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const response = await fetch('/api/infrastructure/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rpcUrl: rpcUrl.trim(),
          wssUrl: wssUrl.trim(),
          safeServiceUrl: safeServiceUrl.trim(),
          chainId: Number(chainId)
        })
      });

      const data = await response.json();
      setTestResult(data);
    } catch (err: any) {
      setTestResult({
        ok: false,
        error: err.message || 'Connection test failed',
        latencyMs: 999
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSaveAndConnect = (e: React.FormEvent) => {
    e.preventDefault();
    const isVerifiedOk = Boolean(testResult?.ok);
    const updated: InfrastructureConfig = {
      ...activeConfig,
      name: name.trim() || 'Custom Real Node',
      rpcUrl: rpcUrl.trim(),
      wssUrl: wssUrl.trim(),
      safeServiceUrl: safeServiceUrl.trim(),
      indexerUrl: indexerUrl.trim(),
      chainId: Number(chainId),
      networkTicker: networkTicker.trim() || 'GEO',
      isLiveConnected: isVerifiedOk,
      syncStatus: isVerifiedOk ? 'SYNCED' : 'DISCONNECTED',
      latencyMs: isVerifiedOk ? (testResult?.latencyMs || 14) : 0,
      lastPingTimestamp: isVerifiedOk ? 'Verified Just Now' : 'Not connected (Ping unverified)',
      nodeClientVersion: testResult?.clientVersion || activeConfig.nodeClientVersion || 'Custom-EVM/v1.0',
      blockHeight: testResult?.blockHeight || currentBlockNumber,
      feedFrequencyMs
    };

    onUpdateConfig(updated);
    setSaveSuccess(
      isVerifiedOk
        ? `Connected & verified RPC node: ${updated.name} (${updated.rpcUrl})`
        : `Saved endpoint profile (${updated.rpcUrl}). Not connected — click "Test & Ping Connection" to verify JSON-RPC reachability.`
    );
    setTimeout(() => {
      setSaveSuccess(null);
      onClose();
    }, 1500);
  };

  const handleExecuteTerminalRpc = async () => {
    setTerminalLoading(true);
    setTerminalOutput(null);
    try {
      let parsedParams = [];
      try {
        parsedParams = JSON.parse(rpcParams);
      } catch {
        parsedParams = [];
      }

      const response = await fetch('/api/infrastructure/rpc-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rpcUrl: rpcUrl.trim(),
          method: rpcMethod,
          params: parsedParams,
          id: Date.now()
        })
      });

      const data = await response.json();
      setTerminalOutput(JSON.stringify(data, null, 2));
    } catch (err: any) {
      setTerminalOutput(JSON.stringify({ error: err.message }, null, 2));
    } finally {
      setTerminalLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-800 bg-[#0c101a] p-6 shadow-2xl overflow-y-auto max-h-[92vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-white font-display">
                  Infrastructure & RPC Endpoint Settings
                </h3>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border flex items-center gap-1 ${
                  activeConfig.isLiveConnected
                    ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-950/60 text-amber-300'
                }`}>
                  {activeConfig.isLiveConnected
                    ? `CONNECTED TO RPC (${latencyMs}ms)`
                    : isStreamActive
                      ? 'NOT CONNECTED TO RPC · SIMULATED SSE STREAM'
                      : 'NOT CONNECTED TO RPC'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 font-mono">
                Connection: {activeConfig.rpcUrl}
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

        {/* Success Alert Banner */}
        {saveSuccess && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        )}

        {/* Live Metrics Overview Bar */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
          <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
            <div className="text-[10px] text-slate-500">HEAD BLOCK ({activeConfig.isLiveConnected ? 'RPC' : 'SIM'})</div>
            <div className="text-sm font-bold text-emerald-400 mt-0.5">#{currentBlockNumber.toLocaleString()}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
            <div className="text-[10px] text-slate-500">NETWORK TPS ({activeConfig.isLiveConnected ? 'RPC' : 'SIM'})</div>
            <div className="text-sm font-bold text-cyan-400 mt-0.5">{liveTps.toLocaleString()} TPS</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
            <div className="text-[10px] text-slate-500">NODE LATENCY</div>
            <div className="text-sm font-bold text-white mt-0.5">{activeConfig.isLiveConnected ? `${latencyMs} ms` : 'Not connected'}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-slate-500">SSE STREAM</div>
              <div className="text-xs font-bold text-emerald-300 mt-0.5">
                {isStreamActive ? (activeConfig.isLiveConnected ? 'LIVE SSE' : 'SIMULATED SSE') : 'STOPPED'}
              </div>
            </div>
            <button
              onClick={onToggleStream}
              title={isStreamActive ? 'Pause constant stream' : 'Resume constant stream'}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              {isStreamActive ? <Pause className="h-3.5 w-3.5 text-amber-400" /> : <Play className="h-3.5 w-3.5 text-emerald-400" />}
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="mt-5 flex items-center gap-1 border-b border-slate-800 pb-2 text-xs font-medium">
          <button
            onClick={() => setActiveTab('NODE')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'NODE'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Wifi className="h-3.5 w-3.5" />
            <span>Connect Real Infrastructure</span>
          </button>
          <button
            onClick={() => setActiveTab('FEEDS')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'FEEDS'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Constant Feed Controls</span>
          </button>
          <button
            onClick={() => setActiveTab('TERMINAL')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'TERMINAL'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>JSON-RPC Inspector</span>
          </button>
        </div>

        {/* Tab 1: Connect Real Infrastructure */}
        {activeTab === 'NODE' && (
          <form onSubmit={handleSaveAndConnect} className="mt-4 space-y-4">
            
            {/* Presets Selection */}
            <div>
              <div className="text-[11px] font-mono text-slate-400 mb-2">INFRASTRUCTURE PROFILES (ONE-CLICK SELECT):</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SAMPLE_INFRASTRUCTURE_PROFILES.map((profile) => (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => handleSelectProfile(profile)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      rpcUrl === profile.rpcUrl
                        ? 'border-emerald-500/50 bg-emerald-950/30 text-white'
                        : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:bg-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs">{profile.name}</span>
                      <span className="text-[10px] font-mono text-emerald-400">{profile.networkTicker}</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 truncate mt-1">
                      {profile.rpcUrl}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Config Fields */}
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Infrastructure Label
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="My Custom Real Node"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Chain ID
                    </label>
                    <input
                      type="number"
                      required
                      value={chainId}
                      onChange={(e) => setChainId(Number(e.target.value))}
                      placeholder="7771"
                      className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Ticker
                    </label>
                    <input
                      type="text"
                      required
                      value={networkTicker}
                      onChange={(e) => setNetworkTicker(e.target.value)}
                      placeholder="GEO"
                      className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1 flex items-center justify-between">
                  <span>Custom JSON-RPC Endpoint (HTTP / HTTPS)</span>
                  <span className="text-[10px] font-mono text-slate-500">Supports Geth, Erigon, Reth, Anvil, Besu, Infura</span>
                </label>
                <input
                  type="text"
                  required
                  value={rpcUrl}
                  onChange={(e) => setRpcUrl(e.target.value)}
                  placeholder="https://rpc.yourdomain.com or http://127.0.0.1:8545"
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    WebSocket WSS Stream (Optional)
                  </label>
                  <input
                    type="text"
                    value={wssUrl}
                    onChange={(e) => setWssUrl(e.target.value)}
                    placeholder="wss://stream.yourdomain.com/ws"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Safe&#123;Wallet&#125; Service URL
                  </label>
                  <input
                    type="text"
                    value={safeServiceUrl}
                    onChange={(e) => setSafeServiceUrl(e.target.value)}
                    placeholder="https://safe-transaction-mainnet.safe.global"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Test Connection Result Box */}
            {testResult && (
              <div className={`p-3 rounded-xl border text-xs font-mono space-y-1.5 ${
                testResult.ok 
                  ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300' 
                  : 'border-rose-500/40 bg-rose-950/20 text-rose-300'
              }`}>
                <div className="flex items-center justify-between font-bold">
                  <div className="flex items-center gap-1.5">
                    {testResult.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <AlertCircle className="h-4 w-4 text-rose-400" />}
                    <span>{testResult.ok ? 'NODE VERIFIED & RESPONDING' : 'CONNECTION TEST FAILED'}</span>
                  </div>
                  <span>{testResult.latencyMs} ms latency</span>
                </div>
                {testResult.ok ? (
                  <div className="text-[11px] text-slate-300 grid grid-cols-2 gap-x-4 gap-y-1 pt-1 border-t border-slate-800/80">
                    <div>Client: <span className="text-white font-semibold">{testResult.clientVersion}</span></div>
                    <div>Head Block: <span className="text-emerald-400 font-semibold">#{testResult.blockHeight}</span></div>
                    <div>Chain ID: <span className="text-white font-semibold">{testResult.chainId}</span></div>
                    <div>Sync Status: <span className="text-emerald-300 font-semibold">{testResult.syncStatus}</span></div>
                  </div>
                ) : (
                  <div className="text-[11px] text-rose-200 mt-1">
                    {testResult.error}
                    {testResult.recommendedAction && (
                      <div className="text-slate-400 mt-0.5">{testResult.recommendedAction}</div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2.5 text-xs transition-colors flex items-center justify-center gap-2"
              >
                {isTesting ? <RefreshCw className="h-4 w-4 animate-spin text-emerald-400" /> : <Activity className="h-4 w-4 text-emerald-400" />}
                <span>{isTesting ? 'Pinging Node...' : 'Test & Ping Connection'}</span>
              </button>

              <button
                type="submit"
                className="flex-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 text-xs transition-colors shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
              >
                <Server className="h-4 w-4" />
                <span>Connect & Save Infrastructure</span>
              </button>
            </div>

          </form>
        )}

        {/* Tab 2: Constant Feed Controls */}
        {activeTab === 'FEEDS' && (
          <div className="mt-4 space-y-4">
            
            <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <Activity className="h-4 w-4 text-emerald-400" />
                  <span>Master Constant Streaming Engine</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Server-Sent Events (SSE) pipe delivering sub-second ticks directly to your UI
                </div>
              </div>
              <button
                onClick={onToggleStream}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold font-mono transition-colors ${
                  isStreamActive 
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400' 
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {isStreamActive ? 'STREAMING ACTIVE' : 'STREAM PAUSED'}
              </button>
            </div>

            {/* Feed Frequency */}
            <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-2">
              <div className="text-xs font-bold text-white">Stream Tick Frequency</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'High-Frequency', ms: 500, desc: '500ms (Flash)' },
                  { label: 'Standard Live', ms: 1500, desc: '1.5s (Balanced)' },
                  { label: 'Conservative', ms: 3000, desc: '3.0s (Low Data)' }
                ].map(item => (
                  <button
                    key={item.ms}
                    type="button"
                    onClick={() => setFeedFrequencyMs(item.ms)}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      feedFrequencyMs === item.ms
                        ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300 font-bold'
                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-xs">{item.label}</div>
                    <div className="text-[10px] font-mono mt-0.5 opacity-80">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Granular Feed Channels */}
            <div className="space-y-2">
              <div className="text-[11px] font-mono text-slate-400">
                SSE TELEMETRY CHANNELS (Connection: /api/live/stream · {activeConfig.isLiveConnected ? 'RPC Verified' : 'Simulated Feed'}):
              </div>
              
              <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-white">Spot Prices & Volatility Drift</div>
                  <div className="text-[10px] text-slate-400">$GEO, $TGA, $POOL, BTC, ETH, SOL price feed ({activeConfig.isLiveConnected ? 'RPC' : 'Simulated'})</div>
                </div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  isStreamActive
                    ? 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30'
                    : 'text-slate-400 bg-slate-900 border-slate-700'
                }`}>
                  {isStreamActive ? (activeConfig.isLiveConnected ? 'LIVE' : 'SIMULATED') : 'PAUSED'}
                </span>
              </div>

              <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-white">Block Proposer Telemetry</div>
                  <div className="text-[10px] text-slate-400">Head block increments and TPS telemetry (Connection: {activeConfig.rpcUrl})</div>
                </div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  isStreamActive
                    ? 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30'
                    : 'text-slate-400 bg-slate-900 border-slate-700'
                }`}>
                  {isStreamActive ? (activeConfig.isLiveConnected ? 'LIVE' : 'SIMULATED') : 'PAUSED'}
                </span>
              </div>

              <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-white">Proof of Evolution In-Wallet Mining</div>
                  <div className="text-[10px] text-slate-400">Hash rate, power telemetry, and simulated reward accrual</div>
                </div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  isStreamActive
                    ? 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30'
                    : 'text-slate-400 bg-slate-900 border-slate-700'
                }`}>
                  {isStreamActive ? (activeConfig.isLiveConnected ? 'LIVE' : 'SIMULATED') : 'PAUSED'}
                </span>
              </div>

              <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-white">Mempool Broadcast & DEX Tape</div>
                  <div className="text-[10px] text-slate-400">Settlement feed (Connection: {activeConfig.wssUrl || activeConfig.rpcUrl})</div>
                </div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  isStreamActive
                    ? 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30'
                    : 'text-slate-400 bg-slate-900 border-slate-700'
                }`}>
                  {isStreamActive ? (activeConfig.isLiveConnected ? 'LIVE' : 'SIMULATED') : 'PAUSED'}
                </span>
              </div>
            </div>

          </div>
        )}

        {/* Tab 3: JSON-RPC Inspector */}
        {activeTab === 'TERMINAL' && (
          <div className="mt-4 space-y-3.5">
            <div className="text-xs text-slate-300">
              Query your connected node directly through the secure proxy without CORS restrictions:
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {['eth_blockNumber', 'web3_clientVersion', 'net_version', 'eth_gasPrice', 'eth_chainId', 'eth_syncing'].map(method => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setRpcMethod(method)}
                  className={`p-2 rounded-lg border text-left font-mono text-xs transition-colors ${
                    rpcMethod === method
                      ? 'border-emerald-500 bg-emerald-950/30 text-emerald-300'
                      : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={rpcMethod}
                onChange={(e) => setRpcMethod(e.target.value)}
                placeholder="JSON-RPC method"
                className="flex-1 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={handleExecuteTerminalRpc}
                disabled={terminalLoading}
                className="rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold px-4 py-2 text-xs transition-colors flex items-center gap-1.5"
              >
                {terminalLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                <span>Execute RPC</span>
              </button>
            </div>

            {/* Terminal Response Box */}
            <div className="rounded-xl border border-slate-800 bg-black/80 p-3 font-mono text-xs text-emerald-400 min-h-[140px] max-h-60 overflow-y-auto">
              <div className="text-slate-500 text-[11px] mb-1">
                # Target: {rpcUrl} | Method: {rpcMethod}
              </div>
              {terminalOutput ? (
                <pre className="whitespace-pre-wrap">{terminalOutput}</pre>
              ) : (
                <div className="text-slate-600 italic">Click Execute RPC to test your connected infrastructure...</div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
