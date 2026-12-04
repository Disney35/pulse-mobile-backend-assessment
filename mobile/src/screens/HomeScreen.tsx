
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TextInput,
} from 'react-native';

import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { PrimaryButton } from '../components/PrimaryButton';
import type { Wallet } from '../types';

export function HomeScreen({ onCall }: { onCall: (id: string) => void }) {
  const { user, setUser } = useApp();

  const [wallet, setWallet] = useState<Wallet>({
    balance: user?.balance ?? 0,
    currency: 'INR',
  });

  const [amount, setAmount] = useState('5');
  const [busy, setBusy] = useState(false);

  // Prevent duplicate call requests from rapid taps.
  const startingCall = useRef(false);

  async function refresh() {
    try {
      const result = await api.wallet();
      setWallet(result);
      console.log('[HOME] Wallet refreshed:', result.balance);
    } catch (e) {
      console.error('[HOME] Wallet refresh failed:', e);
      Alert.alert('Wallet error', (e as Error).message);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function topup() {
    try {
      setBusy(true);

      const result = await api.topUp(Number(amount));
      setWallet(result);

      Alert.alert('Success', 'Wallet topped up successfully.');
    } catch (e) {
      console.error('[HOME] Top-up failed:', e);
      Alert.alert('Top-up failed', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function start() {
    if (startingCall.current) {
      console.log('[HOME] Duplicate Start Call prevented.');
      return;
    }

    startingCall.current = true;

    try {
      setBusy(true);

      console.log('[HOME] Starting call with Asha');

      const result = await api.startCall('listener-asha');

      console.log('[HOME] Call successfully created:', result.call.id);
      console.log('[HOME] Initial wallet balance:', result.wallet.balance);

      setWallet(result.wallet);

      onCall(result.call.id);
    } catch (e) {
      console.error('[HOME] Start call failed:', e);

      Alert.alert(
        'Cannot start call',
        (e as Error).message
      );
    } finally {
      setBusy(false);
      startingCall.current = false;
    }
  }

  async function logout() {
    try {
      await api.logout();
      setUser(null);
    } catch (e) {
      Alert.alert('Logout failed', (e as Error).message);
    }
  }

  return (
    <View style={s.page}>
      <View style={s.header}>
        <Text style={s.logo}>pulse.</Text>
        <Text onPress={logout} style={s.logout}>LOG OUT</Text>
      </View>

      <Text style={s.hello}>
        Hello, {user?.name ?? 'Caller'}
      </Text>

      <View style={s.card}>
        <Text style={s.muted}>AVAILABLE BALANCE</Text>

        <Text style={s.balance}>
          ₹{wallet.balance.toFixed(2)}
        </Text>

        <Text style={s.muted}>INR WALLET</Text>
      </View>

      <Text style={s.section}>Add credits</Text>

      <View style={s.toprow}>
        <TextInput
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          style={s.amount}
        />

        <View style={{ flex: 1 }}>
          <PrimaryButton
            title="Top up wallet"
            onPress={topup}
            loading={busy}
          />
        </View>
      </View>

      <Text style={s.section}>Available listener</Text>

      <View style={s.listener}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>A</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={s.name}>Asha</Text>
          <Text style={s.online}>
            ● Available · ₹1 / started minute
          </Text>
        </View>
      </View>

      <PrimaryButton
        title="Start call with Asha"
        onPress={start}
        loading={busy}
      />

      <Text style={s.note}>
        Media is mocked for this assessment.
        No real audio connection is created.
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#081321',
    padding: 24,
    paddingTop: 58,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    fontSize: 30,
    fontWeight: '900',
    color: '#7ce7c5',
  },
  logout: {
    color: '#9eacbf',
    fontWeight: '700',
    fontSize: 12,
  },
  hello: {
    fontSize: 25,
    color: 'white',
    fontWeight: '800',
    marginTop: 35,
  },
  card: {
    backgroundColor: '#142338',
    borderRadius: 20,
    padding: 24,
    marginTop: 24,
    borderWidth: 1,
    borderColor: '#263951',
  },
  muted: {
    color: '#9eacbf',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  balance: {
    fontSize: 42,
    color: 'white',
    fontWeight: '900',
    marginVertical: 9,
  },
  section: {
    color: 'white',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 30,
    marginBottom: 14,
  },
  toprow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  amount: {
    width: 90,
    backgroundColor: '#142338',
    borderRadius: 12,
    padding: 15,
    color: 'white',
    fontSize: 17,
  },
  listener: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#142338',
    padding: 15,
    borderRadius: 16,
    marginBottom: 18,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#294a53',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: {
    fontSize: 22,
    color: '#7ce7c5',
    fontWeight: '800',
  },
  name: {
    fontSize: 17,
    color: 'white',
    fontWeight: '800',
  },
  online: {
    color: '#7ce7c5',
    fontSize: 12,
    marginTop: 5,
  },
  note: {
    color: '#728096',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 18,
  },
});
