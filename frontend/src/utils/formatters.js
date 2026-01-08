/**
 * Format wallet address to short form
 * @param {string} address - Full wallet address
 * @param {number} startChars - Number of characters to show at start (after 0x)
 * @param {number} endChars - Number of characters to show at end
 * @returns {string} Formatted address (e.g., 0x...9b9)
 */
export const formatAddress = (address, startChars = 0, endChars = 3) => {
  if (!address) return '';
  return `${address.slice(0, 2 + startChars)}...${address.slice(-endChars)}`;
};

/**
 * Format number to display with commas
 * @param {number|string} num - Number to format
 * @param {number} decimals - Number of decimal places
 * @returns {string} Formatted number
 */
export const formatNumber = (num, decimals = 2) => {
  if (!num) return '0';
  const numValue = typeof num === 'string' ? parseFloat(num) : num;
  return numValue.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

/**
 * Format token amount from wei/lamports
 * @param {string|bigint} amount - Amount in smallest unit
 * @param {number} decimals - Token decimals
 * @param {number} displayDecimals - Number of decimals to display
 * @returns {string} Formatted amount
 */
export const formatTokenAmount = (amount, decimals = 18, displayDecimals = 4) => {
  if (!amount) return '0';

  const divisor = BigInt(10 ** decimals);
  const value = BigInt(amount);
  const whole = value / divisor;
  const fraction = value % divisor;

  const fractionStr = fraction.toString().padStart(decimals, '0').slice(0, displayDecimals);
  const result = `${whole}.${fractionStr}`;

  return parseFloat(result).toFixed(displayDecimals);
};

/**
 * Format time duration
 * @param {number} seconds - Duration in seconds
 * @returns {string} Formatted duration
 */
export const formatDuration = (seconds) => {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
};

/**
 * Format timestamp to readable date
 * @param {number} timestamp - Unix timestamp
 * @returns {string} Formatted date
 */
export const formatDate = (timestamp) => {
  const date = new Date(timestamp * 1000);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Calculate time ago
 * @param {number} timestamp - Unix timestamp
 * @returns {string} Time ago string
 */
export const timeAgo = (timestamp) => {
  const now = Math.floor(Date.now() / 1000);
  const diff = now - timestamp;

  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
  return `${Math.floor(diff / 86400)} days ago`;
};
