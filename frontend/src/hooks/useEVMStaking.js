import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../contexts/Web3Context';
import { CONTRACTS } from '../config/contracts';
import { NFT_ABI, STAKING_ABI, REWARD_TOKEN_ABI } from '../contracts/abis';
import toast from 'react-hot-toast';

export const useEVMStaking = () => {
  const { account, signer, provider, isConnected } = useWeb3();

  const [nftBalance, setNftBalance] = useState(0);
  const [stakedTokens, setStakedTokens] = useState([]);
  const [pendingRewards, setPendingRewards] = useState(0n);
  const [rewardBalance, setRewardBalance] = useState(0n);
  const [stakingInfo, setStakingInfo] = useState(null);
  const [isPending, setIsPending] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [hash, setHash] = useState(null);
  const [error, setError] = useState(null);

  // Create contract instancess
  const getNFTContract = useCallback(() => {
    if (!signer) return null;
    return new ethers.Contract(CONTRACTS.SEPOLIA.NFT, NFT_ABI, signer);
  }, [signer]);

  const getStakingContract = useCallback(() => {
    if (!signer) return null;
    return new ethers.Contract(CONTRACTS.SEPOLIA.STAKING, STAKING_ABI, signer);
  }, [signer]);

  // now used but can be used in futuree
  const getRewardTokenContract = useCallback(() => {
    if (!signer) return null;
    return new ethers.Contract(CONTRACTS.SEPOLIA.REWARD_TOKEN, REWARD_TOKEN_ABI, signer);
  }, [signer]);

  // Read-only contract instances for fetching data
  const getNFTContractReadOnly = useCallback(() => {
    if (!provider) return null;
    return new ethers.Contract(CONTRACTS.SEPOLIA.NFT, NFT_ABI, provider);
  }, [provider]);

  const getStakingContractReadOnly = useCallback(() => {
    if (!provider) return null;
    return new ethers.Contract(CONTRACTS.SEPOLIA.STAKING, STAKING_ABI, provider);
  }, [provider]);

  const getRewardTokenContractReadOnly = useCallback(() => {
    if (!provider) return null;
    return new ethers.Contract(CONTRACTS.SEPOLIA.REWARD_TOKEN, REWARD_TOKEN_ABI, provider);
  }, [provider]);

  // Fetch NFT balance
  const refetchNFTBalance = useCallback(async () => {
    if (!account || !provider) return;
    try {
      const contract = getNFTContractReadOnly();
      const balance = await contract.balanceOf(account);
      setNftBalance(Number(balance));
    } catch (err) {
      console.error('Error fetching NFT balance:', err);
    }
  }, [account, provider, getNFTContractReadOnly]);

  // Fetch staked tokens
  const refetchStakedTokens = useCallback(async () => {
    if (!account || !provider) return;
    try {
      const contract = getStakingContractReadOnly();
      const tokens = await contract.getStakedTokens(account);
      setStakedTokens(tokens);
    } catch (err) {
      console.error('Error fetching staked tokens:', err);
    }
  }, [account, provider, getStakingContractReadOnly]);

  // Fetch pending rewards
  const refetchPendingRewards = useCallback(async () => {
    if (!account || !provider) return;
    try {
      const contract = getStakingContractReadOnly();
      const rewards = await contract.getPendingRewards(account);
      setPendingRewards(rewards);
    } catch (err) {
      console.error('Error fetching pending rewards:', err);
    }
  }, [account, provider, getStakingContractReadOnly]);

  // Fetch reward token balance
  const refetchRewardBalance = useCallback(async () => {
    if (!account || !provider) return;
    try {
      const contract = getRewardTokenContractReadOnly();
      const balance = await contract.balanceOf(account);
      setRewardBalance(balance);
    } catch (err) {
      console.error('Error fetching reward balance:', err);
    }
  }, [account, provider, getRewardTokenContractReadOnly]);

  // Fetch staking info
  const refetchStakingInfo = useCallback(async () => {
    if (!account || !provider) return;
    try {
      const contract = getStakingContractReadOnly();
      const info = await contract.getStakingInfo(account);
      setStakingInfo(info);
    } catch (err) {
      console.error('Error fetching staking info:', err);
    }
  }, [account, provider, getStakingContractReadOnly]);

  // Refetch all data
  const refetchAll = useCallback(() => {
    refetchNFTBalance();
    refetchStakedTokens();
    refetchPendingRewards();
    refetchRewardBalance();
    refetchStakingInfo();
  }, [refetchNFTBalance, refetchStakedTokens, refetchPendingRewards, refetchRewardBalance, refetchStakingInfo]);

  // Helper function to wait for transaction
  const waitForTransaction = async (tx) => {
    setIsPending(false);
    setIsConfirming(true);
    setHash(tx.hash);

    const receipt = await tx.wait();
    setIsConfirming(false);

    return receipt;
  };

  // Check if on correct network
  const checkNetwork = async () => {
    if (!provider) return false;

    try {
      const network = await provider.getNetwork();
      const currentChainId = Number(network.chainId);
      const sepoliaChainId = 11155111;

      if (currentChainId !== sepoliaChainId) {
        toast.error(`Wrong network! Please switch to Sepolia (current: ${currentChainId})`);

        // Try to switch network
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0xaa36a7' }], // Sepolia chainId in hex
          });
          toast.success('Switched to Sepolia network');
          return true;
        } catch (switchErr) {
          if (switchErr.code === 4902) {
            // Network not added, add it
            try {
              await window.ethereum.request({
                method: 'wallet_addEthereumChain',
                params: [{
                  chainId: '0xaa36a7',
                  chainName: 'Sepolia Test Network',
                  nativeCurrency: {
                    name: 'Sepolia ETH',
                    symbol: 'ETH',
                    decimals: 18
                  },
                  rpcUrls: ['https://sepolia.infura.io/v3/'],
                  blockExplorerUrls: ['https://sepolia.etherscan.io']
                }]
              });
              toast.success('Sepolia network added and switched');
              return true;
            } catch (addErr) {
              console.error('Error adding network:', addErr);
              return false;
            }
          }
          console.error('Error switching network:', switchErr);
          return false;
        }
      }

      return true;
    } catch (err) {
      console.error('Error checking network:', err);
      return false;
    }
  };

  // Mint NFT
  const mintNFT = async (quantity = 1) => {
    if (!signer) {
      toast.error('Please connect your wallet');
      return;
    }

    // Check network first
    const isCorrectNetwork = await checkNetwork();
    if (!isCorrectNetwork) {
      return;
    }

    setError(null);
    setIsPending(true);

    try {
      const contract = getNFTContract();
      const mintPrice = ethers.parseEther('0.01');
      const totalPrice = mintPrice * BigInt(quantity);

      console.log('Minting with params:', {
        quantity,
        mintPrice: ethers.formatEther(mintPrice),
        totalPrice: ethers.formatEther(totalPrice),
        contractAddress: await contract.getAddress()
      });

      let tx;
      if (quantity === 1) {
        tx = await contract.mint({ value: totalPrice });
      } else {
        tx = await contract.mintBatch(quantity, { value: totalPrice });
      }

      await waitForTransaction(tx);
      toast.success('NFT minted successfully!');
      setTimeout(refetchAll, 2000);
    } catch (err) {
      console.error('Error minting NFT:', err);
      setError(err.message);

      // Provide user-friendly error messages
      if (err.message.includes('insufficient funds')) {
        toast.error('Insufficient ETH balance for minting + gas fees');
      } else if (err.message.includes('user rejected')) {
        toast.error('Transaction cancelled');
      } else {
        toast.error(err.message || 'Failed to mint NFT');
      }

      setIsPending(false);
      setIsConfirming(false);
      throw err;
    }
  };

  // Approve NFT
  const approveNFT = async (tokenId) => {
    if (!signer) {
      toast.error('Please connect your wallet');
      return;
    }

    setError(null);
    setIsPending(true);

    try {
      const contract = getNFTContract();
      const tx = await contract.approve(CONTRACTS.SEPOLIA.STAKING, tokenId);

      await waitForTransaction(tx);
      toast.success('NFT approved successfully!');
    } catch (err) {
      console.error('Error approving NFT:', err);
      setError(err.message);
      toast.error(err.message || 'Failed to approve NFT');
      setIsPending(false);
      setIsConfirming(false);
      throw err;
    }
  };

  // Approve all NFTs
  const setApprovalForAll = async () => {
    if (!signer) {
      toast.error('Please connect your wallet');
      return;
    }

    setError(null);
    setIsPending(true);

    try {
      const contract = getNFTContract();
      const tx = await contract.setApprovalForAll(CONTRACTS.SEPOLIA.STAKING, true);

      await waitForTransaction(tx);
      toast.success('All NFTs approved successfully!');
    } catch (err) {
      console.error('Error setting approval for all:', err);
      setError(err.message);
      toast.error(err.message || 'Failed to approve NFTs');
      setIsPending(false);
      setIsConfirming(false);
      throw err;
    }
  };

  // Stake NFT
  const stakeNFT = async (tokenId) => {
    if (!signer) {
      toast.error('Please connect your wallet');
      return;
    }

    setError(null);
    setIsPending(true);

    try {
      const contract = getStakingContract();
      const tx = await contract.stake(tokenId);

      await waitForTransaction(tx);
      toast.success('NFT staked successfully!');
      setTimeout(refetchAll, 2000);
    } catch (err) {
      console.error('Error staking NFT:', err);
      setError(err.message);
      toast.error(err.message || 'Failed to stake NFT');
      setIsPending(false);
      setIsConfirming(false);
      throw err;
    }
  };

  // Stake multiple NFTs
  const stakeBatch = async (tokenIds) => {
    if (!signer) {
      toast.error('Please connect your wallet');
      return;
    }

    setError(null);
    setIsPending(true);

    try {
      const contract = getStakingContract();
      const tx = await contract.stakeBatch(tokenIds);

      await waitForTransaction(tx);
      toast.success('NFTs staked successfully!');
      setTimeout(refetchAll, 2000);
    } catch (err) {
      console.error('Error staking NFTs:', err);
      setError(err.message);
      toast.error(err.message || 'Failed to stake NFTs');
      setIsPending(false);
      setIsConfirming(false);
      throw err;
    }
  };

  // Unstake NFT
  const unstakeNFT = async (tokenId) => {
    if (!signer) {
      toast.error('Please connect your wallet');
      return;
    }

    setError(null);
    setIsPending(true);

    try {
      const contract = getStakingContract();
      const tx = await contract.unstake(tokenId);

      await waitForTransaction(tx);
      toast.success('NFT unstaked successfully!');
      setTimeout(refetchAll, 2000);
    } catch (err) {
      console.error('Error unstaking NFT:', err);
      setError(err.message);
      toast.error(err.message || 'Failed to unstake NFT');
      setIsPending(false);
      setIsConfirming(false);
      throw err;
    }
  };

  // Unstake multiple NFTs
  const unstakeBatch = async (tokenIds) => {
    if (!signer) {
      toast.error('Please connect your wallet');
      return;
    }

    setError(null);
    setIsPending(true);

    try {
      const contract = getStakingContract();
      const tx = await contract.unstakeBatch(tokenIds);

      await waitForTransaction(tx);
      toast.success('NFTs unstaked successfully!');
      setTimeout(refetchAll, 2000);
    } catch (err) {
      console.error('Error unstaking NFTs:', err);
      setError(err.message);
      toast.error(err.message || 'Failed to unstake NFTs');
      setIsPending(false);
      setIsConfirming(false);
      throw err;
    }
  };

  // Claim rewards
  const claimRewards = async () => {
    if (!signer) {
      toast.error('Please connect your wallet');
      return;
    }

    setError(null);
    setIsPending(true);

    try {
      const contract = getStakingContract();
      const tx = await contract.claimRewards();

      await waitForTransaction(tx);
      toast.success('Rewards claimed successfully!');
      setTimeout(refetchAll, 2000);
    } catch (err) {
      console.error('Error claiming rewards:', err);
      setError(err.message);
      toast.error(err.message || 'Failed to claim rewards');
      setIsPending(false);
      setIsConfirming(false);
      throw err;
    }
  };

  // Auto-fetch data when account/provider changes
  useEffect(() => {
    if (account && provider) {
      refetchAll();
    }
  }, [account, provider]);

  return {
    // State
    address: account,
    isConnected,
    nftBalance,
    stakedTokens,
    pendingRewards,
    rewardBalance,
    stakingInfo,

    // Transaction state
    isPending,
    isConfirming,
    hash,
    error,

    // Actions
    mintNFT,
    approveNFT,
    setApprovalForAll,
    stakeNFT,
    stakeBatch,
    unstakeNFT,
    unstakeBatch,
    claimRewards,

    // Refetch
    refetchAll,
    refetchNFTBalance,
    refetchStakedTokens,
    refetchPendingRewards,
    refetchRewardBalance,
    refetchStakingInfo,
  };
};
