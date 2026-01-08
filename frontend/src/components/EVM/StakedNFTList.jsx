import { useEVMStaking } from '../../hooks/useEVMStaking';
import { formatTokenAmount, timeAgo } from '../../utils/formatters';
import Button from '../Common/Button';
import LoadingSpinner from '../Common/LoadingSpinner';
import toast from 'react-hot-toast';
import { FaClock, FaCoins } from 'react-icons/fa';

const StakedNFTList = () => {
  const { stakedTokens, stakingInfo, unstakeNFT, isPending } = useEVMStaking();

  const handleUnstake = async (tokenId) => {
    try {
      await unstakeNFT(tokenId);
      toast.success('NFT unstaked successfully!');
    } catch (error) {
      // Error handled in hook no neeed now
    }
  };

  if (!stakingInfo) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner text="Loading staking info..." />
      </div>
    );
  }

  if (stakedTokens.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="font-mono text-cyber-text-dim">
          No NFTs staked. Stake NFTs to start earning rewards.
        </p>
      </div>
    );
  }

  const [tokenIds, stakedAt, pendingRewards] = stakingInfo;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {tokenIds?.map((tokenId, index) => (
        <div
          key={tokenId.toString()}
          className="glass rounded-2xl p-5 border border-green-500/30 hover:border-green-400/50 transition-all duration-300 transform hover:scale-105 group animate-fade-in"
        >
          <div className="aspect-square bg-gradient-to-br from-green-500/20 to-emerald-500/20 rounded-xl mb-4 flex items-center justify-center border border-green-500/30 relative group-hover:shadow-lg group-hover:shadow-green-500/20 transition-all">
            <span className="text-5xl font-bold font-mono text-green-400">#{tokenId.toString()}</span>
            <div className="absolute top-3 right-3 bg-green-500 text-cyber-bg text-xs font-mono font-bold px-3 py-1 rounded-lg animate-pulse-glow">
              ACTIVE
            </div>
          </div>

          <div className="space-y-3 mb-4">
            <div className="flex items-center justify-between">
              <span className="label text-cyber-text-dim flex items-center gap-2">
                <FaClock className="text-sm" />
                STAKED
              </span>
              <span className="font-mono font-bold text-cyber-text text-sm">
                {timeAgo(Number(stakedAt[index]))}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="label text-cyber-text-dim flex items-center gap-2">
                <FaCoins className="text-sm" />
                REWARDS
              </span>
              <span className="font-mono font-bold text-green-400 text-sm">
                {formatTokenAmount(pendingRewards[index])} SRT
              </span>
            </div>
          </div>

          <Button
            onClick={() => handleUnstake(tokenId)}
            fullWidth
            size="sm"
            variant="danger"
            disabled={isPending}
          >
            Unstake
          </Button>
        </div>
      ))}
    </div>
  );
};

export default StakedNFTList;
