import { http, createConfig } from 'wagmi';
import { base, baseSepolia } from 'wagmi/chains';
import { injected, coinbaseWallet, walletConnect } from 'wagmi/connectors';

export const WALLETCONNECT_PROJECT_ID =
  (import.meta.env.VITE_WALLETCONNECT_PROJECT_ID as string | undefined)?.trim() || '';

const connectors = [
  injected({ shimDisconnect: true }),
  coinbaseWallet({
    appName: 'Quantifesta',
    preference: { options: 'all' },
  }),
  ...(WALLETCONNECT_PROJECT_ID
    ? [
        walletConnect({
          projectId: WALLETCONNECT_PROJECT_ID,
          showQrModal: true,
          metadata: {
            name: 'Quantifesta',
            description: 'Non-Custodial Base DeFi & Staking Terminal',
            url: typeof window !== 'undefined' ? window.location.origin : 'https://quantifesta.app',
            icons: [],
          },
        }),
      ]
    : []),
];

// All RPC traffic proxies through our Node/Express backend (/api/rpc/:chainId)
// so provider API keys stay strictly server-side.
export const wagmiConfig = createConfig({
  chains: [base, baseSepolia],
  connectors,
  multiInjectedProviderDiscovery: true,
  transports: {
    [base.id]: http('/api/rpc/8453'),
    [baseSepolia.id]: http('/api/rpc/84532'),
  },
});

export const SUPPORTED_CHAINS = [base, baseSepolia] as const;
