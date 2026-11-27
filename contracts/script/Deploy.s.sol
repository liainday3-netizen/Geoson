// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/QuantifestaToken.sol";
import "../src/QuantifestaStaking.sol";

contract DeployQuantifesta is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerKey);
        address rewardSource = vm.envOr("REWARD_SOURCE_ADDRESS", deployer);

        vm.startBroadcast(deployerKey);

        QuantifestaToken token = new QuantifestaToken(rewardSource);
        QuantifestaStaking staking = new QuantifestaStaking(
            deployer,
            address(token),
            address(token),
            rewardSource,
            "Pre-minted Treasury Staking Reserve (Fixed Supply QFT)"
        );

        if (rewardSource == deployer) {
            uint256 initialReward = 500_000 ether;
            token.approve(address(staking), initialReward);
            staking.notifyRewardAmount(initialReward, 30 days);
        }

        vm.stopBroadcast();

        console2.log("QuantifestaToken deployed:", address(token));
        console2.log("QuantifestaStaking deployed:", address(staking));
    }
}
