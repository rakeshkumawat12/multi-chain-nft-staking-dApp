import { useState, useMemo } from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { WalletModalProvider, WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  PhantomWalletAdapter,
  SolflareWalletAdapter,
} from '@solana/wallet-adapter-wallets';
import { Toaster } from 'react-hot-toast';
import { Web3Provider, useWeb3 } from './contexts/Web3Context';
import { NETWORKS } from './config/contracts';
import NetworkSwitcher from './components/Common/NetworkSwitcher';
import EVMStaking from './components/EVM/EVMStaking';
import SolanaStaking from './components/Solana/SolanaStaking';
import Button from './components/Common/Button';
import { FaGithub, FaBook, FaWallet } from 'react-icons/fa';
import { formatAddress } from './utils/formatters';
import '@solana/wallet-adapter-react-ui/styles.css';
import './index.css';

// EVM Wallet Connect Button Component
function EVMConnectButton() {
  const { account, isConnected, connectWallet, disconnectWallet, isConnecting } = useWeb3();

  if (isConnected) {
    return (
      <div className="flex items-center gap-3">
        <div className="hidden sm:block font-mono text-sm text-cyber-text-dim px-3 py-2 bg-cyber-surface/50 rounded-lg border border-cyber-border">
          {formatAddress(account)}
        </div>
        <Button onClick={disconnectWallet} variant="secondary" size="sm">
          Disconnect
        </Button>
      </div>
    );
  }

  return (
    <Button onClick={connectWallet} loading={isConnecting} icon={FaWallet}>
      Connect Wallet
    </Button>
  );
}

function AppContent() {
  const [currentNetwork, setCurrentNetwork] = useState('evm');

  // Solana configuration
  const network = WalletAdapterNetwork.Devnet;
  const endpoint = useMemo(() => NETWORKS.SOLANA_DEVNET.rpcUrl, []);
  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter({ network })],
    [network]
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <div className="min-h-screen bg-cyber-bg cyber-grid">
            <header className="glass sticky top-0 z-50 border-b border-cyber-border/50 backdrop-blur-cyber">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div className="flex items-center justify-between">
                  <div className="animate-slide-in-up">
                    <h1 className="text-4xl font-bold tracking-tightest gradient-text mb-1">
                      NFT STAKING
                    </h1>
                    <p className="label text-cyber-text-dim">
                      Multi-Chain Protocol · EVM & Solana
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {currentNetwork === 'evm' ? (
                      <EVMConnectButton />
                    ) : (
                      <WalletMultiButton />
                    )}
                  </div>
                </div>
              </div>
            </header>


            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <div className="mb-6">
                <NetworkSwitcher
                  currentNetwork={currentNetwork}
                  onNetworkChange={setCurrentNetwork}
                />
              </div>

              {currentNetwork === 'evm' ? (
                <EVMStaking />
              ) : (
                <SolanaStaking isConnected={true} />
              )}
            </main>

           
            <Toaster
              position="bottom-right"
              toastOptions={{
                duration: 4000,
                className: 'font-mono',
                style: {
                  background: '#141b2d',
                  color: '#e4e8f0',
                  border: '1px solid #1e2a3a',
                  borderRadius: '12px',
                  backdropFilter: 'blur(20px)',
                },
                success: {
                  duration: 3000,
                  iconTheme: {
                    primary: '#00ffd1',
                    secondary: '#141b2d',
                  },
                },
                error: {
                  duration: 4000,
                  iconTheme: {
                    primary: '#ff4444',
                    secondary: '#141b2d',
                  },
                },
              }}
            />
          </div>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

function App() {
  return (
    <Web3Provider>
      <AppContent />
    </Web3Provider>
  );
}

export default App;
