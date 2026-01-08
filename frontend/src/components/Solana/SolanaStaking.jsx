import { useSolanaStaking } from '../../hooks/useSolanaStaking';
import { formatAddress, formatNumber, timeAgo } from '../../utils/formatters';
import { FaWallet, FaCoins, FaHistory } from 'react-icons/fa';
import { SiSolana } from 'react-icons/si';
import StatsCard from '../Common/StatsCard';
import Button from '../Common/Button';
import LoadingSpinner from '../Common/LoadingSpinner';
import { NETWORKS } from '../../config/contracts';

const SolanaStaking = ({ isConnected }) => {
  const {
    publicKey,
    balance,
    stakingInfo,
    claimHistory,
    loading,
    stake,
    claimRewards,
    unstake,
  } = useSolanaStaking();

  if (!isConnected || !publicKey) {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
        <div className="glass rounded-3xl p-12 text-center max-w-md">
          <SiSolana className="text-8xl text-purple-400 mx-auto mb-6 animate-pulse-glow" />
          <h3 className="text-3xl font-bold text-cyber-text mb-3 tracking-tightest">
            Connect Wallet
          </h3>
          <p className="label text-cyber-text-dim">
            Link your Solana wallet to access the staking protocol
          </p>
        </div>
      </div>
    );
  }

  const totalPendingRewards = stakingInfo?.totalPendingRewards || 0;
  const activeStakes = stakingInfo?.stakes || [];
  const totalStaked = stakingInfo?.totalStaked || 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Connected Wallet"
          value={formatAddress(publicKey.toString())}
          subtitle="Solana Devnet"
          icon={FaWallet}
          color="purple"
        />
        <StatsCard
          title="SOL Balance"
          value={`${formatNumber(balance, 4)} SOL`}
          subtitle="Available balance"
          icon={SiSolana}
          color="primary"
        />
        <StatsCard
          title="Active Stakes"
          value={totalStaked}
          subtitle="Currently staking"
          icon={FaCoins}
          color="green"
        />
        <StatsCard
          title="Pending Rewards"
          value={`${formatNumber(totalPendingRewards, 6)} SOL`}
          subtitle="Claimable rewards"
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
            onClick={stake}
            loading={loading}
            disabled={balance < 0.001}
            fullWidth
            icon={SiSolana}
          >
            Stake SOL
          </Button>
          <Button
            onClick={claimRewards}
            loading={loading}
            disabled={totalPendingRewards === 0}
            fullWidth
            variant="success"
            icon={FaCoins}
          >
            Claim Rewards
          </Button>
        </div>
        {balance < 0.001 && (
          <p className="text-sm font-mono text-amber-400 mt-3">
            ⚠️ Insufficient balance. You need at least 0.001 SOL to stake.
          </p>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Active Stakes ({activeStakes.length})
        </h3>

        {activeStakes.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">
              No active stakes. Start staking to earn rewards!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeStakes.map((stake) => (
              <div
                key={stake.id}
                className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800"
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Amount Staked</p>
                    <p className="text-lg font-bold text-gray-900 dark:text-white">
                      {formatNumber(stake.amount, 4)} SOL
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Pending Rewards</p>
                    <p className="text-lg font-bold text-green-600 dark:text-green-400">
                      {formatNumber(stake.pendingRewards, 6)} SOL
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm mb-3">
                  <span className="text-gray-600 dark:text-gray-400">
                    Staked {timeAgo(stake.staked_at)}
                  </span>
                  <a
                    href={`${NETWORKS.SOLANA_DEVNET.blockExplorer}/tx/${stake.transaction_signature}?cluster=devnet`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-purple-600 dark:text-purple-400 hover:underline"
                  >
                    View Transaction →
                  </a>
                </div>

                <Button
                  onClick={() => unstake(stake.id)}
                  loading={loading}
                  fullWidth
                  size="sm"
                  variant="danger"
                >
                  Unstake
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <FaHistory />
          Claim History ({claimHistory.length})
        </h3>

        {claimHistory.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">No claims yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {claimHistory.slice(0, 5).map((claim) => (
              <div
                key={claim.id}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {formatNumber(claim.amount, 6)} SOL
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {timeAgo(claim.claimed_at)}
                  </p>
                </div>
                <a
                  href={`${NETWORKS.SOLANA_DEVNET.blockExplorer}/tx/${claim.transaction_signature}?cluster=devnet`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-purple-600 dark:text-purple-400 hover:underline"
                >
                  View TX
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      
    </div>
  );
};

export default SolanaStaking;
