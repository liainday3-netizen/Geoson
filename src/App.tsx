import React, { useState, useEffect } from 'react';
import { Navbar, InstitutionalSidebar } from './components/Navbar';
import { PortfolioDashboard } from './components/PortfolioDashboard';
import { DexTradingHub } from './components/DexTradingHub';
import { OnChainMinerHub } from './components/OnChainMinerHub';
import { AssetAndChainStudio } from './components/AssetAndChainStudio';
import { ContractDeployer } from './components/ContractDeployer';
import { SafeBrokerAccount } from './components/SafeBrokerAccount';
import { TransactionHistoryView } from './components/TransactionHistoryView';
import { ConnectSafeWalletModal } from './components/ConnectSafeWalletModal';
import { LiveInfrastructureModal } from './components/LiveInfrastructureModal';

import {
  TokenAsset,
  ChainConfig,
  DeployedContract,
  MiningStats,
  TradeOrder,
  BrokerVault,
  WalletTransaction,
  StakingTierState,
  SafeWalletConnection,
  InfrastructureConfig
} from './types/crypto';
import {
  INITIAL_TOKENS,
  INITIAL_CHAINS,
  INITIAL_CONTRACTS,
  INITIAL_MINING_STATS,
  INITIAL_BROKER_VAULT,
  INITIAL_TRANSACTIONS,
  DEFAULT_SAFE_WALLET,
  DEFAULT_INFRASTRUCTURE
} from './data/mockCrypto';
import { generateMnemonic, deriveWalletFromMnemonic, decryptWalletVault } from './utils/cryptoEngine';

export default function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tokens, setTokens] = useState<TokenAsset[]>(INITIAL_TOKENS);
  const [chains, setChains] = useState<ChainConfig[]>(INITIAL_CHAINS);
  const [activeChain, setActiveChain] = useState<ChainConfig>(INITIAL_CHAINS[0]);
  const [deployedContracts, setDeployedContracts] = useState<DeployedContract[]>(INITIAL_CONTRACTS);
  const [miningStats, setMiningStats] = useState<MiningStats>(INITIAL_MINING_STATS);
  const [brokerVault, setBrokerVault] = useState<BrokerVault>(INITIAL_BROKER_VAULT);
  const [tradeHistory, setTradeHistory] = useState<TradeOrder[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>(INITIAL_TRANSACTIONS);

  // Institutional Safe{Wallet} & Live Node Infrastructure State
  const [connectedSafe, setConnectedSafe] = useState<SafeWalletConnection | null>(DEFAULT_SAFE_WALLET);
  const [safeModalOpen, setSafeModalOpen] = useState(false);
  const [infraConfig, setInfraConfig] = useState<InfrastructureConfig>(DEFAULT_INFRASTRUCTURE);
  const [infraModalOpen, setInfraModalOpen] = useState(false);
  const [isLiveStreamActive, setIsLiveStreamActive] = useState(false);
  const [currentBlockNumber, setCurrentBlockNumber] = useState(DEFAULT_INFRASTRUCTURE.blockHeight || 19482921);
  const [liveTps, setLiveTps] = useState(184500);

  // Staking Tiers state shared across application
  const [stakingTiers, setStakingTiers] = useState<StakingTierState[]>([
    {
      id: 'flexible',
      name: 'Flexible Staking (Zero Lockup)',
      apy: 12.5,
      lockDescription: 'Instant withdrawal at any second · Compound hourly',
      stakedAmount: 15000,
      accruedYield: 4.82
    },
    {
      id: 'validator',
      name: 'Parent Validator Node (30 Days)',
      apy: 24.8,
      lockDescription: 'Validates $TGA and $POOL child blocks on Lightning layer',
      stakedAmount: 50000,
      accruedYield: 32.14,
      popular: true
    },
    {
      id: 'masternode',
      name: 'Sovereign Master Node (90 Days)',
      apy: 42.0,
      lockDescription: 'Direct share of DEX billions in daily protocol revenue',
      stakedAmount: 100000,
      accruedYield: 114.65
    }
  ]);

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

  // Micro-yield accumulator for active validator nodes
  useEffect(() => {
    const yieldTimer = setInterval(() => {
      setStakingTiers(prev => prev.map(tier => {
        if (tier.stakedAmount <= 0) return tier;
        const delta = (tier.stakedAmount * (tier.apy / 100)) / (365 * 86400) * 10;
        return {
          ...tier,
          accruedYield: tier.accruedYield + delta
        };
      }));
    }, 1000);
    return () => clearInterval(yieldTimer);
  }, []);

  // Live SSE /api/live/stream subscription when telemetry stream is enabled
  useEffect(() => {
    if (!isLiveStreamActive) return;

    const eventSource = new EventSource('/api/live/stream');
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.blockNumber) setCurrentBlockNumber(data.blockNumber);
        if (data.tps) setLiveTps(data.tps);
        if (data.prices && infraConfig.liveFeedsEnabled.prices) {
          setTokens((prev) =>
            prev.map((t) => {
              const update = data.prices[t.symbol];
              if (update && typeof update.priceUsd === 'number') {
                return {
                  ...t,
                  priceUsd: update.priceUsd,
                  change24h: typeof update.change24h === 'number' ? update.change24h : t.change24h
                };
              }
              return t;
            })
          );
        }
        if (data.mining && miningStats.isActive) {
          setMiningStats((prev) => ({
            ...prev,
            hashRateMHs: data.mining.hashRateMHs || prev.hashRateMHs,
            powerWatts: data.mining.powerWatts || prev.powerWatts,
            unclaimedDailyRewardsGeo: prev.unclaimedDailyRewardsGeo + (data.mining.rewardIncrementGeo || 0)
          }));
        }
      } catch {
        // Ignore malformed SSE frames
      }
    };

    return () => {
      eventSource.close();
    };
  }, [isLiveStreamActive, infraConfig.liveFeedsEnabled.prices, miningStats.isActive]);

  // Handlers for state mutations across tabs
  const handleSelectChain = (chain: ChainConfig) => {
    setActiveChain(chain);
  };

  const handleLockToggle = () => {
    setIsUnlocked(!isUnlocked);
  };

  // Restore wallet from 12 or 24 BIP-39 words
  const handleRestoreWallet = async (words: string[]) => {
    const derived = await deriveWalletFromMnemonic(words);
    setWalletAddress(derived.address);
    setPrivateKey(derived.privateKey);
    setMnemonic(derived.mnemonic);
    setIsUnlocked(true);
  };

  // Restore wallet from AES-256 encrypted keystore JSON file
  const handleRestoreFromKeystore = async (keystoreJson: string, password: string): Promise<boolean> => {
    try {
      const decrypted = await decryptWalletVault(keystoreJson, password);
      if (decrypted && decrypted.address) {
        setWalletAddress(decrypted.address);
        if (decrypted.privateKey) setPrivateKey(decrypted.privateKey);
        if (decrypted.mnemonic) {
          const words = Array.isArray(decrypted.mnemonic) ? decrypted.mnemonic : decrypted.mnemonic.split(' ');
          setMnemonic(words);
        }
        setIsUnlocked(true);
        return true;
      }
      return false;
    } catch (err) {
      console.error('Keystore decryption error:', err);
      return false;
    }
  };

  // Send Token: debits balance and records real transaction
  const handleSendToken = (token: TokenAsset, amount: number, recipient: string) => {
    setTokens(prev => prev.map(t => {
      if (t.symbol === token.symbol) {
        return { ...t, balance: Math.max(0, t.balance - amount) };
      }
      return t;
    }));

    const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const newTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      txHash: mockHash,
      type: 'OUTGOING',
      status: 'CONFIRMED',
      tokenSymbol: token.symbol,
      tokenName: token.name,
      amount: amount,
      amountUsd: amount * token.priceUsd,
      fromAddress: walletAddress,
      toAddress: recipient,
      chainName: activeChain.name,
      blockNumber: Math.floor(Math.random() * 10000) + 50000,
      timestamp: 'Just now',
      gasFee: '0.000021 GEO ($0.00031)',
      nonce: transactions.length,
      note: `Transferred ${amount.toLocaleString()} ${token.symbol} to ${recipient.slice(0, 10)}...`
    };

    setTransactions(prev => [newTx, ...prev]);
  };

  // Execute DEX Trade: debits pay token, credits receive token, logs swap transaction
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

    const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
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

    const swapTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      txHash: mockHash,
      type: 'DEX_SWAP',
      status: 'CONFIRMED',
      tokenSymbol: `${fromToken.symbol} → ${toToken.symbol}`,
      tokenName: `${fromToken.name} to ${toToken.name}`,
      amount: amountIn,
      amountUsd: amountIn * fromToken.priceUsd,
      fromAddress: walletAddress,
      toAddress: '0xPOOL000000000000000000000000000000000003 (DEX AMM Vault)',
      chainName: activeChain.name,
      blockNumber: Math.floor(Math.random() * 10000) + 50000,
      timestamp: 'Just now',
      gasFee: '0.000015 GEO ($0.00022)',
      nonce: transactions.length,
      note: `Swapped ${amountIn.toLocaleString()} ${fromToken.symbol} for ${amountOut.toFixed(4)} ${toToken.symbol}`
    };
    setTransactions(prev => [swapTx, ...prev]);
  };

  // Miner toggler
  const handleToggleMiner = (isActive: boolean) => {
    setMiningStats(prev => ({
      ...prev,
      isActive
    }));
  };

  // Claim Daily Miner Rewards: credits $GEO, updates stats, records transaction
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

    const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const rewardTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      txHash: mockHash,
      type: 'MINER_REWARD',
      status: 'CONFIRMED',
      tokenSymbol: 'GEO',
      tokenName: '1stEvolved GEO Genesis Parent',
      amount: claimAmount,
      amountUsd: claimAmount * 14.85,
      fromAddress: '0x0000000000000000000000000000000000000000 (PoE Network Reward Pool)',
      toAddress: walletAddress,
      chainName: activeChain.name,
      blockNumber: Math.floor(Math.random() * 10000) + 50000,
      timestamp: 'Just now',
      gasFee: '0.000012 GEO ($0.00018)',
      nonce: transactions.length,
      note: 'Claimed In-Wallet Proof-of-Evolution Mining Rewards'
    };
    setTransactions(prev => [rewardTx, ...prev]);
  };

  // Staking: debits liquid $GEO balance, credits tier, records transaction
  const handleStakeTokens = (amount: number, tierId: string) => {
    const geo = tokens.find(t => t.symbol === 'GEO');
    if (!geo || geo.balance < amount) return;

    setTokens(prev => prev.map(t => {
      if (t.symbol === 'GEO') {
        return { ...t, balance: Math.max(0, t.balance - amount) };
      }
      return t;
    }));

    setStakingTiers(prev => prev.map(t => {
      if (t.id === tierId) {
        return { ...t, stakedAmount: t.stakedAmount + amount };
      }
      return t;
    }));

    const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const stakeTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      txHash: mockHash,
      type: 'OUTGOING',
      status: 'CONFIRMED',
      tokenSymbol: 'GEO',
      tokenName: '1stEvolved GEO Genesis Parent',
      amount: amount,
      amountUsd: amount * 14.85,
      fromAddress: walletAddress,
      toAddress: '0xGEO_VALIDATOR_STAKING_CONTRACT',
      chainName: activeChain.name,
      blockNumber: Math.floor(Math.random() * 10000) + 50000,
      timestamp: 'Just now',
      gasFee: '0.000018 GEO ($0.00027)',
      nonce: transactions.length,
      note: `Staked ${amount.toLocaleString()} $GEO into Validator Pool (${tierId})`
    };
    setTransactions(prev => [stakeTx, ...prev]);
  };

  // Unstake: returns principal + yield to $GEO balance, resets tier, records transaction
  const handleUnstakeTokens = (principal: number, yieldEarned: number, tierId: string) => {
    const returnTotal = principal + yieldEarned;

    setTokens(prev => prev.map(t => {
      if (t.symbol === 'GEO') {
        return { ...t, balance: t.balance + returnTotal };
      }
      return t;
    }));

    setStakingTiers(prev => prev.map(t => {
      if (t.id === tierId) {
        return { ...t, stakedAmount: 0, accruedYield: 0 };
      }
      return t;
    }));

    const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const unstakeTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      txHash: mockHash,
      type: 'INCOMING',
      status: 'CONFIRMED',
      tokenSymbol: 'GEO',
      tokenName: '1stEvolved GEO Genesis Parent',
      amount: returnTotal,
      amountUsd: returnTotal * 14.85,
      fromAddress: '0xGEO_VALIDATOR_STAKING_CONTRACT',
      toAddress: walletAddress,
      chainName: activeChain.name,
      blockNumber: Math.floor(Math.random() * 10000) + 50000,
      timestamp: 'Just now',
      gasFee: '0.000024 GEO ($0.00036)',
      nonce: transactions.length,
      note: `Unstaked ${principal.toLocaleString()} $GEO + ${yieldEarned.toFixed(4)} $GEO accrued yield`
    };
    setTransactions(prev => [unstakeTx, ...prev]);
  };

  // Harvest Yield: credits yield to $GEO, resets accrued yield on tier, records transaction
  const handleHarvestYield = (yieldEarned: number, tierId: string) => {
    if (yieldEarned <= 0) return;

    setTokens(prev => prev.map(t => {
      if (t.symbol === 'GEO') {
        return { ...t, balance: t.balance + yieldEarned };
      }
      return t;
    }));

    setStakingTiers(prev => prev.map(t => {
      if (t.id === tierId) {
        return { ...t, accruedYield: 0 };
      }
      return t;
    }));

    const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const harvestTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      txHash: mockHash,
      type: 'INCOMING',
      status: 'CONFIRMED',
      tokenSymbol: 'GEO',
      tokenName: '1stEvolved GEO Genesis Parent',
      amount: yieldEarned,
      amountUsd: yieldEarned * 14.85,
      fromAddress: '0xGEO_VALIDATOR_STAKING_CONTRACT',
      toAddress: walletAddress,
      chainName: activeChain.name,
      blockNumber: Math.floor(Math.random() * 10000) + 50000,
      timestamp: 'Just now',
      gasFee: '0.000014 GEO ($0.00021)',
      nonce: transactions.length,
      note: `Harvested ${yieldEarned.toFixed(4)} $GEO Validator Staking Yield`
    };
    setTransactions(prev => [harvestTx, ...prev]);
  };

  // Deposit Margin Collateral into Safe Broker: debits liquid token, increases margin
  const handleDepositCollateral = (assetSymbol: string, amount: number) => {
    const asset = tokens.find(t => t.symbol === assetSymbol);
    if (!asset || asset.balance < amount) return;

    const usdVal = amount * asset.priceUsd;

    setTokens(prev => prev.map(t => {
      if (t.symbol === assetSymbol) {
        return { ...t, balance: Math.max(0, t.balance - amount) };
      }
      return t;
    }));

    setBrokerVault(prev => ({
      ...prev,
      collateralUsd: prev.collateralUsd + usdVal,
      availableMarginUsd: prev.availableMarginUsd + usdVal
    }));

    const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const depositTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      txHash: mockHash,
      type: 'OUTGOING',
      status: 'CONFIRMED',
      tokenSymbol: assetSymbol,
      tokenName: asset.name,
      amount: amount,
      amountUsd: usdVal,
      fromAddress: walletAddress,
      toAddress: '0xSAFE_BROKER_COLLATERAL_VAULT',
      chainName: activeChain.name,
      blockNumber: Math.floor(Math.random() * 10000) + 50000,
      timestamp: 'Just now',
      gasFee: '0.000022 GEO ($0.00033)',
      nonce: transactions.length,
      note: `Deposited ${amount.toLocaleString()} ${assetSymbol} ($${usdVal.toLocaleString()} USD) into Safe Broker Margin`
    };
    setTransactions(prev => [depositTx, ...prev]);
  };

  // Withdraw Margin Collateral: decreases margin, credits liquid token
  const handleWithdrawCollateral = (assetSymbol: string, amount: number) => {
    const asset = tokens.find(t => t.symbol === assetSymbol);
    const usdVal = amount * (asset?.priceUsd || 1);

    if (usdVal > brokerVault.availableMarginUsd) return;

    setTokens(prev => prev.map(t => {
      if (t.symbol === assetSymbol) {
        return { ...t, balance: t.balance + amount };
      }
      return t;
    }));

    setBrokerVault(prev => ({
      ...prev,
      collateralUsd: Math.max(0, prev.collateralUsd - usdVal),
      availableMarginUsd: Math.max(0, prev.availableMarginUsd - usdVal)
    }));

    const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const withdrawTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      txHash: mockHash,
      type: 'INCOMING',
      status: 'CONFIRMED',
      tokenSymbol: assetSymbol,
      tokenName: asset?.name || assetSymbol,
      amount: amount,
      amountUsd: usdVal,
      fromAddress: '0xSAFE_BROKER_COLLATERAL_VAULT',
      toAddress: walletAddress,
      chainName: activeChain.name,
      blockNumber: Math.floor(Math.random() * 10000) + 50000,
      timestamp: 'Just now',
      gasFee: '0.000022 GEO ($0.00033)',
      nonce: transactions.length,
      note: `Withdrew ${amount.toLocaleString()} ${assetSymbol} from Safe Broker Collateral to Liquid Wallet`
    };
    setTransactions(prev => [withdrawTx, ...prev]);
  };

  // Create Child Token
  const handleCreateChildToken = (newToken: TokenAsset) => {
    setTokens(prev => [newToken, ...prev]);
    const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const deployTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      txHash: mockHash,
      type: 'CONTRACT_DEPLOY',
      status: 'CONFIRMED',
      tokenSymbol: newToken.symbol,
      tokenName: newToken.name,
      amount: newToken.balance,
      amountUsd: newToken.balance * newToken.priceUsd,
      fromAddress: walletAddress,
      toAddress: newToken.contractAddress,
      chainName: activeChain.name,
      blockNumber: Math.floor(Math.random() * 10000) + 50000,
      timestamp: 'Just now',
      gasFee: '0.000820 GEO ($0.012)',
      nonce: transactions.length,
      note: `Spawned Child Token $${newToken.symbol} rooted to Genesis Parent $GEO`
    };
    setTransactions(prev => [deployTx, ...prev]);
  };

  // Create Custom Chain
  const handleCreateCustomChain = (newChain: ChainConfig) => {
    setChains(prev => [...prev, newChain]);
    setActiveChain(newChain);
  };

  // Deploy New Smart Contract
  const handleDeployNewContract = (newContract: DeployedContract) => {
    setDeployedContracts(prev => [newContract, ...prev]);

    // Small gas fee deduction from $GEO
    setTokens(prev => prev.map(t => {
      if (t.symbol === 'GEO') {
        return { ...t, balance: Math.max(0, t.balance - 0.00084) };
      }
      return t;
    }));

    const deployTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      txHash: newContract.txHash,
      type: 'CONTRACT_DEPLOY',
      status: 'CONFIRMED',
      tokenSymbol: newContract.symbol,
      tokenName: newContract.name,
      amount: 1,
      amountUsd: 0,
      fromAddress: walletAddress,
      toAddress: newContract.address,
      chainName: activeChain.name,
      blockNumber: Math.floor(Math.random() * 10000) + 50000,
      timestamp: 'Just now',
      gasFee: '0.000840 GEO ($0.0125)',
      nonce: transactions.length,
      note: `Deployed Smart Contract "${newContract.name}" (${newContract.standard})`
    };
    setTransactions(prev => [deployTx, ...prev]);
  };

  // Web3 Inspector contract transfer call
  const handleContractTransfer = (symbol: string, amount: number, recipient: string) => {
    const token = tokens.find(t => t.symbol === symbol) || tokens[0];
    handleSendToken(token, amount, recipient);
  };

  const parentGeo = tokens.find(t => t.symbol === 'GEO') || tokens[0];

  return (
    <div className="min-h-screen bg-[#070a0f] text-slate-100 flex font-sans">
      {/* Left Institutional Sidebar */}
      <InstitutionalSidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        parentGeoBalance={parentGeo.balance}
        connectedSafe={connectedSafe}
        onOpenSafeModal={() => setSafeModalOpen(true)}
        infraConfig={infraConfig}
        isLiveStreamActive={isLiveStreamActive}
        currentBlockNumber={currentBlockNumber}
        onOpenInfraModal={() => setInfraModalOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <Navbar
          currentTab={currentTab}
          activeChain={activeChain}
          chains={chains}
          onSelectChain={handleSelectChain}
          walletAddress={walletAddress}
          isUnlocked={isUnlocked}
          onLockToggle={handleLockToggle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {currentTab === 'dashboard' && (
            <PortfolioDashboard
              tokens={tokens}
              activeChain={activeChain}
              walletAddress={walletAddress}
              privateKey={privateKey}
              mnemonic={mnemonic}
              isUnlocked={isUnlocked}
              transactions={transactions}
              stakingTiers={stakingTiers}
              brokerVault={brokerVault}
              connectedSafe={connectedSafe}
              infraConfig={infraConfig}
              onOpenSafeModal={() => setSafeModalOpen(true)}
              onOpenInfraModal={() => setInfraModalOpen(true)}
              onSendToken={handleSendToken}
              onReceiveToken={() => {}}
              onNavigateTab={setCurrentTab}
              onRestoreWallet={handleRestoreWallet}
              onRestoreFromKeystore={handleRestoreFromKeystore}
            />
          )}

          {currentTab === 'dex' && (
            <DexTradingHub
              tokens={tokens}
              activeChain={activeChain}
              infraConfig={infraConfig}
              onOpenInfraModal={() => setInfraModalOpen(true)}
              onExecuteTrade={handleExecuteTrade}
              tradeHistory={tradeHistory}
              transactions={transactions}
              walletAddress={walletAddress}
            />
          )}

          {currentTab === 'ledger' && (
            <TransactionHistoryView
              transactions={transactions}
              chains={chains}
              activeChain={activeChain}
              infraConfig={infraConfig}
              onOpenInfraModal={() => setInfraModalOpen(true)}
              walletAddress={walletAddress}
              onOpenDepositModal={() => setCurrentTab('dashboard')}
              onOpenWithdrawModal={() => setCurrentTab('dashboard')}
            />
          )}

          {currentTab === 'miner' && (
            <OnChainMinerHub
              miningStats={miningStats}
              onToggleMiner={handleToggleMiner}
              onClaimDailyReward={handleClaimDailyReward}
              tokens={tokens}
              activeChain={activeChain}
              infraConfig={infraConfig}
              onOpenInfraModal={() => setInfraModalOpen(true)}
              walletAddress={walletAddress}
              stakingTiers={stakingTiers}
              onStakeTokens={handleStakeTokens}
              onUnstakeTokens={handleUnstakeTokens}
              onHarvestYield={handleHarvestYield}
            />
          )}

          {currentTab === 'asset-studio' && (
            <AssetAndChainStudio
              tokens={tokens}
              chains={chains}
              activeChain={activeChain}
              infraConfig={infraConfig}
              onOpenInfraModal={() => setInfraModalOpen(true)}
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
              infraConfig={infraConfig}
              onOpenInfraModal={() => setInfraModalOpen(true)}
              walletAddress={walletAddress}
              onContractTransfer={handleContractTransfer}
            />
          )}

          {currentTab === 'broker' && (
            <SafeBrokerAccount
              brokerVault={brokerVault}
              tokens={tokens}
              walletAddress={walletAddress}
              connectedSafe={connectedSafe}
              infraConfig={infraConfig}
              onOpenSafeModal={() => setSafeModalOpen(true)}
              onOpenInfraModal={() => setInfraModalOpen(true)}
              onDepositCollateral={handleDepositCollateral}
              onWithdrawCollateral={handleWithdrawCollateral}
            />
          )}
        </main>

        {/* Quiet Institutional Footer */}
        <footer className="w-full border-t border-slate-800/80 bg-[#070a0f] py-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
          <div className="mx-auto max-w-[1280px] flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>
              1stEvolved Sovereign Protocol · Non-Custodial Genesis Parent Architecture ($GEO / $TGA / $POOL)
            </div>
            <div className="font-mono text-[11px] text-slate-400">
              Client-Side WebCrypto AES-256-GCM · Zero Custodial Custody
            </div>
          </div>
        </footer>
      </div>

      {/* Institutional Safe{Wallet} Multi-Sig Modal */}
      <ConnectSafeWalletModal
        isOpen={safeModalOpen}
        onClose={() => setSafeModalOpen(false)}
        currentSafe={connectedSafe}
        onConnectSafe={(safe) => setConnectedSafe(safe)}
        onDisconnectSafe={() => setConnectedSafe(null)}
        walletAddress={walletAddress}
        chains={chains}
        activeChain={activeChain}
      />

      {/* Node & Real-Time Infrastructure Modal */}
      <LiveInfrastructureModal
        isOpen={infraModalOpen}
        onClose={() => setInfraModalOpen(false)}
        activeConfig={infraConfig}
        onUpdateConfig={(updated) => setInfraConfig(updated)}
        isStreamActive={isLiveStreamActive}
        onToggleStream={() => setIsLiveStreamActive((prev) => !prev)}
        currentBlockNumber={currentBlockNumber}
        liveTps={liveTps}
        latencyMs={infraConfig.latencyMs}
      />
    </div>
  );
}
