import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DATABASE_PATH || path.join(dataDir, 'staking.db');
const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');

// Initialize database schema
db.exec(`
  CREATE TABLE IF NOT EXISTS solana_stakes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    wallet_address TEXT NOT NULL,
    transaction_signature TEXT UNIQUE NOT NULL,
    amount REAL NOT NULL,
    staked_at INTEGER NOT NULL,
    last_claim_time INTEGER NOT NULL,
    status TEXT DEFAULT 'active',
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    updated_at INTEGER DEFAULT (strftime('%s', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_wallet_address ON solana_stakes(wallet_address);
  CREATE INDEX IF NOT EXISTS idx_status ON solana_stakes(status);
  CREATE INDEX IF NOT EXISTS idx_transaction_signature ON solana_stakes(transaction_signature);

  CREATE TABLE IF NOT EXISTS solana_claims (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stake_id INTEGER NOT NULL,
    wallet_address TEXT NOT NULL,
    amount REAL NOT NULL,
    transaction_signature TEXT UNIQUE NOT NULL,
    claimed_at INTEGER NOT NULL,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (stake_id) REFERENCES solana_stakes(id)
  );

  CREATE INDEX IF NOT EXISTS idx_claim_wallet ON solana_claims(wallet_address);
  CREATE INDEX IF NOT EXISTS idx_claim_stake ON solana_claims(stake_id);

  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    wallet_address TEXT NOT NULL,
    session_token TEXT UNIQUE NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER DEFAULT (strftime('%s', 'now'))
  );

  CREATE INDEX IF NOT EXISTS idx_session_token ON sessions(session_token);
  CREATE INDEX IF NOT EXISTS idx_session_wallet ON sessions(wallet_address);
`);

// Prepare common statements
export const statements = {
  // Solana Stakes
  createStake: db.prepare(`
    INSERT INTO solana_stakes (wallet_address, transaction_signature, amount, staked_at, last_claim_time)
    VALUES (?, ?, ?, ?, ?)
  `),

  getStakesByWallet: db.prepare(`
    SELECT * FROM solana_stakes
    WHERE wallet_address = ? AND status = 'active'
    ORDER BY staked_at DESC
  `),

  getStakeBySignature: db.prepare(`
    SELECT * FROM solana_stakes
    WHERE transaction_signature = ?
  `),

  updateStakeStatus: db.prepare(`
    UPDATE solana_stakes
    SET status = ?, updated_at = strftime('%s', 'now')
    WHERE id = ?
  `),

  updateLastClaimTime: db.prepare(`
    UPDATE solana_stakes
    SET last_claim_time = ?, updated_at = strftime('%s', 'now')
    WHERE id = ?
  `),

  // Claims
  createClaim: db.prepare(`
    INSERT INTO solana_claims (stake_id, wallet_address, amount, transaction_signature, claimed_at)
    VALUES (?, ?, ?, ?, ?)
  `),

  getClaimsByWallet: db.prepare(`
    SELECT * FROM solana_claims
    WHERE wallet_address = ?
    ORDER BY claimed_at DESC
  `),

  getClaimsByStake: db.prepare(`
    SELECT * FROM solana_claims
    WHERE stake_id = ?
    ORDER BY claimed_at DESC
  `),

  // Sessions
  createSession: db.prepare(`
    INSERT INTO sessions (wallet_address, session_token, expires_at)
    VALUES (?, ?, ?)
  `),

  getSessionByToken: db.prepare(`
    SELECT * FROM sessions
    WHERE session_token = ? AND expires_at > strftime('%s', 'now')
  `),

  deleteSession: db.prepare(`
    DELETE FROM sessions WHERE session_token = ?
  `),

  deleteExpiredSessions: db.prepare(`
    DELETE FROM sessions WHERE expires_at <= strftime('%s', 'now')
  `),
};

// Cleanup expired sessions periodically
setInterval(() => {
  statements.deleteExpiredSessions.run();
}, 3600000); // Every hour

export default db;
