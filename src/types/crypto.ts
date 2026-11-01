export interface TokenAsset {
  symbol: string;
  name: string;
  isParentToken?: boolean;
  parentSymbol?: string;
  balance: number;
  priceUsd: number;
  change24h: number;
  decimals: number;
  contractAddress: string;
  chain: string;
  totalSupply: string;
  description: string;
  iconBg: string;
}

export interface ChainConfig {
  id: string;
  name: string;
  ticker: string;
  rpcUrl: string;
  chainId: number;
  blockTimeSec: number;
  tps: string;
  consensus: string;
  status: 'active' | 'deploying' | 'synced';
}

export interface DeployedContract {
  id: string;
  name: string;
  symbol: string;
  standard: 'ERC-20' | 'Genesis Parent' | 'DEX Liquidity Pool' | 'PoW-Reward Distributor';
  address: string;
  parentToken?: string;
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

export interface TradeOrder {
  id: string;
  pair: string;
  type: 'BUY' | 'SELL';
  orderType: 'LIMIT' | 'MARKET';
  price: number;
  amount: number;
  totalUsd: number;
  status: 'FILLED' | 'OPEN' | 'CANCELLED';
  timestamp: string;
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
