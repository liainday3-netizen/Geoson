// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/QuantifestaToken.sol";
import "../src/QuantifestaStaking.sol";

contract QuantifestaTest is Test {
    QuantifestaToken public token;
    QuantifestaStaking public staking;

    address public deployer = address(0x1);
    address public rewardSource = address(0x2);
    address public alice = address(0x3);

    uint256 constant REWARD_AMOUNT = 1_000_000 ether;
    uint256 constant DURATION = 30 days;

    function setUp() public {
        vm.startPrank(deployer);
        token = new QuantifestaToken(rewardSource);
        staking = new QuantifestaStaking(
            deployer,
            address(token),
            address(token),
            rewardSource,
            "Pre-minted Treasury Staking Reserve"
        );
        vm.stopPrank();

        vm.prank(rewardSource);
        token.transfer(alice, 25_000 ether);
    }

    function testFixedTotalSupply() public view {
        assertEq(token.totalSupply(), 100_000_000 ether);
        assertEq(token.balanceOf(rewardSource), 100_000_000 ether - 25_000 ether);
    }

    function testStakeAndRewardSourceAccounting() public {
        vm.prank(rewardSource);
        token.approve(address(staking), REWARD_AMOUNT);

        vm.prank(deployer);
        staking.notifyRewardAmount(REWARD_AMOUNT, DURATION);

        assertEq(staking.rewardPoolRemaining(), REWARD_AMOUNT);
        assertEq(staking.rewardSource(), rewardSource);

        vm.startPrank(alice);
        token.approve(address(staking), 10_000 ether);
        staking.stake(10_000 ether);
        vm.stopPrank();

        // Staking token == rewardsToken must never inflate rewardPoolRemaining
        assertEq(staking.rewardPoolRemaining(), REWARD_AMOUNT);
        assertEq(staking.totalSupply(), 10_000 ether);

        vm.warp(block.timestamp + 15 days);
        uint256 accrued = staking.earned(alice);
        assertApproxEqAbs(accrued, REWARD_AMOUNT / 2, 10 ether);

        vm.prank(alice);
        staking.exit();
        assertEq(staking.balanceOf(alice), 0);
        assertGt(token.balanceOf(alice), 25_000 ether);
    }

    function testRevertIfRewardNotApprovedFromSource() public {
        vm.prank(deployer);
        vm.expectRevert();
        staking.notifyRewardAmount(REWARD_AMOUNT, DURATION);
    }
}
