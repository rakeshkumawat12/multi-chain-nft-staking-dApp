import axios from 'axios';
import { BACKEND_URL } from '../config/contracts';

const api = axios.create({
  baseURL: BACKEND_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.error || error.message || 'An error occurred';
    return Promise.reject(new Error(message));
  }
);

// Solana API endpoints
export const solanaAPI = {
  stake: (walletAddress, transactionSignature) =>
    api.post('/api/solana/stake', { walletAddress, transactionSignature }),

  getStakingInfo: (walletAddress) => api.get(`/api/solana/staking/${walletAddress}`),

  claimRewards: (walletAddress, transactionSignature) =>
    api.post('/api/solana/claim', { walletAddress, transactionSignature }),

  unstake: (walletAddress, transactionSignature, stakeId) =>
    api.post('/api/solana/unstake', { walletAddress, transactionSignature, stakeId }),

  getBalance: (walletAddress) => api.get(`/api/solana/balance/${walletAddress}`),

  getClaimHistory: (walletAddress) => api.get(`/api/solana/claims/${walletAddress}`),
};

export default api;
