import React, { useState, useEffect, useRef } from 'react';
import { 
  Pickaxe, 
  Cpu, 
  Flame, 
  Zap, 
  Award, 
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  Layers, 
  ShieldAlert, 
  Sparkles,
  RefreshCw,
  Gift
} from 'lucide-react';
import { MiningStats, TokenAsset } from '../types/crypto';
import { hashBlockHeader } from '../utils/cryptoEngine';

interface OnChainMinerHubProps {
  miningStats: MiningStats;
  onToggleMiner: (isActive: boolean) => void;
  onClaimDailyReward: () => void;
  tokens: TokenAsset[];
  walletAddress: string;
}

export const OnChainMinerHub: React.FC<OnChainMinerHubProps> = ({
  miningStats,
  onToggleMiner,
  onClaimDailyReward,
  tokens,
  walletAddress
}) => {
  const [currentNonce, setCurrentNonce] = useState(104820);
  const [latestHash, setLatestHash] = useState('00000abf8921c...892e');
  const [blocksMinedSession, setBlocksMinedSession] = useState(0);
  const [streakDays, setStreakDays] = useState(7);
  const [claimedStreakToday, setClaimedStreakToday] = useState(false);
  const [claimFeedback, setClaimFeedback] = useState<string | null>(null);
  const [threads, setThreads] = useState(4);
  const [poolDifficulty, setPoolDifficulty] = useState('0x00000ffff');

  const geoToken = tokens.find(t => t.symbol === 'GEO') || tokens[0];

  // Cryptographic hashing worker simulation
  useEffect(() => {
    let interval: any = null;
    if (miningStats.isActive) {
      interval = setInterval(async () => {
        const nextNonce = Math.floor(Math.random() * 1000000) + 100000;
        setCurrentNonce(nextNonce);

        const realHash = await hashBlockHeader(
          '0x9a8f3b19280dcb881726a798a72938f8f8b89c72e272a819b78e87d00f7162a0',
          '0x4b789123891048f0',
          nextNonce,
          Date.now()
        );
        setLatestHash('0000' + realHash.slice(4, 28) + '...');

        // Random simulated block find chance (every ~10s of active mining)
        if (Math.random() < 0.15) {
          setBlocksMinedSession(prev => prev + 1);
        }
      }, 350);
    }
    return () => clearInterval(interval);
  }, [miningStats.isActive]);

  const handleClaim = () => {
    if (miningStats.unclaimedDailyRewardsGeo <= 0) return;
    onClaimDailyReward();
    setClaimedStreakToday(true);
    setClaimFeedback(`Successfully claimed ${miningStats.unclaimedDailyRewardsGeo.toFixed(2)} $GEO Parent Rewards straight to your non-custodial wallet!`);
    setTimeout(() => setClaimFeedback(null), 4000);
  };

  return (
    <div className="space-y-6">

      {/* Miner Header */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0c101a] p-6 lg:p-8">
        <div className="absolute right-0 top-0 hidden lg:block opacity-75">
          <img 
            src="/src/assets/images/crypto_mining_rig_core_1791005575964.jpg" 
            alt="Mining Rig Core" 
            className="h-44 w-64 object-cover rounded-bl-3xl border-l border-b border-slate-800"
          />
        </div>

        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 mb-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400"></span>
            <span>PROOF-OF-EVOLUTION MINING SUITE</span>
            <span className="text-slate-500">·</span>
            <span>Zero Hardware Config</span>
            <span className="text-slate-500">·</span>
            <span>$GEO Daily Drip</span>
          </div>

          <h2 className="text-2xl lg:text-3xl font-bold font-display text-white mb-2">
            In-Wallet On-Chain $GEO Crypto Miner
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-6">
            Participate in the 1stEvolved decentralized validation network directly from your browser. 
            Mines cryptographic proof headers to secure the Genesis Parent <strong className="text-emerald-400">$GEO</strong> and 
            earn daily block distribution rewards paid directly into your sovereign keys.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onToggleMiner(!miningStats.isActive)}
              className={`flex items-center gap-2 rounded-xl font-bold px-5 py-3 text-xs transition-all shadow-lg ${
                miningStats.isActive
                  ? 'bg-rose-500 hover:bg-rose-400 text-white shadow-rose-500/20'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
              }`}
            >
              <Pickaxe className={`h-4 w-4 ${miningStats.isActive ? 'animate-bounce' : ''}`} />
              {miningStats.isActive ? 'Halt In-Wallet Mining' : 'Start In-Wallet Mining Rig'}
            </button>

            <div className="flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs font-mono">
              <span className="text-slate-400">Compute Threads:</span>
              <button 
                onClick={() => setThreads(Math.max(1, threads - 1))}
                className="rounded bg-slate-800 px-2 py-0.5 text-slate-200 hover:bg-slate-700"
              >
                -
              </button>
              <span className="text-emerald-400 font-bold">{threads} Threads</span>
              <button 
                onClick={() => setThreads(Math.min(16, threads + 1))}
                className="rounded bg-slate-800 px-2 py-0.5 text-slate-200 hover:bg-slate-700"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Live Mining Telemetry Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        
        <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-4">
          <div className="text-xs text-slate-400 font-mono flex items-center justify-between">
            <span>HASH RATE</span>
            <Cpu className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-400 mt-2">
            {miningStats.isActive ? `${(miningStats.hashRateMHs * (threads / 4)).toFixed(1)} MH/s` : '0.0 MH/s'}
          </div>
          <div className="text-[11px] text-slate-500 font-mono mt-1">
            Algorithm: Keccak-256 / SHA-256
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-4">
          <div className="text-xs text-slate-400 font-mono flex items-center justify-between">
            <span>CURRENT NONCE</span>
            <Clock className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-white mt-2">
            {miningStats.isActive ? currentNonce.toLocaleString() : 'Standby'}
          </div>
          <div className="text-[11px] text-slate-500 font-mono mt-1 truncate">
            {miningStats.isActive ? latestHash : 'Rig offline'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-4">
          <div className="text-xs text-slate-400 font-mono flex items-center justify-between">
            <span>SESSION BLOCKS</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-amber-400 mt-2">
            {blocksMinedSession} Valid Solutions
          </div>
          <div className="text-[11px] text-slate-500 font-mono mt-1">
            +{(blocksMinedSession * 0.25).toFixed(2)} $GEO Block Reward
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-4">
          <div className="text-xs text-slate-400 font-mono flex items-center justify-between">
            <span>TOTAL MINED $GEO</span>
            <Award className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-white mt-2">
            {(miningStats.minedTotalGeo + (blocksMinedSession * 0.25)).toFixed(2)} GEO
          </div>
          <div className="text-[11px] text-emerald-400 font-mono mt-1">
            ≈ ${((miningStats.minedTotalGeo + (blocksMinedSession * 0.25)) * geoToken.priceUsd).toLocaleString()} USD
          </div>
        </div>

      </div>

      {/* Daily Rewards Claim Hub & Staking Pool */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Daily Rewards Drip Box */}
        <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Gift className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">Daily Genesis Rewards Vault</h3>
              </div>
              <span className="text-xs font-mono text-emerald-400 border border-emerald-500/30 bg-emerald-950/60 px-2 py-0.5 rounded">
                Streak: Day {streakDays} 🔥
              </span>
            </div>

            {claimFeedback && (
              <div className="mt-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300">
                ✓ {claimFeedback}
              </div>
            )}

            <div className="mt-4 space-y-3">
              <div className="rounded-xl bg-slate-900/80 p-4 border border-slate-800">
                <div className="text-xs text-slate-400">UNCLAIMED MINING & STREAK REWARDS</div>
                <div className="text-3xl font-extrabold font-mono text-emerald-400 mt-1">
                  {miningStats.unclaimedDailyRewardsGeo.toFixed(2)} $GEO
                </div>
                <div className="text-xs text-slate-400 font-mono mt-0.5">
                  ≈ ${(miningStats.unclaimedDailyRewardsGeo * geoToken.priceUsd).toFixed(2)} USD available for payout
                </div>
              </div>

              {/* 7-Day Streak Timeline */}
              <div className="pt-2">
                <div className="text-xs font-medium text-slate-300 mb-2">7-Day Consistency Multiplier:</div>
                <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-mono">
                  {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                    <div 
                      key={day} 
                      className={`rounded-lg p-2 border ${
                        day <= streakDays 
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 font-semibold' 
                          : 'border-slate-800 bg-slate-900 text-slate-500'
                      }`}
                    >
                      <div>Day {day}</div>
                      <div className="mt-1 text-xs">{(day * 1.5).toFixed(1)}x</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800">
            <button
              onClick={handleClaim}
              disabled={miningStats.unclaimedDailyRewardsGeo <= 0}
              className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold py-3 text-xs transition-colors shadow-lg shadow-emerald-500/20"
            >
              Claim {miningStats.unclaimedDailyRewardsGeo.toFixed(2)} $GEO to Non-Custodial Balance
            </button>
            <div className="text-center text-[10px] text-slate-500 font-mono mt-2">
              Rewards auto-credited to {walletAddress.slice(0, 10)}...
            </div>
          </div>
        </div>

        {/* High-Yield Staking Pool Tiers */}
        <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-amber-400" />
              <h3 className="text-base font-semibold text-white">1stEvolved Validator Staking Tiers</h3>
            </div>
            <span className="text-xs font-mono text-cyan-400">Institutional Yield</span>
          </div>

          <div className="space-y-3">
            
            {/* Tier 1 */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white">Flexible Staking (Zero Lockup)</div>
                <div className="text-xs text-slate-400">Instant withdrawal at any second · Compound hourly</div>
              </div>
              <div className="text-right">
                <div className="text-base font-bold font-mono text-emerald-400">12.5% APY</div>
                <span className="text-[10px] font-mono text-slate-500">In $GEO & $POOL</span>
              </div>
            </div>

            {/* Tier 2 */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white flex items-center gap-2">
                  <span>Parent Validator Node (30 Days)</span>
                  <span className="text-[9px] font-mono bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded">POPULAR</span>
                </div>
                <div className="text-xs text-slate-400">Validates $TGA and $POOL child blocks on Lightning layer</div>
              </div>
              <div className="text-right">
                <div className="text-base font-bold font-mono text-emerald-300">24.8% APY</div>
                <span className="text-[10px] font-mono text-emerald-400">+ $TGA Airdrop</span>
              </div>
            </div>

            {/* Tier 3 */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white">Sovereign Master Node (90 Days)</div>
                <div className="text-xs text-slate-400">Direct share of DEX billions in daily protocol fees</div>
              </div>
              <div className="text-right">
                <div className="text-base font-bold font-mono text-amber-400">42.0% APY</div>
                <span className="text-[10px] font-mono text-amber-300">VIP Broker Tier</span>
              </div>
            </div>

          </div>

          <div className="rounded-xl bg-slate-900/40 p-3 text-[11px] text-slate-400 font-mono border border-slate-800/80">
            Total Value Locked (TVL) Across All Nodes: <strong className="text-white">$1,894,200,000 USD</strong>
          </div>
        </div>

      </div>

    </div>
  );
};
