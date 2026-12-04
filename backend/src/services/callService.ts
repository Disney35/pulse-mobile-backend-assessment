import crypto from 'node:crypto';
import { db } from '../database/db';
import { HttpError } from '../utils/httpError';

const MINUTE_MS = 60_000;
const MINUTE_PRICE_PAISE = 100;
type CallRow = {id:string;caller_id:string;listener_id:string;status:'connected'|'ended';started_at_ms:number;ended_at_ms:number|null;billed_minutes:number;end_reason:string|null};
function publicCall(call: CallRow, now = Date.now()) {
 const end = call.ended_at_ms ?? now;
 return { id:call.id, status:call.status, listener:{id:call.listener_id,name:'Asha'}, elapsedSeconds:Math.max(0,Math.floor((end-call.started_at_ms)/1000)), billedMinutes:call.billed_minutes, endReason:call.end_reason };
}
export function startCall(callerId: string, listenerId: string) {
 const listener = db.prepare("SELECT id FROM users WHERE id=? AND role='listener'").get(listenerId);
 if (!listener) throw new HttpError(404,'Listener not found');
 const result = db.transaction(() => {
  const existing = db.prepare("SELECT id FROM calls WHERE caller_id=? AND status='connected'").get(callerId);
  if (existing) throw new HttpError(409,'You already have an active call');
  const caller = db.prepare('SELECT balance_paise FROM users WHERE id=?').get(callerId) as {balance_paise:number}|undefined;
  if (!caller) throw new HttpError(404,'Caller not found');
  if (caller.balance_paise < MINUTE_PRICE_PAISE) throw new HttpError(402,'Insufficient wallet balance. Top up at least ₹1.');
  const id = crypto.randomUUID(); const now = Date.now();
  db.prepare("INSERT INTO calls(id,caller_id,listener_id,status,started_at_ms,billed_minutes) VALUES(?,?,?,'connected',?,1)").run(id,callerId,listenerId,now);
  db.prepare('UPDATE users SET balance_paise=balance_paise-? WHERE id=?').run(MINUTE_PRICE_PAISE,callerId);
  db.prepare('INSERT INTO wallet_transactions(id,user_id,type,amount_paise,call_id,billing_minute,created_at) VALUES(?,?,?,?,?,?,?)').run(crypto.randomUUID(),callerId,'call_debit',MINUTE_PRICE_PAISE,id,1,new Date(now).toISOString());
  return db.prepare('SELECT * FROM calls WHERE id=?').get(id) as CallRow;
 })();
 return { call:publicCall(result), wallet:{balance: (db.prepare('SELECT balance_paise FROM users WHERE id=?').get(callerId) as {balance_paise:number}).balance_paise/100,currency:'INR'} };
}
export function heartbeat(callerId: string, callId: string) {
 const result = db.transaction(() => {
  const call = db.prepare('SELECT * FROM calls WHERE id=? AND caller_id=?').get(callId,callerId) as CallRow|undefined;
  if (!call) throw new HttpError(404,'Call not found');
  if (call.status === 'ended') return {call:publicCall(call), balance: (db.prepare('SELECT balance_paise FROM users WHERE id=?').get(callerId) as {balance_paise:number}).balance_paise/100};
  const now = Date.now();
  const dueMinutes = Math.max(1,Math.ceil((now-call.started_at_ms)/MINUTE_MS));
  let billed = call.billed_minutes;
  while (billed < dueMinutes) {
   const currentWallet = db.prepare('SELECT balance_paise FROM users WHERE id=?').get(callerId) as {balance_paise:number};
   if (currentWallet.balance_paise < MINUTE_PRICE_PAISE) break;
   const nextMinute = billed + 1;
   const inserted = db.prepare('INSERT OR IGNORE INTO wallet_transactions(id,user_id,type,amount_paise,call_id,billing_minute,created_at) VALUES(?,?,?,?,?,?,?)').run(crypto.randomUUID(),callerId,'call_debit',MINUTE_PRICE_PAISE,callId,nextMinute,new Date(now).toISOString());
   if (inserted.changes) db.prepare('UPDATE users SET balance_paise=balance_paise-? WHERE id=?').run(MINUTE_PRICE_PAISE,callerId);
   billed = nextMinute;
  }
  const latest = db.prepare('SELECT balance_paise FROM users WHERE id=?').get(callerId) as {balance_paise:number};
  const shouldEnd = latest.balance_paise < MINUTE_PRICE_PAISE && billed < dueMinutes;
  db.prepare('UPDATE calls SET billed_minutes=?, status=?, ended_at_ms=?, end_reason=? WHERE id=?').run(billed, shouldEnd?'ended':'connected', shouldEnd?now:null, shouldEnd?'insufficient_balance':null,callId);
  const updated = db.prepare('SELECT * FROM calls WHERE id=?').get(callId) as CallRow;
  return {call:publicCall(updated,now),balance:latest.balance_paise/100};
 })();
 return { call:result.call, wallet:{balance:result.balance,currency:'INR'} };
}
export function endCall(callerId: string, callId: string) {
 const result = db.transaction(() => {
  const call = db.prepare('SELECT * FROM calls WHERE id=? AND caller_id=?').get(callId,callerId) as CallRow|undefined;
  if (!call) throw new HttpError(404,'Call not found');
  if (call.status === 'connected') {
   const now = Date.now();
   const dueMinutes = Math.max(1, Math.ceil((now - call.started_at_ms) / MINUTE_MS));
   let billed = call.billed_minutes;
   while (billed < dueMinutes) {
    const current = db.prepare('SELECT balance_paise FROM users WHERE id=?').get(callerId) as {balance_paise:number};
    if (current.balance_paise < MINUTE_PRICE_PAISE) break;
    const nextMinute = billed + 1;
    const inserted = db.prepare('INSERT OR IGNORE INTO wallet_transactions(id,user_id,type,amount_paise,call_id,billing_minute,created_at) VALUES(?,?,?,?,?,?,?)').run(crypto.randomUUID(),callerId,'call_debit',MINUTE_PRICE_PAISE,callId,nextMinute,new Date(now).toISOString());
    if (inserted.changes) db.prepare('UPDATE users SET balance_paise=balance_paise-? WHERE id=?').run(MINUTE_PRICE_PAISE,callerId);
    billed = nextMinute;
   }
   const latest = db.prepare('SELECT balance_paise FROM users WHERE id=?').get(callerId) as {balance_paise:number};
   const reason = latest.balance_paise < MINUTE_PRICE_PAISE && billed < dueMinutes ? 'insufficient_balance' : 'caller_hangup';
   db.prepare("UPDATE calls SET billed_minutes=?,status='ended',ended_at_ms=?,end_reason=? WHERE id=?").run(billed,now,reason,callId);
  }
  const updated = db.prepare('SELECT * FROM calls WHERE id=?').get(callId) as CallRow;
  const wallet = db.prepare('SELECT balance_paise FROM users WHERE id=?').get(callerId) as {balance_paise:number};
  return {call:publicCall(updated),wallet:{balance:wallet.balance_paise/100,currency:'INR'}};
 })();
 return result;
}
export function getCall(callerId:string,callId:string) {
 const call=db.prepare('SELECT * FROM calls WHERE id=? AND caller_id=?').get(callId,callerId) as CallRow|undefined;
 if(!call) throw new HttpError(404,'Call not found');
 const wallet=db.prepare('SELECT balance_paise FROM users WHERE id=?').get(callerId) as {balance_paise:number};
 return {call:publicCall(call),wallet:{balance:wallet.balance_paise/100,currency:'INR'}};
}
