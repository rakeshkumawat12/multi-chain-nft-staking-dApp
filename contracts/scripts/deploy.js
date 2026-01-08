const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log('🚀 Starting deployment...\n');

  const [deployer] = await ethers.getSigners();
  console.log('📍 Deploying contracts with account:', deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log('💰 Account balance:', ethers.formatEther(balance), 'ETH\n');

  // Deploy RewardToken
  console.log('📜 Deploying RewardToken...');
  const RewardToken = await ethers.getContractFactory('RewardToken');
  const rewardToken = await RewardToken.deploy(deployer.address);
  await rewardToken.waitForDeployment();
  const rewardTokenAddress = await rewardToken.getAddress();
  console.log('✅ RewardToken deployed to:', rewardTokenAddress);

  // Deploy MockNFT
  console.log('\n📜 Deploying MockNFT...');
  const MockNFT = await ethers.getContractFactory('MockNFT');
  const mockNFT = await MockNFT.deploy(deployer.address);
  await mockNFT.waitForDeployment();
  const mockNFTAddress = await mockNFT.getAddress();
  console.log('✅ MockNFT deployed to:', mockNFTAddress);

  // Deploy NFTStaking
  console.log('\n📜 Deploying NFTStaking...');
  const NFTStaking = await ethers.getContractFactory('NFTStaking');
  const nftStaking = await NFTStaking.deploy(
    mockNFTAddress,
    rewardTokenAddress,
    deployer.address
  );
  await nftStaking.waitForDeployment();
  const nftStakingAddress = await nftStaking.getAddress();
  console.log('✅ NFTStaking deployed to:', nftStakingAddress);

  // Authorize NFTStaking contract to mint reward tokens
  console.log('\n🔐 Authorizing NFTStaking contract to mint rewards...');
  const authTx = await rewardToken.authorizeMinter(nftStakingAddress);
  await authTx.wait();
  console.log('✅ NFTStaking authorized as minter');

  // Transfer reward tokens to staking contract
  console.log('\n💸 Transferring reward tokens to staking contract...');
  const transferAmount = ethers.parseEther('100000'); // 100k tokens
  const transferTx = await rewardToken.transfer(nftStakingAddress, transferAmount);
  await transferTx.wait();
  console.log('✅ Transferred', ethers.formatEther(transferAmount), 'SRT tokens');

  // Save deployment addresses
  const deployment = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      RewardToken: rewardTokenAddress,
      MockNFT: mockNFTAddress,
      NFTStaking: nftStakingAddress,
    },
  };

  const deploymentsDir = path.join(__dirname, '../deployments');
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const filename = `deployment-${deployment.network}-${Date.now()}.json`;
  const filepath = path.join(deploymentsDir, filename);
  fs.writeFileSync(filepath, JSON.stringify(deployment, null, 2));

  // Also save as latest
  const latestFilepath = path.join(deploymentsDir, `deployment-${deployment.network}-latest.json`);
  fs.writeFileSync(latestFilepath, JSON.stringify(deployment, null, 2));

  console.log('\n📄 Deployment info saved to:', filepath);

  // Display summary
  console.log('\n' + '='.repeat(60));
  console.log('📋 DEPLOYMENT SUMMARY');
  console.log('='.repeat(60));
  console.log('Network:', deployment.network);
  console.log('Chain ID:', deployment.chainId);
  console.log('Deployer:', deployment.deployer);
  console.log('\n📝 Contract Addresses:');
  console.log('  RewardToken:', rewardTokenAddress);
  console.log('  MockNFT:', mockNFTAddress);
  console.log('  NFTStaking:', nftStakingAddress);
  console.log('='.repeat(60));

  console.log('\n💡 Next steps:');
  console.log('  1. Update your .env file with the contract addresses');
  console.log('  2. Verify contracts on Etherscan:');
  console.log('     npm run verify:sepolia');
  console.log('  3. Mint test NFTs for testing:');
  console.log('     npx hardhat run scripts/mint-nfts.js --network sepolia');
  console.log('\n✨ Deployment complete!\n');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  });
