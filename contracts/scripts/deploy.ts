import { ethers, network } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  const rewardSourceAddress = process.env.REWARD_SOURCE_ADDRESS || deployer.address;

  console.log(`Deploying Quantifesta contracts to network: ${network.name}`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`Reward Source: ${rewardSourceAddress}`);

  const Token = await ethers.getContractFactory("QuantifestaToken");
  const token = await Token.deploy(rewardSourceAddress);
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();

  const Staking = await ethers.getContractFactory("QuantifestaStaking");
  const staking = await Staking.deploy(
    deployer.address,
    tokenAddress,
    tokenAddress,
    rewardSourceAddress,
    "Pre-minted Treasury Staking Reserve (Fixed Supply QFT)"
  );
  await staking.waitForDeployment();
  const stakingAddress = await staking.getAddress();

  console.log(`QuantifestaToken deployed:   ${tokenAddress}`);
  console.log(`QuantifestaStaking deployed: ${stakingAddress}`);

  // If rewardSource is the deployer, fund initial 30-day testnet reward epoch (500,000 QFT)
  if (rewardSourceAddress.toLowerCase() === deployer.address.toLowerCase()) {
    const initialReward = ethers.parseEther("500000");
    const duration = 30 * 24 * 60 * 60;
    const approveTx = await token.approve(stakingAddress, initialReward);
    await approveTx.wait();
    const fundTx = await staking.notifyRewardAmount(initialReward, duration);
    await fundTx.wait();
    console.log(`Funded 500,000 QFT rewards for 30 days from ${rewardSourceAddress}`);
  } else {
    console.log(
      `Note: rewardSource (${rewardSourceAddress}) must approve ${stakingAddress} and owner must call notifyRewardAmount.`
    );
  }

  console.log("\nAdd these to root .env to wire the Quantifesta web UI:");
  console.log(`VITE_QFT_TOKEN_ADDRESS=${tokenAddress}`);
  console.log(`VITE_QFT_STAKING_ADDRESS=${stakingAddress}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
