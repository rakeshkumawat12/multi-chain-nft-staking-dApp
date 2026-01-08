import { useState, useEffect, useCallback } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import {
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import { solanaAPI } from '../services/api';
import { SOLANA_REWARD_ADDRESS } from '../config/contracts';
import toast from 'react-hot-toast';

const STAKING_FEE = 0.001; // SOL
const REWARD_AMOUNT = 0.0005; // SOL

export const useSolanaStaking = () => {
  const { connection } = useConnection();
  const { publicKey, signTransaction, sendTransaction } = useWallet();
  const [balance, setBalance] = useState(0);
  const [stakingInfo, setStakingInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [claimHistory, setClaimHistory] = useState([]);

  // Fetch balancee
  const fetchBalance = useCallback(async () => {
    if (!publicKey) return;

    try {
      const bal = await connection.getBalance(publicKey);
      setBalance(bal / LAMPORTS_PER_SOL);
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  }, [publicKey, connection]);

  // Fetch staking info from backend
  const fetchStakingInfo = useCallback(async () => {
    if (!publicKey) return;

    try {
      const response = await solanaAPI.getStakingInfo(publicKey.toString());
      setStakingInfo(response.data);
    } catch (error) {
      console.error('Error fetching staking info:', error);
      setStakingInfo(null);
    }
  }, [publicKey]);

  // Fetch claim history
  const fetchClaimHistory = useCallback(async () => {
    if (!publicKey) return;

    try {
      const response = await solanaAPI.getClaimHistory(publicKey.toString());
      setClaimHistory(response.data.claims);
    } catch (error) {
      console.error('Error fetching claim history:', error);
    }
  }, [publicKey]);

  // Stake SOL
  const stake = async () => {
    if (!publicKey || !signTransaction) {
      toast.error('Please connect your wallet');
      return;
    }

    if (!SOLANA_REWARD_ADDRESS) {
      toast.error('Reward address not configured');
      return;
    }

    setLoading(true);

    try {
      const rewardPubkey = new PublicKey(SOLANA_REWARD_ADDRESS);

      // Create transaction
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: rewardPubkey,
          lamports: STAKING_FEE * LAMPORTS_PER_SOL,
        })
      );

      // Get recent blockhash
      const { blockhash } = await connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = publicKey;

      // Send transaction
      const signature = await sendTransaction(transaction, connection);

      toast.loading('Confirming transaction...', { id: signature });

      // Wait for confirmation
      await connection.confirmTransaction(signature, 'confirmed');

      toast.success('Transaction confirmed!', { id: signature });

      // Record stake in backend
      await solanaAPI.stake(publicKey.toString(), signature);

      // Refresh data
      await Promise.all([fetchBalance(), fetchStakingInfo()]);

      toast.success('Staking recorded successfully!');

      return signature;
    } catch (error) {
      console.error('Error staking:', error);
      toast.error(error.message || 'Failed to stake');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Claim rewards (simulated)
  const claimRewards = async () => {
    if (!publicKey || !signTransaction) {
      toast.error('Please connect your wallet');
      return;
    }

    if (!stakingInfo?.stakes?.length) {
      toast.error('No active stakes found');
      return;
    }

    setLoading(true);

    try {
      // In a real implementation, this would be a transaction from the reward pool
      // For this demo, we just create a dummy transaction to track the claim
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: publicKey,
          lamports: 1, // Minimal amount just to create a transaction
        })
      );

      const { blockhash } = await connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = publicKey;

      const signature = await sendTransaction(transaction, connection);

      toast.loading('Confirming claim...', { id: signature });

      await connection.confirmTransaction(signature, 'confirmed');

      // Record claim in backend
      await solanaAPI.claimRewards(publicKey.toString(), signature);

      toast.success('Rewards claimed successfully!', { id: signature });

      // Refresh data
      await Promise.all([fetchStakingInfo(), fetchClaimHistory()]);

      return signature;
    } catch (error) {
      console.error('Error claiming rewards:', error);
      toast.error(error.message || 'Failed to claim rewards');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Unstake (simulated)
  const unstake = async (stakeId) => {
    if (!publicKey || !signTransaction) {
      toast.error('Please connect your wallet');
      return;
    }

    setLoading(true);

    try {
      // Create dummy transaction
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: publicKey,
          lamports: 1,
        })
      );

      const { blockhash } = await connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = publicKey;

      const signature = await sendTransaction(transaction, connection);

      toast.loading('Processing unstake...', { id: signature });

      await connection.confirmTransaction(signature, 'confirmed');

      // Record unstake in backend
      await solanaAPI.unstake(publicKey.toString(), signature, stakeId);

      toast.success('Unstaked successfully!', { id: signature });

      // Refresh data
      await Promise.all([fetchBalance(), fetchStakingInfo()]);

      return signature;
    } catch (error) {
      console.error('Error unstaking:', error);
      toast.error(error.message || 'Failed to unstake');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch data when wallet connects
  useEffect(() => {
    if (publicKey) {
      fetchBalance();
      fetchStakingInfo();
      fetchClaimHistory();
    } else {
      setBalance(0);
      setStakingInfo(null);
      setClaimHistory([]);
    }
  }, [publicKey, fetchBalance, fetchStakingInfo, fetchClaimHistory]);

  return {
    // State
    publicKey,
    balance,
    stakingInfo,
    claimHistory,
    loading,

    // Actions
    stake,
    claimRewards,
    unstake,

    // Refetch
    refetchAll: () => {
      fetchBalance();
      fetchStakingInfo();
      fetchClaimHistory();
    },
    fetchBalance,
    fetchStakingInfo,
    fetchClaimHistory,
  };
};
