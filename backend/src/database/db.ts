import Database from 'better-sqlite3';
import { env } from '../config/env';

export const db = new Database(env.databaseFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('caller','listener')), balance_paise INTEGER NOT NULL DEFAULT 0 CHECK(balance_paise >= 0), created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS otps (
 phone TEXT PRIMARY KEY, code_hash TEXT NOT NULL, expires_at_ms INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS wallet_transactions (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), type TEXT NOT NULL CHECK(type IN ('topup','call_debit')), amount_paise INTEGER NOT NULL CHECK(amount_paise > 0), call_id TEXT, billing_minute INTEGER, created_at TEXT NOT NULL,
 UNIQUE(call_id, billing_minute)
);
CREATE TABLE IF NOT EXISTS calls (
 id TEXT PRIMARY KEY, caller_id TEXT NOT NULL REFERENCES users(id), listener_id TEXT NOT NULL REFERENCES users(id), status TEXT NOT NULL CHECK(status IN ('connected','ended')), started_at_ms INTEGER NOT NULL, ended_at_ms INTEGER, billed_minutes INTEGER NOT NULL DEFAULT 0, end_reason TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_call_per_caller ON calls(caller_id) WHERE status = 'connected';
`);
const seed = db.prepare('INSERT OR IGNORE INTO users (id, phone, name, role, balance_paise, created_at) VALUES (?, ?, ?, ?, ?, ?)');
seed.run('caller-demo', '+910000000001', 'Demo Caller', 'caller', 0, new Date().toISOString());
seed.run('listener-asha', '+910000000002', 'Asha', 'listener', 0, new Date().toISOString());
