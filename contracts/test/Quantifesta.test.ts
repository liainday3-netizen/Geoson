import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("Quantifesta Token & Staking Suite", function () {
  const TOTAL_SUPPLY = ethers.parseEther("100000000"); // 100M fixed
  const REWARD_AMOUNT = ethers.parseEther("1000000"); // 1M rewards
  const DURATION = 30 * 24 * 60 * 60; // 30 days

  async function deployFixture() {
    const [deployer, rewardSource, alice, bob] = await ethers.getSigners();

    const Token = await ethers.getContractFactory("QuantifestaToken");
    const token = await Token.deploy(rewardSource.address);
    await token.waitForDeployment();

    const Staking = await ethers.getContractFactory("QuantifestaStaking");
    const staking = await Staking.deploy(
      deployer.address,
      await token.getAddress(),
      await token.getAddress(),
      rewardSource.address,
      "Pre-minted Treasury Staking Reserve (10% Fixed Supply Allocation)"
    );
    await staking.waitForDeployment();

    // Transfer staking capital to Alice & Bob from pre-minted holder
    await token.connect(rewardSource).transfer(alice.address, ethers.parseEther("50000"));
    await token.connect(rewardSource).transfer(bob.address, ethers.parseEther("50000"));

    return { deployer, rewardSource, alice, bob, token, staking };
  }

  it("enforces fixed 100M total supply with zero mint function", async function () {
    const { rewardSource, token } = await deployFixture();
    expect(await token.totalSupply()).to.equal(TOTAL_SUPPLY);
    expect(await token.balanceOf(rewardSource.address)).to.equal(
      TOTAL_SUPPLY - ethers.parseEther("100000")
    );
    // Verify ABI has no mint function
    const mintFrag = token.interface.fragments.find(
      (f: any) => f.type === "function" && f.name === "mint"
    );
    expect(mintFrag).to.equal(undefined);
  });

  it("displays transparent rewardSource and segregating staked principal from reward pool", async function () {
    const { deployer, rewardSource, alice, token, staking } = await deployFixture();
    const stakingAddr = await staking.getAddress();

    expect(await staking.rewardSource()).to.equal(rewardSource.address);
    expect(await staking.rewardSourceDescription()).to.contain("Pre-minted Treasury");

    // Fund 1,000,000 QFT from rewardSource
    await token.connect(rewardSource).approve(stakingAddr, REWARD_AMOUNT);
    await staking.connect(deployer).notifyRewardAmount(REWARD_AMOUNT, DURATION);

    expect(await staking.rewardPoolRemaining()).to.equal(REWARD_AMOUNT);

    // Alice stakes 10,000 QFT (same token as rewardsToken)
    const stakeAmt = ethers.parseEther("10000");
    await token.connect(alice).approve(stakingAddr, stakeAmt);
    await staking.connect(alice).stake(stakeAmt);

    expect(await staking.totalSupply()).to.equal(stakeAmt);
    // rewardPoolRemaining MUST NOT count Alice's 10,000 QFT principal!
    expect(await staking.rewardPoolRemaining()).to.equal(REWARD_AMOUNT);

    // Advance half duration (~15 days)
    await time.increase(DURATION / 2);

    const earned = await staking.earned(alice.address);
    expect(earned).to.be.closeTo(REWARD_AMOUNT / 2n, ethers.parseEther("10"));

    // Exit returns full principal + accrued reward
    await staking.connect(alice).exit();
    expect(await staking.balanceOf(alice.address)).to.equal(0n);
    expect(await token.balanceOf(alice.address)).to.be.gt(ethers.parseEther("50000"));
  });

  it("reverts notifyRewardAmount from non-owner or without rewardSource allowance", async function () {
    const { alice, deployer, staking } = await deployFixture();
    await expect(
      staking.connect(alice).notifyRewardAmount(REWARD_AMOUNT, DURATION)
    ).to.be.reverted;
    await expect(
      staking.connect(deployer).notifyRewardAmount(REWARD_AMOUNT, DURATION)
    ).to.be.reverted;
  });
});
