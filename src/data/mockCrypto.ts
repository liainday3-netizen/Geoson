import { TokenAsset, ChainConfig, DeployedContract, MiningStats, TradeOrder, BrokerVault } from '../types/crypto';

// The Genesis Parent Token $GEO and its child ecosystem tokens ($TGA, $POOL, plus companion EVOLVE)
export const INITIAL_TOKENS: TokenAsset[] = [
  {
    symbol: 'GEO',
    name: '1stEvolved GEO Genesis Parent',
    isParentToken: true,
    balance: 5000000.00,
    priceUsd: 14.85,
    change24h: 12.65,
    decimals: 18,
    contractAddress: '0xGEO0000000000000000000000000000000000001',
    chain: '1stEvolved L1 Genesis',
    totalSupply: '100,000,000 GEO',
    description: 'The supreme Parent of all ecosystem tokens. All tokens originate from and derive cryptographic parent authority and liquidity roots from $GEO.',
    iconBg: 'from-emerald-500 to-teal-700'
  },
  {
    symbol: 'TGA',
    name: 'The Genesis Asset ($TGA)',
    isParentToken: false,
    parentSymbol: 'GEO',
    balance: 1250000.00,
    priceUsd: 3.42,
    change24h: 8.40,
    decimals: 18,
    contractAddress: '0xTGA0000000000000000000000000000000000002',
    chain: '1stEvolved L1 Genesis',
    totalSupply: '500,000,000 TGA',
    description: 'First generation descendant child token rooted directly to parent $GEO. Powers high-velocity institutional asset transfers.',
    iconBg: 'from-cyan-500 to-blue-700'
  },
  {
    symbol: 'POOL',
    name: '1stEvolved Deep Liquidity Pool Token ($POOL)',
    isParentToken: false,
    parentSymbol: 'GEO',
    balance: 850000.00,
    priceUsd: 1.95,
    change24h: 5.12,
    decimals: 18,
    contractAddress: '0xPOOL000000000000000000000000000000000003',
    chain: '1stEvolved L1 Genesis',
    totalSupply: '250,000,000 POOL',
    description: 'Yield bearing DEX liquidity backbone descendant of parent $GEO. Yields automated protocol revenue from billions in daily volume.',
    iconBg: 'from-amber-500 to-orange-700'
  },
  {
    symbol: 'EVOLVE',
    name: '1stEvolved Gas & Mining Fuel',
    isParentToken: false,
    parentSymbol: 'GEO',
    balance: 75000.00,
    priceUsd: 28.50,
    change24h: 4.80,
    decimals: 18,
    contractAddress: '0xEVOLVE0000000000000000000000000000000004',
    chain: '1stEvolved L1 Genesis',
    totalSupply: '21,000,000 EVOLVE',
    description: 'High-speed gas fuel and primary mining incentive token minted by on-chain miner nodes and validator clusters.',
    iconBg: 'from-violet-500 to-indigo-700'
  },
  {
    symbol: 'USDT',
    name: 'Tether USD (Institutional Bridge)',
    isParentToken: false,
    balance: 250000.00,
    priceUsd: 1.00,
    change24h: 0.01,
    decimals: 6,
    contractAddress: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    chain: '1stEvolved L1 Genesis',
    totalSupply: '120,000,000,000 USDT',
    description: 'Standard institutional settlement stable asset bridged into 1stEvolved lightning layer.',
    iconBg: 'from-emerald-600 to-green-800'
  }
];

export const INITIAL_CHAINS: ChainConfig[] = [
  {
    id: '1stevolved-mainnet',
    name: '1stEvolved L1 Quantum Mainnet',
    ticker: 'GEO',
    rpcUrl: 'https://rpc.1stevolved.network/v1',
    chainId: 7771,
    blockTimeSec: 0.35,
    tps: '185,000+ TPS',
    consensus: 'Proof of Evolution (PoE + Zero-Knowledge Proofs)',
    status: 'active'
  },
  {
    id: '1stevolved-lightning',
    name: '1stEvolved Lightning Sub-second Layer',
    ticker: 'GEO',
    rpcUrl: 'https://lightning.1stevolved.network',
    chainId: 7772,
    blockTimeSec: 0.05,
    tps: '650,000+ TPS',
    consensus: 'Direct Acyclic State Mesh',
    status: 'active'
  },
  {
    id: 'ethereum-mainnet',
    name: 'Ethereum L1 Bridge',
    ticker: 'ETH',
    rpcUrl: 'https://eth-mainnet.alchemyapi.io/v2',
    chainId: 1,
    blockTimeSec: 12.0,
    tps: '25 TPS',
    consensus: 'Proof of Stake',
    status: 'synced'
  },
  {
    id: 'arbitrum-one',
    name: 'Arbitrum Nitro',
    ticker: 'ETH',
    rpcUrl: 'https://arb1.arbitrum.io/rpc',
    chainId: 42161,
    blockTimeSec: 0.25,
    tps: '4,000 TPS',
    consensus: 'Optimistic Rollup',
    status: 'synced'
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
 * Descendants: $TGA, $POOL, and custom sub-tokens.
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
    event Approval(address indexed owner, address indexed spender, uint256 value);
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
    name: 'TheGenesisAssetChild',
    symbol: 'TGA',
    standard: 'ERC-20',
    address: '0xTGA0000000000000000000000000000000000002',
    parentToken: 'GEO',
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

contract TheGenesisAssetChild {
    string public constant name = "The Genesis Asset";
    string public constant symbol = "TGA";
    uint8 public constant decimals = 18;
    uint256 public totalSupply = 500_000_000 * 10**18;
    address public immutable parentContract;

    mapping(address => uint256) public balanceOf;
    event Transfer(address indexed from, address indexed to, uint256 value);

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
