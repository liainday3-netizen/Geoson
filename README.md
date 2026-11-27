# Quantifesta — Non-Custodial Base DeFi & Staking Terminal

Quantifesta is a non-custodial DeFi application operating exclusively on **Base Mainnet (`8453`)** and **Base Sepolia (`84532`)**, paired with an audited Phase 2 fixed-supply OpenZeppelin ERC-20 and pre-funded staking smart contract suite.

## Core Architecture & Safety Rules

- **Zero Fake Data**: All balances, block numbers, spot prices, swap quotes, and transaction histories are queried live from EVM JSON-RPC nodes, Uniswap V3 `QuoterV2` / `0x` Aggregator v2, CoinGecko, DexScreener, and Blockscout Base explorer APIs. Unavailable or unconfigured modules explicitly display `"Not Connected"` or `"Contract Not Deployed"`, and Base Sepolia testnet assets explicitly show `$0.00 (Testnet)`.
- **Strictly Non-Custodial**: Wallet authentication and transaction signing use **wagmi v3** and **viem v2** (MetaMask / browser injected wallet, Coinbase Wallet, and optional WalletConnect). Private keys and seed phrases are never generated, imported, or persisted in browser storage.
- **Server-Side API Key Isolation & Rate Limiting**: `server.ts` (Node/Express) proxies Base JSON-RPC requests (`/api/rpc/:chainId`), live prices (`/api/prices`), swap routing (`/api/swap/quote`), and explorer transaction history (`/api/tx/history`) with `express-rate-limit` sliding-window limits so secret API keys never ship to the client bundle.

---

## File Structure

```
.
├── .env.example                       # App & backend proxy environment variables (no secrets committed)
├── index.html                         # HTML shell & font loading (Plus Jakarta Sans, JetBrains Mono, Syne)
├── package.json                       # Frontend + Node/Express dependencies & scripts
├── server.ts                          # Express API proxy, RPC proxy, CoinGecko/DexScreener cache, Swap router & ZIP export
├── tsconfig.json                      # Root TypeScript config (excludes contracts/ workspace)
├── contracts/                         # Phase 2 Solidity, Hardhat & Foundry suite
│   ├── .env.example                   # Deployment environment template
│   ├── foundry.toml                   # Foundry compiler & remappings configuration
│   ├── hardhat.config.ts              # Hardhat network config (baseSepolia 84532, base 8453)
│   ├── package.json                   # Isolated Hardhat + OpenZeppelin dependencies
│   ├── tsconfig.json                  # Contracts TypeScript config
│   ├── src/
│   │   ├── QuantifestaToken.sol       # Fixed 100M QFT OpenZeppelin ERC-20 (zero mint functions)
│   │   └── QuantifestaStaking.sol     # Non-reentrant staking pool with immutable rewardSource accounting
│   ├── scripts/
│   │   └── deploy.ts                  # Hardhat deployment & initial reward funding script
│   ├── script/
│   │   └── Deploy.s.sol               # Foundry broadcast deployment script
│   └── test/
│       ├── Quantifesta.test.ts        # Hardhat + Chai unit tests
│       └── Quantifesta.t.sol          # Foundry Forge unit tests
└── src/
    ├── App.tsx                        # Main workspace state, polling loops, tab routing
    ├── index.css                      # Tailwind CSS v4 base tokens & tabular-nums helpers
    ├── main.tsx                       # WagmiProvider + TanStack QueryClientProvider bootstrap
    ├── wagmi.ts                       # Non-custodial connectors (Injected, Coinbase Wallet, WalletConnect)
    ├── types/
    │   └── quantifesta.ts             # Shared TypeScript interfaces
    ├── config/
    │   ├── tokens.ts                  # Canonical Base (8453) & Base Sepolia (84532) token & Uniswap V3 addresses
    │   └── contracts.ts               # Typed ABIs (ERC-20, QuantifestaStaking, QuoterV2, SwapRouter02)
    └── components/
        ├── ConnectionStatusBar.tsx    # Live Chain ID, Block Number, RPC health/latency & price stale warning
        ├── ContractsStakingView.tsx   # Phase 2 ERC-20 & Staking live contract console
        ├── Navbar.tsx                 # Sidebar navigation, network selector, Wallet CTA & Source ZIP download
        ├── PortfolioView.tsx          # Live native ETH & ERC-20 balances + non-custodial Send modal
        ├── SwapView.tsx               # 0x / Uniswap V3 swap UI, slippage presets, Approve & Swap Confirm modal
        ├── TransactionHistoryView.tsx # On-chain Blockscout ledger + formula-safe RFC 4180 CSV export
        └── WalletConnectModal.tsx     # MetaMask, Coinbase Wallet & WalletConnect signer modal
```

---

## Quick Start (Web App & Backend Proxy)

1. Copy environment template:
   ```bash
   cp .env.example .env
   ```
2. Fill optional API keys in `.env` (`BASE_RPC_URL`, `BASE_SEPOLIA_RPC_URL`, `ZEROX_API_KEY`, `COINGECKO_API_KEY`, `VITE_WALLETCONNECT_PROJECT_ID`). Without keys, Quantifesta falls back cleanly to Base public RPCs, Uniswap V3 on-chain `QuoterV2`, DexScreener Base pairs, and Blockscout Base APIs.
3. Install dependencies and start Express + Vite on port `3000`:
   ```bash
   npm install
   npm run dev
   ```

---

## Phase 2 Smart Contracts: Test & Deploy to Base Sepolia

> Keep Hardhat/Foundry dependencies inside `contracts/` so they remain isolated from the Vite frontend.

### Option A: Hardhat

```bash
cd contracts
cp .env.example .env   # Add DEPLOYER_PRIVATE_KEY (Base Sepolia funded) & BASESCAN_API_KEY
npm install
npx hardhat compile
npx hardhat test
npx hardhat run scripts/deploy.ts --network baseSepolia
```

### Option B: Foundry (`forge`)

```bash
cd contracts
npm install            # Provides @openzeppelin/contracts
forge install foundry-rs/forge-std --no-commit
forge test -vvv
forge script script/Deploy.s.sol:DeployQuantifesta --rpc-url $BASE_SEPOLIA_RPC_URL --broadcast --verify
```

After deploying, copy the output `VITE_QFT_TOKEN_ADDRESS` and `VITE_QFT_STAKING_ADDRESS` into the root `.env` file and restart `npm run dev` (or paste both addresses directly inside the **Token & Staking** tab).

---

## Testing Checklist

### Phase 1 — Live Non-Custodial App & Proxy
- [ ] **Disconnected State**: Launch app without a wallet connected; verify **Portfolio**, **On-Chain History**, and **Swap** show zero fabricated balances or mock prices.
- [ ] **Connection Status Bar**: Verify real Chain ID (`8453` Base Mainnet or `84532` Base Sepolia), live Block Number, RPC Healthy latency (`ms`), and live CoinGecko/DexScreener feed status appear and update via `Refresh Feeds`.
- [ ] **Wallet Connect (MetaMask / Coinbase Wallet)**: Connect wallet via `WalletConnectModal`; verify signer address matches active wallet and network toggle switches cleanly between Base (`8453`) and Base Sepolia (`84532`).
- [ ] **Base Sepolia Testnet Notice**: Switch to Chain `84532` and verify balances explicitly display `$0.00 (Testnet)` valuation with no artificial USD inflation.
- [ ] **Portfolio & Custom ERC-20**: Verify real native `ETH` and ERC-20 (`WETH`, `USDC`, `cbBTC`, `AERO`, `DAI`) balances match BaseScan; add a valid ERC-20 address via the custom tracker and execute a real non-custodial transfer via the `Send` modal.
- [ ] **Live Swap + Slippage + Confirmation Modal**: Enter an amount (e.g., `ETH -> USDC` on Base or `ETH -> WETH` wrap on Base/Base Sepolia), pick slippage (`0.1%`, `0.5%`, `1.0%`, or custom), verify live quote source (`0x Aggregator v2` or `Uniswap V3 On-Chain QuoterV2`), execute ERC-20 `Approve` if prompted, and inspect `Review & Confirm Swap` modal before signing.
- [ ] **Stale Price Warning**: Simulate upstream price unavailability or age >90s and verify the amber stale-price warning banner renders cleanly.
- [ ] **On-Chain History & CSV Export**: Open **On-Chain History**, verify Blockscout explorer transactions render with valid explorer links, and click **Export CSV** to verify RFC 4180 downloadable file with formula-injection protection.
- [ ] **Security & Rate Limiting**: Confirm `ZEROX_API_KEY`, `COINGECKO_API_KEY`, and private RPC URLs do not appear in client network bundles (`dist/assets/*.js`), and rapid bursts trigger HTTP `429`.

### Phase 2 — Smart Contracts & Staking
- [ ] **Fixed Supply ERC-20**: Run `npx hardhat test` / `forge test` and verify `totalSupply() == 100,000,000 * 10**18` with zero `mint` methods in ABI.
- [ ] **Reward Source Provenance**: Verify `QuantifestaStaking.rewardSource()` and `rewardSourceDescription()` return the pre-funded treasury address and description, and `rewardPoolRemaining()` excludes staked principal when `stakingToken == rewardsToken`.
- [ ] **Testnet Deployment & UI Integration**: Deploy to Base Sepolia, paste `QuantifestaToken` and `QuantifestaStaking` addresses into **Token & Staking**, and execute real `approve`, `stake`, `getReward`, and `withdraw` transactions signed by your connected wallet.
