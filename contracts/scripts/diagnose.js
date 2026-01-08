const hre = require("hardhat");

async function main() {
  const NFT_ADDRESS = "0x00239a536990f506141350033cBdec9244CC9740";
  const WALLET_ADDRESS = "0xe68C17C8a4e782e27038d189E1fE8b3a4546c9b9";

  console.log("\n🔍 DIAGNOSTIC REPORT");
  console.log("==================");

  // Get NFT contract
  const MockNFT = await hre.ethers.getContractFactory("MockNFT");
  const nft = MockNFT.attach(NFT_ADDRESS);

  try {
    // Check wallet balance
    const balance = await hre.ethers.provider.getBalance(WALLET_ADDRESS);
    console.log(`\n💰 Wallet Balance: ${hre.ethers.formatEther(balance)} ETH`);

    if (balance < hre.ethers.parseEther("0.015")) {
      console.log("⚠️  WARNING: Low balance! Need at least 0.015 ETH (0.01 mint + 0.005 gas)");
    }

    // Check contract state
    const mintPrice = await nft.mintPrice();
    console.log(`\n📝 Contract Info:`);
    console.log(`   Mint Price: ${hre.ethers.formatEther(mintPrice)} ETH`);

    const MAX_SUPPLY = await nft.MAX_SUPPLY();
    console.log(`   Max Supply: ${MAX_SUPPLY.toString()}`);

    // Check total supply
    const totalSupply = await nft.totalSupply();
    console.log(`   Total Minted: ${totalSupply.toString()}`);

    if (totalSupply >= MAX_SUPPLY) {
      console.log("⚠️  ERROR: Max supply reached!");
    }

    // Check network
    const network = await hre.ethers.provider.getNetwork();
    console.log(`\n🌐 Network Info:`);
    console.log(`   Chain ID: ${network.chainId}`);
    console.log(`   Name: ${network.name}`);

    if (network.chainId !== 11155111n) {
      console.log("⚠️  WARNING: Not on Sepolia (chainId should be 11155111)");
    }

    // Try to estimate gas for mint
    console.log(`\n⛽ Testing Gas Estimation:`);
    try {
      const gasEstimate = await nft.mint.estimateGas({
        value: mintPrice,
        from: WALLET_ADDRESS
      });
      console.log(`   ✅ Gas Estimate: ${gasEstimate.toString()} units`);
      console.log(`   ✅ Mint should work!`);
    } catch (err) {
      console.log(`   ❌ Gas Estimation Failed:`);
      console.log(`   ${err.message}`);

      // Try to get the revert reason
      if (err.data) {
        console.log(`   Revert data: ${err.data}`);
      }
    }

  } catch (error) {
    console.error("\n❌ Error during diagnosis:", error.message);
  }

  console.log("\n==================\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
