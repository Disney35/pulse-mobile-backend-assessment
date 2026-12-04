import crypto from 'node:crypto';
import { db } from '../database/db';
import { HttpError } from '../utils/httpError';
export function getWallet(userId: string) {
 const row = db.prepare('SELECT balance_paise FROM users WHERE id=?').get(userId) as {balance_paise:number}|undefined;
 if (!row) throw new HttpError(404,'User not found');
 return { balance: row.balance_paise / 100, currency:'INR' };
}
export function topUp(userId: string, amount: number) {
 const paise = Math.round(amount * 100);
 if (!Number.isFinite(amount) || paise < 100 || paise > 1000000 || Math.abs(paise - amount*100) > 0.001) throw new HttpError(400,'Top-up must be between ₹1 and ₹10,000 with at most 2 decimals');
 const tx = db.transaction(() => {
  const user = db.prepare('SELECT id FROM users WHERE id=?').get(userId);
  if (!user) throw new HttpError(404,'User not found');
  db.prepare('UPDATE users SET balance_paise=balance_paise+? WHERE id=?').run(paise,userId);
  db.prepare('INSERT INTO wallet_transactions(id,user_id,type,amount_paise,created_at) VALUES(?,?,?,?,?)').run(crypto.randomUUID(),userId,'topup',paise,new Date().toISOString());
 });
 tx(); return getWallet(userId);
}
