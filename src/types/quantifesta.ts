export type SupportedChainId = 8453 | 84532;

export interface TokenDefinition {
  symbol: string;
  name: string;
  address: `0x${string}`;
  isNative?: boolean;
  decimals: number;
  chainId: SupportedChainId;
  coingeckoId?: string;
  isTestnet?: boolean;
  isCustom?: boolean;
}

export interface TokenBalanceRow extends TokenDefinition {
  rawBalance: bigint;
  formattedBalance: string;
  numericBalance: number;
  priceUsd: number | null;
  change24h: number | null;
  usdValue: number | null;
  priceSource: 'coingecko' | 'dexscreener' | 'testnet_zero' | 'unavailable';
}

export interface PriceEntry {
  priceUsd: number;
  change24h: number | null;
  volume24h: number | null;
  source: 'coingecko' | 'dexscreener';
  updatedAt: string;
}

export interface PriceFeedResponse {
  chainId: SupportedChainId;
  prices: Record<string, PriceEntry>;
  fetchedAt: string;
  ageMs: number;
  isStale: boolean;
  staleReason: string | null;
  sourcesUsed: string[];
  warnings: string[];
}

export interface RpcHealthResponse {
  chainId: SupportedChainId;
  chainName: string;
  ok: boolean;
  blockNumber: number | null;
  latencyMs: number | null;
  providerLabel: string;
  checkedAt: string;
  error?: string;
}

export interface SwapQuoteResponse {
  ok: boolean;
  chainId: SupportedChainId;
  sellToken: `0x${string}`;
  buyToken: `0x${string}`;
  sellAmount: string;
  buyAmount: string;
  minBuyAmount: string;
  slippageBps: number;
  source: '0x_api' | 'uniswap_v3_quoter' | 'testnet_simulation';
  sourceLabel: string;
  isSimulated: boolean;
  feeTier?: number;
  estimatedGas?: string;
  allowanceTarget?: `0x${string}` | null;
  transaction?: {
    to: `0x${string}`;
    data: `0x${string}`;
    value: string;
  } | null;
  warning?: string | null;
  fetchedAt: string;
  error?: string;
}

export interface OnChainTransaction {
  hash: string;
  blockNumber: number;
  timestamp: string;
  timestampUnix: number;
  type: 'NATIVE_SEND' | 'NATIVE_RECEIVE' | 'ERC20_TRANSFER' | 'CONTRACT_CALL';
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  from: string;
  to: string;
  tokenSymbol: string;
  tokenAddress?: string;
  amount: string;
  amountNumber: number;
  gasFeeEth: string;
  method?: string;
  chainId: SupportedChainId;
  explorerUrl: string;
}

export interface TxHistoryResponse {
  ok: boolean;
  chainId: SupportedChainId;
  address: string;
  source: string;
  fetchedAt: string;
  transactions: OnChainTransaction[];
  error?: string;
}

export interface PublicAppConfig {
  defaultChainId: SupportedChainId;
  iToken: TokenDefinition | null;
  keysConfigured: {
    baseRpc: boolean;
    zeroEx: boolean;
    coingecko: boolean;
    basescan: boolean;
  };
}
