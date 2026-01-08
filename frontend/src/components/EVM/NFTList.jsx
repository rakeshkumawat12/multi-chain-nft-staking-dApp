import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../../contexts/Web3Context';
import { useEVMStaking } from '../../hooks/useEVMStaking';
import { CONTRACTS } from '../../config/contracts';
import { NFT_ABI } from '../../contracts/abis';
import Button from '../Common/Button';
import LoadingSpinner from '../Common/LoadingSpinner';
import toast from 'react-hot-toast';

const NFTList = () => {
  const { account, provider } = useWeb3();
  const { nftBalance, approveNFT, stakeNFT, setApprovalForAll, isPending, stakedTokens } =
    useEVMStaking();
  const [ownedTokenIds, setOwnedTokenIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTokens, setSelectedTokens] = useState([]);

  useEffect(() => {
    const fetchTokenIds = async () => {
      if (!account || !provider || nftBalance === 0) {
        setOwnedTokenIds([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const nftContract = new ethers.Contract(
          CONTRACTS.SEPOLIA.NFT,
          NFT_ABI,
          provider
        );

        const tokenIds = [];
        for (let i = 0; i < nftBalance; i++) {
          const tokenId = await nftContract.tokenOfOwnerByIndex(account, i);
          tokenIds.push(Number(tokenId));
        }

        console.log('Fetched owned token IDs:', tokenIds);
        setOwnedTokenIds(tokenIds);
      } catch (error) {
        console.error('Error fetching token IDs:', error);
        toast.error('Failed to fetch NFTs');
      } finally {
        setLoading(false);
      }
    };

    fetchTokenIds();
  }, [account, provider, nftBalance]);

  const handleStake = async (tokenId) => {
    try {
      await approveNFT(tokenId);
      toast.success('NFT approved!');

      await stakeNFT(tokenId);
      toast.success('NFT staked successfully!');
    } catch (error) {
      // Errors handled in hook no need now
    }
  };

  const handleApproveAll = async () => {
    try {
      await setApprovalForAll();
      toast.success('All NFTs approved for staking!');
    } catch (error) {
      // Error handled in hook no need now
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner text="Loading NFTs..." />
      </div>
    );
  }

  if (ownedTokenIds.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="font-mono text-cyber-text-dim mb-4">
          No NFTs found. Mint some to get started.
        </p>
      </div>
    );
  }

  const availableTokens = ownedTokenIds.filter(
    (id) => !stakedTokens.some((staked) => Number(staked) === id)
  );

  if (availableTokens.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="font-mono text-cyber-accent font-bold">All NFTs are currently staked</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={handleApproveAll} variant="outline" size="sm" disabled={isPending}>
          Approve All
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {availableTokens.map((tokenId) => (
          <div
            key={tokenId}
            className="glass rounded-2xl p-5 border border-cyber-border/50 hover:border-cyber-accent/50 transition-all duration-300 transform hover:scale-105 group"
          >
            <div className="aspect-square bg-gradient-to-br from-cyber-accent/20 to-cyber-accent-dim/20 rounded-xl mb-4 flex items-center justify-center border border-cyber-accent/30 group-hover:shadow-lg group-hover:shadow-cyber-accent/20 transition-all">
              <span className="text-5xl font-bold font-mono text-cyber-accent">#{tokenId}</span>
            </div>
            <p className="label text-cyber-text-dim mb-3 text-center">
              TOKEN ID #{tokenId}
            </p>
            <Button onClick={() => handleStake(tokenId)} fullWidth size="sm" disabled={isPending}>
              Stake
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NFTList;
