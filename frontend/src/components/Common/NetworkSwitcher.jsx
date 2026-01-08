import { useState } from 'react';
import { FaEthereum } from 'react-icons/fa';
import { SiSolana } from 'react-icons/si';

const NetworkSwitcher = ({ currentNetwork, onNetworkChange }) => {
  const networks = [
    { id: 'evm', name: 'EVM (Sepolia)', icon: FaEthereum, color: 'text-blue-500' },
    { id: 'solana', name: 'Solana (Devnet)', icon: SiSolana, color: 'text-purple-500' },
  ];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-4 border border-gray-200 dark:border-gray-700">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
        Select Network
      </h3>
      <div className="grid grid-cols-2 gap-3">
        {networks.map((network) => {
          const Icon = network.icon;
          const isActive = currentNetwork === network.id;

          return (
            <button
              key={network.id}
              onClick={() => onNetworkChange(network.id)}
              className={`
                flex items-center justify-center gap-2 p-3 rounded-lg
                transition-all duration-200 font-medium
                ${
                  isActive
                    ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 border-2 border-primary-500'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 border-2 border-transparent hover:border-gray-300 dark:hover:border-gray-600'
                }
              `}
            >
              <Icon className={`text-xl ${isActive ? network.color : ''}`} />
              <span className="text-sm">{network.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default NetworkSwitcher;
