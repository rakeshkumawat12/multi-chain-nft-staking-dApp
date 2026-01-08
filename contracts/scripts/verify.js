const { run } = require('hardhat');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log('🔍 Starting contract verification...\n');

  // Load deployment info
  const network = hre.network.name;
  const deploymentPath = path.join(
    __dirname,
    '../deployments',
    `deployment-${network}-latest.json`
  );

  if (!fs.existsSync(deploymentPath)) {
    console.error('❌ Deployment file not found:', deploymentPath);
    console.error('Please deploy contracts first.');
    process.exit(1);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
  const { contracts } = deployment;

  console.log('📋 Verifying contracts on network:', network);
  console.log('Deployer:', deployment.deployer);
  console.log();

  // Verify RewardToken
  try {
    console.log('🔍 Verifying RewardToken...');
    await run('verify:verify', {
      address: contracts.RewardToken,
      constructorArguments: [deployment.deployer],
    });
    console.log('✅ RewardToken verified\n');
  } catch (error) {
    if (error.message.includes('Already Verified')) {
      console.log('ℹ️  RewardToken already verified\n');
    } else {
      console.error('❌ RewardToken verification failed:', error.message, '\n');
    }
  }

  // Verify MockNFT
  try {
    console.log('🔍 Verifying MockNFT...');
    await run('verify:verify', {
      address: contracts.MockNFT,
      constructorArguments: [deployment.deployer],
    });
    console.log('✅ MockNFT verified\n');
  } catch (error) {
    if (error.message.includes('Already Verified')) {
      console.log('ℹ️  MockNFT already verified\n');
    } else {
      console.error('❌ MockNFT verification failed:', error.message, '\n');
    }
  }

  // Verify NFTStaking
  try {
    console.log('🔍 Verifying NFTStaking...');
    await run('verify:verify', {
      address: contracts.NFTStaking,
      constructorArguments: [
        contracts.MockNFT,
        contracts.RewardToken,
        deployment.deployer,
      ],
    });
    console.log('✅ NFTStaking verified\n');
  } catch (error) {
    if (error.message.includes('Already Verified')) {
      console.log('ℹ️  NFTStaking already verified\n');
    } else {
      console.error('❌ NFTStaking verification failed:', error.message, '\n');
    }
  }

  console.log('✨ Verification complete!\n');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Verification failed:', error);
    process.exit(1);
  });
