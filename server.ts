import express from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import net from 'net';
import zlib from 'zlib';
import {
  createPublicClient,
  http,
  encodeFunctionData,
  formatEther,
  formatUnits,
  getAddress,
  isAddress,
  parseAbi,
  type Chain,
  type PublicClient,
} from 'viem';
import { base, baseSepolia } from 'viem/chains';


dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Cloud Run / reverse proxy sits in front of Express (1 trusted hop)
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// -----------------------------------------------------------------------------
// Server-Side Configuration (Keys NEVER exposed to client bundle)
// -----------------------------------------------------------------------------
const NATIVE_ETH = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'.toLowerCase();

function getValidEnvSecret(name: string): string {
  const raw = process.env[name]?.trim() || '';
  if (!raw || /^\[PASTE\b/i.test(raw)) return '';
  return raw;
}

function getConfiguredPrimaryTokenAddress(): `0x${string}` | null {
  const raw = process.env.I_TOKEN_ADDRESS?.trim() || '';
  if (!raw || !isAddress(raw)) return null;
  return getAddress(raw);
}

const BASE_SEPOLIA_RPC_ENV =
  process.env.BASE_SEPOLIA_RPC?.trim() || process.env.BASE_SEPOLIA_RPC_URL?.trim() || '';

const CHAIN_CONFIG = {
  8453: {
    chain: base,
    name: 'Base Mainnet',
    rpcUrl: process.env.BASE_RPC_URL?.trim() || 'https://mainnet.base.org',
    hasCustomRpc: Boolean(process.env.BASE_RPC_URL?.trim()),
    explorerBaseUrl: 'https://basescan.org',
    blockscoutApiBase: 'https://base.blockscout.com/api',
    weth: '0x4200000000000000000000000000000000000006' as `0x${string}`,
    quoterV2: '0x3d4e44Eb1374240CE5F1B871ab261CD16335B76a' as `0x${string}`,
    swapRouter02: '0x2626664c2603336E57B271c5C0b26F421741e481' as `0x${string}`,
  },
  84532: {
    chain: baseSepolia,
    name: 'Base Sepolia',
    rpcUrl: BASE_SEPOLIA_RPC_ENV || 'https://sepolia.base.org',
    hasCustomRpc: Boolean(BASE_SEPOLIA_RPC_ENV),
    explorerBaseUrl: 'https://sepolia.basescan.org',
    blockscoutApiBase: 'https://base-sepolia.blockscout.com/api',
    weth: '0x4200000000000000000000000000000000000006' as `0x${string}`,
    quoterV2: '0xC5290058841028F1614F3A6F0F5816cAd0df5E27' as `0x${string}`,
    swapRouter02: '0x94cC0AaC535CCDB3C01d6787D6413C739ae12bc4' as `0x${string}`,
  },
} as const;

type ValidChainId = 8453 | 84532;

function parseChainId(raw: unknown): ValidChainId | null {
  const num = Number(raw);
  if (num === 8453 || num === 84532) return num;
  return null;
}

const publicClients: Record<ValidChainId, PublicClient> = {
  8453: createPublicClient({
    chain: base as Chain,
    transport: http(CHAIN_CONFIG[8453].rpcUrl, { timeout: 8000 }),
  }),
  84532: createPublicClient({
    chain: baseSepolia as Chain,
    transport: http(CHAIN_CONFIG[84532].rpcUrl, { timeout: 8000 }),
  }),
};

// -----------------------------------------------------------------------------
// Sliding-Window Rate Limiters
// -----------------------------------------------------------------------------
function extractClientIp(req: express.Request): string {
  const forwarded = req.headers.forwarded;
  const rawForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (typeof rawForwarded === 'string') {
    const match = rawForwarded.match(/(?:^|[;,]\s*)for=("[^"]+"|[^;,\s]+)/i);
    if (match && match[1]) {
      let candidate = match[1].replace(/^"|"$/g, '').trim();
      if (candidate.startsWith('[')) {
        const bracketEnd = candidate.indexOf(']');
        if (bracketEnd !== -1) {
          candidate = candidate.slice(1, bracketEnd);
        }
      } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
        candidate = candidate.split(':')[0];
      }
      if (net.isIP(candidate) !== 0) {
        return ipKeyGenerator(candidate);
      }
    }
  }

  const fallbackIp = req.ip || req.socket?.remoteAddress || '127.0.0.1';
  return net.isIP(fallbackIp) !== 0 ? ipKeyGenerator(fallbackIp) : fallbackIp;
}

const rpcLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 240,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: extractClientIp,
  message: { error: 'RPC proxy rate limit exceeded. Please wait before retrying.' },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: extractClientIp,
  message: { error: 'API rate limit exceeded. Please wait before retrying.' },
});

// -----------------------------------------------------------------------------
// 1. Server-Side JSON-RPC Proxy (keeps RPC provider keys out of client JS)
// -----------------------------------------------------------------------------
const ALLOWED_RPC_METHODS = new Set([
  'eth_blockNumber',
  'eth_call',
  'eth_chainId',
  'eth_estimateGas',
  'eth_feeHistory',
  'eth_gasPrice',
  'eth_getBalance',
  'eth_getBlockByNumber',
  'eth_getCode',
  'eth_getLogs',
  'eth_getStorageAt',
  'eth_getTransactionByHash',
  'eth_getTransactionCount',
  'eth_getTransactionReceipt',
  'eth_maxPriorityFeePerGas',
  'eth_sendRawTransaction',
  'net_version',
]);

app.post('/api/rpc/:chainId', rpcLimiter, async (req, res) => {
  const chainId = parseChainId(req.params.chainId);
  if (!chainId) {
    return res.status(400).json({ error: 'Unsupported chainId. Expected 8453 (Base) or 84532 (Base Sepolia).' });
  }

  const payload = req.body;
  const items = Array.isArray(payload) ? payload : [payload];
  if (items.length === 0 || items.length > 25) {
    return res.status(400).json({ error: 'Invalid JSON-RPC batch size (1-25 allowed).' });
  }

  for (const item of items) {
    if (!item || typeof item.method !== 'string' || !ALLOWED_RPC_METHODS.has(item.method)) {
      return res.status(403).json({
        jsonrpc: '2.0',
        id: item?.id ?? null,
        error: { code: -32601, message: `Method not allowed through RPC proxy: ${String(item?.method)}` },
      });
    }
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const upstream = await fetch(CHAIN_CONFIG[chainId].rpcUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);

    const text = await upstream.text();
    res.status(upstream.status).type('application/json').send(text);
  } catch (err: any) {
    return res.status(502).json({
      jsonrpc: '2.0',
      id: Array.isArray(payload) ? null : payload?.id ?? null,
      error: { code: -32000, message: `Upstream Base RPC unavailable: ${err.message}` },
    });
  }
});

// -----------------------------------------------------------------------------
// 2. RPC Health & Block Probe
// -----------------------------------------------------------------------------
app.get('/api/rpc/health', apiLimiter, async (req, res) => {
  const chainId = parseChainId(req.query.chainId) ?? 8453;
  const cfg = CHAIN_CONFIG[chainId];
  const started = Date.now();

  try {
    const blockNum = await publicClients[chainId].getBlockNumber();
    const latencyMs = Date.now() - started;
    return res.json({
      chainId,
      chainName: cfg.name,
      ok: true,
      blockNumber: Number(blockNum),
      latencyMs,
      providerLabel: cfg.hasCustomRpc ? 'Configured Private RPC (Proxied)' : 'Base Public RPC (Proxied)',
      checkedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return res.status(503).json({
      chainId,
      chainName: cfg.name,
      ok: false,
      blockNumber: null,
      latencyMs: Date.now() - started,
      providerLabel: cfg.hasCustomRpc ? 'Configured Private RPC (Proxied)' : 'Base Public RPC (Proxied)',
      checkedAt: new Date().toISOString(),
      error: err?.shortMessage || err?.message || 'RPC node unreachable',
    });
  }
});

// -----------------------------------------------------------------------------
// 2b. Public Non-Secret Config & I_TOKEN_ADDRESS Metadata Resolution
// -----------------------------------------------------------------------------
const ERC20_META_ABI = parseAbi([
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
]);

let cachedPrimaryToken: {
  address: `0x${string}`;
  symbol: string;
  name: string;
  decimals: number;
  chainId: 8453;
  fetchedAtMs: number;
} | null = null;

async function resolvePrimaryTokenMetadata() {
  const tokenAddr = getConfiguredPrimaryTokenAddress();
  if (!tokenAddr) return null;

  const now = Date.now();
  if (
    cachedPrimaryToken &&
    cachedPrimaryToken.address === tokenAddr &&
    now - cachedPrimaryToken.fetchedAtMs < 300_000
  ) {
    return cachedPrimaryToken;
  }

  let symbol = 'ERC20';
  let name = 'Base Mainnet Token';
  let decimals = 18;

  try {
    const [symRes, nameRes, decRes] = await Promise.allSettled([
      publicClients[8453].readContract({ address: tokenAddr, abi: ERC20_META_ABI, functionName: 'symbol' }),
      publicClients[8453].readContract({ address: tokenAddr, abi: ERC20_META_ABI, functionName: 'name' }),
      publicClients[8453].readContract({ address: tokenAddr, abi: ERC20_META_ABI, functionName: 'decimals' }),
    ]);

    if (symRes.status === 'fulfilled' && symRes.value) symbol = String(symRes.value);
    if (nameRes.status === 'fulfilled' && nameRes.value) name = String(nameRes.value);
    if (decRes.status === 'fulfilled' && typeof decRes.value === 'number') decimals = decRes.value;
    else if (decRes.status === 'fulfilled' && decRes.value !== undefined) decimals = Number(decRes.value);
  } catch {
    // Keep 18-decimal ERC-20 default if RPC read fails transiently
  }

  cachedPrimaryToken = {
    address: tokenAddr,
    symbol,
    name,
    decimals: Number.isFinite(decimals) ? decimals : 18,
    chainId: 8453,
    fetchedAtMs: now,
  };

  return cachedPrimaryToken;
}

app.get('/api/config/public', apiLimiter, async (_req, res) => {
  const iTokenMeta = await resolvePrimaryTokenMetadata();
  return res.json({
    defaultChainId: 8453,
    iToken: iTokenMeta
      ? {
          symbol: iTokenMeta.symbol,
          name: iTokenMeta.name,
          address: iTokenMeta.address,
          decimals: iTokenMeta.decimals,
          chainId: 8453,
        }
      : null,
    keysConfigured: {
      baseRpc: Boolean(process.env.BASE_RPC_URL?.trim()),
      zeroEx: Boolean(getValidEnvSecret('ZEROX_API_KEY')),
      coingecko: Boolean(getValidEnvSecret('COINGECKO_API_KEY')),
      basescan: Boolean(getValidEnvSecret('BASESCAN_API_KEY')),
    },
  });
});

// -----------------------------------------------------------------------------
// 3. Live Token Price Feed (CoinGecko + DexScreener with >=60s Cache)
// -----------------------------------------------------------------------------
const BASE_PRICE_TARGETS = [
  { symbol: 'ETH', coingeckoId: 'ethereum', address: '0x4200000000000000000000000000000000000006' },
  { symbol: 'WETH', coingeckoId: 'weth', address: '0x4200000000000000000000000000000000000006' },
  { symbol: 'USDC', coingeckoId: 'usd-coin', address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913' },
  { symbol: 'cbBTC', coingeckoId: 'coinbase-wrapped-btc', address: '0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf' },
  { symbol: 'DAI', coingeckoId: 'dai', address: '0x50c5725949A6F0c72E6C4a641F24049A917DB0Cb' },
];

interface CachedPriceState {
  prices: Record<
    string,
    {
      priceUsd: number;
      change24h: number | null;
      volume24h: number | null;
      source: 'coingecko' | 'dexscreener';
      updatedAt: string;
    }
  >;
  fetchedAtMs: number;
  sourcesUsed: string[];
}

let cachedPrices: CachedPriceState | null = null;
const PRICE_CACHE_TTL_MS = 60_000;
const PRICE_STALE_THRESHOLD_MS = 180_000;

async function fetchJsonWithTimeout(url: string, headers: Record<string, string> = {}, timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

app.get('/api/prices', apiLimiter, async (req, res) => {
  const chainId = parseChainId(req.query.chainId) ?? 8453;
  const extraAddressesRaw = typeof req.query.addresses === 'string' ? req.query.addresses : '';
  const extraAddresses = extraAddressesRaw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => isAddress(s))
    .map((s) => getAddress(s));

  const primaryTokenMeta = await resolvePrimaryTokenMetadata();
  if (primaryTokenMeta && !extraAddresses.some((a) => a.toLowerCase() === primaryTokenMeta.address.toLowerCase())) {
    extraAddresses.push(primaryTokenMeta.address);
  }

  const now = Date.now();
  const warnings: string[] = [];

  if (chainId === 84532) {
    warnings.push('Base Sepolia is a testnet; testnet token balances carry $0 real value. Reference USD quotes come from Base Mainnet feeds.');
  }

  const missingExtra = cachedPrices
    ? extraAddresses.filter((addr) => !cachedPrices?.prices[addr.toLowerCase()])
    : extraAddresses;

  const shouldRefresh =
    !cachedPrices ||
    now - cachedPrices.fetchedAtMs >= PRICE_CACHE_TTL_MS ||
    missingExtra.length > 0;

  if (shouldRefresh) {
    const nextPrices: CachedPriceState['prices'] = cachedPrices ? { ...cachedPrices.prices } : {};
    const sourcesUsed: string[] = [];
    const cgIds = BASE_PRICE_TARGETS.map((t) => t.coingeckoId).join(',');
    const cgKey = getValidEnvSecret('COINGECKO_API_KEY');
    const cgHeaders: Record<string, string> = { Accept: 'application/json' };
    if (cgKey) {
      cgHeaders['x-cg-demo-api-key'] = cgKey;
    }

    // Try CoinGecko simple/price for canonical targets + token_price/base for I_TOKEN_ADDRESS / extra tokens
    try {
      const cgUrl = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(
        cgIds
      )}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`;
      const cgData = await fetchJsonWithTimeout(cgUrl, cgHeaders, 5000);

      for (const target of BASE_PRICE_TARGETS) {
        const row = cgData?.[target.coingeckoId];
        if (row && typeof row.usd === 'number') {
          nextPrices[target.symbol] = {
            priceUsd: row.usd,
            change24h: typeof row.usd_24h_change === 'number' ? Number(row.usd_24h_change.toFixed(2)) : null,
            volume24h: typeof row.usd_24h_vol === 'number' ? row.usd_24h_vol : null,
            source: 'coingecko',
            updatedAt: new Date(now).toISOString(),
          };
          nextPrices[target.address.toLowerCase()] = nextPrices[target.symbol];
        }
      }

      if (extraAddresses.length > 0) {
        const contractList = extraAddresses.slice(0, 20).join(',');
        const cgTokenUrl = `https://api.coingecko.com/api/v3/simple/token_price/base?contract_addresses=${encodeURIComponent(
          contractList
        )}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`;
        try {
          const cgTokenData = await fetchJsonWithTimeout(cgTokenUrl, cgHeaders, 5000);
          for (const addr of extraAddresses) {
            const lower = addr.toLowerCase();
            const row = cgTokenData?.[lower];
            if (row && typeof row.usd === 'number') {
              const entry = {
                priceUsd: row.usd,
                change24h: typeof row.usd_24h_change === 'number' ? Number(row.usd_24h_change.toFixed(2)) : null,
                volume24h: typeof row.usd_24h_vol === 'number' ? row.usd_24h_vol : null,
                source: 'coingecko' as const,
                updatedAt: new Date(now).toISOString(),
              };
              nextPrices[lower] = entry;
              if (primaryTokenMeta && primaryTokenMeta.address.toLowerCase() === lower) {
                nextPrices[primaryTokenMeta.symbol] = entry;
              }
            }
          }
        } catch {
          // Non-fatal: fall through to DexScreener for unpriced Base contract addresses
        }
      }

      if (Object.keys(nextPrices).length > 0) {
        sourcesUsed.push('coingecko');
      }
    } catch (err: any) {
      warnings.push(`CoinGecko API unreachable or rate-limited (${err.message}); falling back to DexScreener.`);
    }

    // Try DexScreener Base Pairs for missing Base tokens, I_TOKEN_ADDRESS, or extra custom ERC-20 addresses
    try {
      const addressSet = new Set([
        ...BASE_PRICE_TARGETS.filter((t) => !nextPrices[t.symbol]).map((t) => t.address),
        ...extraAddresses.filter((addr) => !nextPrices[addr.toLowerCase()]),
      ]);

      if (addressSet.size > 0) {
        const joined = Array.from(addressSet).slice(0, 25).join(',');
        const dsUrl = `https://api.dexscreener.com/tokens/v1/base/${joined}`;
        const dsData = await fetchJsonWithTimeout(dsUrl, { Accept: 'application/json' }, 5000);

        if (Array.isArray(dsData)) {
          const bestByAddr = new Map<string, any>();
          for (const pair of dsData) {
            const addr = pair?.baseToken?.address?.toLowerCase();
            if (!addr || !pair?.priceUsd) continue;
            const liq = Number(pair?.liquidity?.usd || 0);
            const prev = bestByAddr.get(addr);
            if (!prev || liq > Number(prev?.liquidity?.usd || 0)) {
              bestByAddr.set(addr, pair);
            }
          }

          for (const [addr, pair] of bestByAddr.entries()) {
            const priceUsd = Number(pair.priceUsd);
            if (!Number.isFinite(priceUsd) || priceUsd <= 0) continue;
            const entry = {
              priceUsd,
              change24h: typeof pair?.priceChange?.h24 === 'number' ? pair.priceChange.h24 : null,
              volume24h: typeof pair?.volume?.h24 === 'number' ? pair.volume.h24 : null,
              source: 'dexscreener' as const,
              updatedAt: new Date(now).toISOString(),
            };
            nextPrices[addr] = entry;
            const matchedTarget = BASE_PRICE_TARGETS.find((t) => t.address.toLowerCase() === addr);
            if (matchedTarget && !nextPrices[matchedTarget.symbol]) {
              nextPrices[matchedTarget.symbol] = entry;
            }
            if (primaryTokenMeta && primaryTokenMeta.address.toLowerCase() === addr && !nextPrices[primaryTokenMeta.symbol]) {
              nextPrices[primaryTokenMeta.symbol] = entry;
            }
            if (addr === '0x4200000000000000000000000000000000000006' && !nextPrices['ETH']) {
              nextPrices['ETH'] = entry;
            }
          }
          if (bestByAddr.size > 0) {
            sourcesUsed.push('dexscreener');
          }
        }
      }
    } catch (err: any) {
      warnings.push(`DexScreener Base API unreachable (${err.message}).`);
    }

    if (Object.keys(nextPrices).length > 0) {
      cachedPrices = {
        prices: nextPrices,
        fetchedAtMs: now,
        sourcesUsed: sourcesUsed.length > 0 ? sourcesUsed : cachedPrices?.sourcesUsed || [],
      };
    }
  }

  if (!cachedPrices) {
    return res.json({
      chainId,
      prices: {},
      fetchedAt: new Date(now).toISOString(),
      ageMs: 0,
      isStale: true,
      staleReason: 'Unable to reach CoinGecko or DexScreener price APIs. Live USD prices are currently unavailable.',
      sourcesUsed: [],
      warnings,
    });
  }

  const ageMs = now - cachedPrices.fetchedAtMs;
  const isStale = ageMs > PRICE_STALE_THRESHOLD_MS;

  return res.json({
    chainId,
    prices: cachedPrices.prices,
    fetchedAt: new Date(cachedPrices.fetchedAtMs).toISOString(),
    ageMs,
    isStale,
    staleReason: isStale
      ? `Cached price snapshot is ${Math.round(ageMs / 1000)}s old because live CoinGecko/DexScreener refresh failed.`
      : null,
    sourcesUsed: cachedPrices.sourcesUsed,
    warnings,
  });
});

// -----------------------------------------------------------------------------
// 4. Swap Quote & Calldata Builder (0x Swap API v2 + Uniswap V3 On-Chain QuoterV2)
// -----------------------------------------------------------------------------
const QUOTER_V2_ABI = [
  {
    type: 'function',
    name: 'quoteExactInputSingle',
    stateMutability: 'nonpayable',
    inputs: [
      {
        name: 'params',
        type: 'tuple',
        components: [
          { name: 'tokenIn', type: 'address' },
          { name: 'tokenOut', type: 'address' },
          { name: 'amountIn', type: 'uint256' },
          { name: 'fee', type: 'uint24' },
          { name: 'sqrtPriceLimitX96', type: 'uint160' },
        ],
      },
    ],
    outputs: [
      { name: 'amountOut', type: 'uint256' },
      { name: 'sqrtPriceX96After', type: 'uint160' },
      { name: 'initializedTicksCrossed', type: 'uint32' },
      { name: 'gasEstimate', type: 'uint256' },
    ],
  },
] as const;

const SWAP_ROUTER_02_ABI = [
  {
    type: 'function',
    name: 'exactInputSingle',
    stateMutability: 'payable',
    inputs: [
      {
        name: 'params',
        type: 'tuple',
        components: [
          { name: 'tokenIn', type: 'address' },
          { name: 'tokenOut', type: 'address' },
          { name: 'fee', type: 'uint24' },
          { name: 'recipient', type: 'address' },
          { name: 'amountIn', type: 'uint256' },
          { name: 'amountOutMinimum', type: 'uint256' },
          { name: 'sqrtPriceLimitX96', type: 'uint160' },
        ],
      },
    ],
    outputs: [{ name: 'amountOut', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'unwrapWETH9',
    stateMutability: 'payable',
    inputs: [
      { name: 'amountMinimum', type: 'uint256' },
      { name: 'recipient', type: 'address' },
    ],
    outputs: [],
  },
  {
    type: 'function',
    name: 'multicall',
    stateMutability: 'payable',
    inputs: [{ name: 'data', type: 'bytes[]' }],
    outputs: [{ name: 'results', type: 'bytes[]' }],
  },
] as const;

const WETH9_ABI = [
  { type: 'function', name: 'deposit', stateMutability: 'payable', inputs: [], outputs: [] },
  {
    type: 'function',
    name: 'withdraw',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'wad', type: 'uint256' }],
    outputs: [],
  },
] as const;

app.get('/api/swap/quote', apiLimiter, async (req, res) => {
  const chainId = parseChainId(req.query.chainId) ?? 8453;
  const sellToken = String(req.query.sellToken || '');
  const buyToken = String(req.query.buyToken || '');
  const sellAmount = String(req.query.sellAmount || '');
  const taker = String(req.query.taker || '');
  const slippageBps = Math.min(5000, Math.max(1, Number(req.query.slippageBps || 50)));
  const allowSimulation = req.query.allowSimulation === 'true';

  if (!isAddress(sellToken) || !isAddress(buyToken)) {
    return res.status(400).json({ ok: false, error: 'Invalid sellToken or buyToken address.' });
  }
  if (!/^\d+$/.test(sellAmount) || BigInt(sellAmount) <= 0n) {
    return res.status(400).json({ ok: false, error: 'sellAmount must be a positive integer string in token base units.' });
  }
  if (sellToken.toLowerCase() === buyToken.toLowerCase()) {
    return res.status(400).json({ ok: false, error: 'Sell and buy tokens must be different.' });
  }

  const cfg = CHAIN_CONFIG[chainId];
  const sellLower = sellToken.toLowerCase();
  const buyLower = buyToken.toLowerCase();
  const wethLower = cfg.weth.toLowerCase();

  // Handle native ETH <-> WETH 1:1 wrap/unwrap natively
  if ((sellLower === NATIVE_ETH && buyLower === wethLower) || (sellLower === wethLower && buyLower === NATIVE_ETH)) {
    const isWrap = sellLower === NATIVE_ETH;
    const data = isWrap
      ? encodeFunctionData({ abi: WETH9_ABI, functionName: 'deposit' })
      : encodeFunctionData({ abi: WETH9_ABI, functionName: 'withdraw', args: [BigInt(sellAmount)] });

    return res.json({
      ok: true,
      chainId,
      sellToken,
      buyToken,
      sellAmount,
      buyAmount: sellAmount,
      minBuyAmount: sellAmount,
      slippageBps: 0,
      source: 'uniswap_v3_quoter',
      sourceLabel: isWrap ? 'Canonical Base WETH9 Deposit (1:1 Wrap)' : 'Canonical Base WETH9 Withdraw (1:1 Unwrap)',
      isSimulated: false,
      estimatedGas: '48000',
      allowanceTarget: null,
      transaction: {
        to: cfg.weth,
        data,
        value: isWrap ? sellAmount : '0',
      },
      warning: null,
      fetchedAt: new Date().toISOString(),
    });
  }

  // Path A: 0x Swap API v2 (Base Mainnet when ZEROX_API_KEY is configured)
  const zeroExKey = getValidEnvSecret('ZEROX_API_KEY');
  if (chainId === 8453 && zeroExKey) {
    try {
      const hasTaker = isAddress(taker);
      const qs = new URLSearchParams({
        chainId: '8453',
        sellToken,
        buyToken,
        sellAmount,
        slippageBps: String(slippageBps),
        ...(hasTaker ? { taker } : {}),
      });
      const endpoint = hasTaker
        ? 'https://api.0x.org/swap/allowance-holder/quote'
        : 'https://api.0x.org/swap/allowance-holder/price';
      const zxRes = await fetchJsonWithTimeout(
        `${endpoint}?${qs.toString()}`,
        {
          '0x-api-key': zeroExKey,
          '0x-version': 'v2',
          Accept: 'application/json',
        },
        6000
      );

      if (zxRes?.buyAmount && (zxRes?.transaction || !hasTaker)) {
        return res.json({
          ok: true,
          chainId,
          sellToken,
          buyToken,
          sellAmount,
          buyAmount: String(zxRes.buyAmount),
          minBuyAmount: String(zxRes.minBuyAmount || zxRes.buyAmount),
          slippageBps,
          source: '0x_api',
          sourceLabel: '0x Aggregator v2 (Base Liquidity Routing)',
          isSimulated: false,
          estimatedGas: zxRes.transaction?.gas
            ? String(zxRes.transaction.gas)
            : zxRes.gas
              ? String(zxRes.gas)
              : undefined,
          allowanceTarget: zxRes.issues?.allowance?.spender || zxRes.allowanceTarget || null,
          transaction: zxRes.transaction
            ? {
                to: zxRes.transaction.to,
                data: zxRes.transaction.data,
                value: String(zxRes.transaction.value || '0'),
              }
            : null,
          warning: hasTaker ? null : 'Connect a signer wallet to lock executable 0x swap calldata.',
          fetchedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      // Fall through cleanly to on-chain Uniswap V3 QuoterV2
      console.warn('0x API fallback to Uniswap V3 QuoterV2:', (err as Error).message);
    }
  }

  // Path B: Direct On-Chain Uniswap V3 QuoterV2 + SwapRouter02
  const tokenIn = (sellLower === NATIVE_ETH ? cfg.weth : sellToken) as `0x${string}`;
  const tokenOut = (buyLower === NATIVE_ETH ? cfg.weth : buyToken) as `0x${string}`;
  const amountInBig = BigInt(sellAmount);
  const feeTiers = [500, 3000, 100, 10000];

  let bestQuote: { amountOut: bigint; fee: number; gasEstimate: bigint } | null = null;

  for (const fee of feeTiers) {
    try {
      const sim = await publicClients[chainId].simulateContract({
        address: cfg.quoterV2,
        abi: QUOTER_V2_ABI,
        functionName: 'quoteExactInputSingle',
        args: [
          {
            tokenIn,
            tokenOut,
            amountIn: amountInBig,
            fee,
            sqrtPriceLimitX96: 0n,
          },
        ],
      });
      const [amountOut, , , gasEstimate] = sim.result;
      if (amountOut > 0n && (!bestQuote || amountOut > bestQuote.amountOut)) {
        bestQuote = { amountOut, fee, gasEstimate };
      }
    } catch {
      // Pool for this fee tier may not exist; continue checking others
    }
  }

  if (bestQuote) {
    const minBuyAmount = (bestQuote.amountOut * BigInt(10_000 - slippageBps)) / 10_000n;
    const isNativeSell = sellLower === NATIVE_ETH;
    const isNativeBuy = buyLower === NATIVE_ETH;
    const userRecipient = isAddress(taker) ? (taker as `0x${string}`) : cfg.swapRouter02;
    const routerRecipient = isNativeBuy
      ? ('0x0000000000000000000000000000000000000002' as `0x${string}`) // SwapRouter02 ADDRESS_THIS
      : userRecipient;

    const exactInputData = encodeFunctionData({
      abi: SWAP_ROUTER_02_ABI,
      functionName: 'exactInputSingle',
      args: [
        {
          tokenIn,
          tokenOut,
          fee: bestQuote.fee,
          recipient: routerRecipient,
          amountIn: amountInBig,
          amountOutMinimum: minBuyAmount,
          sqrtPriceLimitX96: 0n,
        },
      ],
    });

    const calldata = isNativeBuy
      ? encodeFunctionData({
          abi: SWAP_ROUTER_02_ABI,
          functionName: 'multicall',
          args: [
            [
              exactInputData,
              encodeFunctionData({
                abi: SWAP_ROUTER_02_ABI,
                functionName: 'unwrapWETH9',
                args: [minBuyAmount, userRecipient],
              }),
            ],
          ],
        })
      : exactInputData;

    return res.json({
      ok: true,
      chainId,
      sellToken,
      buyToken,
      sellAmount,
      buyAmount: bestQuote.amountOut.toString(),
      minBuyAmount: minBuyAmount.toString(),
      slippageBps,
      source: 'uniswap_v3_quoter',
      sourceLabel: `Uniswap V3 On-Chain QuoterV2 (${(bestQuote.fee / 10_000).toFixed(2)}% pool)`,
      isSimulated: false,
      feeTier: bestQuote.fee,
      estimatedGas: bestQuote.gasEstimate.toString(),
      allowanceTarget: isNativeSell ? null : cfg.swapRouter02,
      transaction: {
        to: cfg.swapRouter02,
        data: calldata,
        value: isNativeSell ? sellAmount : '0',
      },
      warning: null,
      fetchedAt: new Date().toISOString(),
    });
  }

  // Testnet Simulation disclosure if Base Sepolia has no deployed pool for that pair
  if (chainId === 84532 && allowSimulation) {
    return res.json({
      ok: true,
      chainId,
      sellToken,
      buyToken,
      sellAmount,
      buyAmount: '0',
      minBuyAmount: '0',
      slippageBps,
      source: 'testnet_simulation',
      sourceLabel: 'Base Sepolia Testnet — No Active On-Chain Pool',
      isSimulated: true,
      allowanceTarget: null,
      transaction: null,
      warning: 'No Uniswap V3 pool exists for this pair on Base Sepolia. Switch to Base Mainnet or choose WETH wrap/unwrap to execute real on-chain swaps.',
      fetchedAt: new Date().toISOString(),
    });
  }

  return res.status(404).json({
    ok: false,
    chainId,
    error: `No active DEX liquidity pool found on ${cfg.name} for this token pair.`,
  });
});

// -----------------------------------------------------------------------------
// 5. On-Chain Transaction History Proxy (Etherscan V2 w/ key + Blockscout)
// -----------------------------------------------------------------------------
app.get('/api/tx/history', apiLimiter, async (req, res) => {
  const chainId = parseChainId(req.query.chainId) ?? 8453;
  const address = String(req.query.address || '').trim();

  if (!isAddress(address)) {
    return res.status(400).json({ ok: false, error: 'Valid 0x wallet address is required.' });
  }

  const cfg = CHAIN_CONFIG[chainId];
  const lowerAddr = address.toLowerCase();
  const basescanKey = getValidEnvSecret('BASESCAN_API_KEY');

  async function fetchExplorerPair(baseUrl: string, extraParams = ''): Promise<{ normal: any[]; token: any[]; source: string }> {
    const [normalData, tokenData] = await Promise.all([
      fetchJsonWithTimeout(
        `${baseUrl}?module=account&action=txlist&address=${address}&page=1&offset=50&sort=desc${extraParams}`,
        { Accept: 'application/json', 'User-Agent': 'Quantifesta/1.0' },
        7500
      ),
      fetchJsonWithTimeout(
        `${baseUrl}?module=account&action=tokentx&address=${address}&page=1&offset=50&sort=desc${extraParams}`,
        { Accept: 'application/json', 'User-Agent': 'Quantifesta/1.0' },
        7500
      ),
    ]);

    const validateResult = (payload: any) => {
      if (Array.isArray(payload?.result)) return payload.result;
      if (payload?.message === 'No transactions found' && Array.isArray(payload?.result)) return [];
      throw new Error(
        typeof payload?.result === 'string'
          ? payload.result
          : payload?.message || 'Unexpected explorer API response'
      );
    };

    return {
      normal: validateResult(normalData),
      token: validateResult(tokenData),
      source: baseUrl.includes('etherscan.io')
        ? `Etherscan API V2 (${cfg.name})`
        : `Blockscout ${cfg.name} Explorer API`,
    };
  }

  try {
    let explorerResult: { normal: any[]; token: any[]; source: string } | null = null;
    let lastErr: Error | null = null;

    if (chainId === 8453 && !basescanKey) {
      return res.status(200).json({
        ok: false,
        chainId,
        address,
        source: 'Etherscan API V2 (Base Mainnet)',
        fetchedAt: new Date().toISOString(),
        transactions: [],
        error: 'BASESCAN_API_KEY is not configured. Paste your BASESCAN_API_KEY in the Environment panel to query Etherscan V2 (chainid=8453).',
      });
    }

    if (basescanKey) {
      try {
        explorerResult = await fetchExplorerPair(
          'https://api.etherscan.io/v2/api',
          `&chainid=${chainId}&apikey=${encodeURIComponent(basescanKey)}`
        );
      } catch (err: any) {
        lastErr = err;
      }
    }

    if (!explorerResult && chainId === 84532) {
      try {
        explorerResult = await fetchExplorerPair(cfg.blockscoutApiBase);
      } catch (err: any) {
        lastErr = err;
      }
    }

    if (!explorerResult) {
      return res.status(502).json({
        ok: false,
        chainId,
        address,
        source: chainId === 8453 ? 'Etherscan API V2 (Base Mainnet)' : `${cfg.name} Explorer API`,
        fetchedAt: new Date().toISOString(),
        transactions: [],
        error: lastErr?.message || 'Explorer API unreachable',
      });
    }

    const txs: any[] = [];
    const seen = new Set<string>();

    for (const item of explorerResult.token.slice(0, 50)) {
      const uniqueKey = `${item.hash}-${item.logIndex || item.contractAddress}-${item.tokenSymbol}`;
      if (seen.has(uniqueKey)) continue;
      seen.add(uniqueKey);

      const decimals = Number(item.tokenDecimal || 18);
      const formattedAmount = formatUnits(BigInt(item.value || '0'), decimals);
      const gasUsed = BigInt(item.gasUsed || '0');
      const gasPrice = BigInt(item.gasPrice || '0');
      const unix = Number(item.timeStamp || 0);

      txs.push({
        hash: item.hash,
        blockNumber: Number(item.blockNumber || 0),
        timestamp: unix ? new Date(unix * 1000).toISOString() : '',
        timestampUnix: unix,
        type: 'ERC20_TRANSFER',
        status: 'SUCCESS',
        from: item.from,
        to: item.to,
        tokenSymbol: item.tokenSymbol || 'ERC20',
        tokenAddress: item.contractAddress,
        amount: formattedAmount,
        amountNumber: Number(formattedAmount),
        gasFeeEth: formatEther(gasUsed * gasPrice),
        method: item.from?.toLowerCase() === lowerAddr ? 'Send ERC-20' : 'Receive ERC-20',
        chainId,
        explorerUrl: `${cfg.explorerBaseUrl}/tx/${item.hash}`,
      });
    }

    for (const item of explorerResult.normal.slice(0, 50)) {
      const valueWei = BigInt(item.value || '0');
      const hasInput = item.input && item.input !== '0x';
      if (valueWei === 0n && txs.some((t) => t.hash === item.hash)) {
        continue;
      }
      const gasUsed = BigInt(item.gasUsed || '0');
      const gasPrice = BigInt(item.gasPrice || '0');
      const unix = Number(item.timeStamp || 0);
      const amountEth = formatEther(valueWei);

      let type: 'NATIVE_SEND' | 'NATIVE_RECEIVE' | 'CONTRACT_CALL' = 'CONTRACT_CALL';
      if (valueWei > 0n && !hasInput) {
        type = item.from?.toLowerCase() === lowerAddr ? 'NATIVE_SEND' : 'NATIVE_RECEIVE';
      } else if (valueWei > 0n && item.from?.toLowerCase() !== lowerAddr) {
        type = 'NATIVE_RECEIVE';
      }

      txs.push({
        hash: item.hash,
        blockNumber: Number(item.blockNumber || 0),
        timestamp: unix ? new Date(unix * 1000).toISOString() : '',
        timestampUnix: unix,
        type,
        status: item.isError === '1' || item.txreceipt_status === '0' ? 'FAILED' : 'SUCCESS',
        from: item.from,
        to: item.to || '',
        tokenSymbol: 'ETH',
        amount: amountEth,
        amountNumber: Number(amountEth),
        gasFeeEth: formatEther(gasUsed * gasPrice),
        method: item.functionName ? item.functionName.split('(')[0] : hasInput ? 'Contract Call' : 'Transfer',
        chainId,
        explorerUrl: `${cfg.explorerBaseUrl}/tx/${item.hash}`,
      });
    }

    txs.sort((a, b) => b.timestampUnix - a.timestampUnix);

    return res.json({
      ok: true,
      chainId,
      address,
      source: explorerResult.source,
      fetchedAt: new Date().toISOString(),
      transactions: txs.slice(0, 100),
    });
  } catch (err: any) {
    return res.status(502).json({
      ok: false,
      chainId,
      address,
      source: `${cfg.name} Explorer API`,
      fetchedAt: new Date().toISOString(),
      transactions: [],
      error: err?.message || 'Unable to query explorer transaction history',
    });
  }
});

// -----------------------------------------------------------------------------
// 6. Full Project ZIP Archive Download (/api/export/project.zip)
// -----------------------------------------------------------------------------
const crc32Table = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function computeCrc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crc32Table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const crc = computeCrc32(entry.data);
    const compressed = zlib.deflateRawSync(entry.data);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5421, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(entry.data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(entry.data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirSize = centralParts.reduce((acc, b) => acc + b.length, 0);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entries.length, 8);
  endRecord.writeUInt16LE(entries.length, 10);
  endRecord.writeUInt32LE(centralDirSize, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, endRecord]);
}

function collectProjectFiles(rootDir: string, currentDir = rootDir): Array<{ name: string; data: Buffer }> {
  const excludedDirs = new Set([
    'node_modules',
    'dist',
    '.git',
    '.aistudio',
    '.next',
    'artifacts',
    'cache',
    'out',
    'typechain-types',
  ]);
  const results: Array<{ name: string; data: Buffer }> = [];

  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    if (entry.name.startsWith('.env') && entry.name !== '.env.example') continue;
    if (entry.name.endsWith('.zip')) continue;

    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      if (excludedDirs.has(entry.name)) continue;
      results.push(...collectProjectFiles(rootDir, fullPath));
    } else if (entry.isFile()) {
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      results.push({ name: `Quantifesta/${relPath}`, data: fs.readFileSync(fullPath) });
    }
  }
  return results;
}

app.get('/api/export/project.zip', apiLimiter, (_req, res) => {
  try {
    const files = collectProjectFiles(__dirname);
    const zipBuffer = buildZipBuffer(files);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="Quantifesta-Source.zip"');
    res.setHeader('Content-Length', String(zipBuffer.length));
    return res.send(zipBuffer);
  } catch (err: any) {
    return res.status(500).json({ error: `Failed to package project zip: ${err.message}` });
  }
});

// -----------------------------------------------------------------------------
// Vite Middleware (Dev) or Static Assets (Prod)
// -----------------------------------------------------------------------------
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Quantifesta server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
