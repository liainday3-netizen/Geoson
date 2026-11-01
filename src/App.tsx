import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { PortfolioDashboard } from './components/PortfolioDashboard';
import { DexTradingHub } from './components/DexTradingHub';
import { OnChainMinerHub } from './components/OnChainMinerHub';
import { AssetAndChainStudio } from './components/AssetAndChainStudio';
import { ContractDeployer } from './components/ContractDeployer';
import { SafeBrokerAccount } from './components/SafeBrokerAccount';

import { TokenAsset, ChainConfig, DeployedContract, MiningStats, TradeOrder, BrokerVault } from './types/crypto';
import { 
  INITIAL_TOKENS, 
  INITIAL_CHAINS, 
  INITIAL_CONTRACTS, 
  INITIAL_MINING_STATS, 
  INITIAL_BROKER_VAULT 
} from './data/mockCrypto';
import { generateMnemonic, deriveWalletFromMnemonic } from './utils/cryptoEngine';

export default function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [tokens, setTokens] = useState<TokenAsset[]>(INITIAL_TOKENS);
  const [chains, setChains] = useState<ChainConfig[]>(INITIAL_CHAINS);
  const [activeChain, setActiveChain] = useState<ChainConfig>(INITIAL_CHAINS[0]);
  const [deployedContracts, setDeployedContracts] = useState<DeployedContract[]>(INITIAL_CONTRACTS);
  const [miningStats, setMiningStats] = useState<MiningStats>(INITIAL_MINING_STATS);
  const [brokerVault, setBrokerVault] = useState<BrokerVault>(INITIAL_BROKER_VAULT);
  const [tradeHistory, setTradeHistory] = useState<TradeOrder[]>([]);

  // Non-custodial Wallet Cryptographic State
  const [walletAddress, setWalletAddress] = useState('0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28');
  const [privateKey, setPrivateKey] = useState('0x9a8f3b19280dcb881726a798a72938f8f8b89c72e272a819b78e87d00f7162a0');
  const [mnemonic, setMnemonic] = useState<string[]>([
    'quantum', 'genesis', 'evolve', 'sovereign', 'parent', 'liquidity',
    'matrix', 'vault', 'cyber', 'anchor', 'protocol', 'infinity'
  ]);
  const [isUnlocked, setIsUnlocked] = useState(true);

  // Initialize WebCrypto key derivation on startup
  useEffect(() => {
    async function initKeys() {
      const generatedWords = generateMnemonic(12);
      const derived = await deriveWalletFromMnemonic(generatedWords);
      setWalletAddress(derived.address);
      setPrivateKey(derived.privateKey);
      setMnemonic(derived.mnemonic);
    }
    initKeys();
  }, []);

  // Handlers for state mutations across tabs
  const handleSelectChain = (chain: ChainConfig) => {
    setActiveChain(chain);
  };

  const handleLockToggle = () => {
    setIsUnlocked(!isUnlocked);
  };

  const handleSendToken = (token: TokenAsset, amount: number, recipient: string) => {
    setTokens(prev => prev.map(t => {
      if (t.symbol === token.symbol) {
        return { ...t, balance: Math.max(0, t.balance - amount) };
      }
      return t;
    }));
  };

  const handleExecuteTrade = (fromToken: TokenAsset, toToken: TokenAsset, amountIn: number, amountOut: number) => {
    setTokens(prev => prev.map(t => {
      if (t.symbol === fromToken.symbol) {
        return { ...t, balance: Math.max(0, t.balance - amountIn) };
      }
      if (t.symbol === toToken.symbol) {
        return { ...t, balance: t.balance + amountOut };
      }
      return t;
    }));

    const newOrder: TradeOrder = {
      id: `ord-${Date.now()}`,
      pair: `${fromToken.symbol}/${toToken.symbol}`,
      type: 'BUY',
      orderType: 'MARKET',
      price: fromToken.priceUsd,
      amount: amountIn,
      totalUsd: amountIn * fromToken.priceUsd,
      status: 'FILLED',
      timestamp: 'Just now'
    };
    setTradeHistory(prev => [newOrder, ...prev]);
  };

  const handleToggleMiner = (isActive: boolean) => {
    setMiningStats(prev => ({
      ...prev,
      isActive
    }));
  };

  const handleClaimDailyReward = () => {
    const claimAmount = miningStats.unclaimedDailyRewardsGeo;
    if (claimAmount <= 0) return;

    // Credit to $GEO Genesis Parent balance
    setTokens(prev => prev.map(t => {
      if (t.symbol === 'GEO') {
        return { ...t, balance: t.balance + claimAmount };
      }
      return t;
    }));

    setMiningStats(prev => ({
      ...prev,
      unclaimedDailyRewardsGeo: 0,
      minedTotalGeo: prev.minedTotalGeo + claimAmount
    }));
  };

  const handleCreateChildToken = (newToken: TokenAsset) => {
    setTokens(prev => [newToken, ...prev]);
  };

  const handleCreateCustomChain = (newChain: ChainConfig) => {
    setChains(prev => [...prev, newChain]);
    setActiveChain(newChain);
  };

  const handleDeployNewContract = (newContract: DeployedContract) => {
    setDeployedContracts(prev => [newContract, ...prev]);
  };

  const parentGeo = tokens.find(t => t.symbol === 'GEO') || tokens[0];

  return (
    <div className="min-h-screen bg-[#080b11] text-slate-100 flex flex-col font-sans">
      
      {/* Universal Top Bar */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        activeChain={activeChain}
        chains={chains}
        onSelectChain={handleSelectChain}
        walletAddress={walletAddress}
        isUnlocked={isUnlocked}
        onLockToggle={handleLockToggle}
        parentGeoBalance={parentGeo.balance}
      />

      {/* Main Workspace Viewport */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {currentTab === 'dashboard' && (
          <PortfolioDashboard
            tokens={tokens}
            activeChain={activeChain}
            walletAddress={walletAddress}
            privateKey={privateKey}
            mnemonic={mnemonic}
            isUnlocked={isUnlocked}
            onSendToken={handleSendToken}
            onReceiveToken={() => {}}
            onNavigateTab={setCurrentTab}
          />
        )}

        {currentTab === 'dex' && (
          <DexTradingHub
            tokens={tokens}
            activeChain={activeChain}
            onExecuteTrade={handleExecuteTrade}
            tradeHistory={tradeHistory}
            walletAddress={walletAddress}
          />
        )}

        {currentTab === 'miner' && (
          <OnChainMinerHub
            miningStats={miningStats}
            onToggleMiner={handleToggleMiner}
            onClaimDailyReward={handleClaimDailyReward}
            tokens={tokens}
            walletAddress={walletAddress}
          />
        )}

        {currentTab === 'asset-studio' && (
          <AssetAndChainStudio
            tokens={tokens}
            chains={chains}
            onCreateChildToken={handleCreateChildToken}
            onCreateCustomChain={handleCreateCustomChain}
            walletAddress={walletAddress}
          />
        )}

        {currentTab === 'contracts' && (
          <ContractDeployer
            deployedContracts={deployedContracts}
            onDeployNewContract={handleDeployNewContract}
            activeChain={activeChain}
            walletAddress={walletAddress}
          />
        )}

        {currentTab === 'broker' && (
          <SafeBrokerAccount
            brokerVault={brokerVault}
            tokens={tokens}
            walletAddress={walletAddress}
          />
        )}
      </main>

      {/* Institutional Footer */}
      <footer className="w-full border-t border-slate-800/80 bg-[#06080d] py-6 text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-slate-400">1stEvolved Sovereign Non-Custodial DEX</span>
            <span>·</span>
            <span>Parent Protocol: <strong className="text-emerald-400 font-mono">$GEO</strong></span>
            <span>·</span>
            <span>Descendants: <span className="text-cyan-400 font-mono">$TGA</span> & <span className="text-amber-400 font-mono">$POOL</span></span>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-mono">
            <span>Proof of Evolution L1</span>
            <span>·</span>
            <span>Lightning Sub-second Finality</span>
            <span>·</span>
            <span className="text-emerald-400">Non-Custodial WebCrypto AES-256</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
