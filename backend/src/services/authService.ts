import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { db } from '../database/db';
import { env } from '../config/env';
import { HttpError } from '../utils/httpError';

export function requestOtp(phone: string) {
  const user = db.prepare('SELECT id FROM users WHERE phone = ? AND role = ?').get(phone, 'caller') as {id:string}|undefined;
  if (!user) throw new HttpError(404, 'Phone number is not registered');
  const code = String(crypto.randomInt(100000, 1000000));
  const hash = crypto.createHash('sha256').update(`${phone}:${code}`).digest('hex');
  db.prepare('INSERT INTO otps(phone,code_hash,expires_at_ms,attempts) VALUES(?,?,?,0) ON CONFLICT(phone) DO UPDATE SET code_hash=excluded.code_hash, expires_at_ms=excluded.expires_at_ms, attempts=0').run(phone, hash, Date.now() + env.otpTtlSeconds * 1000);
  return { message: 'Mock OTP generated', ...(env.isProduction ? {} : { devOtp: code }) };
}
export function verifyOtp(phone: string, code: string) {
  const otp = db.prepare('SELECT code_hash, expires_at_ms, attempts FROM otps WHERE phone = ?').get(phone) as {code_hash:string;expires_at_ms:number;attempts:number}|undefined;
  if (!otp || otp.expires_at_ms < Date.now() || otp.attempts >= 5) throw new HttpError(400, 'OTP expired or unavailable');
  const candidate = crypto.createHash('sha256').update(`${phone}:${code}`).digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(otp.code_hash))) {
    db.prepare('UPDATE otps SET attempts = attempts + 1 WHERE phone = ?').run(phone);
    throw new HttpError(400, 'Incorrect OTP');
  }
  db.prepare('DELETE FROM otps WHERE phone = ?').run(phone);
  const user = db.prepare('SELECT id, phone, name, balance_paise FROM users WHERE phone = ?').get(phone) as {id:string;phone:string;name:string;balance_paise:number};
  const token = jwt.sign({}, env.jwtSecret, { subject: user.id, expiresIn: '12h' });
  return { token, user: { id:user.id, phone:user.phone, name:user.name, balance: user.balance_paise / 100 } };
}
