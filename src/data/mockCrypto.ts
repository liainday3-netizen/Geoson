import { TokenAsset, ChainConfig, DeployedContract, MiningStats, TradeOrder, BrokerVault, WalletTransaction, SafeWalletConnection, InfrastructureConfig } from '../types/crypto';

// Universal Multi-Chain Registry: Covers all major L1s, L2s, EVM, SVM, IBC, and 1stEvolved
export const INITIAL_CHAINS: ChainConfig[] = [
  {
    id: '1stevolved-mainnet',
    name: '1stEvolved L1 Quantum Mainnet',
    ticker: 'GEO',
    category: '1stEvolved L1',
    rpcUrl: 'https://rpc.1stevolved.network/v1',
    chainId: 7771,
    blockTimeSec: 0.35,
    tps: '185,000+ TPS',
    consensus: 'Proof of Evolution (Zero-Knowledge DAG)',
    explorerUrl: 'https://explorer.1stevolved.network',
    status: 'active'
  },
  {
    id: '1stevolved-lightning',
    name: '1stEvolved Lightning Sub-second Layer',
    ticker: 'GEO',
    category: '1stEvolved L1',
    rpcUrl: 'https://lightning.1stevolved.network',
    chainId: 7772,
    blockTimeSec: 0.05,
    tps: '650,000+ TPS',
    consensus: 'Direct Acyclic State Mesh',
    explorerUrl: 'https://lightning.1stevolved.network/explorer',
    status: 'active'
  },
  {
    id: 'ethereum-mainnet',
    name: 'Ethereum Mainnet',
    ticker: 'ETH',
    category: 'Major L1',
    rpcUrl: 'https://eth-mainnet.alchemyapi.io/v2/demo',
    chainId: 1,
    blockTimeSec: 12.0,
    tps: '25 TPS',
    consensus: 'Proof of Stake (Casper)',
    explorerUrl: 'https://etherscan.io',
    status: 'synced'
  },
  {
    id: 'solana-mainnet',
    name: 'Solana High-Throughput Mainnet',
    ticker: 'SOL',
    category: 'Major L1',
    rpcUrl: 'https://api.mainnet-beta.solana.com',
    chainId: 101,
    blockTimeSec: 0.4,
    tps: '65,000 TPS',
    consensus: 'Proof of History (PoH + Tower BFT)',
    explorerUrl: 'https://solscan.io',
    status: 'synced'
  },
  {
    id: 'arbitrum-one',
    name: 'Arbitrum One (Nitro L2)',
    ticker: 'ETH',
    category: 'Layer 2',
    rpcUrl: 'https://arb1.arbitrum.io/rpc',
    chainId: 42161,
    blockTimeSec: 0.25,
    tps: '4,500 TPS',
    consensus: 'Optimistic Rollup with Fraud Proofs',
    explorerUrl: 'https://arbiscan.io',
    status: 'synced'
  },
  {
    id: 'base-mainnet',
    name: 'Base (Coinbase OP Stack L2)',
    ticker: 'ETH',
    category: 'Layer 2',
    rpcUrl: 'https://mainnet.base.org',
    chainId: 8453,
    blockTimeSec: 2.0,
    tps: '3,000 TPS',
    consensus: 'Optimistic OP Stack',
    explorerUrl: 'https://basescan.org',
    status: 'synced'
  },
  {
    id: 'binance-smart-chain',
    name: 'BNB Smart Chain (BSC)',
    ticker: 'BNB',
    category: 'Major L1',
    rpcUrl: 'https://bsc-dataseed.binance.org',
    chainId: 56,
    blockTimeSec: 3.0,
    tps: '2,200 TPS',
    consensus: 'Proof of Staked Authority (PoSA)',
    explorerUrl: 'https://bscscan.com',
    status: 'synced'
  },
  {
    id: 'polygon-pos',
    name: 'Polygon PoS / zkEVM',
    ticker: 'POL',
    category: 'Layer 2',
    rpcUrl: 'https://polygon-rpc.com',
    chainId: 137,
    blockTimeSec: 2.1,
    tps: '7,000 TPS',
    consensus: 'PoS + Zero Knowledge Proofs',
    explorerUrl: 'https://polygonscan.com',
    status: 'synced'
  },
  {
    id: 'avalanche-c-chain',
    name: 'Avalanche C-Chain',
    ticker: 'AVAX',
    category: 'Major L1',
    rpcUrl: 'https://api.avax.network/ext/bc/C/rpc',
    chainId: 43114,
    blockTimeSec: 1.0,
    tps: '4,500 TPS',
    consensus: 'Avalanche Snowman Consensus',
    explorerUrl: 'https://snowtrace.io',
    status: 'synced'
  },
  {
    id: 'optimism-mainnet',
    name: 'OP Mainnet (Optimism)',
    ticker: 'ETH',
    category: 'Layer 2',
    rpcUrl: 'https://mainnet.optimism.io',
    chainId: 10,
    blockTimeSec: 2.0,
    tps: '2,800 TPS',
    consensus: 'Optimistic Rollup',
    explorerUrl: 'https://optimistic.etherscan.io',
    status: 'synced'
  },
  {
    id: 'cosmos-hub',
    name: 'Cosmos Hub (Inter-Blockchain Communication)',
    ticker: 'ATOM',
    category: 'Cross-Chain IBC',
    rpcUrl: 'https://rpc.cosmos.network',
    chainId: 118,
    blockTimeSec: 6.0,
    tps: '10,000 TPS',
    consensus: 'Tendermint Core BFT',
    explorerUrl: 'https://mintscan.io/cosmos',
    status: 'synced'
  },
  {
    id: 'sui-mainnet',
    name: 'Sui Network (Move VM)',
    ticker: 'SUI',
    category: 'Major L1',
    rpcUrl: 'https://fullnode.mainnet.sui.io',
    chainId: 9999,
    blockTimeSec: 0.4,
    tps: '297,000 TPS',
    consensus: 'Mysticeti DAG + Narwhal-Bullshark',
    explorerUrl: 'https://suiscan.xyz',
    status: 'synced'
  }
];

// Universal Token Directory: Sovereign Parent, Descendants, Major L1/L2 Cryptos, DeFi, and Stables
export const INITIAL_TOKENS: TokenAsset[] = [
  // 1. 1stEvolved Sovereign Parent & Descendants
  {
    symbol: 'GEO',
    name: '1stEvolved GEO Genesis Parent',
    isParentToken: true,
    category: '1stEvolved Sovereign',
    balance: 5000000.00,
    priceUsd: 14.85,
    change24h: 12.65,
    decimals: 18,
    contractAddress: '0xGEO0000000000000000000000000000000000001',
    chain: '1stEvolved L1 Quantum Mainnet',
    chainId: 7771,
    totalSupply: '100,000,000 GEO',
    description: 'The supreme Parent of all ecosystem tokens. All tokens originate from and derive cryptographic parent authority and liquidity roots from $GEO.',
    iconBg: 'from-emerald-500 to-teal-700'
  },
  {
    symbol: 'TGA',
    name: 'Tetrahedron Gate Asset ($TGA)',
    isParentToken: false,
    parentSymbol: 'GEO',
    category: '1stEvolved Sovereign',
    balance: 1250000.00,
    priceUsd: 3.42,
    change24h: 8.40,
    decimals: 18,
    contractAddress: '0xTGA0000000000000000000000000000000000002',
    chain: '1stEvolved L1 Quantum Mainnet',
    chainId: 7771,
    totalSupply: '500,000,000 TGA',
    description: 'The 4-dimensional geometric liquidity and quantum state gateway descended directly from sovereign parent $GEO. Powers inter-dimensional asset transfers and gate consensus.',
    iconBg: 'from-cyan-500 to-blue-700'
  },
  {
    symbol: 'POOL',
    name: '1stEvolved Deep Liquidity Pool Token ($POOL)',
    isParentToken: false,
    parentSymbol: 'GEO',
    category: '1stEvolved Sovereign',
    balance: 850000.00,
    priceUsd: 1.95,
    change24h: 5.12,
    decimals: 18,
    contractAddress: '0xPOOL000000000000000000000000000000000003',
    chain: '1stEvolved L1 Quantum Mainnet',
    chainId: 7771,
    totalSupply: '250,000,000 POOL',
    description: 'Yield bearing DEX liquidity backbone descendant of parent $GEO. Yields automated protocol revenue from billions in daily volume.',
    iconBg: 'from-amber-500 to-orange-700'
  },
  {
    symbol: 'EVOLVE',
    name: '1stEvolved Gas & Mining Fuel',
    isParentToken: false,
    parentSymbol: 'GEO',
    category: '1stEvolved Sovereign',
    balance: 75000.00,
    priceUsd: 28.50,
    change24h: 4.80,
    decimals: 18,
    contractAddress: '0xEVOLVE0000000000000000000000000000000004',
    chain: '1stEvolved L1 Quantum Mainnet',
    chainId: 7771,
    totalSupply: '21,000,000 EVOLVE',
    description: 'High-speed gas fuel and primary mining incentive token minted by on-chain miner nodes and validator clusters.',
    iconBg: 'from-violet-500 to-indigo-700'
  },

  // 2. Major L1 & L2 Cryptocurrencies
  {
    symbol: 'WBTC',
    name: 'Wrapped Bitcoin (Bitcoin Network Bridge)',
    isParentToken: false,
    category: 'Layer 1 & Gas',
    balance: 14.82,
    priceUsd: 87450.00,
    change24h: 3.15,
    decimals: 8,
    contractAddress: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
    chain: 'Ethereum Mainnet',
    chainId: 1,
    totalSupply: '154,200 WBTC',
    description: '1:1 Bitcoin backed standard asset bridged across institutional safe vaults and lightning trading desks.',
    iconBg: 'from-amber-600 to-yellow-700'
  },
  {
    symbol: 'ETH',
    name: 'Ethereum Native Gas',
    isParentToken: false,
    category: 'Layer 1 & Gas',
    balance: 85.50,
    priceUsd: 3240.00,
    change24h: 2.80,
    decimals: 18,
    contractAddress: '0x0000000000000000000000000000000000000000',
    chain: 'Ethereum Mainnet',
    chainId: 1,
    totalSupply: '120,400,000 ETH',
    description: 'Foundational smart contract platform currency and EVM state gas engine.',
    iconBg: 'from-indigo-500 to-slate-700'
  },
  {
    symbol: 'SOL',
    name: 'Solana Native Token',
    isParentToken: false,
    category: 'Layer 1 & Gas',
    balance: 620.00,
    priceUsd: 194.20,
    change24h: 7.45,
    decimals: 9,
    contractAddress: 'So11111111111111111111111111111111111111112',
    chain: 'Solana High-Throughput Mainnet',
    chainId: 101,
    totalSupply: '470,000,000 SOL',
    description: 'High-throughput parallelized state engine token with sub-second finality.',
    iconBg: 'from-purple-500 to-teal-400'
  },
  {
    symbol: 'BNB',
    name: 'BNB Chain Fuel',
    isParentToken: false,
    category: 'Layer 1 & Gas',
    balance: 140.00,
    priceUsd: 615.50,
    change24h: 1.95,
    decimals: 18,
    contractAddress: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c',
    chain: 'BNB Smart Chain (BSC)',
    chainId: 56,
    totalSupply: '153,000,000 BNB',
    description: 'Powers the Binance Smart Chain decentralized finance ecosystem.',
    iconBg: 'from-yellow-500 to-amber-600'
  },
  {
    symbol: 'AVAX',
    name: 'Avalanche',
    isParentToken: false,
    category: 'Layer 1 & Gas',
    balance: 450.00,
    priceUsd: 38.60,
    change24h: 4.10,
    decimals: 18,
    contractAddress: '0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7',
    chain: 'Avalanche C-Chain',
    chainId: 43114,
    totalSupply: '390,000,000 AVAX',
    description: 'Subnet architecture and high-velocity multi-chain consensus fuel.',
    iconBg: 'from-red-500 to-rose-700'
  },
  {
    symbol: 'POL',
    name: 'Polygon Ecosystem Token (POL/MATIC)',
    isParentToken: false,
    category: 'Layer 1 & Gas',
    balance: 24000.00,
    priceUsd: 0.58,
    change24h: 3.25,
    decimals: 18,
    contractAddress: '0x455e53CBB86018Ac2B8092FdCd39d8444aFFC3e6',
    chain: 'Polygon PoS / zkEVM',
    chainId: 137,
    totalSupply: '10,000,000,000 POL',
    description: 'AggLayer unified liquidity and multi-chain validation asset for Polygon.',
    iconBg: 'from-purple-600 to-indigo-800'
  },
  {
    symbol: 'ARB',
    name: 'Arbitrum Governance',
    isParentToken: false,
    category: 'Layer 1 & Gas',
    balance: 18500.00,
    priceUsd: 0.92,
    change24h: 6.80,
    decimals: 18,
    contractAddress: '0x912CE59144191C1204E64559FE8253a0e49E6548',
    chain: 'Arbitrum One (Nitro L2)',
    chainId: 42161,
    totalSupply: '10,000,000,000 ARB',
    description: 'Arbitrum Nitro rollup governance and institutional routing asset.',
    iconBg: 'from-sky-500 to-blue-700'
  },
  {
    symbol: 'SUI',
    name: 'Sui Move Token',
    isParentToken: false,
    category: 'Layer 1 & Gas',
    balance: 12000.00,
    priceUsd: 2.18,
    change24h: 11.40,
    decimals: 9,
    contractAddress: '0x0000000000000000000000000000000000000002::sui::SUI',
    chain: 'Sui Network (Move VM)',
    chainId: 9999,
    totalSupply: '10,000,000,000 SUI',
    description: 'Object-centric Move execution network native gas and validator asset.',
    iconBg: 'from-cyan-400 to-blue-600'
  },

  // 3. DeFi & Staking Protocols
  {
    symbol: 'LINK',
    name: 'Chainlink Cross-Chain Interoperability',
    isParentToken: false,
    category: 'DeFi & DEX',
    balance: 3200.00,
    priceUsd: 18.25,
    change24h: 4.20,
    decimals: 18,
    contractAddress: '0x514910771AF9Ca656af840dff83E8264EcF986CA',
    chain: 'Ethereum Mainnet',
    chainId: 1,
    totalSupply: '1,000,000,000 LINK',
    description: 'Decentralized oracle and CCIP cross-chain messaging standard token.',
    iconBg: 'from-blue-600 to-indigo-700'
  },
  {
    symbol: 'UNI',
    name: 'Uniswap Protocol',
    isParentToken: false,
    category: 'DeFi & DEX',
    balance: 4500.00,
    priceUsd: 9.45,
    change24h: 3.80,
    decimals: 18,
    contractAddress: '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984',
    chain: 'Ethereum Mainnet',
    chainId: 1,
    totalSupply: '1,000,000,000 UNI',
    description: 'Governance for the automated market maker and cross-v4 pool hooks.',
    iconBg: 'from-pink-500 to-rose-600'
  },
  {
    symbol: 'AAVE',
    name: 'Aave Liquidity Protocol',
    isParentToken: false,
    category: 'DeFi & DEX',
    balance: 280.00,
    priceUsd: 172.50,
    change24h: 5.40,
    decimals: 18,
    contractAddress: '0x7Fc66500c84A76Ad7e9c93437bFc5Ac33E2DDaE9',
    chain: 'Ethereum Mainnet',
    chainId: 1,
    totalSupply: '16,000,000 AAVE',
    description: 'Institutional lending, multi-collateral borrowing, and flash loan safety module.',
    iconBg: 'from-teal-400 to-cyan-700'
  },

  // 4. Global Settlement Stablecoins
  {
    symbol: 'USDT',
    name: 'Tether USD (Omni-Chain Settlement)',
    isParentToken: false,
    category: 'Stablecoins',
    balance: 450000.00,
    priceUsd: 1.00,
    change24h: 0.01,
    decimals: 6,
    contractAddress: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    chain: '1stEvolved L1 Quantum Mainnet',
    chainId: 7771,
    totalSupply: '120,000,000,000 USDT',
    description: 'Standard institutional settlement stable asset bridged into 1stEvolved lightning layer.',
    iconBg: 'from-emerald-600 to-green-800'
  },
  {
    symbol: 'USDC',
    name: 'Circle USD (Regulated Institutional Stable)',
    isParentToken: false,
    category: 'Stablecoins',
    balance: 280000.00,
    priceUsd: 1.00,
    change24h: 0.00,
    decimals: 6,
    contractAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
    chain: '1stEvolved L1 Quantum Mainnet',
    chainId: 7771,
    totalSupply: '38,000,000,000 USDC',
    description: 'Circle regulated reserve collateral backing billions in institutional DEX safe settlements.',
    iconBg: 'from-blue-500 to-cyan-600'
  }
];

export const INITIAL_CONTRACTS: DeployedContract[] = [
  {
    id: 'contract-geo-genesis',
    name: 'GEOGenesisParentAuthority',
    symbol: 'GEO',
    standard: 'Genesis Parent',
    address: '0xGEO0000000000000000000000000000000000001',
    parentToken: 'GEO (Supreme Parent Root)',
    chainName: '1stEvolved L1 Quantum Mainnet',
    deployedAt: '2026-09-15 00:00:00 UTC',
    deployer: '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
    gasUsed: '1,420,890 Gwei',
    txHash: '0x9a8f3b19280dcb881726a798a72938f8f8b89c72e272a819b78e87d00f7162a0',
    auditScore: 99,
    auditStatus: 'VERIFIED_SECURE',
    solidityCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title GEOGenesisParentAuthority
 * @dev The Sovereign Parent of all ecosystem tokens: $GEO
 * Descendants: $TGA, $POOL, and custom sub-tokens across all chains.
 */
contract GEOGenesisParentAuthority {
    string public constant name = "1stEvolved GEO Genesis Parent";
    string public constant symbol = "GEO";
    uint8 public constant decimals = 18;
    uint256 public totalSupply = 100_000_000 * 10**18;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    mapping(address => bool) public isAuthorizedChildToken;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event ChildTokenSpawned(address indexed childAddress, string symbol, uint256 parentReserve);

    constructor(address initialVault) {
        balanceOf[initialVault] = totalSupply;
        emit Transfer(address(0), initialVault, totalSupply);
    }

    function registerChildToken(address childToken, string memory childSymbol) external {
        isAuthorizedChildToken[childToken] = true;
        emit ChildTokenSpawned(childToken, childSymbol, balanceOf[msg.sender]);
    }
}`
  },
  {
    id: 'contract-tga-child',
    name: 'TetrahedronGateAssetChild',
    symbol: 'TGA',
    standard: 'ERC-20',
    address: '0xTGA0000000000000000000000000000000000002',
    parentToken: 'GEO',
    chainName: '1stEvolved L1 Quantum Mainnet',
    deployedAt: '2026-09-18 14:22:10 UTC',
    deployer: '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
    gasUsed: '820,110 Gwei',
    txHash: '0x3c71a938df1099238e8301726a798a72938f8f8b89c72e272a819b78e87d00f7',
    auditScore: 98,
    auditStatus: 'VERIFIED_SECURE',
    solidityCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IGEOParent {
    function isAuthorizedChildToken(address child) external view returns (bool);
}

/**
 * @title TetrahedronGateAssetChild ($TGA)
 * @dev 4-vertex geometric gateway descended from parent $GEO
 */
contract TetrahedronGateAssetChild {
    string public constant name = "Tetrahedron Gate Asset";
    string public constant symbol = "TGA";
    uint8 public constant decimals = 18;
    uint256 public totalSupply = 500_000_000 * 10**18;
    address public immutable parentContract;

    mapping(address => uint256) public balanceOf;
    event Transfer(address indexed from, address indexed to, uint256 value);
    event TetrahedronGateTraversed(address indexed sender, bytes32 indexed gateHash, uint256 amount);

    constructor(address _parentGeo, address treasury) {
        parentContract = _parentGeo;
        balanceOf[treasury] = totalSupply;
        emit Transfer(address(0), treasury, totalSupply);
    }
}`
  },
  {
    id: 'contract-pool-child',
    name: '1stEvolvedDeepLiquidityPool',
    symbol: 'POOL',
    standard: 'DEX Liquidity Pool',
    address: '0xPOOL000000000000000000000000000000000003',
    parentToken: 'GEO',
    chainName: '1stEvolved L1 Quantum Mainnet',
    deployedAt: '2026-09-20 09:11:45 UTC',
    deployer: '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
    gasUsed: '1,120,400 Gwei',
    txHash: '0x8b19f4a019280dcb881726a798a72938f8f8b89c72e272a819b78e87d00f722a',
    auditScore: 97,
    auditStatus: 'VERIFIED_SECURE',
    solidityCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract DeepLiquidityPool {
    string public constant name = "1stEvolved POOL Token";
    string public constant symbol = "POOL";
    address public immutable parentGeo;
    uint256 public totalProtocolYieldDistributed;

    constructor(address _geo) {
        parentGeo = _geo;
    }
}`
  }
];

export const INITIAL_BROKER_VAULT: BrokerVault = {
  accountNumber: 'BRK-INST-1ST-99841',
  tier: 'Institutional Tier 1 Safe',
  collateralUsd: 14250000.00,
  availableMarginUsd: 9850000.00,
  multiSigSigners: [
    '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28 (Primary Key)',
    '0x9924Fa932cDFe3784b8A172810a01B057b29A882 (Safe Guard)',
    '0x44B129c9103e0F218820B1390Afe919A71822830 (Cold Vault)'
  ],
  requiredSignatures: 2,
  dailyWithdrawalLimitUsd: 1000000.00,
  automatedTradingBotActive: true,
  safeProtected: true
};

export const DEFAULT_SAFE_WALLET: SafeWalletConnection = {
  safeAddress: '0xSafe77A019280dcb881726a798a72938f8f8b89c72',
  name: '1stEvolved Sovereign Safe Vault ($GEO Parent & $TGA Gate Linked)',
  chainId: 7771,
  chainName: '1stEvolved L1 Quantum Mainnet',
  threshold: 2,
  owners: [
    '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28', // Active non-custodial signer
    '0x44B129c9103e0F218820B1390Afe919A71822830', // Cold Hardware Vault Key
    '0x71c0A9943B1f08819208B1720a44019280dcb881'  // Institutional Safe Guardian
  ],
  version: '1.4.1+L1Q',
  nonce: 14,
  isConnected: false,
  connectedAt: 'Not connected (Local Multi-Sig Simulation)',
  totalAssetsLockedUsd: 84250000.00,
  modulesEnabled: [
    'Tetrahedron Gate Asset ($TGA) 4D Tunnel Module',
    'Zodiac Reality Multi-Sig Module v2',
    'Automated Arbitrage Execution Guard',
    'Daily Withdrawal Threshold Guard'
  ],
  pendingQueueCount: 1,
  isTgaLinked: true,
  tgaChannelStatus: 'ACTIVE',
  tgaVaultBalance: 1250000.00,
  parentGeoLinked: true
};

export const SAMPLE_SAFE_WALLETS: SafeWalletConnection[] = [
  DEFAULT_SAFE_WALLET,
  {
    safeAddress: '0xSafeE789912048f09912c98a09012377b819f4a01280',
    name: 'Gnosis Institutional Treasury Safe (Ethereum)',
    chainId: 1,
    chainName: 'Ethereum Mainnet',
    threshold: 3,
    owners: [
      '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
      '0x5a1099238e8301726a798a72938f8f8b89c72e27',
      '0x9924Fa932cDFe3784b8A172810a01B057b29A882',
      '0x8824Fa932cDFe3784b8A172810a01B057b29A991',
      '0x1234567890abcdef1234567890abcdef12345678'
    ],
    version: '1.4.1',
    nonce: 89,
    isConnected: false,
    connectedAt: '',
    totalAssetsLockedUsd: 145000000.00,
    modulesEnabled: ['Safe Transaction Service', 'Snapshot Governance Guard'],
    pendingQueueCount: 2
  },
  {
    safeAddress: '0xSafeArbitrum000000000000000000000000000099',
    name: 'Arbitrum High-Frequency DEX Safe',
    chainId: 42161,
    chainName: 'Arbitrum One',
    threshold: 2,
    owners: [
      '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
      '0x71c0A9943B1f08819208B1720a44019280dcb881',
      '0x44B129c9103e0F218820B1390Afe919A71822830'
    ],
    version: '1.4.1',
    nonce: 312,
    isConnected: false,
    connectedAt: '',
    totalAssetsLockedUsd: 22800000.00,
    modulesEnabled: ['Automated Liquidity Guard'],
    pendingQueueCount: 0
  }
];

export const DEFAULT_INFRASTRUCTURE: InfrastructureConfig = {
  id: '1stevolved-mainnet-validator',
  name: '1stEvolved Sovereign Validator Node (L1 Quantum)',
  rpcUrl: 'https://rpc.1stevolved.network/v1',
  wssUrl: 'wss://stream.1stevolved.network/ws',
  safeServiceUrl: 'https://safe.1stevolved.network/api/v1',
  indexerUrl: 'https://index.1stevolved.network/subgraphs',
  chainId: 7771,
  networkTicker: 'GEO',
  isLiveConnected: false,
  latencyMs: 0,
  lastPingTimestamp: 'Not connected',
  nodeClientVersion: 'Unverified (Local Simulation)',
  blockHeight: 19482921,
  peerCount: 0,
  syncStatus: 'DISCONNECTED',
  feedFrequencyMs: 1500,
  liveFeedsEnabled: {
    prices: true,
    blocks: true,
    transactions: true,
    mining: true,
    orderbook: true
  }
};

export const SAMPLE_INFRASTRUCTURE_PROFILES: InfrastructureConfig[] = [
  DEFAULT_INFRASTRUCTURE,
  {
    id: 'custom-private-node',
    name: 'Custom Self-Hosted Node / Private RPC',
    rpcUrl: 'http://127.0.0.1:8545',
    wssUrl: 'ws://127.0.0.1:8546',
    safeServiceUrl: 'https://safe-transaction-mainnet.safe.global',
    indexerUrl: 'http://127.0.0.1:8000/subgraphs',
    chainId: 7771,
    networkTicker: 'GEO',
    isLiveConnected: false,
    latencyMs: 8,
    lastPingTimestamp: 'Not tested',
    nodeClientVersion: 'Geth/v1.14.8-omega',
    blockHeight: 19482900,
    peerCount: 0,
    syncStatus: 'DISCONNECTED',
    feedFrequencyMs: 1000,
    liveFeedsEnabled: {
      prices: true,
      blocks: true,
      transactions: true,
      mining: true,
      orderbook: true
    }
  },
  {
    id: 'ethereum-archive-node',
    name: 'Ethereum L1 High-Throughput Node',
    rpcUrl: 'https://eth.llamarpc.com',
    wssUrl: 'wss://ethereum-rpc.publicnode.com',
    safeServiceUrl: 'https://safe-transaction-mainnet.safe.global',
    indexerUrl: 'https://api.thegraph.com/subgraphs/name/uniswap/uniswap-v3',
    chainId: 1,
    networkTicker: 'ETH',
    isLiveConnected: false,
    latencyMs: 0,
    lastPingTimestamp: 'Not tested',
    nodeClientVersion: 'Reth/v1.0.8-native',
    blockHeight: 20894100,
    peerCount: 0,
    syncStatus: 'DISCONNECTED',
    feedFrequencyMs: 2000,
    liveFeedsEnabled: {
      prices: true,
      blocks: true,
      transactions: true,
      mining: false,
      orderbook: true
    }
  },
  {
    id: 'arbitrum-nitro-node',
    name: 'Arbitrum One Nitro Sequencer',
    rpcUrl: 'https://arb1.arbitrum.io/rpc',
    wssUrl: 'wss://arb1.arbitrum.io/feed',
    safeServiceUrl: 'https://safe-transaction-arbitrum.safe.global',
    chainId: 42161,
    networkTicker: 'ARB',
    isLiveConnected: false,
    latencyMs: 0,
    lastPingTimestamp: 'Not tested',
    nodeClientVersion: 'Nitro/v3.2.1',
    blockHeight: 254820120,
    peerCount: 0,
    syncStatus: 'DISCONNECTED',
    feedFrequencyMs: 1000,
    liveFeedsEnabled: {
      prices: true,
      blocks: true,
      transactions: true,
      mining: false,
      orderbook: true
    }
  }
];

export const INITIAL_MINING_STATS: MiningStats = {
  isActive: false,
  hashRateMHs: 485.6,
  powerWatts: 620,
  minedTodayGeo: 14.85,
  minedTotalGeo: 628.40,
  unclaimedDailyRewardsGeo: 12.50,
  dailyRewardRate: 15.00,
  difficulty: '0x00000000ffff00000000000000000000',
  totalBlocksFound: 42,
  streakDays: 7
};

export const INITIAL_TRANSACTIONS: WalletTransaction[] = [
  {
    id: 'tx-001',
    txHash: '0x9a8f3b19280dcb881726a798a72938f8f8b89c72e272a819b78e87d00f7162a0',
    type: 'INCOMING',
    status: 'CONFIRMED',
    tokenSymbol: 'GEO',
    tokenName: '1stEvolved GEO Genesis Parent',
    amount: 5000000.00,
    amountUsd: 74250000.00,
    fromAddress: '0x0000000000000000000000000000000000000000 (Genesis Root Deployer)',
    toAddress: '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
    chainName: '1stEvolved L1 Quantum Mainnet',
    blockNumber: 1,
    timestamp: 'Oct 02, 2026, 20:00:15',
    gasFee: '0.000000 GEO ($0.00)',
    nonce: 0,
    note: 'Genesis Parent Sovereignty Mint - Root Authority Allocation'
  },
  {
    id: 'tx-002',
    txHash: '0x3c71a938df1099238e8301726a798a72938f8f8b89c72e272a819b78e87d00f7',
    type: 'INCOMING',
    status: 'CONFIRMED',
    tokenSymbol: 'TGA',
    tokenName: 'Tetrahedron Gate Asset ($TGA)',
    amount: 1250000.00,
    amountUsd: 4275000.00,
    fromAddress: '0xGEO0000000000000000000000000000000000001 (GEO Sovereign Parent)',
    toAddress: '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
    chainName: '1stEvolved L1 Quantum Mainnet',
    blockNumber: 4208,
    timestamp: 'Oct 03, 2026, 04:15:22',
    gasFee: '0.000014 GEO ($0.00021)',
    nonce: 1,
    note: '4-Vertex Tetrahedron Gate Asset Spawned from $GEO'
  },
  {
    id: 'tx-003',
    txHash: '0x8b19f4a019280dcb881726a798a72938f8f8b89c72e272a819b78e87d00f722a',
    type: 'DEX_SWAP',
    status: 'CONFIRMED',
    tokenSymbol: 'POOL',
    tokenName: '1stEvolved Deep Liquidity Pool Token ($POOL)',
    amount: 850000.00,
    amountUsd: 1657500.00,
    fromAddress: '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
    toAddress: '0xPOOL000000000000000000000000000000000003 (DEX AMM Vault)',
    chainName: '1stEvolved Lightning Sub-second Layer',
    blockNumber: 12890,
    timestamp: 'Oct 03, 2026, 09:30:45',
    gasFee: '0.000018 GEO ($0.00027)',
    nonce: 2,
    note: 'Provided Initial Liquidity for Lightning DEX AMM Root'
  },
  {
    id: 'tx-004',
    txHash: '0x7e22c9a101b0f51276a91c890123f8b89c72e272a819b78e87d00f71991204',
    type: 'MINER_REWARD',
    status: 'CONFIRMED',
    tokenSymbol: 'GEO',
    tokenName: '1stEvolved GEO Genesis Parent',
    amount: 14.85,
    amountUsd: 220.52,
    fromAddress: '0xPoE_Consensus_Reward_Pool_00000000000000',
    toAddress: '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
    chainName: '1stEvolved L1 Quantum Mainnet',
    blockNumber: 24901,
    timestamp: 'Oct 03, 2026, 18:44:10',
    gasFee: '0.000000 GEO ($0.00 - Protocol Incurred)',
    nonce: 3,
    note: 'Proof-of-Evolution In-Wallet Block Mining Solution (Nonce: 104820)'
  },
  {
    id: 'tx-005',
    txHash: '0x2a9108b29c88102377a0912389100012781048f09912c98a09012377b819f4a0',
    type: 'INCOMING',
    status: 'CONFIRMED',
    tokenSymbol: 'USDT',
    tokenName: 'Tether USD (Omni-Chain Settlement)',
    amount: 450000.00,
    amountUsd: 450000.00,
    fromAddress: '0x71c0A9943B1f08819208B1720a44019280dcb881 (Prime Broker Escrow)',
    toAddress: '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
    chainName: '1stEvolved L1 Quantum Mainnet',
    blockNumber: 30122,
    timestamp: 'Oct 03, 2026, 21:12:05',
    gasFee: '0.000021 GEO ($0.00031)',
    nonce: 4,
    note: 'Institutional OTC Collateral Deposit for Safe Wallet Broker'
  },
  {
    id: 'tx-006',
    txHash: '0x5b19028c77102938a19280dcb881726a798a72938f8f8b89c72e272a819b78e8',
    type: 'OUTGOING',
    status: 'CONFIRMED',
    tokenSymbol: 'GEO',
    tokenName: '1stEvolved GEO Genesis Parent',
    amount: 25000.00,
    amountUsd: 371250.00,
    fromAddress: '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
    toAddress: '0x44B129c9103e0F218820B1390Afe919A71822830 (Cold Safe Vault)',
    chainName: '1stEvolved L1 Quantum Mainnet',
    blockNumber: 33450,
    timestamp: 'Oct 04, 2026, 00:22:30',
    gasFee: '0.000015 GEO ($0.00022)',
    nonce: 5,
    note: 'Cold Storage Segregation Transfer via Safe Multi-Sig'
  },
  {
    id: 'tx-007',
    txHash: '0x6c1099238e8301726a798a72938f8f8b89c72e272a819b78e87d00f73c71a938',
    type: 'BRIDGE',
    status: 'CONFIRMED',
    tokenSymbol: 'ETH',
    tokenName: 'Ethereum Native Gas',
    amount: 15.50,
    amountUsd: 50220.00,
    fromAddress: '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
    toAddress: '0xTetrahedronBridge_Gate_EVM_0000000000000',
    chainName: 'Ethereum Mainnet',
    blockNumber: 20894100,
    timestamp: 'Oct 04, 2026, 01:05:18',
    gasFee: '0.001420 ETH ($4.60)',
    nonce: 6,
    note: 'Cross-Chain Bridge via Tetrahedron Gate ($TGA) to 1stEvolved Lightning'
  },
  {
    id: 'tx-008',
    txHash: '0x1102938a19280dcb881726a798a72938f8f8b89c72e272a819b78e87d00f789a',
    type: 'OUTGOING',
    status: 'PENDING',
    tokenSymbol: 'TGA',
    tokenName: 'Tetrahedron Gate Asset ($TGA)',
    amount: 5000.00,
    amountUsd: 17100.00,
    fromAddress: '0x1stEvolved7aB89c09930f1d3e8B82B558C96C7A28',
    toAddress: '0x8824Fa932cDFe3784b8A172810a01B057b29A991',
    chainName: '1stEvolved Lightning Sub-second Layer',
    blockNumber: 38920,
    timestamp: 'Just now (Pending)',
    gasFee: '0.000012 GEO ($0.00018)',
    nonce: 7,
    note: 'Sub-second Lightning Gate Liquidity Route Verification'
  }
];

