import React, { useCallback, useEffect, useState } from 'react';
import { useAccount, useBlockNumber, useChainId, useSwitchChain } from 'wagmi';
import { base, baseSepolia } from 'wagmi/chains';
import { QuantifestaSidebar, Navbar } from './components/Navbar';
import { ConnectionStatusBar } from './components/ConnectionStatusBar';
import { WalletConnectModal } from './components/WalletConnectModal';
import { PortfolioView } from './components/PortfolioView';
import { SwapView } from './components/SwapView';
import { TransactionHistoryView } from './components/TransactionHistoryView';
import { ContractsStakingView } from './components/ContractsStakingView';
import { CHAIN_METADATA } from './config/tokens';
import {
  PriceFeedResponse,
  PublicAppConfig,
  RpcHealthResponse,
  SupportedChainId,
  TokenDefinition,
} from './types/quantifesta';

const CUSTOM_TOKENS_STORAGE_KEY = 'quantifesta_custom_tokens_v1';

export function App() {
  const { address: signerAddress, isConnected: isSignerConnected } = useAccount();
  const wagmiChainId = useChainId();
  const { switchChain } = useSwitchChain();

  // Optional non-custodial read-only Watch Address (for inspecting any 0x address on Base)
  const [watchAddress, setWatchAddress] = useState<`0x${string}` | undefined>(undefined);
  const effectiveAddress = isSignerConnected && signerAddress ? signerAddress : watchAddress;
  const hasActiveAddress = Boolean(effectiveAddress);
  const isReadOnlyWatch = Boolean(!isSignerConnected && watchAddress);

  // Preferred network when signer wallet is not connected
  const [selectedChainId, setSelectedChainId] = useState<SupportedChainId>(8453);
  const rawChainId = isSignerConnected ? wagmiChainId : selectedChainId;
  const isSupportedChain = rawChainId === 8453 || rawChainId === 84532;
  const activeChainId: SupportedChainId = isSupportedChain ? (rawChainId as SupportedChainId) : 8453;

  const [currentTab, setCurrentTab] = useState<string>('portfolio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [walletModalOpen, setWalletModalOpen] = useState<boolean>(false);

  const [rpcHealth, setRpcHealth] = useState<RpcHealthResponse | null>(null);
  const [priceFeed, setPriceFeed] = useState<PriceFeedResponse | null>(null);
  const [primaryToken, setPrimaryToken] = useState<TokenDefinition | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const [customTokens, setCustomTokens] = useState<TokenDefinition[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_TOKENS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Live Wagmi Block Number listener
  const { data: liveBlockNumber } = useBlockNumber({
    chainId: activeChainId,
    watch: true,
    query: { refetchInterval: 15_000 },
  });

  const refreshFeeds = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const customAddrs = customTokens
        .filter((t) => t.chainId === activeChainId)
        .map((t) => t.address)
        .join(',');

      const [healthRes, priceRes] = await Promise.all([
        fetch(`/api/rpc/health?chainId=${activeChainId}`).then((r) => r.json()).catch(() => null),
        fetch(
          `/api/prices?chainId=${activeChainId}${
            customAddrs ? `&addresses=${encodeURIComponent(customAddrs)}` : ''
          }`
        )
          .then((r) => r.json())
          .catch(() => null),
      ]);

      if (healthRes) setRpcHealth(healthRes);
      if (priceRes) setPriceFeed(priceRes);
    } finally {
      setIsRefreshing(false);
    }
  }, [activeChainId, customTokens]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/config/public')
      .then((r) => r.json())
      .then((cfg: PublicAppConfig) => {
        if (!cancelled && cfg?.iToken) {
          setPrimaryToken(cfg.iToken);
        }
      })
      .catch(() => {
        // non-fatal if offline transiently
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    refreshFeeds();
    const interval = setInterval(refreshFeeds, 60_000);
    return () => clearInterval(interval);
  }, [refreshFeeds]);

  const handleSwitchChain = (targetChainId: 8453 | 84532) => {
    setSelectedChainId(targetChainId);
    if (isSignerConnected) {
      switchChain({ chainId: targetChainId });
    }
  };

  const handleAddCustomToken = useCallback((token: TokenDefinition) => {
    setCustomTokens((prev) => {
      if (prev.some((t) => t.chainId === token.chainId && t.address.toLowerCase() === token.address.toLowerCase())) {
        return prev;
      }
      const next = [...prev, token];
      try {
        localStorage.setItem(CUSTOM_TOKENS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleRemoveCustomToken = useCallback(
    (addr: string) => {
      setCustomTokens((prev) => {
        const next = prev.filter(
          (t) => !(t.chainId === activeChainId && t.address.toLowerCase() === addr.toLowerCase())
        );
        try {
          localStorage.setItem(CUSTOM_TOKENS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [activeChainId]
  );

  const chainName = isSupportedChain
    ? CHAIN_METADATA[activeChainId].name
    : `Chain ${rawChainId}`;

  return (
    <div className="min-h-screen bg-[#070a0f] text-slate-200 flex">
      <QuantifestaSidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        address={effectiveAddress}
        isConnected={isSignerConnected}
        isReadOnly={isReadOnlyWatch}
        activeChainId={rawChainId}
        rpcHealth={rpcHealth}
        onOpenWalletModal={() => setWalletModalOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Navbar
          currentTab={currentTab}
          activeChainId={rawChainId}
          isConnected={isSignerConnected}
          isReadOnly={isReadOnlyWatch}
          address={effectiveAddress}
          onSwitchChain={handleSwitchChain}
          onOpenWalletModal={() => setWalletModalOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <ConnectionStatusBar
          chainId={rawChainId}
          chainName={chainName}
          isSupportedChain={isSupportedChain}
          blockNumber={liveBlockNumber !== undefined ? Number(liveBlockNumber) : null}
          rpcHealth={rpcHealth}
          priceFeed={priceFeed}
          isRefreshing={isRefreshing}
          onRefresh={refreshFeeds}
          onSwitchToBase={() => handleSwitchChain(base.id)}
          onSwitchToSepolia={() => handleSwitchChain(baseSepolia.id)}
        />

        <main className="flex-1 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 py-6">
          {currentTab === 'portfolio' && (
            <PortfolioView
              address={effectiveAddress}
              isConnected={hasActiveAddress}
              isSignerConnected={isSignerConnected}
              isReadOnly={isReadOnlyWatch}
              activeChainId={activeChainId}
              priceFeed={priceFeed}
              primaryToken={primaryToken}
              onRefreshPrices={refreshFeeds}
              onOpenWalletModal={() => setWalletModalOpen(true)}
              onNavigateTab={setCurrentTab}
              customTokens={customTokens}
              onAddCustomToken={handleAddCustomToken}
              onRemoveCustomToken={handleRemoveCustomToken}
            />
          )}

          {currentTab === 'swap' && (
            <SwapView
              address={effectiveAddress}
              isConnected={hasActiveAddress}
              isSignerConnected={isSignerConnected}
              activeChainId={activeChainId}
              customTokens={customTokens}
              primaryToken={primaryToken}
              priceFeed={priceFeed}
              onOpenWalletModal={() => setWalletModalOpen(true)}
            />
          )}

          {currentTab === 'history' && (
            <TransactionHistoryView
              address={effectiveAddress}
              isConnected={hasActiveAddress}
              activeChainId={activeChainId}
              priceFeed={priceFeed}
              onOpenWalletModal={() => setWalletModalOpen(true)}
            />
          )}

          {currentTab === 'contracts' && (
            <ContractsStakingView
              address={effectiveAddress}
              isConnected={hasActiveAddress}
              isSignerConnected={isSignerConnected}
              activeChainId={activeChainId}
              primaryToken={primaryToken}
              onOpenWalletModal={() => setWalletModalOpen(true)}
            />
          )}
        </main>
      </div>

      <WalletConnectModal
        isOpen={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        watchAddress={watchAddress}
        onSetWatchAddress={setWatchAddress}
      />
    </div>
  );
}

export default App;
