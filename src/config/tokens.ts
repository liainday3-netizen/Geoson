import { SupportedChainId, TokenDefinition } from '../types/quantifesta';

export const NATIVE_ETH_ADDRESS = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' as const;

export const CHAIN_METADATA: Record<
  SupportedChainId,
  {
    chainId: SupportedChainId;
    name: string;
    shortName: string;
    isTestnet: boolean;
    explorerBaseUrl: string;
    blockscoutApiBase: string;
    uniswapV3Router02: `0x${string}`;
    uniswapV3QuoterV2: `0x${string}`;
    wethAddress: `0x${string}`;
  }
> = {
  8453: {
    chainId: 8453,
    name: 'Base Mainnet',
    shortName: 'Base',
    isTestnet: false,
    explorerBaseUrl: 'https://basescan.org',
    blockscoutApiBase: 'https://base.blockscout.com/api',
    uniswapV3Router02: '0x2626664c2603336E57B271c5C0b26F421741e481',
    uniswapV3QuoterV2: '0x3d4e44Eb1374240CE5F1B871ab261CD16335B76a',
    wethAddress: '0x4200000000000000000000000000000000000006',
  },
  84532: {
    chainId: 84532,
    name: 'Base Sepolia',
    shortName: 'Base Sepolia',
    isTestnet: true,
    explorerBaseUrl: 'https://sepolia.basescan.org',
    blockscoutApiBase: 'https://base-sepolia.blockscout.com/api',
    uniswapV3Router02: '0x94cC0AaC535CCDB3C01d6787D6413C739ae12bc4',
    uniswapV3QuoterV2: '0xC5290058841028F1614F3A6F0F5816cAd0df5E27',
    wethAddress: '0x4200000000000000000000000000000000000006',
  },
};

export const BASE_MAINNET_TOKENS: TokenDefinition[] = [
  {
    symbol: 'ETH',
    name: 'Ether',
    address: NATIVE_ETH_ADDRESS,
    isNative: true,
    decimals: 18,
    chainId: 8453,
    coingeckoId: 'ethereum',
  },
  {
    symbol: 'WETH',
    name: 'Wrapped Ether',
    address: '0x4200000000000000000000000000000000000006',
    decimals: 18,
    chainId: 8453,
    coingeckoId: 'weth',
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    decimals: 6,
    chainId: 8453,
    coingeckoId: 'usd-coin',
  },
  {
    symbol: 'cbBTC',
    name: 'Coinbase Wrapped BTC',
    address: '0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf',
    decimals: 8,
    chainId: 8453,
    coingeckoId: 'coinbase-wrapped-btc',
  },
  {
    symbol: 'DAI',
    name: 'Dai Stablecoin',
    address: '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb',
    decimals: 18,
    chainId: 8453,
    coingeckoId: 'dai',
  },
];

export const BASE_SEPOLIA_TOKENS: TokenDefinition[] = [
  {
    symbol: 'ETH',
    name: 'Sepolia Ether (Testnet)',
    address: NATIVE_ETH_ADDRESS,
    isNative: true,
    decimals: 18,
    chainId: 84532,
    isTestnet: true,
  },
  {
    symbol: 'WETH',
    name: 'Wrapped Ether (Testnet)',
    address: '0x4200000000000000000000000000000000000006',
    decimals: 18,
    chainId: 84532,
    isTestnet: true,
  },
  {
    symbol: 'USDC',
    name: 'USD Coin (Base Sepolia)',
    address: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
    decimals: 6,
    chainId: 84532,
    isTestnet: true,
  },
];

export function getDefaultTokensForChain(
  chainId: number,
  primaryToken?: TokenDefinition | null
): TokenDefinition[] {
  const configuredQft = import.meta.env.VITE_QFT_TOKEN_ADDRESS as `0x${string}` | undefined;
  const isSepolia = chainId === 84532;
  const baseList = isSepolia ? [...BASE_SEPOLIA_TOKENS] : [...BASE_MAINNET_TOKENS];

  if (
    !isSepolia &&
    primaryToken &&
    /^0x[a-fA-F0-9]{40}$/.test(primaryToken.address) &&
    !baseList.some((t) => t.address.toLowerCase() === primaryToken.address.toLowerCase())
  ) {
    baseList.push(primaryToken);
  }

  if (
    configuredQft &&
    /^0x[a-fA-F0-9]{40}$/.test(configuredQft) &&
    !baseList.some((t) => t.address.toLowerCase() === configuredQft.toLowerCase())
  ) {
    baseList.push({
      symbol: 'QFT',
      name: isSepolia ? 'Quantifesta (Testnet)' : 'Quantifesta Token',
      address: configuredQft,
      decimals: 18,
      chainId: isSepolia ? 84532 : 8453,
      isTestnet: isSepolia,
    });
  }

  return baseList;
}
