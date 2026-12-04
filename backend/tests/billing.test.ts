// These tests use the real SQLite-backed call service and an isolated in-memory database.
let db: any;
let wallet: typeof import('../src/services/walletService');
let calls: typeof import('../src/services/callService');
let database: typeof import('../src/database/db');
let clock = 1_800_000_000_000;
const realNow = Date.now;

beforeAll(() => {
  process.env.DATABASE_FILE = ':memory:';
  process.env.JWT_SECRET = 'test-secret';
  jest.resetModules();
  jest.spyOn(Date, 'now').mockImplementation(() => clock);
  database = require('../src/database/db');
  db = database.db;
  wallet = require('../src/services/walletService');
  calls = require('../src/services/callService');
});
afterAll(() => { (Date.now as jest.Mock).mockRestore(); db.close(); Date.now = realNow; });
beforeEach(() => {
  db.prepare('DELETE FROM wallet_transactions').run();
  db.prepare('DELETE FROM calls').run();
  db.prepare("UPDATE users SET balance_paise=0 WHERE id='caller-demo'").run();
  clock = 1_800_000_000_000;
});

describe('Pulse server-side billing', () => {
  test('two heartbeats in the same minute create only one minute charge', () => {
    wallet.topUp('caller-demo', 5);
    const started = calls.startCall('caller-demo', 'listener-asha');
    expect(started.wallet.balance).toBe(4); // First minute is debited on connect.
    clock += 20_000;
    const first = calls.heartbeat('caller-demo', started.call.id);
    const second = calls.heartbeat('caller-demo', started.call.id);
    expect(first.wallet.balance).toBe(4);
    expect(second.wallet.balance).toBe(4);
    const debitCount = db.prepare("SELECT COUNT(*) AS n FROM wallet_transactions WHERE call_id=? AND type='call_debit'").get(started.call.id) as {n:number};
    expect(debitCount.n).toBe(1);
  });

  test('call auto-ends at zero balance without an extra debit', () => {
    wallet.topUp('caller-demo', 1);
    const started = calls.startCall('caller-demo', 'listener-asha');
    expect(started.wallet.balance).toBe(0);
    clock += 61_000;
    const result = calls.heartbeat('caller-demo', started.call.id);
    expect(result.call.status).toBe('ended');
    expect(result.call.endReason).toBe('insufficient_balance');
    expect(result.wallet.balance).toBe(0);
    const debitCount = db.prepare("SELECT COUNT(*) AS n FROM wallet_transactions WHERE call_id=? AND type='call_debit'").get(started.call.id) as {n:number};
    expect(debitCount.n).toBe(1);
  });

  test('ending at 61 seconds settles the second started minute', () => {
    wallet.topUp('caller-demo', 5);
    const started = calls.startCall('caller-demo', 'listener-asha');
    clock += 61_000;
    const result = calls.endCall('caller-demo', started.call.id);
    expect(result.wallet.balance).toBe(3);
    expect(result.call.billedMinutes).toBe(2);
  });
});
