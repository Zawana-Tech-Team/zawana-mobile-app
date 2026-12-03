import { LocalizedTextInput as TextInput, useLanguage, LocalizedText as Text } from '@/localization/provider';
import { useNativePush } from '@/notifications/native-provider';
import { Segments } from './controls';
import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { ActivityIndicator, StyleSheet, Switch, View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { useFormTask } from '@/hooks/use-form-task';
import { brand } from '@/design/tokens';
import { Avatar } from '../member/membership-card';
import { Button, Notice, s } from '../member/ui';
import { QuietRow } from './quiet-ui';
import { ContextSurface } from './context-surface';
import { AuthIcon } from '../auth/ui/auth-icon';
import { SelectionPressable } from '../booking/selection-pressable';


export function AccountSettings() {
  const auth = useAuth(), task = useFormTask();
  const [editing, setEditing] = useState(false), [security, setSecurity] = useState(false), [recoverySent, setRecoverySent] = useState(false);
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [message, setMessage] = useState('');
  const preferences = useLanguage(), push = useNativePush();
  const user = auth.user;
  if (!user) return null;
  const busy = task.loading || auth.busy;
  const editProfile = () => { setName(user.name); setPhone(user.phone ?? ''); task.setError(null); setEditing(true); };
  const changePhoto = () => void task.run(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7, base64: true });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset.base64 || (asset.fileSize && asset.fileSize > 5 * 1024 * 1024)) throw new Error('Choose a photo smaller than 5 MB.');
    await auth.uploadAvatar(`data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`);
    setMessage('Profile photo updated.');
  });
  return <>
    <View style={a.identity}><Avatar user={user} /><View style={a.identityText}><Text translate={false} style={s.sectionTitle}>{user.name}</Text><Text translate={false} style={s.caption}>{user.email}</Text>{user.phone ? <Text translate={false} style={s.caption}>{user.phone}</Text> : null}</View></View>
    <View style={a.group}>
      <QuietRow title="Edit profile" subtitle="Name, phone & photo" icon="person" onPress={editProfile} />
      <QuietRow title="Security settings" subtitle="Password & account access" icon="lock" onPress={() => { task.setError(null); setRecoverySent(false); setSecurity(true); }} />
    </View>
    <Text style={a.label}>PREFERENCES</Text>
    <View style={a.preferences}>
      <Text style={s.strong}>Language</Text>
      <Segments label="Language preference" value={preferences.language} onChange={language => { if (preferences.ready && !task.loading && (language === 'en' || language === 'my')) void task.run(() => preferences.setPreferences({ language })); }} options={[{ value: 'en', label: 'English' }, { value: 'my', label: 'မြန်မာ' }]} />
      <View style={a.divider} />
      <View style={s.split}><View style={a.identityText}><Text style={s.strong}>Notification sound</Text><Text style={s.caption}>Play a sound for club updates.</Text></View><Switch trackColor={{ true: brand.gold }} thumbColor={brand.surface} style={{ minHeight: 44 }} accessibilityLabel={preferences.t('Notification sound preference')} value={preferences.sound} disabled={!preferences.ready || task.loading} onValueChange={sound => void task.run(() => preferences.setPreferences({ sound }))} /></View>
      {push.supported ? <>
        <View style={a.divider} />
        <View style={s.split}><View style={a.identityText}><Text style={s.strong}>Mobile alerts</Text><Text style={s.caption}>{push.configured ? 'Booking updates & requests' : 'Mobile alerts are not available right now.'}</Text></View>{push.configured ? <Switch trackColor={{ true: brand.gold }} thumbColor={brand.surface} style={{ minHeight: 44 }} accessibilityLabel={preferences.t('Mobile alerts')} value={push.enabled} disabled={push.busy} onValueChange={enabled => void (enabled ? push.enable() : push.disable())} /> : null}</View>
        <Notice error={push.error} />
        <Button secondary label="Device notification settings" onPress={() => void push.settings()} />
      </> : null}
    </View>
    <Notice error={!editing && !security ? task.error : null} />
    {auth.registrationPhotoError && !editing ? <><Notice error={auth.registrationPhotoError} /><Button secondary label="Retry profile photo" busy={busy} onPress={() => void task.run(auth.retryRegistrationPhoto)} /></> : null}
    {message ? <Text accessibilityLiveRegion="polite" style={s.caption}>{message}</Text> : null}
    <ContextSurface title="Edit profile" variant="profile" icon="person" visible={editing} busy={busy} onClose={() => setEditing(false)} footer={<Button label="Save profile" busy={busy} disabled={name.trim().length < 2} onPress={() => void task.run(async () => { await auth.saveProfile({ name: name.trim(), phone: phone.trim() || null }); setEditing(false); setMessage('Profile updated.'); })} />}>
      <View style={a.photoSection}>
        <SelectionPressable disabled={busy} accessibilityRole="button" accessibilityLabel={preferences.t('Change profile photo')} accessibilityState={{ disabled: busy, busy }} onPress={changePhoto} style={a.photoAction}>
          <Avatar user={user} /><View style={a.cameraBadge}>{busy ? <ActivityIndicator size="small" color={brand.navy} /> : <AuthIcon name="camera" size={17} color={brand.navy} />}</View>
        </SelectionPressable>
        <Text style={s.caption}>Tap to change photo</Text>
      </View>
      {auth.registrationPhotoError ? <><Notice error={auth.registrationPhotoError} /><Button secondary label="Retry profile photo" busy={busy} onPress={() => void task.run(auth.retryRegistrationPhoto)} /></> : null}
      <View style={a.formField}><Text style={a.fieldLabel}>Full name</Text><View style={a.inputRow}><AuthIcon name="person" size={19} color={brand.muted} /><TextInput accessibilityLabel="Name" value={name} onChangeText={setName} maxLength={100} autoComplete="name" autoCapitalize="words" editable={!busy} style={a.input} /></View></View>
      <View style={a.formField}><Text style={a.fieldLabel}>Phone</Text><View style={a.inputRow}><AuthIcon name="phone" size={19} color={brand.muted} /><TextInput accessibilityLabel="Phone" placeholder="Add a phone number" placeholderTextColor={brand.muted} value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" maxLength={30} editable={!busy} style={a.input} /></View></View>
      <AccountEmail email={user.email} />
      <Notice error={task.error} />
    </ContextSurface>
    <ContextSurface title={recoverySent ? 'Check your inbox' : 'Security settings'} variant="profile" icon={recoverySent ? 'check' : 'lock'} visible={security} busy={busy} onClose={() => setSecurity(false)} footer={recoverySent ? <Button label="Done" onPress={() => setSecurity(false)} /> : <Button label="Send reset link" busy={busy} onPress={() => void task.run(async () => { await auth.requestPasswordReset(user.email); setRecoverySent(true); })} />}>
      <Text style={s.body}>{recoverySent ? 'If password recovery is available for this account, check your email.' : 'We’ll email you a link to reset your password.'}</Text>
      <AccountEmail email={user.email} />
      <Notice error={task.error} />
    </ContextSurface>
  </>;
}

function AccountEmail({ email }: { email: string }) {
  return <View style={a.emailCard}><AuthIcon name="lock" size={18} color={brand.muted} /><View style={a.identityText}><Text style={s.caption}>Account email</Text><Text translate={false} style={a.email}>{email}</Text></View></View>;
}

const a = StyleSheet.create({
  photoSection: { alignItems: 'center', gap: 10, paddingBottom: 4 },
  photoAction: { padding: 7, borderWidth: 1, borderColor: brand.border, borderRadius: 30, backgroundColor: brand.surface },
  cameraBadge: { position: 'absolute', bottom: 0, right: -3, width: 32, height: 32, borderRadius: 16, backgroundColor: brand.gold, borderWidth: 3, borderColor: brand.page, justifyContent: 'center', alignItems: 'center' },
  formField: { gap: 8 },
  fieldLabel: { color: brand.navy, fontSize: 12, fontWeight: '600' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 54, backgroundColor: brand.surface, borderColor: brand.border, borderWidth: 1, borderRadius: 14 },
  input: { flex: 1, minWidth: 0, color: brand.navy, paddingVertical: 15, fontSize: 15, lineHeight: 22 },
  emailCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: '#EEEBE3', borderRadius: 14 },
  email: { color: brand.navy, fontSize: 13, lineHeight: 20 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 18 },
  identityText: { flex: 1, gap: 4 },
  group: { gap: 8 },
  label: { color: brand.muted, fontSize: 10, fontWeight: '700', letterSpacing: 1.8, marginTop: 14, marginBottom: 2 },
  preferences: { backgroundColor: brand.surface, borderWidth: 1, borderColor: brand.border, borderRadius: 20, padding: 18, gap: 14 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: brand.border },
});
