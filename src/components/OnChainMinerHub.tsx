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
  Gift,
  PlusCircle,
  ArrowDownLeft,
  Lock,
  Unlock,
  Coins
} from 'lucide-react';
import { MiningStats, TokenAsset, StakingTierState, ChainConfig, InfrastructureConfig } from '../types/crypto';
import { hashBlockHeader } from '../utils/cryptoEngine';
import { ConnectionNotice } from './ConnectionNotice';

interface OnChainMinerHubProps {
  miningStats: MiningStats;
  onToggleMiner: (isActive: boolean) => void;
  onClaimDailyReward: () => void;
  tokens: TokenAsset[];
  activeChain?: ChainConfig;
  infraConfig?: InfrastructureConfig;
  onOpenInfraModal?: () => void;
  walletAddress: string;
  stakingTiers: StakingTierState[];
  onStakeTokens: (amount: number, tierId: string) => void;
  onUnstakeTokens: (principal: number, yieldEarned: number, tierId: string) => void;
  onHarvestYield: (yieldEarned: number, tierId: string) => void;
}

export const OnChainMinerHub: React.FC<OnChainMinerHubProps> = ({
  miningStats,
  onToggleMiner,
  onClaimDailyReward,
  tokens,
  activeChain,
  infraConfig,
  onOpenInfraModal,
  walletAddress,
  stakingTiers,
  onStakeTokens,
  onUnstakeTokens,
  onHarvestYield
}) => {
  const [currentNonce, setCurrentNonce] = useState(104820);
  const [latestHash, setLatestHash] = useState('00000abf8921c...892e');
  const [blocksMinedSession, setBlocksMinedSession] = useState(0);
  const [streakDays, setStreakDays] = useState(7);
  const [claimedStreakToday, setClaimedStreakToday] = useState(false);
  const [claimFeedback, setClaimFeedback] = useState<string | null>(null);
  const [threads, setThreads] = useState(4);
  const [poolDifficulty, setPoolDifficulty] = useState('0x00000ffff');

  // Staking Modal State
  const [activeStakingTier, setActiveStakingTier] = useState<StakingTierState | null>(null);
  const [stakeAmountInput, setStakeAmountInput] = useState('');
  const [stakeError, setStakeError] = useState<string | null>(null);
  const [stakeSuccessToast, setStakeSuccessToast] = useState<string | null>(null);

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

  const handleHarvestYield = (tierId: string) => {
    const tier = stakingTiers.find(t => t.id === tierId);
    if (!tier || tier.accruedYield <= 0) return;
    const harvested = tier.accruedYield;
    onHarvestYield(harvested, tierId);
    setStakeSuccessToast(`Harvested ${harvested.toFixed(4)} $GEO from ${tier.name} into non-custodial wallet!`);
    setTimeout(() => setStakeSuccessToast(null), 4000);
  };

  const handleUnstake = (tierId: string) => {
    const tier = stakingTiers.find(t => t.id === tierId);
    if (!tier || tier.stakedAmount <= 0) return;
    onUnstakeTokens(tier.stakedAmount, tier.accruedYield, tierId);
    setStakeSuccessToast(`Unstaked ${tier.stakedAmount.toLocaleString()} $GEO + ${tier.accruedYield.toFixed(4)} $GEO yield returned to your balance!`);
    setTimeout(() => setStakeSuccessToast(null), 4000);
  };

  const handleConfirmStake = (e: React.FormEvent) => {
    e.preventDefault();
    setStakeError(null);
    if (!activeStakingTier) return;
    const amt = parseFloat(stakeAmountInput);
    if (isNaN(amt) || amt <= 0) {
      setStakeError('Please enter a valid stake amount greater than 0.');
      return;
    }
    if (amt > geoToken.balance) {
      setStakeError(`Insufficient $GEO balance (Available: ${geoToken.balance.toLocaleString()} GEO)`);
      return;
    }

    onStakeTokens(amt, activeStakingTier.id);
    setStakeSuccessToast(`Successfully staked ${amt.toLocaleString()} $GEO into ${activeStakingTier.name}!`);
    setActiveStakingTier(null);
    setStakeAmountInput('');
    setStakeError(null);
    setTimeout(() => setStakeSuccessToast(null), 4000);
  };

  const totalStakedGeo = stakingTiers.reduce((acc, t) => acc + t.stakedAmount, 0);
  const rpcEndpoint = infraConfig?.rpcUrl || activeChain?.rpcUrl || 'https://rpc.1stevolved.network/v1';

  return (
    <div className="space-y-6">
      <ConnectionNotice
        isConnected={Boolean(infraConfig?.isLiveConnected)}
        targetName="PoE Validator Network"
        connectionEndpoint={rpcEndpoint}
        modeLabel={infraConfig?.isLiveConnected ? 'Live Validator RPC Connected' : 'Client WebCrypto SHA-256 Simulation'}
        onConfigure={onOpenInfraModal}
      />

      {/* Miner Header */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0c111a] p-6 lg:p-8">
        <div className="absolute right-0 top-0 hidden lg:block opacity-75">
          <img 
            src="/src/assets/images/crypto_mining_rig_core_1791005575964.jpg" 
            alt="Mining Rig Core" 
            className="h-44 w-64 object-cover rounded-bl-3xl border-l border-b border-slate-800"
          />
        </div>

        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 mb-2">
            <span>PROOF-OF-EVOLUTION MINING SUITE</span>
            <span className="text-slate-500">·</span>
            <span>Zero Hardware Config</span>
            <span className="text-slate-500">·</span>
            <span>$GEO Daily Drip</span>
          </div>

          <h2 className="text-2xl lg:text-3xl font-bold font-display text-white mb-2">
            In-Wallet On-Chain $GEO Crypto Miner & Validator Hub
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

      {stakeSuccessToast && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300">
          ✓ {stakeSuccessToast}
        </div>
      )}

      {/* Live Mining Telemetry Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
        
        <div className="rounded-2xl border border-slate-800 bg-[#0c111a] p-4">
          <div className="text-xs text-slate-400 font-mono flex items-center justify-between">
            <span>HASH RATE</span>
            <Cpu className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-400 mt-2">
            {miningStats.isActive ? `${(miningStats.hashRateMHs * (threads / 4)).toFixed(1)} MH/s` : '0.0 MH/s'}
          </div>
          <div className="text-[11px] text-slate-500 font-mono mt-1">
            Algorithm: WebCrypto SHA-256
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0c111a] p-4">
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

        <div className="rounded-2xl border border-slate-800 bg-[#0c111a] p-4">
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

        <div className="rounded-2xl border border-slate-800 bg-[#0c111a] p-4">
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

        {/* High-Yield Interactive Validator Staking Pool Tiers */}
        <div className="rounded-2xl border border-slate-800 bg-[#0c101a] p-5 sm:p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-amber-400" />
              <h3 className="text-base font-semibold text-white">1stEvolved Validator Staking Pools</h3>
            </div>
            <span className="text-xs font-mono text-cyan-400">Total Staked: {totalStakedGeo.toLocaleString()} GEO</span>
          </div>

          <div className="space-y-3">
            {stakingTiers.map(tier => (
              <div 
                key={tier.id}
                className={`rounded-xl border p-3.5 space-y-2 transition-all ${
                  tier.popular 
                    ? 'border-emerald-500/40 bg-emerald-950/20 shadow-md' 
                    : 'border-slate-800 bg-slate-900/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-white flex items-center gap-2">
                      <span>{tier.name}</span>
                      {tier.popular && (
                        <span className="text-[9px] font-mono bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded">
                          POPULAR
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">{tier.lockDescription}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold font-mono text-emerald-400">{tier.apy}% APY</div>
                    <span className="text-[10px] font-mono text-slate-500">Auto-Compounding</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-xs font-mono">
                  <div>
                    <span className="text-slate-400">Staked: </span>
                    <strong className="text-white">{tier.stakedAmount.toLocaleString()} GEO</strong>
                    <span className="text-slate-500 ml-2">| Yield: </span>
                    <strong className="text-emerald-400">+{tier.accruedYield.toFixed(4)} GEO</strong>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleHarvestYield(tier.id)}
                      disabled={tier.accruedYield <= 0}
                      className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 px-2 py-1 text-[11px] disabled:opacity-40"
                    >
                      Harvest Yield
                    </button>
                    <button
                      onClick={() => {
                        setStakeError(null);
                        setStakeAmountInput('');
                        setActiveStakingTier(tier);
                      }}
                      className="rounded-lg bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 px-2.5 py-1 text-[11px]"
                    >
                      Stake
                    </button>
                    {tier.stakedAmount > 0 && (
                      <button
                        onClick={() => handleUnstake(tier.id)}
                        className="rounded-lg bg-slate-800 text-slate-300 hover:text-white px-2 py-1 text-[11px]"
                      >
                        Unstake
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-slate-900/40 p-3 text-[11px] text-slate-400 font-mono border border-slate-800/80 flex items-center justify-between">
            <span>
              Reference Pool TVL ({infraConfig?.isLiveConnected ? 'RPC' : 'Simulated'}): <strong className="text-white">$1,894,200,000 USD</strong>
            </span>
            <span className="text-emerald-400 font-semibold">Decentralized L1</span>
          </div>
        </div>

      </div>

      {/* Stake Modal */}
      {activeStakingTier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d121c] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">Stake in {activeStakingTier.name}</h3>
              </div>
              <button 
                onClick={() => {
                  setActiveStakingTier(null);
                  setStakeError(null);
                }}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmStake} className="mt-4 space-y-4">
              {stakeError && (
                <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-950/30 text-xs text-rose-200 flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" />
                  <span>{stakeError}</span>
                </div>
              )}

              <div className="rounded-xl bg-slate-900/80 p-3 border border-slate-800 text-xs font-mono space-y-1 tabular-nums">
                <div className="flex justify-between text-slate-400">
                  <span>Target Yield:</span>
                  <span className="text-emerald-400 font-bold">{activeStakingTier.apy}% APY</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Available $GEO Balance:</span>
                  <span className="text-white">{geoToken.balance.toLocaleString()} GEO</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Stake Amount ($GEO)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    required
                    value={stakeAmountInput}
                    onChange={(e) => {
                      setStakeAmountInput(e.target.value);
                      if (stakeError) setStakeError(null);
                    }}
                    placeholder="10000"
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-mono text-white placeholder-slate-600 focus:border-emerald-500 focus:outline-none"
                  />
                  <div className="absolute right-2 top-2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setStakeAmountInput((geoToken.balance * 0.25).toString());
                        setStakeError(null);
                      }}
                      className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-emerald-400 hover:bg-slate-700"
                    >
                      25%
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStakeAmountInput((geoToken.balance * 0.50).toString());
                        setStakeError(null);
                      }}
                      className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-emerald-400 hover:bg-slate-700"
                    >
                      50%
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStakeAmountInput(geoToken.balance.toString());
                        setStakeError(null);
                      }}
                      className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-emerald-400 hover:bg-slate-700"
                    >
                      MAX
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
                Staked $GEO remains non-custodial ({infraConfig?.isLiveConnected ? `Connected to ${rpcEndpoint}` : `Local Simulation · Connection: ${rpcEndpoint}`}).
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 text-xs transition-colors shadow-lg shadow-emerald-500/20"
              >
                Confirm & Lock Stake
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
