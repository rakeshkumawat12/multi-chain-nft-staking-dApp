import { useState } from 'react';
import { useEVMStaking } from '../../hooks/useEVMStaking';
import { formatTokenAmount, formatAddress } from '../../utils/formatters';
import { FaCoins, FaWallet, FaGift } from 'react-icons/fa';
import { MdAccountBalanceWallet } from 'react-icons/md';
import StatsCard from '../Common/StatsCard';
import Button from '../Common/Button';
import LoadingSpinner from '../Common/LoadingSpinner';
import NFTList from './NFTList';
import StakedNFTList from './StakedNFTList';
import toast from 'react-hot-toast';
import { NETWORKS } from '../../config/contracts';

const EVMStaking = () => {
  const {
    address,
    isConnected,
    nftBalance,
    stakedTokens,
    pendingRewards,
    rewardBalance,
    isPending,
    isConfirming,
    hash,
    mintNFT,
    claimRewards,
    refetchAll,
  } = useEVMStaking();

  const [isMinting, setIsMinting] = useState(false);

  const handleMintNFT = async (quantity = 1) => {
    setIsMinting(true);
    try {
      await mintNFT(quantity);
      toast.success('NFT minted successfully!');
    } catch (error) {
      // Error already handled in hook
    } finally {
      setIsMinting(false);
    }
  };

  const handleClaimRewards = async () => {
    try {
      await claimRewards();
      toast.success('Rewards claimed successfully!');
    } catch (error) {
      // Error handled in hook no need now
    }
  };

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
        <div className="glass rounded-3xl p-12 text-center max-w-md">
          <MdAccountBalanceWallet className="text-8xl text-cyber-accent mx-auto mb-6 animate-pulse-glow" />
          <h3 className="text-3xl font-bold text-cyber-text mb-3 tracking-tightest">
            Connect Wallet
          </h3>
          <p className="label text-cyber-text-dim">
            Link your Ethereum wallet to access the staking protocol
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Connected Wallet"
          value={formatAddress(address)}
          subtitle="Sepolia Testnet"
          icon={FaWallet}
          color="primary"
        />
        <StatsCard
          title="NFTs Owned"
          value={nftBalance}
          subtitle="Available to stake"
          icon={FaCoins}
          color="green"
        />
        <StatsCard
          title="NFTs Staked"
          value={stakedTokens.length}
          subtitle="Currently earning"
          icon={FaGift}
          color="purple"
        />
        <StatsCard
          title="Pending Rewards"
          value={`${formatTokenAmount(pendingRewards)} SRT`}
          subtitle={`Balance: ${formatTokenAmount(rewardBalance)} SRT`}
          icon={FaCoins}
          color="orange"
        />
      </div>

      <div className="glass rounded-2xl p-8 border border-cyber-border/50 animate-slide-in-up">
        <h3 className="text-2xl font-bold text-cyber-text mb-6 tracking-tightest">
          QUICK ACTIONS
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button
            onClick={() => handleMintNFT(1)}
            loading={isMinting}
            disabled={isPending || isConfirming}
            fullWidth
          >
            Mint NFT
          </Button>
          <Button
            onClick={handleClaimRewards}
            loading={isPending && !isMinting}
            disabled={pendingRewards === 0n || isConfirming}
            fullWidth
            variant="success"
          >
            Claim Rewards
          </Button>
        </div>
      </div>

      {(isPending || isConfirming) && (
        <div className="glass border border-cyber-accent/50 rounded-2xl p-6 animate-glow">
          <div className="flex items-center gap-4">
            <LoadingSpinner size="sm" />
            <div className="flex-1">
              <p className="font-mono font-bold text-cyber-accent uppercase tracking-wide">
                {isPending ? 'Awaiting Confirmation' : 'Processing Transaction'}
              </p>
              {hash && (
                <a
                  href={`${NETWORKS.SEPOLIA.blockExplorer}/tx/${hash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="label text-cyber-text-dim hover:text-cyber-accent transition-colors inline-flex items-center gap-2 mt-2"
                >
                  <span>View on Etherscan</span>
                  <span>→</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="glass rounded-2xl p-8 border border-cyber-border/50">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-cyber-text tracking-tightest">
            STAKED NFTs
          </h3>
          <span className="font-mono text-3xl font-bold text-cyber-accent">
            {stakedTokens.length}
          </span>
        </div>
        <StakedNFTList />
      </div>

      <div className="glass rounded-2xl p-8 border border-cyber-border/50">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-cyber-text tracking-tightest">
            YOUR NFTs
          </h3>
          <span className="font-mono text-3xl font-bold text-cyber-accent">
            {nftBalance}
          </span>
        </div>
        <NFTList />
      </div>
    </div>
  );
};

export default EVMStaking;
