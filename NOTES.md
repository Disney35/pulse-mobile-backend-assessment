# Pulse — Engineering Notes

## Key design decisions

1. **Server-authoritative billing:** The mobile app never computes a charge. It sends a heartbeat every 15 seconds and renders the elapsed seconds, call status and wallet balance returned by the API.
2. **Integer money representation:** Wallet amounts are stored in paise (`INTEGER`) to avoid floating-point rounding errors.
3. **First minute charged on connect:** Starting a call atomically checks that at least ₹1 is available, creates the call, and debits ₹1 for billing minute 1. A caller with ₹1 can therefore complete the prepaid first minute.
4. **Idempotent billing:** `wallet_transactions` has a unique constraint on `(call_id, billing_minute)`. Repeated heartbeats cannot create a second debit for the same minute.
5. **Settle on hang-up:** The end-call endpoint reconciles any started minute before ending the call. For example, a hang-up at 61 seconds is billed for two minutes even if the next heartbeat has not arrived.
6. **Atomic state transitions:** Call creation, first-minute debit and wallet top-up use SQLite transactions. Call heartbeat reconciliation is also transactional.
7. **Mocked integrations:** OTP is returned only in development as `devOtp`; no SMS is sent. Audio is deliberately not integrated.

## One AI-generated issue corrected by hand

An initial billing-loop draft checked a wallet balance snapshot taken before the loop. If several minutes were overdue, that stale value could incorrectly allow repeated loop iterations to attempt debits after the available balance had changed. I corrected it to re-read the caller's balance inside each billing iteration, stopping immediately when the next minute cannot be funded. I also added settlement to the explicit hang-up path so a 61-second call is not under-billed when the next heartbeat is still pending.

## Known assessment scope limits

- One seeded caller and one seeded listener; the listener auto-accepts.
- OTP is a development mock, not a real SMS integration.
- Top-up is a mock credit endpoint, not a payment gateway.
- Audio/video transport is intentionally absent.
- The demo token is a bearer JWT; production would require stronger operational and security controls.
