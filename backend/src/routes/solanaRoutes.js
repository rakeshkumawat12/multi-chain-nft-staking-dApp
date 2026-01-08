import express from 'express';
import { body, param } from 'express-validator';
import {
  stake,
  getStakingInfo,
  claimRewards,
  unstake,
  getBalance,
  getClaimHistory,
} from '../controllers/solanaController.js';
import { validateRequest } from '../middleware/validation.js';

const router = express.Router();

/**
 * @route   POST /api/solana/stake
 * @desc    Record a staking transaction
 * @access  Public
 */
router.post(
  '/stake',
  [
    body('walletAddress').isString().notEmpty().withMessage('Wallet address is required'),
    body('transactionSignature').isString().notEmpty().withMessage('Transaction signature is required'),
  ],
  validateRequest,
  stake
);

/**
 * @route   GET /api/solana/staking/:walletAddress
 * @desc    Get staking info for a wallet
 * @access  Public
 */
router.get(
  '/staking/:walletAddress',
  [param('walletAddress').isString().notEmpty()],
  validateRequest,
  getStakingInfo
);

/**
 * @route   POST /api/solana/claim
 * @desc    Claim staking rewards
 * @access  Public
 */
router.post(
  '/claim',
  [
    body('walletAddress').isString().notEmpty().withMessage('Wallet address is required'),
    body('transactionSignature').isString().notEmpty().withMessage('Transaction signature is required'),
  ],
  validateRequest,
  claimRewards
);

/**
 * @route   POST /api/solana/unstake
 * @desc    Unstake
 * @access  Public
 */
router.post(
  '/unstake',
  [
    body('walletAddress').isString().notEmpty().withMessage('Wallet address is required'),
    body('transactionSignature').isString().notEmpty().withMessage('Transaction signature is required'),
    body('stakeId').isInt().withMessage('Stake ID must be an integer'),
  ],
  validateRequest,
  unstake
);

/**
 * @route   GET /api/solana/balance/:walletAddress
 * @desc    Get wallet balance
 * @access  Public
 */
router.get(
  '/balance/:walletAddress',
  [param('walletAddress').isString().notEmpty()],
  validateRequest,
  getBalance
);

/**
 * @route   GET /api/solana/claims/:walletAddress
 * @desc    Get claim history
 * @access  Public
 */
router.get(
  '/claims/:walletAddress',
  [param('walletAddress').isString().notEmpty()],
  validateRequest,
  getClaimHistory
);

export default router;
