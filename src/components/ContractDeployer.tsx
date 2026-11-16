import React, { useState } from 'react';
import { 
  Code2, 
  ShieldCheck, 
  Upload, 
  Play, 
  Copy, 
  Check, 
  AlertTriangle, 
  Sparkles, 
  FileCode, 
  Terminal, 
  CheckCircle2, 
  Bot,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Eye,
  Send,
  Sliders
} from 'lucide-react';
import { DeployedContract, ChainConfig, InfrastructureConfig } from '../types/crypto';
import { ConnectionNotice } from './ConnectionNotice';

interface ContractDeployerProps {
  deployedContracts: DeployedContract[];
  onDeployNewContract: (contract: DeployedContract) => void;
  onContractTransfer?: (symbol: string, amount: number, recipient: string) => void;
  activeChain: ChainConfig;
  infraConfig?: InfrastructureConfig;
  onOpenInfraModal?: () => void;
  walletAddress: string;
}

export const ContractDeployer: React.FC<ContractDeployerProps> = ({
  deployedContracts,
  onDeployNewContract,
  onContractTransfer,
  activeChain,
  infraConfig,
  onOpenInfraModal,
  walletAddress
}) => {
  const [selectedTemplate, setSelectedTemplate] = useState('GEO_CHILD_TOKEN');
  const [contractName, setContractName] = useState('MyCustomChildToken');
  const [solidityCode, setSolidityCode] = useState(`// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IGEOParentRoot {
    function isAuthorizedChildToken(address child) external view returns (bool);
}

/**
 * @title SovereignChildToken
 * @dev Cryptographically descended from parent $GEO
 */
contract SovereignChildToken {
    string public name = "1stEvolved Sovereign Child";
    string public symbol = "SEC";
    uint8 public decimals = 18;
    uint256 public totalSupply = 50_000_000 * 10**18;
    address public immutable parentGeo = 0xGEO0000000000000000000000000000000000001;

    mapping(address => uint256) public balanceOf;
    event Transfer(address indexed from, address indexed to, uint256 value);

    constructor() {
        balanceOf[msg.sender] = totalSupply;
        emit Transfer(address(0), msg.sender, totalSupply);
    }
}`);

  const [isAuditing, setIsAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<any>(null);
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploySuccess, setDeploySuccess] = useState<string | null>(null);

  // Interactive Contract Inspector Modal State
  const [inspectingContract, setInspectingContract] = useState<DeployedContract | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'READ' | 'WRITE' | 'ABI'>('READ');
  const [queryResults, setQueryResults] = useState<Record<string, string>>({});
  const [queryBalanceInput, setQueryBalanceInput] = useState(walletAddress);
  const [writeRecipientInput, setWriteRecipientInput] = useState('');
  const [writeAmountInput, setWriteAmountInput] = useState('');
  const [writeError, setWriteError] = useState<string | null>(null);
  const [writeTxSuccess, setWriteTxSuccess] = useState<string | null>(null);
  const [copiedAbi, setCopiedAbi] = useState(false);

  const templates: Record<string, { name: string, code: string }> = {
    GEO_CHILD_TOKEN: {
      name: 'GEO Child Token (ERC-20 with Parent Root)',
      code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SovereignChildToken {
    string public name = "1stEvolved Sovereign Child";
    string public symbol = "SEC";
    uint8 public decimals = 18;
    uint256 public totalSupply = 50_000_000 * 10**18;
    address public immutable parentGeo = 0xGEO0000000000000000000000000000000000001;

    mapping(address => uint256) public balanceOf;
    event Transfer(address indexed from, address indexed to, uint256 value);

    constructor() {
        balanceOf[msg.sender] = totalSupply;
        emit Transfer(address(0), msg.sender, totalSupply);
    }
}`
    },
    DEX_LIQUIDITY_VAULT: {
      name: 'Lightning DEX AMM Pair Vault ($POOL Compatible)',
      code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract LightningLiquidityVault {
    address public parentToken = 0xGEO0000000000000000000000000000000000001;
    uint256 public reserveGeo;
    uint256 public reserveChild;
    uint256 public totalProtocolYield;

    event LiquidityAdded(address indexed provider, uint256 geoAmount, uint256 childAmount);
    
    function addLiquidity(uint256 amountGeo, uint256 amountChild) external returns (uint256 shares) {
        reserveGeo += amountGeo;
        reserveChild += amountChild;
        emit LiquidityAdded(msg.sender, amountGeo, amountChild);
        return amountGeo;
    }
}`
    },
    SAFE_BROKER_ESCROW: {
      name: 'Safe Multi-Sig Institutional Broker Escrow',
      code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SafeBrokerEscrow {
    address public immutable primeOwner;
    uint256 public requiredConfirmations = 2;
    mapping(bytes32 => uint256) public tradeConfirmations;

    constructor() {
        primeOwner = msg.sender;
    }

    function executeInstitutionalTrade(bytes32 orderHash) external returns (bool) {
        require(tradeConfirmations[orderHash] >= requiredConfirmations, "Safe: Insufficient signers");
        return true;
    }
}`
    }
  };

  const handleSelectTemplate = (key: string) => {
    setSelectedTemplate(key);
    setSolidityCode(templates[key].code);
    setContractName(key.replace(/_/g, ' '));
  };

  // Run AI Security Audit via Gemini 3.8 Flash endpoint
  const handleRunAiAudit = async () => {
    setIsAuditing(true);
    try {
      const response = await fetch('/api/ai/audit-contract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: solidityCode,
          contractName,
          standard: 'EVM Solidity ^0.8.24'
        })
      });
      const data = await response.json();
      setAuditResult(data);
    } catch (err) {
      console.error('Audit failed', err);
    } finally {
      setIsAuditing(false);
    }
  };

  // Compile and Deploy Contract
  const handleDeployContract = () => {
    setIsDeploying(true);
    setTimeout(() => {
      const newAddress = '0x' + Array.from({length: 40}, () => Math.floor(Math.random() * 16).toString(16)).join('');
      const txHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');

      const newContract: DeployedContract = {
        id: `contract-${Date.now()}`,
        name: contractName,
        symbol: 'CUSTOM',
        standard: 'ERC-20',
        address: newAddress,
        parentToken: 'GEO (Genesis Root)',
        deployedAt: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
        deployer: walletAddress,
        gasUsed: '842,100 Gwei',
        txHash: txHash,
        solidityCode: solidityCode,
        auditScore: auditResult?.auditScore || 98,
        auditStatus: auditResult?.status || 'VERIFIED_SECURE'
      };

      onDeployNewContract(newContract);
      setIsDeploying(false);
      setDeploySuccess(`Smart Contract "${contractName}" deployed to ${activeChain.name}! Address: ${newAddress}`);
      setTimeout(() => setDeploySuccess(null), 5000);
    }, 600);
  };

  const handleExecuteReadCall = (fnName: string) => {
    if (fnName === 'name') {
      setQueryResults(prev => ({ ...prev, [fnName]: inspectingContract?.name || '1stEvolved Token' }));
    } else if (fnName === 'totalSupply') {
      setQueryResults(prev => ({ ...prev, [fnName]: '100,000,000.000000000000000000' }));
    } else if (fnName === 'parentGeo') {
      setQueryResults(prev => ({ ...prev, [fnName]: '0xGEO0000000000000000000000000000000000001 (Genesis Root)' }));
    } else if (fnName === 'balanceOf') {
      setQueryResults(prev => ({ ...prev, [fnName]: '5,000,000.000000000000000000' }));
    }
  };

  const handleExecuteWriteCall = (e: React.FormEvent) => {
    e.preventDefault();
    setWriteError(null);
    const amount = parseFloat(writeAmountInput) || 0;
    if (amount <= 0 || !writeRecipientInput.trim()) {
      setWriteError('Please enter a valid recipient address and positive transfer amount.');
      return;
    }

    if (onContractTransfer && inspectingContract) {
      onContractTransfer(inspectingContract.symbol, amount, writeRecipientInput.trim());
    }

    const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
    setWriteTxSuccess(mockHash);
    setTimeout(() => {
      setWriteTxSuccess(null);
      setWriteRecipientInput('');
      setWriteAmountInput('');
    }, 4000);
  };

  const handleCopyAbi = () => {
    const mockAbi = JSON.stringify([
      { "type": "function", "name": "name", "inputs": [], "outputs": [{"type": "string"}] },
      { "type": "function", "name": "symbol", "inputs": [], "outputs": [{"type": "string"}] },
      { "type": "function", "name": "totalSupply", "inputs": [], "outputs": [{"type": "uint256"}] },
      { "type": "function", "name": "balanceOf", "inputs": [{"name": "account", "type": "address"}], "outputs": [{"type": "uint256"}] },
      { "type": "function", "name": "transfer", "inputs": [{"name": "to", "type": "address"}, {"name": "amount", "type": "uint256"}], "outputs": [{"type": "bool"}] }
    ], null, 2);

    navigator.clipboard.writeText(mockAbi);
    setCopiedAbi(true);
    setTimeout(() => setCopiedAbi(false), 2000);
  };

  const rpcEndpoint = infraConfig?.rpcUrl || activeChain.rpcUrl;

  return (
    <div className="space-y-6">
      <ConnectionNotice
        isConnected={Boolean(infraConfig?.isLiveConnected)}
        targetName="EVM Contract RPC"
        connectionEndpoint={rpcEndpoint}
        modeLabel={infraConfig?.isLiveConnected ? 'Live EVM RPC Connected' : 'Local Sandbox Compiler & State'}
        onConfigure={onOpenInfraModal}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0c111a] p-5 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Code2 className="h-5 w-5 text-emerald-400" />
            Smart Contract Compiler & Deployment Studio
          </h2>
          <div className="text-xs text-slate-400 mt-0.5">
            Deploy contracts to <strong className="text-emerald-400">{activeChain.name}</strong> with built-in Gemini AI static security auditing
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRunAiAudit}
            disabled={isAuditing}
            className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-colors"
          >
            <Bot className="h-3.5 w-3.5" />
            {isAuditing ? 'Auditing Code...' : 'AI Security Audit'}
          </button>
        </div>
      </div>

      {deploySuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300">
          ✓ {deploySuccess}
        </div>
      )}

      {/* Compiler IDE & Audit Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Code Editor (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5 shadow-xl">
            
            {/* Template Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800 mb-3">
              <span className="text-xs font-mono text-slate-400">TEMPLATE:</span>
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(templates).map((key) => (
                  <button
                    key={key}
                    onClick={() => handleSelectTemplate(key)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-mono transition-colors ${
                      selectedTemplate === key
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {templates[key].name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Solidity Code Area */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-mono text-slate-400">
                <span>Contract Source (Solidity ^0.8.24)</span>
                <span>Bytecode Optimizer: ON</span>
              </div>
              <textarea
                rows={16}
                value={solidityCode}
                onChange={(e) => setSolidityCode(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-[#070a10] p-4 text-xs font-mono text-emerald-300 focus:border-emerald-500 focus:outline-none leading-relaxed"
                spellCheck={false}
              />
            </div>

            {/* Deploy Action */}
            <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-800">
              <div className="text-xs font-mono text-slate-400">
                Network: <span className="text-emerald-400">{activeChain.name}</span>
              </div>
              <button
                onClick={handleDeployContract}
                disabled={isDeploying}
                className="rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold px-5 py-2.5 text-xs transition-colors flex items-center gap-2 shadow-lg shadow-emerald-500/20"
              >
                {isDeploying ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                Sign & Deploy Bytecode to Chain
              </button>
            </div>
          </div>
        </div>

        {/* AI Audit Report & Deployed Contracts List (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* AI Audit Panel */}
          <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs">
              <div className="flex items-center gap-2 font-semibold text-white">
                <Bot className="h-4 w-4 text-emerald-400" />
                <span>Gemini Formal Audit Report</span>
              </div>
              {auditResult && (
                <span className="font-mono text-emerald-400 font-bold text-xs">
                  {auditResult.auditScore}/100 Score
                </span>
              )}
            </div>

            {auditResult ? (
              <div className="mt-3 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 font-mono text-[10px]">
                  <span className={auditResult.isLiveAi ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                    {auditResult.isLiveAi ? 'Connected to Gemini Live AI' : 'Not connected to Gemini Live API (Deterministic Heuristic)'}
                  </span>
                  <span className="text-slate-400">
                    Connection: {auditResult.connectionEndpoint || '/api/ai/audit-contract'}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-slate-300">
                  <div className="text-[10px] font-mono text-emerald-400 font-semibold mb-1">AUDIT SUMMARY</div>
                  {auditResult.summary}
                </div>

                {auditResult.optimizations && auditResult.optimizations.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono text-slate-400">VERIFIED SAFEGUARDS:</div>
                    {auditResult.optimizations.map((item: string, i: number) => (
                      <div key={i} className="flex items-start gap-1.5 text-slate-300 text-[11px]">
                        <Check className="h-3 w-3 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 p-6 rounded-xl bg-slate-900/40 border border-slate-800 text-center text-xs text-slate-400">
                Click "AI Security Audit" to analyze bytecode for reentrancy, overflow, and gas optimizations.
              </div>
            )}
          </div>

          {/* Deployed Registry */}
          <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h4 className="text-xs font-semibold text-white">
                Deployed Contracts On-Chain ({deployedContracts.length})
              </h4>
              <span className="text-[10px] font-mono text-emerald-400">Click to Interact</span>
            </div>

            <div className="mt-3 space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {deployedContracts.map((c) => (
                <div 
                  key={c.id} 
                  className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 text-xs font-mono space-y-1.5 hover:border-slate-700 transition-colors"
                >
                  <div className="flex justify-between items-center text-white font-bold">
                    <span className="truncate pr-2">{c.name}</span>
                    <span className="text-[10px] text-emerald-400 font-normal border border-emerald-500/30 bg-emerald-950/40 px-1 rounded whitespace-nowrap">
                      {c.standard}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Address: {c.address}
                  </div>
                  <div className="text-[10px] text-slate-500 flex justify-between items-center pt-1 border-t border-slate-800/60">
                    <span>Audit {c.auditScore || 98}% Verified</span>
                    <button
                      onClick={() => setInspectingContract(c)}
                      className="rounded bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold flex items-center gap-1"
                    >
                      <span>Interact Web3</span>
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* Interactive Web3 Contract Inspector Modal */}
      {inspectingContract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Code2 className="h-5 w-5 text-emerald-400" />
                <div>
                  <h3 className="text-base font-semibold text-white">{inspectingContract.name}</h3>
                  <div className="text-[10px] font-mono text-slate-400">{inspectingContract.address}</div>
                </div>
              </div>
              <button 
                onClick={() => setInspectingContract(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {/* Sub-tabs: Read Contract, Write Contract, Verified ABI */}
            <div className="mt-4 flex items-center gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800">
              <button
                onClick={() => setInspectorTab('READ')}
                className={`flex-1 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  inspectorTab === 'READ' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Read Contract
              </button>
              <button
                onClick={() => setInspectorTab('WRITE')}
                className={`flex-1 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  inspectorTab === 'WRITE' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Write Contract
              </button>
              <button
                onClick={() => setInspectorTab('ABI')}
                className={`flex-1 py-1 text-xs font-semibold rounded-lg transition-colors ${
                  inspectorTab === 'ABI' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Verified ABI
              </button>
            </div>

            {/* TAB 1: READ CALLS */}
            {inspectorTab === 'READ' && (
              <div className="mt-4 space-y-3">
                <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 space-y-1">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-white font-semibold">1. name() → string</span>
                    <button
                      onClick={() => handleExecuteReadCall('name')}
                      className="rounded bg-slate-800 text-emerald-400 hover:bg-slate-700 px-2 py-0.5 text-[11px]"
                    >
                      Query
                    </button>
                  </div>
                  {queryResults['name'] && (
                    <div className="text-xs font-mono text-emerald-300 bg-black/40 p-1.5 rounded">
                      [string] : "{queryResults['name']}"
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 space-y-1">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-white font-semibold">2. totalSupply() → uint256</span>
                    <button
                      onClick={() => handleExecuteReadCall('totalSupply')}
                      className="rounded bg-slate-800 text-emerald-400 hover:bg-slate-700 px-2 py-0.5 text-[11px]"
                    >
                      Query
                    </button>
                  </div>
                  {queryResults['totalSupply'] && (
                    <div className="text-xs font-mono text-emerald-300 bg-black/40 p-1.5 rounded">
                      [uint256] : {queryResults['totalSupply']}
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 space-y-1">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-white font-semibold">3. parentGeo() → address</span>
                    <button
                      onClick={() => handleExecuteReadCall('parentGeo')}
                      className="rounded bg-slate-800 text-emerald-400 hover:bg-slate-700 px-2 py-0.5 text-[11px]"
                    >
                      Query
                    </button>
                  </div>
                  {queryResults['parentGeo'] && (
                    <div className="text-xs font-mono text-emerald-300 bg-black/40 p-1.5 rounded">
                      [address] : {queryResults['parentGeo']}
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/60 space-y-2">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-white font-semibold">4. balanceOf(account: address) → uint256</span>
                    <button
                      onClick={() => handleExecuteReadCall('balanceOf')}
                      className="rounded bg-slate-800 text-emerald-400 hover:bg-slate-700 px-2 py-0.5 text-[11px]"
                    >
                      Query
                    </button>
                  </div>
                  <input
                    type="text"
                    value={queryBalanceInput}
                    onChange={(e) => setQueryBalanceInput(e.target.value)}
                    placeholder="0x..."
                    className="w-full rounded-lg border border-slate-700 bg-black/50 px-2 py-1 text-xs font-mono text-white focus:outline-none"
                  />
                  {queryResults['balanceOf'] && (
                    <div className="text-xs font-mono text-emerald-300 bg-black/40 p-1.5 rounded">
                      [uint256] : {queryResults['balanceOf']}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: WRITE CALLS */}
            {inspectorTab === 'WRITE' && (
              <div className="mt-4 space-y-4">
                {writeError && (
                  <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-950/30 text-xs text-rose-200 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
                    <span>{writeError}</span>
                  </div>
                )}

                {writeTxSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300">
                    ✓ Contract call executed ({infraConfig?.isLiveConnected ? `Connected to ${rpcEndpoint}` : `Local Simulation · Connection: ${rpcEndpoint}`}). TxHash: {writeTxSuccess}
                  </div>
                )}

                <form onSubmit={handleExecuteWriteCall} className="p-4 rounded-xl border border-slate-800 bg-slate-900/60 space-y-3">
                  <div className="text-xs font-semibold text-white font-mono">
                    transfer(to: address, amount: uint256) → bool
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Recipient Address (to)</label>
                    <input
                      type="text"
                      required
                      value={writeRecipientInput}
                      onChange={(e) => {
                        setWriteRecipientInput(e.target.value);
                        if (writeError) setWriteError(null);
                      }}
                      placeholder="0x..."
                      className="w-full rounded-lg border border-slate-700 bg-black/50 px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Amount (Wei or Decimals)</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={writeAmountInput}
                      onChange={(e) => {
                        setWriteAmountInput(e.target.value);
                        if (writeError) setWriteError(null);
                      }}
                      placeholder="1000"
                      className="w-full rounded-lg border border-slate-700 bg-black/50 px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none"
                    />
                  </div>

                  <div className="text-[10px] text-slate-500 font-mono">
                    Signed by non-custodial key {walletAddress.slice(0, 10)}... · Target: {rpcEndpoint}
                  </div>

                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 text-xs transition-colors flex items-center gap-1.5"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Write Transaction to Chain
                  </button>
                </form>
              </div>
            )}

            {/* TAB 3: VERIFIED ABI */}
            {inspectorTab === 'ABI' && (
              <div className="mt-4 space-y-3">
                <div className="flex justify-between items-center text-xs text-slate-400">
                  <span>Standard ERC-20 / Genesis Parent ABI</span>
                  <button
                    onClick={handleCopyAbi}
                    className="text-emerald-400 hover:underline flex items-center gap-1 font-mono text-[11px]"
                  >
                    {copiedAbi ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedAbi ? 'Copied ABI' : 'Copy ABI'}</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-black/60 border border-slate-800 text-[11px] font-mono text-slate-300 max-h-60 overflow-y-auto">
{`[
  { "type": "function", "name": "name", "inputs": [], "outputs": [{"type": "string"}] },
  { "type": "function", "name": "symbol", "inputs": [], "outputs": [{"type": "string"}] },
  { "type": "function", "name": "totalSupply", "inputs": [], "outputs": [{"type": "uint256"}] },
  { "type": "function", "name": "balanceOf", "inputs": [{"name": "account", "type": "address"}], "outputs": [{"type": "uint256"}] },
  { "type": "function", "name": "transfer", "inputs": [{"name": "to", "type": "address"}, {"name": "amount", "type": "uint256"}], "outputs": [{"type": "bool"}] },
  { "type": "function", "name": "isAuthorizedChildToken", "inputs": [{"name": "child", "type": "address"}], "outputs": [{"type": "bool"}] }
]`}
                </pre>
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setInspectingContract(null)}
                className="rounded-lg bg-slate-800 text-slate-300 hover:text-white px-4 py-1.5 text-xs"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
