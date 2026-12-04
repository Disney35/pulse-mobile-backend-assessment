# Pulse — Mobile + Backend Engineering Assessment

A compact paid-call demo built with **Node.js + TypeScript + SQLite** and **React Native + Expo**. Audio is mocked; no WebRTC or audio vendor is used. The server is the source of truth for wallet balance and billing.

## Repository

- `backend/` — REST API, OTP, wallet, call lifecycle and server-side billing.
- `mobile/` — Expo app with login, wallet, listener and in-call screens.
- `NOTES.md` — design decisions and a manual AI correction.

## Requirements

- Node.js 20 or newer and npm.
- Expo Go or an Android emulator. Android Studio is recommended for an emulator.
- For a physical Android phone, phone and development computer must be on the same Wi-Fi network.

## 1. Run the backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

The API starts at `http://localhost:4000`. Check `http://localhost:4000/health`.

The SQLite database is created automatically at `backend/pulse.sqlite`. It seeds:
- Caller: `+910000000001`, initial balance ₹0.
- Listener: `Asha` (`listener-asha`).

### OTP login

Request an OTP:

```bash
curl -X POST http://localhost:4000/api/auth/otp/request \
  -H "Content-Type: application/json" \
  -d '{"phone":"+910000000001"}'
```

In development the response includes `devOtp`. This is a mock SMS code; no real SMS is sent. Verify it:

```bash
curl -X POST http://localhost:4000/api/auth/otp/verify \
  -H "Content-Type: application/json" \
  -d '{"phone":"+910000000001","code":"123456"}'
```

Use the returned bearer token for authenticated routes.

### Top up

```bash
curl -X POST http://localhost:4000/api/wallet/topups \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount":5}'
```

Top-ups are mock credits only; there is no payment gateway.

## 2. Run the mobile app

In a second terminal:

```bash
cd mobile
npm install
npx expo start
```

- Android emulator: default API URL is `http://10.0.2.2:4000/api`.
- Physical Android device: set `EXPO_PUBLIC_API_URL` to `http://YOUR_COMPUTER_LAN_IP:4000/api` before starting Expo.
- iOS simulator: set `EXPO_PUBLIC_API_URL` to `http://localhost:4000/api`.

Example PowerShell command for a physical Android phone:

```powershell
$env:EXPO_PUBLIC_API_URL="http://192.168.1.10:4000/api"
npx expo start
```

The phone and computer must be on the same network, and the computer firewall must allow inbound TCP port 4000.

## 3. API summary

All paths are prefixed with `/api`.

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| POST | `/auth/otp/request` | No | Request mock OTP |
| POST | `/auth/otp/verify` | No | Verify OTP and receive JWT |
| GET | `/listeners` | No | List seeded listener |
| GET | `/wallet` | Yes | Read wallet balance |
| POST | `/wallet/topups` | Yes | Add mock wallet credits |
| POST | `/calls` | Yes | Start call (`listener_id`) |
| POST | `/calls/:id/heartbeat` | Yes | Reconcile elapsed time and billing |
| GET | `/calls/:id` | Yes | Read call state |
| POST | `/calls/:id/end` | Yes | Settle due billing and end call |

Authenticated requests use `Authorization: Bearer <token>`.

## 4. Billing rules and implementation choice

- Currency is stored as integer paise to avoid floating-point money arithmetic.
- The first ₹1 minute is debited atomically when a call connects. This is the documented first-minute debit choice.
- The client sends a heartbeat immediately on entering the call screen and then every 15 seconds.
- The server computes `ceil((server_now - started_at) / 60 seconds)` and reconciles any newly started minutes.
- Each call/minute pair is unique in `wallet_transactions`, making repeated heartbeat requests idempotent.
- If the wallet cannot fund the next started minute, the server ends the call with `endReason: insufficient_balance`.
- The end-call endpoint also settles elapsed started minutes. This prevents a 61-second manual hang-up from escaping the second-minute charge just because the next 15-second heartbeat has not happened yet.
- The server returns elapsed seconds and remaining wallet balance. The mobile app displays these values and does not calculate charges.

## 5. Run tests

```bash
cd backend
npm test
```

The billing tests use a real in-memory SQLite database and a controllable server clock. They cover:
1. Two heartbeats during the same minute produce only one debit.
2. A call with no funds for the next minute auto-ends without an extra debit.
3. A manual hang-up at 61 seconds settles the second started minute.

## 6. Demo recording (3–5 minutes)

1. Start backend and mobile app.
2. Log in as `+910000000001` using the development OTP shown in the API response.
3. Show the initial ₹0 wallet.
4. Top up ₹5.
5. Start a call with Asha.
6. Show the server-reported timer and balance.
7. End the call, or demonstrate the zero-balance auto-end by topping up only ₹1 before starting another call.
8. Mention that audio is intentionally mocked and that billing is enforced by the backend.

## Notes

This is an assessment/demo implementation, not a production telephony or payment service. Before production use, add durable production secrets, rate limiting, TLS, stronger abuse controls, operational logging, migrations/backups and a real payment reconciliation process. Never expose the development OTP field in production.
