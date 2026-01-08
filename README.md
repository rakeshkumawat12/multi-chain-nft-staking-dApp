# Multi-Chain NFT Staking dApp

## 🚀 Quick Start

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd nft-staking-dapp
   ```

2. **Install all dependencies**
   ```bash
   npm run install:all
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your configuration:
   ```env
   # EVM Configuration
   SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
   PRIVATE_KEY=your_private_key_here
   ETHERSCAN_API_KEY=your_etherscan_api_key

   # Solana Configuration
   SOLANA_RPC_URL=https://api.devnet.solana.com
   SOLANA_REWARD_ADDRESS=your_reward_address

   # Backend
   BACKEND_PORT=5000

   # Frontend
   VITE_BACKEND_URL=http://localhost:5000
   ```

### Development

1. **Deploy Smart Contracts** (First time only)
   ```bash
   cd contracts
   npm run deploy:sepolia
   ```

   Copy the deployed contract addresses to your `.env` file.

2. **Start Backend Server**
   ```bash
   npm run dev:backend
   ```

   Backend will run on `http://localhost:5000`

3. **Start Frontend Development Server**
   ```bash
   npm run dev:frontend
   ```

   Frontend will run on `http://localhost:5173`

4. **Run All in Parallel**
   ```bash
   npm run dev
   ```