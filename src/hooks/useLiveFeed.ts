import { useState, useEffect, useRef, useCallback } from 'react';
import { InfrastructureConfig, WalletTransaction } from '../types/crypto';

interface UseLiveFeedProps {
  activeInfrastructure: InfrastructureConfig;
  onPriceTick?: (prices: Record<string, any>) => void;
  onBlockTick?: (blockNumber: number, tps: number) => void;
  onMiningTick?: (mining: { hashRateMHs: number; powerWatts: number; rewardIncrementGeo: number }) => void;
  onRecentTx?: (tx: WalletTransaction) => void;
}

export function useLiveFeed({
  activeInfrastructure,
  onPriceTick,
  onBlockTick,
  onMiningTick,
  onRecentTx
}: UseLiveFeedProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [isStreaming, setIsStreaming] = useState(true);
  const [latencyMs, setLatencyMs] = useState(activeInfrastructure.latencyMs || 14);
  const [currentBlock, setCurrentBlock] = useState(activeInfrastructure.blockHeight || 19482921);
  const [liveTps, setLiveTps] = useState(184500);

  const eventSourceRef = useRef<EventSource | null>(null);
  const isStreamingRef = useRef(isStreaming);
  isStreamingRef.current = isStreaming;

  const callbacksRef = useRef({
    onPriceTick,
    onBlockTick,
    onMiningTick,
    onRecentTx
  });

  useEffect(() => {
    callbacksRef.current = {
      onPriceTick,
      onBlockTick,
      onMiningTick,
      onRecentTx
    };
  }, [onPriceTick, onBlockTick, onMiningTick, onRecentTx]);

  const connectStream = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    try {
      const es = new EventSource('/api/live/stream');
      eventSourceRef.current = es;

      es.onopen = () => {
        setIsConnected(true);
      };

      es.onmessage = (event) => {
        if (!isStreamingRef.current) return;

        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'INIT_FEED' || data.type === 'TICK') {
            if (data.blockNumber) {
              setCurrentBlock(data.blockNumber);
              callbacksRef.current.onBlockTick?.(data.blockNumber, data.tps || 184500);
            }
            if (data.tps) {
              setLiveTps(data.tps);
            }
            if (data.timestamp) {
              const ping = Math.max(4, Math.min(180, Math.floor(Date.now() - new Date(data.timestamp).getTime() + 12)));
              setLatencyMs(ping);
            }
            if (data.prices && callbacksRef.current.onPriceTick) {
              callbacksRef.current.onPriceTick(data.prices);
            }
            if (data.mining && callbacksRef.current.onMiningTick) {
              callbacksRef.current.onMiningTick(data.mining);
            }
            if (data.recentTx && callbacksRef.current.onRecentTx) {
              callbacksRef.current.onRecentTx(data.recentTx);
            }
          }
        } catch (err) {
          console.error('Error parsing live stream tick:', err);
        }
      };

      es.onerror = () => {
        setIsConnected(false);
        es.close();
        // Auto-reconnect after 3 seconds
        setTimeout(() => {
          if (isStreamingRef.current) {
            connectStream();
          }
        }, 3000);
      };
    } catch (err) {
      console.error('Failed to initialize EventSource live stream:', err);
      setIsConnected(false);
    }
  }, []);

  useEffect(() => {
    connectStream();

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, [connectStream]);

  const toggleStream = useCallback(() => {
    setIsStreaming(prev => {
      const next = !prev;
      if (next && (!eventSourceRef.current || eventSourceRef.current.readyState === EventSource.CLOSED)) {
        connectStream();
      }
      return next;
    });
  }, [connectStream]);

  return {
    isConnected,
    isStreaming,
    latencyMs,
    currentBlock,
    liveTps,
    toggleStream,
    reconnect: connectStream
  };
}
