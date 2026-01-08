export const CONTRACTS = {
  SEPOLIA: {
    NFT: import.meta.env.VITE_NFT_CONTRACT_ADDRESS || '',
    STAKING: import.meta.env.VITE_STAKING_CONTRACT_ADDRESS || '',
    REWARD_TOKEN: import.meta.env.VITE_REWARD_TOKEN_ADDRESS || '',
  },
};

export const NETWORKS = {
  SEPOLIA: {
    chainId: 11155111,
    name: 'Sepolia',
    rpcUrl: import.meta.env.VITE_SEPOLIA_RPC_URL || 'https://eth-sepolia.g.alchemy.com/v2/KEY',
    blockExplorer: 'https://sepolia.etherscan.io',
  },
  SOLANA_DEVNET: {
    name: 'Solana Devnet',
    rpcUrl: import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.devnet.solana.com',
    blockExplorer: 'https://explorer.solana.com',
  },
};

export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
export const SOLANA_REWARD_ADDRESS = import.meta.env.VITE_SOLANA_REWARD_ADDRESS || '';
