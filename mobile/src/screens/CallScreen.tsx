
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
} from 'react-native';

import { api } from '../services/api';
import type { CallResponse } from '../types';
import { PrimaryButton } from '../components/PrimaryButton';

export function CallScreen({
  callId,
  onFinish,
}: {
  callId: string;
  onFinish: () => void;
}) {
  const [data, setData] = useState<CallResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const inFlight = useRef(false);
  const finishOnce = useRef(false);

  useEffect(() => {
    let active = true;

    console.log('[CALL SCREEN] Mounted. Call ID:', callId);

    async function tick() {
      if (inFlight.current || !active || finishOnce.current) {
        return;
      }

      inFlight.current = true;

      try {
        console.log('[HEARTBEAT] Sending request:', callId);

        const next = await api.heartbeat(callId);

        console.log('[HEARTBEAT] Response:', {
          status: next.call.status,
          endReason: next.call.endReason,
          elapsedSeconds: next.call.elapsedSeconds,
          billedMinutes: next.call.billedMinutes,
          balance: next.wallet.balance,
        });

        if (!active) return;

        setData(next);

        if (next.call.status === 'ended' && !finishOnce.current) {
          finishOnce.current = true;

          console.log(
            '[CALL SCREEN] Finishing from HEARTBEAT.',
            next.call.endReason
          );

          Alert.alert(
            'Call finished',
            next.call.endReason === 'insufficient_balance'
              ? 'Your wallet balance is insufficient.'
              : 'The call has ended.',
            [{ text: 'OK', onPress: onFinish }]
          );
        }
      } catch (e) {
        console.error('[HEARTBEAT ERROR]', e);

        if (active) {
          setError((e as Error).message);
        }
      } finally {
        inFlight.current = false;
      }
    }

    tick();

    const timer = setInterval(tick, 15000);

    return () => {
      console.log('[CALL SCREEN] Unmounted. Call ID:', callId);
      active = false;
      clearInterval(timer);
    };
  }, [callId, onFinish]);

  async function hangup() {
    if (busy || finishOnce.current) return;

    try {
      console.log('[END BUTTON] Pressed. Call ID:', callId);

      setBusy(true);

      const result = await api.endCall(callId);

      console.log('[END BUTTON] Backend response:', {
        status: result.call.status,
        endReason: result.call.endReason,
        elapsedSeconds: result.call.elapsedSeconds,
        billedMinutes: result.call.billedMinutes,
        balance: result.wallet.balance,
      });

      setData(result);
      finishOnce.current = true;

      console.log('[CALL SCREEN] Finishing from END BUTTON.');

      onFinish();
    } catch (e) {
      console.error('[END CALL ERROR]', e);
      Alert.alert('Unable to end call', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const elapsed = data?.call.elapsedSeconds ?? 0;

  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  return (
    <View style={s.page}>
      <Text style={s.logo}>pulse.</Text>

      <View style={s.center}>
        <View style={s.avatar}>
          <Text style={s.initial}>A</Text>
        </View>

        <Text style={s.name}>Asha</Text>

        <Text style={s.status}>
          ● {data?.call.status === 'ended'
            ? 'Call ended'
            : 'Connected · Mock audio'}
        </Text>

        <Text style={s.timer}>{mm}:{ss}</Text>

        <Text style={s.caption}>
          ELAPSED TIME · SERVER REPORTED
        </Text>

        <View style={s.balanceBox}>
          <Text style={s.caption}>
            REMAINING WALLET BALANCE
          </Text>

          <Text style={s.balance}>
            ₹{(data?.wallet.balance ?? 0).toFixed(2)}
          </Text>
        </View>

        {error !== '' && (
          <Text style={s.error}>
            Sync issue: {error}
          </Text>
        )}
      </View>

      <View style={s.bottom}>
        <Text style={s.hint}>
          ₹1 is charged per started minute.
          The server controls billing.
        </Text>

        <PrimaryButton
          title="End call"
          onPress={hangup}
          loading={busy}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#081321',
    padding: 26,
    paddingTop: 58,
    justifyContent: 'space-between',
  },
  logo: {
    fontSize: 30,
    fontWeight: '900',
    color: '#7ce7c5',
  },
  center: {
    alignItems: 'center',
  },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: '#294a53',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontSize: 48,
    color: '#7ce7c5',
    fontWeight: '900',
  },
  name: {
    fontSize: 27,
    color: 'white',
    fontWeight: '900',
    marginTop: 22,
  },
  status: {
    fontSize: 13,
    color: '#7ce7c5',
    marginTop: 8,
  },
  timer: {
    fontSize: 54,
    color: 'white',
    fontWeight: '300',
    marginTop: 44,
    fontVariant: ['tabular-nums'],
  },
  caption: {
    color: '#8292a8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 5,
  },
  balanceBox: {
    backgroundColor: '#142338',
    borderRadius: 18,
    padding: 22,
    alignItems: 'center',
    width: '100%',
    marginTop: 38,
  },
  balance: {
    color: '#7ce7c5',
    fontSize: 34,
    fontWeight: '900',
    marginTop: 8,
  },
  bottom: {
    gap: 15,
  },
  hint: {
    color: '#8292a8',
    fontSize: 12,
    textAlign: 'center',
  },
  error: {
    color: '#ff9b9b',
    fontSize: 12,
    marginTop: 15,
  },
});
