export type ChainCategory = '1stEvolved L1' | 'Major L1' | 'Layer 2' | 'Cross-Chain IBC' | 'Custom AppChain';
export type TokenCategory = '1stEvolved Sovereign' | 'Layer 1 & Gas' | 'DeFi & DEX' | 'Stablecoins' | 'Custom Imported';

export interface TokenAsset {
  symbol: string;
  name: string;
  isParentToken?: boolean;
  parentSymbol?: string;
  isCustomImported?: boolean;
  category: TokenCategory;
  balance: number;
  priceUsd: number;
  change24h: number;
  decimals: number;
  contractAddress: string;
  chain: string;
  chainId?: number;
  totalSupply: string;
  description: string;
  iconBg: string;
  logoUrl?: string;
}

export interface ChainConfig {
  id: string;
  name: string;
  ticker: string;
  category: ChainCategory;
  rpcUrl: string;
  chainId: number;
  blockTimeSec: number;
  tps: string;
  consensus: string;
  explorerUrl?: string;
  status: 'active' | 'deploying' | 'synced' | 'connected';
  isCustom?: boolean;
}

export interface DeployedContract {
  id: string;
  name: string;
  symbol: string;
  standard: 'ERC-20' | 'Genesis Parent' | 'DEX Liquidity Pool' | 'PoW-Reward Distributor' | 'Cross-Chain Bridge';
  address: string;
  parentToken?: string;
  chainName?: string;
  deployedAt: string;
  deployer: string;
  gasUsed: string;
  txHash: string;
  solidityCode: string;
  auditScore?: number;
  auditStatus?: 'VERIFIED_SECURE' | 'WARNING' | 'CRITICAL';
}

export interface MiningStats {
  isActive: boolean;
  hashRateMHs: number;
  powerWatts: number;
  minedTodayGeo: number;
  minedTotalGeo: number;
  unclaimedDailyRewardsGeo: number;
  dailyRewardRate: number;
  difficulty: string;
  totalBlocksFound: number;
  streakDays: number;
}

export interface StakingTierState {
  id: string;
  name: string;
  apy: number;
  lockDescription: string;
  stakedAmount: number;
  accruedYield: number;
  popular?: boolean;
}

export interface TradeOrder {
  id: string;
  pair: string;
  type: 'BUY' | 'SELL';
  orderType: 'LIMIT' | 'MARKET' | 'CROSS_CHAIN_BRIDGE';
  sourceChain?: string;
  targetChain?: string;
  price: number;
  amount: number;
  totalUsd: number;
  status: 'FILLED' | 'OPEN' | 'CANCELLED';
  timestamp: string;
}

export interface SafeWalletConnection {
  safeAddress: string;
  name: string;
  chainId: number;
  chainName: string;
  threshold: number;
  owners: string[];
  version: string;
  nonce: number;
  isConnected: boolean;
  connectedAt: string;
  totalAssetsLockedUsd: number;
  modulesEnabled: string[];
  pendingQueueCount: number;
  isTgaLinked?: boolean;
  tgaChannelStatus?: 'ACTIVE' | 'SYNCHRONIZING' | 'PAUSED';
  tgaVaultBalance?: number;
  parentGeoLinked?: boolean;
}

export interface BrokerVault {
  accountNumber: string;
  tier: 'Institutional Tier 1 Safe' | 'Prime Brokerage Multi-Sig';
  collateralUsd: number;
  availableMarginUsd: number;
  multiSigSigners: string[];
  requiredSignatures: number;
  dailyWithdrawalLimitUsd: number;
  automatedTradingBotActive: boolean;
  safeProtected: boolean;
}

export type TransactionType = 'INCOMING' | 'OUTGOING' | 'DEX_SWAP' | 'MINER_REWARD' | 'CONTRACT_DEPLOY' | 'BRIDGE';
export type TransactionStatus = 'CONFIRMED' | 'PENDING' | 'FAILED';

export interface WalletTransaction {
  id: string;
  txHash: string;
  type: TransactionType;
  status: TransactionStatus;
  tokenSymbol: string;
  tokenName: string;
  amount: number;
  amountUsd: number;
  fromAddress: string;
  toAddress: string;
  chainName: string;
  blockNumber: number;
  timestamp: string;
  gasFee: string;
  nonce: number;
  note?: string;
}

export interface InfrastructureConfig {
  id: string;
  name: string;
  rpcUrl: string;
  wssUrl: string;
  safeServiceUrl: string;
  indexerUrl?: string;
  chainId: number;
  networkTicker: string;
  customHeaders?: Record<string, string>;
  isLiveConnected: boolean;
  latencyMs: number;
  lastPingTimestamp: string;
  nodeClientVersion?: string;
  blockHeight?: number;
  peerCount?: number;
  syncStatus?: 'SYNCED' | 'SYNCING' | 'DISCONNECTED';
  feedFrequencyMs: number;
  liveFeedsEnabled: {
    prices: boolean;
    blocks: boolean;
    transactions: boolean;
    mining: boolean;
    orderbook: boolean;
  };
}

export interface LiveStreamPayload {
  timestamp: string;
  blockNumber: number;
  tps: number;
  prices: Record<string, { priceUsd: number; change24h: number; high24h: number; low24h: number; volume24h: number; direction: 'UP' | 'DOWN' | 'EQUAL' }>;
  mining?: {
    hashRateMHs: number;
    powerWatts: number;
    rewardIncrementGeo: number;
  };
  recentTx?: WalletTransaction;
  activeInfrastructureName?: string;
  latencyMs?: number;
}

