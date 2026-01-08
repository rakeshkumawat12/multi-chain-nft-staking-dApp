const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log('🎨 Starting NFT minting...\n');

  const [minter] = await ethers.getSigners();
  console.log('Minting with account:', minter.address);

  // Load deployment info
  const network = hre.network.name;
  const deploymentPath = path.join(
    __dirname,
    '../deployments',
    `deployment-${network}-latest.json`
  );

  if (!fs.existsSync(deploymentPath)) {
    console.error('❌ Deployment file not found');
    console.error('Please deploy contracts first: npm run deploy:sepolia');
    process.exit(1);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
  const mockNFTAddress = deployment.contracts.MockNFT;

  console.log('MockNFT address:', mockNFTAddress);

  const MockNFT = await ethers.getContractFactory('MockNFT');
  const mockNFT = MockNFT.attach(mockNFTAddress);

  // Get mint price
  const mintPrice = await mockNFT.mintPrice();
  console.log('Mint price:', ethers.formatEther(mintPrice), 'ETH');

  // Mint 5 NFTs for testing
  const quantity = 5;
  const totalCost = mintPrice * BigInt(quantity);

  console.log(`\n🎨 Minting ${quantity} NFTs...`);
  console.log('Total cost:', ethers.formatEther(totalCost), 'ETH');

  const tx = await mockNFT.mintBatch(quantity, { value: totalCost });
  console.log('Transaction hash:', tx.hash);

  const receipt = await tx.wait();
  console.log('✅ Minted successfully!');
  console.log('Gas used:', receipt.gasUsed.toString());

  // Get minted token IDs from events
  const transferEvents = receipt.logs.filter(
    (log) => log.topics[0] === ethers.id('Transfer(address,address,uint256)')
  );

  console.log('\n📋 Minted Token IDs:');
  transferEvents.forEach((event, index) => {
    const tokenId = BigInt(event.topics[3]);
    console.log(`  ${index + 1}. Token ID: ${tokenId}`);
  });

  // Get total balance
  const balance = await mockNFT.balanceOf(minter.address);
  console.log('\n💼 Your total NFT balance:', balance.toString());

  console.log('\n✨ Minting complete!');
  console.log('\n💡 You can now stake these NFTs using the dApp interface.');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Minting failed:', error);
    process.exit(1);
  });
