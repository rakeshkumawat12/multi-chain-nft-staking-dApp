import { statements } from '../config/database.js';
import solanaService from '../services/solanaService.js';
import logger from '../config/logger.js';

export const stake = async (req, res) => {
  try {
    const { walletAddress, transactionSignature } = req.body;

    // Validate input
    if (!walletAddress || !transactionSignature) {
      return res.status(400).json({
        success: false,
        error: 'Wallet address and transaction signature are required',
      });
    }

    // Validate Solana address
    if (!solanaService.isValidAddress(walletAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Solana wallet address',
      });
    }

    // Check if transaction already recorded
    const existingStake = statements.getStakeBySignature.get(transactionSignature);
    if (existingStake) {
      return res.status(409).json({
        success: false,
        error: 'Transaction already recorded',
        stake: existingStake,
      });
    }

    // Verify transaction on-chain
    const verification = await solanaService.verifyStakingTransaction(transactionSignature);

    if (!verification.valid) {
      logger.warn('Invalid staking transaction', {
        walletAddress,
        transactionSignature,
        error: verification.error,
      });

      return res.status(400).json({
        success: false,
        error: `Transaction verification failed: ${verification.error}`,
      });
    }

    // Record stake in database
    const stakedAt = verification.blockTime || Math.floor(Date.now() / 1000);
    const result = statements.createStake.run(
      walletAddress,
      transactionSignature,
      verification.amount,
      stakedAt,
      stakedAt
    );

    logger.info('Stake recorded', {
      walletAddress,
      transactionSignature,
      stakeId: result.lastInsertRowid,
    });

    res.status(201).json({
      success: true,
      message: 'Stake recorded successfully',
      stake: {
        id: result.lastInsertRowid,
        walletAddress,
        transactionSignature,
        amount: verification.amount,
        stakedAt,
      },
    });
  } catch (error) {
    logger.error('Error in stake controller', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
};

/**
 * Get staking info for a wallet
 */
export const getStakingInfo = async (req, res) => {
  try {
    const { walletAddress } = req.params;

    if (!solanaService.isValidAddress(walletAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Solana wallet address',
      });
    }

    const stakes = statements.getStakesByWallet.all(walletAddress);

    // Calculate pending rewards for each stake
    const stakesWithRewards = stakes.map((stake) => {
      const pendingRewards = solanaService.calculateRewards(stake.staked_at, stake.last_claim_time);

      return {
        ...stake,
        pendingRewards,
      };
    });

    const totalPendingRewards = stakesWithRewards.reduce(
      (sum, stake) => sum + stake.pendingRewards,
      0
    );

    res.json({
      success: true,
      data: {
        walletAddress,
        stakes: stakesWithRewards,
        totalStaked: stakes.length,
        totalPendingRewards,
      },
    });
  } catch (error) {
    logger.error('Error getting staking info', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
};

/**
 * Claim rewards
 */
export const claimRewards = async (req, res) => {
  try {
    const { walletAddress, transactionSignature } = req.body;

    if (!walletAddress || !transactionSignature) {
      return res.status(400).json({
        success: false,
        error: 'Wallet address and transaction signature are required',
      });
    }

    // Verify transaction
    const verification = await solanaService.verifyTransaction(transactionSignature);

    if (!verification.valid) {
      return res.status(400).json({
        success: false,
        error: 'Transaction verification failed',
      });
    }

    // Get all active stakes
    const stakes = statements.getStakesByWallet.all(walletAddress);

    if (stakes.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No active stakes found',
      });
    }

    // Calculate total rewards
    let totalRewards = 0;
    const now = Math.floor(Date.now() / 1000);

    stakes.forEach((stake) => {
      const rewards = solanaService.calculateRewards(stake.staked_at, stake.last_claim_time);
      totalRewards += rewards;

      // Update last claim time
      statements.updateLastClaimTime.run(now, stake.id);

      // Record claim
      statements.createClaim.run(
        stake.id,
        walletAddress,
        rewards,
        transactionSignature,
        verification.blockTime || now
      );
    });

    logger.info('Rewards claimed', {
      walletAddress,
      transactionSignature,
      amount: totalRewards,
    });

    res.json({
      success: true,
      message: 'Rewards claimed successfully',
      data: {
        amount: totalRewards,
        transactionSignature,
        claimedAt: verification.blockTime || now,
      },
    });
  } catch (error) {
    logger.error('Error claiming rewards', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
};

/**
 * Unstake
 */
export const unstake = async (req, res) => {
  try {
    const { walletAddress, transactionSignature, stakeId } = req.body;

    if (!walletAddress || !transactionSignature || !stakeId) {
      return res.status(400).json({
        success: false,
        error: 'Wallet address, transaction signature, and stake ID are required',
      });
    }

    // Verify transaction
    const verification = await solanaService.verifyTransaction(transactionSignature);

    if (!verification.valid) {
      return res.status(400).json({
        success: false,
        error: 'Transaction verification failed',
      });
    }

    // Update stake status
    statements.updateStakeStatus.run('unstaked', stakeId);

    logger.info('Stake unstaked', {
      walletAddress,
      stakeId,
      transactionSignature,
    });

    res.json({
      success: true,
      message: 'Unstaked successfully',
    });
  } catch (error) {
    logger.error('Error unstaking', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
};

/**
 * Get wallet balance
 */
export const getBalance = async (req, res) => {
  try {
    const { walletAddress } = req.params;

    if (!solanaService.isValidAddress(walletAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Solana wallet address',
      });
    }

    const balance = await solanaService.getBalance(walletAddress);

    res.json({
      success: true,
      data: {
        walletAddress,
        balance,
      },
    });
  } catch (error) {
    logger.error('Error getting balance', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
};

/**
 * Get claim history
 */
export const getClaimHistory = async (req, res) => {
  try {
    const { walletAddress } = req.params;

    if (!solanaService.isValidAddress(walletAddress)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Solana wallet address',
      });
    }

    const claims = statements.getClaimsByWallet.all(walletAddress);

    res.json({
      success: true,
      data: {
        walletAddress,
        claims,
        totalClaimed: claims.reduce((sum, claim) => sum + claim.amount, 0),
      },
    });
  } catch (error) {
    logger.error('Error getting claim history', { error: error.message });
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
};
