const { expect } = require('chai');
const { ethers } = require('hardhat');
const { time, loadFixture } = require('@nomicfoundation/hardhat-network-helpers');

describe('NFTStaking', function () {
  async function deployContractsFixture() {
    const [owner, user1, user2, user3] = await ethers.getSigners();

    // Deploy RewardToken
    const RewardToken = await ethers.getContractFactory('RewardToken');
    const rewardToken = await RewardToken.deploy(owner.address);
    await rewardToken.waitForDeployment();

    // Deploy MockNFT
    const MockNFT = await ethers.getContractFactory('MockNFT');
    const mockNFT = await MockNFT.deploy(owner.address);
    await mockNFT.waitForDeployment();

    // Deploy NFTStaking
    const NFTStaking = await ethers.getContractFactory('NFTStaking');
    const nftStaking = await NFTStaking.deploy(
      await mockNFT.getAddress(),
      await rewardToken.getAddress(),
      owner.address
    );
    await nftStaking.waitForDeployment();

    // Authorize staking contract to mint rewards
    await rewardToken.authorizeMinter(await nftStaking.getAddress());

    // Transfer reward tokens to staking contract
    const rewardAmount = ethers.parseEther('100000');
    await rewardToken.transfer(await nftStaking.getAddress(), rewardAmount);

    // Mint NFTs for testing
    const mintPrice = await mockNFT.mintPrice();
    await mockNFT.connect(user1).mintBatch(3, { value: mintPrice * 3n });
    await mockNFT.connect(user2).mintBatch(2, { value: mintPrice * 2n });

    return { rewardToken, mockNFT, nftStaking, owner, user1, user2, user3 };
  }

  describe('Deployment', function () {
    it('Should set the correct NFT collection address', async function () {
      const { mockNFT, nftStaking } = await loadFixture(deployContractsFixture);
      expect(await nftStaking.nftCollection()).to.equal(await mockNFT.getAddress());
    });

    it('Should set the correct reward token address', async function () {
      const { rewardToken, nftStaking } = await loadFixture(deployContractsFixture);
      expect(await nftStaking.rewardToken()).to.equal(await rewardToken.getAddress());
    });

    it('Should set the correct owner', async function () {
      const { nftStaking, owner } = await loadFixture(deployContractsFixture);
      expect(await nftStaking.owner()).to.equal(owner.address);
    });

    it('Should have correct reward rate', async function () {
      const { nftStaking } = await loadFixture(deployContractsFixture);
      expect(await nftStaking.REWARD_RATE()).to.equal(ethers.parseEther('0.01'));
    });
  });

  describe('Staking', function () {
    it('Should allow user to stake NFT', async function () {
      const { mockNFT, nftStaking, user1 } = await loadFixture(deployContractsFixture);

      const tokenId = 0n;
      await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);

      await expect(nftStaking.connect(user1).stake(tokenId))
        .to.emit(nftStaking, 'Staked')
        .withArgs(user1.address, tokenId, await time.latest() + 1);

      expect(await mockNFT.ownerOf(tokenId)).to.equal(await nftStaking.getAddress());
      expect(await nftStaking.totalStaked()).to.equal(1);
    });

    it('Should revert when staking NFT not owned by user', async function () {
      const { nftStaking, user1, user2 } = await loadFixture(deployContractsFixture);

      const tokenId = 3n; // Owned by user2
      await expect(nftStaking.connect(user1).stake(tokenId))
        .to.be.revertedWithCustomError(nftStaking, 'NotTokenOwner');
    });

    it('Should revert when staking already staked NFT', async function () {
      const { mockNFT, nftStaking, user1 } = await loadFixture(deployContractsFixture);

      const tokenId = 0n;
      await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
      await nftStaking.connect(user1).stake(tokenId);

      await expect(nftStaking.connect(user1).stake(tokenId))
        .to.be.revertedWithCustomError(nftStaking, 'TokenAlreadyStaked');
    });

    it('Should allow batch staking', async function () {
      const { mockNFT, nftStaking, user1 } = await loadFixture(deployContractsFixture);

      const tokenIds = [0n, 1n, 2n];
      for (const tokenId of tokenIds) {
        await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
      }

      await nftStaking.connect(user1).stakeBatch(tokenIds);

      expect(await nftStaking.totalStaked()).to.equal(3);
      const stakedTokens = await nftStaking.getStakedTokens(user1.address);
      expect(stakedTokens.length).to.equal(3);
    });

    it('Should track staked tokens correctly', async function () {
      const { mockNFT, nftStaking, user1 } = await loadFixture(deployContractsFixture);

      const tokenId = 0n;
      await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
      await nftStaking.connect(user1).stake(tokenId);

      const stakedTokens = await nftStaking.getStakedTokens(user1.address);
      expect(stakedTokens).to.deep.equal([tokenId]);
    });
  });

  describe('Unstaking', function () {
    it('Should allow user to unstake NFT', async function () {
      const { mockNFT, nftStaking, user1 } = await loadFixture(deployContractsFixture);

      const tokenId = 0n;
      await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
      await nftStaking.connect(user1).stake(tokenId);

      await time.increase(3600); // 1 hour

      await expect(nftStaking.connect(user1).unstake(tokenId))
        .to.emit(nftStaking, 'Unstaked')
        .withArgs(user1.address, tokenId, await time.latest() + 1);

      expect(await mockNFT.ownerOf(tokenId)).to.equal(user1.address);
      expect(await nftStaking.totalStaked()).to.equal(0);
    });

    it('Should revert when unstaking NFT not staked by user', async function () {
      const { mockNFT, nftStaking, user1, user2 } = await loadFixture(deployContractsFixture);

      const tokenId = 0n;
      await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
      await nftStaking.connect(user1).stake(tokenId);

      await expect(nftStaking.connect(user2).unstake(tokenId))
        .to.be.revertedWithCustomError(nftStaking, 'NotTokenOwner');
    });

    it('Should transfer rewards when unstaking', async function () {
      const { mockNFT, rewardToken, nftStaking, user1 } = await loadFixture(
        deployContractsFixture
      );

      const tokenId = 0n;
      await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
      await nftStaking.connect(user1).stake(tokenId);

      const stakeDuration = 3600; // 1 hour
      await time.increase(stakeDuration);

      const balanceBefore = await rewardToken.balanceOf(user1.address);
      await nftStaking.connect(user1).unstake(tokenId);
      const balanceAfter = await rewardToken.balanceOf(user1.address);

      const expectedReward = BigInt(stakeDuration) * ethers.parseEther('0.01');
      expect(balanceAfter - balanceBefore).to.be.closeTo(expectedReward, ethers.parseEther('0.1'));
    });

    it('Should allow batch unstaking', async function () {
      const { mockNFT, nftStaking, user1 } = await loadFixture(deployContractsFixture);

      const tokenIds = [0n, 1n, 2n];
      for (const tokenId of tokenIds) {
        await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
      }
      await nftStaking.connect(user1).stakeBatch(tokenIds);

      await time.increase(3600);

      await nftStaking.connect(user1).unstakeBatch(tokenIds);

      expect(await nftStaking.totalStaked()).to.equal(0);
      for (const tokenId of tokenIds) {
        expect(await mockNFT.ownerOf(tokenId)).to.equal(user1.address);
      }
    });
  });

  describe('Rewards', function () {
    it('Should calculate rewards correctly', async function () {
      const { mockNFT, nftStaking, user1 } = await loadFixture(deployContractsFixture);

      const tokenId = 0n;
      await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
      await nftStaking.connect(user1).stake(tokenId);

      const stakeDuration = 3600; // 1 hour
      await time.increase(stakeDuration);

      const pendingRewards = await nftStaking.getPendingRewards(user1.address);
      const expectedReward = BigInt(stakeDuration) * ethers.parseEther('0.01');

      expect(pendingRewards).to.be.closeTo(expectedReward, ethers.parseEther('0.1'));
    });

    it('Should allow claiming rewards without unstaking', async function () {
      const { mockNFT, rewardToken, nftStaking, user1 } = await loadFixture(
        deployContractsFixture
      );

      const tokenId = 0n;
      await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
      await nftStaking.connect(user1).stake(tokenId);

      await time.increase(3600);

      const balanceBefore = await rewardToken.balanceOf(user1.address);
      await nftStaking.connect(user1).claimRewards();
      const balanceAfter = await rewardToken.balanceOf(user1.address);

      expect(balanceAfter).to.be.gt(balanceBefore);
      expect(await mockNFT.ownerOf(tokenId)).to.equal(await nftStaking.getAddress());
    });

    it('Should reset claim time after claiming', async function () {
      const { mockNFT, nftStaking, user1 } = await loadFixture(deployContractsFixture);

      const tokenId = 0n;
      await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
      await nftStaking.connect(user1).stake(tokenId);

      await time.increase(3600);
      await nftStaking.connect(user1).claimRewards();

      const pendingRewards = await nftStaking.getPendingRewards(user1.address);
      expect(pendingRewards).to.be.closeTo(0, ethers.parseEther('0.01'));
    });

    it('Should accumulate rewards across multiple NFTs', async function () {
      const { mockNFT, nftStaking, user1 } = await loadFixture(deployContractsFixture);

      const tokenIds = [0n, 1n];
      for (const tokenId of tokenIds) {
        await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
        await nftStaking.connect(user1).stake(tokenId);
      }

      await time.increase(3600);

      const pendingRewards = await nftStaking.getPendingRewards(user1.address);
      const expectedReward = BigInt(3600) * ethers.parseEther('0.01') * 2n;

      expect(pendingRewards).to.be.closeTo(expectedReward, ethers.parseEther('0.1'));
    });

    it('Should revert when claiming with no staked tokens', async function () {
      const { nftStaking, user1 } = await loadFixture(deployContractsFixture);

      await expect(nftStaking.connect(user1).claimRewards())
        .to.be.revertedWithCustomError(nftStaking, 'NoStakedTokens');
    });
  });

  describe('Pausable', function () {
    it('Should allow owner to pause', async function () {
      const { nftStaking, owner } = await loadFixture(deployContractsFixture);

      await nftStaking.connect(owner).pause();
      expect(await nftStaking.paused()).to.be.true;
    });

    it('Should allow owner to unpause', async function () {
      const { nftStaking, owner } = await loadFixture(deployContractsFixture);

      await nftStaking.connect(owner).pause();
      await nftStaking.connect(owner).unpause();
      expect(await nftStaking.paused()).to.be.false;
    });

    it('Should prevent staking when paused', async function () {
      const { mockNFT, nftStaking, owner, user1 } = await loadFixture(deployContractsFixture);

      await nftStaking.connect(owner).pause();

      const tokenId = 0n;
      await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);

      await expect(nftStaking.connect(user1).stake(tokenId))
        .to.be.revertedWithCustomError(nftStaking, 'EnforcedPause');
    });

    it('Should allow emergency unstake when paused', async function () {
      const { mockNFT, nftStaking, owner, user1 } = await loadFixture(deployContractsFixture);

      const tokenId = 0n;
      await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
      await nftStaking.connect(user1).stake(tokenId);

      await nftStaking.connect(owner).pause();

      await expect(nftStaking.connect(user1).emergencyUnstake(tokenId))
        .to.emit(nftStaking, 'EmergencyUnstake')
        .withArgs(user1.address, tokenId);

      expect(await mockNFT.ownerOf(tokenId)).to.equal(user1.address);
    });
  });

  describe('View Functions', function () {
    it('Should return correct staking info', async function () {
      const { mockNFT, nftStaking, user1 } = await loadFixture(deployContractsFixture);

      const tokenIds = [0n, 1n];
      for (const tokenId of tokenIds) {
        await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
        await nftStaking.connect(user1).stake(tokenId);
      }

      await time.increase(3600);

      const [stakedTokens, stakedAt, pendingRewards] = await nftStaking.getStakingInfo(
        user1.address
      );

      expect(stakedTokens.length).to.equal(2);
      expect(stakedAt.length).to.equal(2);
      expect(pendingRewards.length).to.equal(2);

      for (let i = 0; i < pendingRewards.length; i++) {
        expect(pendingRewards[i]).to.be.gt(0);
      }
    });

    it('Should return correct pending rewards for specific token', async function () {
      const { mockNFT, nftStaking, user1 } = await loadFixture(deployContractsFixture);

      const tokenId = 0n;
      await mockNFT.connect(user1).approve(await nftStaking.getAddress(), tokenId);
      await nftStaking.connect(user1).stake(tokenId);

      await time.increase(3600);

      const pendingRewards = await nftStaking.getPendingRewardsForToken(tokenId);
      const expectedReward = BigInt(3600) * ethers.parseEther('0.01');

      expect(pendingRewards).to.be.closeTo(expectedReward, ethers.parseEther('0.1'));
    });
  });

  describe('Admin Functions', function () {
    it('Should allow owner to emergency withdraw rewards', async function () {
      const { rewardToken, nftStaking, owner } = await loadFixture(deployContractsFixture);

      const contractBalance = await rewardToken.balanceOf(await nftStaking.getAddress());
      const ownerBalanceBefore = await rewardToken.balanceOf(owner.address);

      await nftStaking.connect(owner).emergencyWithdrawRewards(contractBalance);

      const ownerBalanceAfter = await rewardToken.balanceOf(owner.address);
      expect(ownerBalanceAfter - ownerBalanceBefore).to.equal(contractBalance);
    });

    it('Should revert when non-owner tries to pause', async function () {
      const { nftStaking, user1 } = await loadFixture(deployContractsFixture);

      await expect(nftStaking.connect(user1).pause())
        .to.be.revertedWithCustomError(nftStaking, 'OwnableUnauthorizedAccount');
    });
  });

  describe('Gas Optimization', function () {
    it('Should handle large batch operations efficiently', async function () {
      const { mockNFT, nftStaking, owner, user3 } = await loadFixture(deployContractsFixture);

      // Mint 10 NFTs
      const mintPrice = await mockNFT.mintPrice();
      await mockNFT.connect(user3).mintBatch(10, { value: mintPrice * 10n });

      // Approve all
      const stakingAddress = await nftStaking.getAddress();
      for (let i = 0; i < 10; i++) {
        await mockNFT.connect(user3).approve(stakingAddress, 5 + i);
      }

      // Batch stake
      const tokenIds = Array.from({ length: 10 }, (_, i) => 5 + i);
      const tx = await nftStaking.connect(user3).stakeBatch(tokenIds);
      const receipt = await tx.wait();

      console.log('      Gas used for staking 10 NFTs:', receipt.gasUsed.toString());
      expect(receipt.gasUsed).to.be.lt(1000000); // Should be reasonable
    });
  });
});
