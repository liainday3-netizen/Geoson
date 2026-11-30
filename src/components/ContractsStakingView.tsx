import React, { useMemo, useState } from 'react';
import { useReadContracts, useWaitForTransactionReceipt, useWriteContract } from 'wagmi';
import { formatUnits, isAddress, parseUnits } from 'viem';
import {
  Landmark,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { ERC20_ABI, QUANTIFESTA_STAKING_ABI } from '../config/contracts';
import { CHAIN_METADATA } from '../config/tokens';
import { SupportedChainId, TokenDefinition } from '../types/quantifesta';
import { AssetBadge, RealisticMediaFrame } from './AssetBadge';
import stakingReserveImg from '../assets/images/quantifesta_staking_reserve_1795798585350.jpg';

interface ContractsStakingViewProps {
  address?: `0x${string}`;
  isConnected: boolean;
  isSignerConnected: boolean;
  activeChainId: SupportedChainId;
  primaryToken?: TokenDefinition | null;
  onOpenWalletModal: () => void;
}

export const ContractsStakingView: React.FC<ContractsStakingViewProps> = ({
  address,
  isConnected,
  isSignerConnected,
  activeChainId,
  primaryToken = null,
  onOpenWalletModal,
}) => {
  const chainMeta = CHAIN_METADATA[activeChainId];
  const defaultTokenAddr = (import.meta.env.VITE_QFT_TOKEN_ADDRESS || primaryToken?.address || '') as string;
  const defaultStakingAddr = (import.meta.env.VITE_QFT_STAKING_ADDRESS || '') as string;

  const [tokenAddrInput, setTokenAddrInput] = useState<string>(defaultTokenAddr);
  const [stakingAddrInput, setStakingAddrInput] = useState<string>(defaultStakingAddr);
  const [stakeAmount, setStakeAmount] = useState<string>('');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  React.useEffect(() => {
    if (!tokenAddrInput.trim() && primaryToken?.address && activeChainId === 8453) {
      setTokenAddrInput(primaryToken.address);
    }
  }, [primaryToken?.address, activeChainId, tokenAddrInput]);

  const validTokenAddr = isAddress(tokenAddrInput.trim())
    ? (tokenAddrInput.trim() as `0x${string}`)
    : undefined;
  const validStakingAddr = isAddress(stakingAddrInput.trim())
    ? (stakingAddrInput.trim() as `0x${string}`)
    : undefined;

  // Read ERC-20 token metadata (name, symbol, decimals, totalSupply)
  const { data: tokenMetaReads, refetch: refetchTokenMeta } = useReadContracts({
    contracts: [
      { address: validTokenAddr, abi: ERC20_ABI, functionName: 'name', chainId: activeChainId },
      { address: validTokenAddr, abi: ERC20_ABI, functionName: 'symbol', chainId: activeChainId },
      { address: validTokenAddr, abi: ERC20_ABI, functionName: 'totalSupply', chainId: activeChainId },
      { address: validTokenAddr, abi: ERC20_ABI, functionName: 'decimals', chainId: activeChainId },
    ],
    query: { enabled: Boolean(validTokenAddr) },
  });

  // Read connected user token balance & staking allowance
  const { data: tokenUserReads, refetch: refetchTokenUser } = useReadContracts({
    contracts: [
      {
        address: validTokenAddr,
        abi: ERC20_ABI,
        functionName: 'balanceOf',
        args: [address as `0x${string}`],
        chainId: activeChainId,
      },
      {
        address: validTokenAddr,
        abi: ERC20_ABI,
        functionName: 'allowance',
        args: [address as `0x${string}`, validStakingAddr as `0x${string}`],
        chainId: activeChainId,
      },
    ],
    query: { enabled: Boolean(validTokenAddr && address && validStakingAddr) },
  });

  const { data: tokenBalanceOnlyRead, refetch: refetchTokenBalOnly } = useReadContracts({
    contracts: [
      {
        address: validTokenAddr,
        abi: ERC20_ABI,
        functionName: 'balanceOf',
        args: [address as `0x${string}`],
        chainId: activeChainId,
      },
    ],
    query: { enabled: Boolean(validTokenAddr && address && !validStakingAddr) },
  });

  // Read QuantifestaStaking contract state (Transparent Reward Source)
  const { data: stakingMetaReads, refetch: refetchStakingMeta } = useReadContracts({
    contracts: [
      { address: validStakingAddr, abi: QUANTIFESTA_STAKING_ABI, functionName: 'rewardSource', chainId: activeChainId },
      { address: validStakingAddr, abi: QUANTIFESTA_STAKING_ABI, functionName: 'rewardSourceDescription', chainId: activeChainId },
      { address: validStakingAddr, abi: QUANTIFESTA_STAKING_ABI, functionName: 'rewardPoolRemaining', chainId: activeChainId },
      { address: validStakingAddr, abi: QUANTIFESTA_STAKING_ABI, functionName: 'totalSupply', chainId: activeChainId },
      { address: validStakingAddr, abi: QUANTIFESTA_STAKING_ABI, functionName: 'rewardRate', chainId: activeChainId },
      { address: validStakingAddr, abi: QUANTIFESTA_STAKING_ABI, functionName: 'periodFinish', chainId: activeChainId },
    ],
    query: { enabled: Boolean(validStakingAddr) },
  });

  // Read user staked & earned balances
  const { data: stakingUserReads, refetch: refetchStakingUser } = useReadContracts({
    contracts: [
      {
        address: validStakingAddr,
        abi: QUANTIFESTA_STAKING_ABI,
        functionName: 'balanceOf',
        args: [address as `0x${string}`],
        chainId: activeChainId,
      },
      {
        address: validStakingAddr,
        abi: QUANTIFESTA_STAKING_ABI,
        functionName: 'earned',
        args: [address as `0x${string}`],
        chainId: activeChainId,
      },
    ],
    query: { enabled: Boolean(validStakingAddr && address) },
  });

  const tokenState = useMemo(() => {
    if (!validTokenAddr || !tokenMetaReads || tokenMetaReads[0]?.status !== 'success') return null;
    const totalSupply = tokenMetaReads[2]?.status === 'success' ? (tokenMetaReads[2].result as bigint) : 0n;
    const rawDecimals = tokenMetaReads[3]?.status === 'success' ? Number(tokenMetaReads[3].result) : 18;
    const decimals = Number.isFinite(rawDecimals) && rawDecimals > 0 ? rawDecimals : 18;
    const balSource = validStakingAddr ? tokenUserReads?.[0] : tokenBalanceOnlyRead?.[0];
    const userBal = address && balSource?.status === 'success' ? (balSource.result as bigint) : 0n;
    const allowance =
      address && validStakingAddr && tokenUserReads?.[1]?.status === 'success'
        ? (tokenUserReads[1].result as bigint)
        : 0n;
    return {
      name: String(tokenMetaReads[0].result),
      symbol: String(tokenMetaReads[1]?.result || 'ERC20'),
      decimals,
      totalSupply,
      userBal,
      allowance,
    };
  }, [validTokenAddr, tokenMetaReads, tokenUserReads, tokenBalanceOnlyRead, address, validStakingAddr]);

  const stakingState = useMemo(() => {
    if (!validStakingAddr || !stakingMetaReads || stakingMetaReads[0]?.status !== 'success') return null;
    return {
      rewardSource: String(stakingMetaReads[0].result),
      rewardSourceDescription:
        stakingMetaReads[1]?.status === 'success' ? String(stakingMetaReads[1].result) : '',
      rewardPoolRemaining:
        stakingMetaReads[2]?.status === 'success' ? (stakingMetaReads[2].result as bigint) : 0n,
      totalStaked: stakingMetaReads[3]?.status === 'success' ? (stakingMetaReads[3].result as bigint) : 0n,
      rewardRate: stakingMetaReads[4]?.status === 'success' ? (stakingMetaReads[4].result as bigint) : 0n,
      periodFinish: stakingMetaReads[5]?.status === 'success' ? Number(stakingMetaReads[5].result) : 0,
      userStaked:
        address && stakingUserReads?.[0]?.status === 'success' ? (stakingUserReads[0].result as bigint) : 0n,
      userEarned:
        address && stakingUserReads?.[1]?.status === 'success' ? (stakingUserReads[1].result as bigint) : 0n,
    };
  }, [validStakingAddr, stakingMetaReads, stakingUserReads, address]);

  const {
    writeContract,
    data: txHash,
    isPending: isWriting,
    error: writeError,
    reset: resetWrite,
  } = useWriteContract();

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: activeChainId,
  });

  React.useEffect(() => {
    if (isConfirmed) {
      refetchTokenMeta();
      refetchTokenUser();
      refetchTokenBalOnly();
      refetchStakingMeta();
      refetchStakingUser();
    }
  }, [isConfirmed, refetchTokenMeta, refetchTokenUser, refetchTokenBalOnly, refetchStakingMeta, refetchStakingUser]);

  const tokenDecimals = tokenState?.decimals ?? 18;

  const parsedStakeWei = useMemo(() => {
    try {
      const v = parseUnits(stakeAmount.trim() || '0', tokenDecimals);
      return v > 0n ? v : 0n;
    } catch {
      return 0n;
    }
  }, [stakeAmount, tokenDecimals]);

  const needsApproval = Boolean(tokenState && parsedStakeWei > 0n && tokenState.allowance < parsedStakeWei);

  const handleApproveStake = () => {
    if (!validTokenAddr || !validStakingAddr || parsedStakeWei <= 0n) return;
    setValidationError(null);
    resetWrite();
    writeContract({
      chainId: activeChainId,
      address: validTokenAddr,
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [validStakingAddr, parsedStakeWei],
    });
  };

  const handleStake = () => {
    if (!validStakingAddr || parsedStakeWei <= 0n) {
      setValidationError('Enter a valid positive amount to stake.');
      return;
    }
    setValidationError(null);
    resetWrite();
    writeContract({
      chainId: activeChainId,
      address: validStakingAddr,
      abi: QUANTIFESTA_STAKING_ABI,
      functionName: 'stake',
      args: [parsedStakeWei],
    });
  };

  const handleWithdraw = () => {
    if (!validStakingAddr) return;
    try {
      const amt = parseUnits(withdrawAmount.trim(), tokenDecimals);
      if (amt <= 0n) {
        setValidationError('Enter a valid positive amount to withdraw.');
        return;
      }
      setValidationError(null);
      resetWrite();
      writeContract({
        chainId: activeChainId,
        address: validStakingAddr,
        abi: QUANTIFESTA_STAKING_ABI,
        functionName: 'withdraw',
        args: [amt],
      });
    } catch {
      setValidationError('Invalid withdraw amount.');
    }
  };

  const handleClaimRewards = () => {
    if (!validStakingAddr) return;
    setValidationError(null);
    resetWrite();
    writeContract({
      chainId: activeChainId,
      address: validStakingAddr,
      abi: QUANTIFESTA_STAKING_ABI,
      functionName: 'getReward',
    });
  };

  const isContractConfigured = Boolean(validTokenAddr && validStakingAddr);

  return (
    <div className="space-y-6">
      {/* Phase 2 Contract Architecture Split Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 rounded-xl border border-[#1a2232] bg-[#0c111a] overflow-hidden items-stretch">
        <div className="lg:col-span-2 p-5 space-y-4 flex flex-col justify-between">
          <div>
            <h1 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <Landmark className="h-5 w-5 text-emerald-400" />
              <span>Phase 2: Fixed-Supply ERC-20 &amp; Pre-Funded Staking</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Smart contracts live in <span className="font-mono text-slate-200">contracts/src/QuantifestaToken.sol</span> (OpenZeppelin fixed 100M QFT supply, zero mint function) and <span className="font-mono text-slate-200">contracts/src/QuantifestaStaking.sol</span> (non-reentrant pool funded strictly from an immutable on-chain <span className="font-mono text-slate-200">rewardSource</span>).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                QuantifestaToken Address ({chainMeta.shortName})
              </label>
              <input
                type="text"
                value={tokenAddrInput}
                onChange={(e) => setTokenAddrInput(e.target.value)}
                placeholder="Contract not deployed — paste deployed 0x... token address"
                className="w-full rounded-lg border border-slate-800 bg-[#070a0f] px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                QuantifestaStaking Address ({chainMeta.shortName})
              </label>
              <input
                type="text"
                value={stakingAddrInput}
                onChange={(e) => setStakingAddrInput(e.target.value)}
                placeholder="Contract not deployed — paste deployed 0x... staking address"
                className="w-full rounded-lg border border-slate-800 bg-[#070a0f] px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {!isContractConfigured && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-950/20 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong>Staking Contract Unconfigured on {chainMeta.name}:</strong>{' '}
                {validTokenAddr
                  ? `Token contract (${tokenState?.symbol || 'ERC-20'}) resolved below. Set VITE_QFT_STAKING_ADDRESS or paste your deployed staking pool address to enable stake & claim actions.`
                  : 'Set I_TOKEN_ADDRESS / VITE_QFT_TOKEN_ADDRESS and VITE_QFT_STAKING_ADDRESS, or paste deployed 0x contract addresses above.'}{' '}
                Quantifesta never fabricates staking APYs or token balances.
              </div>
            </div>
          )}
        </div>

        <div className="relative min-h-[180px] border-t lg:border-t-0 lg:border-l border-[#1a2232]">
          <RealisticMediaFrame
            src={stakingReserveImg}
            alt="Precision dark obsidian steel reserve blocks and emerald glass"
            fallbackTitle="Fixed-Reserve Staking"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070a0f]/85 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 text-[11px] font-mono text-slate-200">
            ERC-20 On-Chain Verification · Pre-Funded Escrow
          </div>
        </div>
      </div>

      {/* On-Chain Readouts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Token Card */}
        <div className="rounded-xl border border-[#1a2232] bg-[#0c111a] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#1a2232] pb-3">
            <div className="flex items-center gap-2.5">
              <AssetBadge symbol={tokenState?.symbol || primaryToken?.symbol || 'QFT'} size="sm" />
              <h2 className="text-sm font-bold text-white">
                {tokenState ? `${tokenState.name} (${tokenState.symbol})` : 'ERC-20 Token Contract'}
              </h2>
            </div>
            {validTokenAddr && (
              <a
                href={`${chainMeta.explorerBaseUrl}/token/${validTokenAddr}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 hover:underline"
              >
                <span>Explorer</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {tokenState ? (
            <div className="space-y-2.5 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">Token Name / Symbol</span>
                <span className="font-mono text-white">{tokenState.name} ({tokenState.symbol})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Decimals</span>
                <span className="font-mono text-white">{tokenState.decimals}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">On-Chain Total Supply</span>
                <span className="font-mono text-white">
                  {Number(formatUnits(tokenState.totalSupply, tokenState.decimals)).toLocaleString()} {tokenState.symbol}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#1a2232] pt-2.5">
                <span className="text-slate-400">Your Wallet Balance</span>
                <span className="font-mono font-bold text-white">
                  {isConnected
                    ? `${Number(formatUnits(tokenState.userBal, tokenState.decimals)).toLocaleString()} ${tokenState.symbol}`
                    : 'Not connected'}
                </span>
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-slate-400">
              {validTokenAddr
                ? `Unable to read ERC-20 state at ${validTokenAddr} on ${chainMeta.name}.`
                : 'Awaiting ERC-20 contract address (I_TOKEN_ADDRESS or VITE_QFT_TOKEN_ADDRESS).'}
            </div>
          )}
        </div>

        {/* Staking Card */}
        <div className="rounded-xl border border-[#1a2232] bg-[#0c111a] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#1a2232] pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white">QuantifestaStaking (Auditable Reward Source)</h2>
            </div>
            {validStakingAddr && (
              <a
                href={`${chainMeta.explorerBaseUrl}/address/${validStakingAddr}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 hover:underline"
              >
                <span>Explorer</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {stakingState ? (
            <div className="space-y-2.5 text-xs tabular-nums">
              <div className="rounded-lg border border-emerald-500/25 bg-[#070a0f] p-3 space-y-1">
                <div className="text-[11px] font-semibold text-emerald-400">On-Chain Reward Source Disclosure</div>
                <div className="text-slate-200">{stakingState.rewardSourceDescription || 'Pre-minted Treasury Allocation'}</div>
                <div className="font-mono text-[11px] text-slate-400 break-all">
                  rewardSource(): {stakingState.rewardSource}
                </div>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-400">Reward Pool Escrowed Remaining</span>
                <span className="font-mono text-white">
                  {Number(formatUnits(stakingState.rewardPoolRemaining, tokenDecimals)).toLocaleString()} {tokenState?.symbol || 'Token'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Staked in Pool</span>
                <span className="font-mono text-white">
                  {Number(formatUnits(stakingState.totalStaked, tokenDecimals)).toLocaleString()} {tokenState?.symbol || 'Token'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Emission Rate</span>
                <span className="font-mono text-slate-300">
                  {Number(formatUnits(stakingState.rewardRate, tokenDecimals)).toFixed(6)} {tokenState?.symbol || 'Token'} / sec
                </span>
              </div>
              <div className="flex justify-between border-t border-[#1a2232] pt-2.5">
                <span className="text-slate-400">Your Staked / Claimable Earned</span>
                <span className="font-mono font-bold text-emerald-400">
                  {isConnected
                    ? `${Number(formatUnits(stakingState.userStaked, tokenDecimals)).toLocaleString()} staked · ${Number(formatUnits(stakingState.userEarned, tokenDecimals)).toFixed(4)} earned`
                    : 'Not connected'}
                </span>
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-slate-400">
              {validStakingAddr
                ? `Unable to read QuantifestaStaking state at ${validStakingAddr} on ${chainMeta.name}.`
                : 'Awaiting deployed QuantifestaStaking contract address.'}
            </div>
          )}
        </div>
      </div>

      {/* Staking Actions */}
      {stakingState && tokenState && (
        <div className="rounded-xl border border-[#1a2232] bg-[#0c111a] p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">Execute Staking Actions</h3>

          {!isSignerConnected ? (
            <button
              type="button"
              onClick={onOpenWalletModal}
              className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-4 py-2 text-xs transition-colors"
            >
              {isConnected ? 'Connect Signer Wallet to Stake or Claim (Watch-Only)' : 'Connect Wallet to Stake or Claim'}
            </button>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Stake */}
              <div className="rounded-lg border border-slate-800 bg-[#070a0f] p-4 space-y-3">
                <div className="text-xs font-semibold text-white">Stake {tokenState.symbol}</div>
                <input
                  type="text"
                  value={stakeAmount}
                  onChange={(e) => setStakeAmount(e.target.value)}
                  placeholder="Amount (e.g. 100)"
                  className="w-full rounded-lg border border-slate-800 bg-[#0c111a] px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none tabular-nums"
                />
                {needsApproval ? (
                  <button
                    type="button"
                    onClick={handleApproveStake}
                    disabled={isWriting || isConfirming}
                    className="w-full rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold py-2 text-xs disabled:opacity-50"
                  >
                    Approve {tokenState.symbol}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStake}
                    disabled={isWriting || isConfirming || parsedStakeWei <= 0n}
                    className="w-full rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2 text-xs disabled:opacity-50"
                  >
                    Stake Tokens
                  </button>
                )}
              </div>

              {/* Withdraw */}
              <div className="rounded-lg border border-slate-800 bg-[#070a0f] p-4 space-y-3">
                <div className="text-xs font-semibold text-white">Withdraw Staked {tokenState.symbol}</div>
                <input
                  type="text"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="Amount to withdraw"
                  className="w-full rounded-lg border border-slate-800 bg-[#0c111a] px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none tabular-nums"
                />
                <button
                  type="button"
                  onClick={handleWithdraw}
                  disabled={isWriting || isConfirming}
                  className="w-full rounded-lg border border-slate-700 bg-[#0c111a] hover:border-slate-500 text-white font-semibold py-2 text-xs disabled:opacity-50"
                >
                  Withdraw
                </button>
              </div>

              {/* Claim */}
              <div className="rounded-lg border border-slate-800 bg-[#070a0f] p-4 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-xs font-semibold text-white">Claim Earned Rewards</div>
                  <div className="mt-2 font-mono text-lg font-bold text-emerald-400 tabular-nums">
                    {Number(formatUnits(stakingState.userEarned, tokenDecimals)).toFixed(6)} {tokenState.symbol}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClaimRewards}
                  disabled={isWriting || isConfirming || stakingState.userEarned <= 0n}
                  className="w-full rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2 text-xs disabled:opacity-40"
                >
                  Claim Rewards
                </button>
              </div>
            </div>
          )}

          {(validationError || writeError) && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
              {validationError || writeError?.message.split('\n')[0]}
            </div>
          )}

          {txHash && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs text-emerald-200 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span>{isConfirmed ? 'Staking transaction confirmed!' : 'Submitted to Base...'}</span>
              </span>
              <a
                href={`${chainMeta.explorerBaseUrl}/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono underline inline-flex items-center gap-1"
              >
                <span>{txHash.slice(0, 12)}...</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
