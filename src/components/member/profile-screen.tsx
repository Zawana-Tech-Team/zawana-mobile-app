import { LocalizedText as Text } from '@/localization/provider';
import { AccountSettings } from '../shared/account-settings';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { useFormTask } from '@/hooks/use-form-task';
import { brand } from '@/design/tokens';
import { Button, MemberPage, Notice, s } from './ui';
import { ContextSurface } from '../shared/context-surface';
import { QuietRow } from '../shared/quiet-ui';

export function ProfileScreen() {
  const { user, signOut } = useAuth(), task = useFormTask();
  const [logout, setLogout] = useState(false);
  if (!user) return null;
  return <MemberPage title="Your settings." sectionLabel="MAKE IT YOURS" tab="Profile">
    <AccountSettings />
    <Text style={{ color: brand.muted, fontSize: 10, fontWeight: '700', letterSpacing: 1.8, marginTop: 14 }}>YOUR RECORDS</Text>
    <View style={{ gap: 8 }}>
      <QuietRow title="Attendance & history" icon="calendar" onPress={() => router.push('/(member)/attendance')} />
      <QuietRow title="Payment records" icon="retail" onPress={() => router.push('/(member)/payments')} />
      <QuietRow title="My private courses" icon="badminton" onPress={() => router.push('/(member)/courses')} />
    </View>
    <View style={{ marginTop: 12 }}><QuietRow title="Sign out" icon="lock" onPress={() => { task.setError(null); setLogout(true); }} /></View>
    <Text style={[s.caption, { textAlign: 'center', paddingVertical: 8 }]}>Display size & motion follow your device settings.</Text>
    <ContextSurface variant="profile" icon="lock" visible={logout} title="Sign out?" busy={task.loading} onClose={() => setLogout(false)} footer={<><Button label="Sign out" busy={task.loading} onPress={() => void task.run(signOut)} /><Button secondary label="Stay signed in" disabled={task.loading} onPress={() => setLogout(false)} /></>}><Text style={s.body}>Your saved session on this device will be removed.</Text><Notice error={task.error} /></ContextSurface>
  </MemberPage>;
}
