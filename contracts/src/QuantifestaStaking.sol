// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable2Step.sol";

/**
 * @title QuantifestaStaking
 * @notice Non-custodial, fixed-reserve ERC-20 staking contract with transparent reward provenance.
 * @dev All staking rewards MUST be transferred from `rewardSource` via `safeTransferFrom`
 *      during `notifyRewardAmount`. User staked principal is strictly segregated from reward
 *      reserves even when `stakingToken == rewardsToken`.
 */
contract QuantifestaStaking is ReentrancyGuard, Ownable2Step {
    using SafeERC20 for IERC20;

    IERC20 public immutable stakingToken;
    IERC20 public immutable rewardsToken;
    address public immutable rewardSource;
    string public rewardSourceDescription;

    uint256 public periodFinish;
    uint256 public rewardRate;
    uint256 public rewardsDuration;
    uint256 public lastUpdateTime;
    uint256 public rewardPerTokenStored;

    mapping(address => uint256) public userRewardPerTokenPaid;
    mapping(address => uint256) public rewards;

    uint256 private _totalSupply;
    mapping(address => uint256) private _balances;

    event Staked(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);
    event RewardPaid(address indexed user, uint256 reward);
    event RewardFunded(address indexed source, uint256 reward, uint256 duration, uint256 periodFinish);

    constructor(
        address _owner,
        address _stakingToken,
        address _rewardsToken,
        address _rewardSource,
        string memory _rewardSourceDescription
    ) Ownable(_owner) {
        require(_stakingToken != address(0), "Staking: zero stakingToken");
        require(_rewardsToken != address(0), "Staking: zero rewardsToken");
        require(_rewardSource != address(0), "Staking: zero rewardSource");

        stakingToken = IERC20(_stakingToken);
        rewardsToken = IERC20(_rewardsToken);
        rewardSource = _rewardSource;
        rewardSourceDescription = _rewardSourceDescription;
    }

    function totalSupply() external view returns (uint256) {
        return _totalSupply;
    }

    function balanceOf(address account) external view returns (uint256) {
        return _balances[account];
    }

    /**
     * @notice Returns escrowed reward tokens available exclusively for staker rewards,
     *         subtracting staked user principal if stakingToken == rewardsToken.
     */
    function rewardPoolRemaining() public view returns (uint256) {
        uint256 bal = rewardsToken.balanceOf(address(this));
        if (address(rewardsToken) == address(stakingToken)) {
            return bal > _totalSupply ? bal - _totalSupply : 0;
        }
        return bal;
    }

    function lastTimeRewardApplicable() public view returns (uint256) {
        return block.timestamp < periodFinish ? block.timestamp : periodFinish;
    }

    function rewardPerToken() public view returns (uint256) {
        if (_totalSupply == 0) {
            return rewardPerTokenStored;
        }
        return
            rewardPerTokenStored +
            (((lastTimeRewardApplicable() - lastUpdateTime) * rewardRate * 1e18) / _totalSupply);
    }

    function earned(address account) public view returns (uint256) {
        return
            ((_balances[account] * (rewardPerToken() - userRewardPerTokenPaid[account])) / 1e18) +
            rewards[account];
    }

    modifier updateReward(address account) {
        rewardPerTokenStored = rewardPerToken();
        lastUpdateTime = lastTimeRewardApplicable();
        if (account != address(0)) {
            rewards[account] = earned(account);
            userRewardPerTokenPaid[account] = rewardPerTokenStored;
        }
        _;
    }

    function stake(uint256 amount) external nonReentrant updateReward(msg.sender) {
        require(amount > 0, "Staking: cannot stake 0");
        _totalSupply += amount;
        _balances[msg.sender] += amount;
        stakingToken.safeTransferFrom(msg.sender, address(this), amount);
        emit Staked(msg.sender, amount);
    }

    function withdraw(uint256 amount) public nonReentrant updateReward(msg.sender) {
        require(amount > 0, "Staking: cannot withdraw 0");
        require(_balances[msg.sender] >= amount, "Staking: insufficient staked balance");
        _totalSupply -= amount;
        _balances[msg.sender] -= amount;
        stakingToken.safeTransfer(msg.sender, amount);
        emit Withdrawn(msg.sender, amount);
    }

    function getReward() public nonReentrant updateReward(msg.sender) {
        uint256 reward = rewards[msg.sender];
        if (reward > 0) {
            uint256 available = rewardPoolRemaining();
            if (reward > available) {
                reward = available;
            }
            rewards[msg.sender] -= reward;
            rewardsToken.safeTransfer(msg.sender, reward);
            emit RewardPaid(msg.sender, reward);
        }
    }

    function exit() external {
        uint256 staked = _balances[msg.sender];
        if (staked > 0) {
            withdraw(staked);
        }
        getReward();
    }

    /**
     * @notice Pulls pre-minted reward tokens directly from the immutable `rewardSource`
     *         and schedules linear emission over `duration` seconds.
     */
    function notifyRewardAmount(uint256 reward, uint256 duration)
        external
        onlyOwner
        nonReentrant
        updateReward(address(0))
    {
        require(duration > 0, "Staking: zero duration");
        require(reward > 0, "Staking: zero reward");

        rewardsToken.safeTransferFrom(rewardSource, address(this), reward);

        if (block.timestamp >= periodFinish) {
            rewardRate = reward / duration;
        } else {
            uint256 remaining = periodFinish - block.timestamp;
            uint256 leftover = remaining * rewardRate;
            rewardRate = (reward + leftover) / duration;
        }

        rewardsDuration = duration;
        lastUpdateTime = block.timestamp;
        periodFinish = block.timestamp + duration;

        require(rewardRate > 0, "Staking: rewardRate zero");
        require(rewardRate * duration <= rewardPoolRemaining(), "Staking: reward exceeds escrow");

        emit RewardFunded(rewardSource, reward, duration, periodFinish);
    }
}
