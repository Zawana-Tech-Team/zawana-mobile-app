import { LocalizedTextInput as TextInput, LocalizedText as Text } from '@/localization/provider';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, StyleSheet, View } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { categoryLabel, parseCheckInQr, type QrResult } from '@/attendance/domain';
import { useResource } from '@/booking/use-resource';
import { brand } from '@/design/tokens';
import { useFormTask } from '@/hooks/use-form-task';
import { AuthIcon } from '../auth/ui/auth-icon';
import { a, Fact, AttendanceAction as Button } from '../attendance/ui';
import { ContextSurface } from '../shared/context-surface';
import { QuietRow } from '../shared/quiet-ui';
import { MemberPage, Notice, shortDate } from './ui';

export function CheckInScreen() {
 const { api, user } = useAuth();
 const [permission, requestPermission] = useCameraPermissions();
 const [camera, setCamera] = useState(false), [focused, setFocused] = useState(false);
 const [foreground, setForeground] = useState(AppState.currentState === 'active');
 const [token, setToken] = useState(''), [input, setInput] = useState('');
 const [manual, setManual] = useState(false), [receipt, setReceipt] = useState(false);
 const [result, setResult] = useState<QrResult | null>(null);
 const scanLock = useRef(false), task = useFormTask();
 const cameraBlocked = permission && !permission.granted && !permission.canAskAgain;
 useFocusEffect(useCallback(() => {
  setFocused(true);
  return () => { setFocused(false); setCamera(false); };
 }, []));
 useEffect(() => {
  const listener = AppState.addEventListener('change', value => setForeground(value === 'active'));
  return () => listener.remove();
 }, []);
 const preview = useResource(useCallback((signal: AbortSignal) => api.previewCheckIn(token, { signal }), [api, token]), `${user?.id}:${token}`, !!token && !result && !task.loading);
 const accept = (value: string) => {
  if (scanLock.current) return;
  try {
   const code = parseCheckInQr(value);
   scanLock.current = true; task.setError(null);
   setToken(code); setInput(''); setCamera(false); setManual(false);
  } catch (error) {
   setCamera(false);
   task.setError(error instanceof Error ? error.message : 'Scan a ZAWANA front desk code.');
  }
 };
 const reset = () => {
  setToken(''); setInput(''); setResult(null); setCamera(false); setManual(false); setReceipt(false);
  scanLock.current = false; task.setError(null);
 };
 const toggleCamera = () => void task.run(async () => {
  if (camera) { setCamera(false); return; }
  if (!permission?.granted) {
   if (permission && !permission.canAskAgain) {
    if (Platform.OS === 'web') task.setError('Allow camera access in your browser settings, or use a QR link instead.');
    else await Linking.openSettings();
    return;
   }
   const granted = await requestPermission();
   if (!granted.granted) { task.setError('Camera access is needed to scan. You can also use the front desk QR link.'); return; }
  }
  setCamera(true);
 });
 return <MemberPage title={result ? 'Checked in.' : token ? 'Review check-in.' : 'Scan Check-in.'} sectionLabel="" tab="Membership" back onBack={() => { if (!task.loading) { if (router.canGoBack()) router.back(); else router.replace('/(member)/membership'); } }}>
  {!manual ? <Notice error={task.error} /> : null}
  {result ? <>
   <View style={styles.card} accessibilityLiveRegion="polite">
    <View style={styles.heading}><View style={styles.icon}><AuthIcon name="check" color={brand.accent} size={24} /></View><View style={{ flex: 1, gap: 4 }}><Text style={styles.title}>Check-in confirmed</Text><Text style={a.muted}>{categoryLabel(result.categoryCode)}</Text></View></View>
    <Text style={styles.title}>{result.enrollment.packageName}</Text>
    <View style={styles.balance}><Text translate={false} style={styles.number}>{result.enrollment.sessionsRemaining}</Text><Text style={a.muted}>sessions left</Text></View>
   </View>
   <Button icon="calendar" label="View my attendance" onPress={() => router.replace('/(member)/attendance')} />
   <Button secondary label="Scan another code" onPress={reset} />
   <QuietRow title="Check-in details" icon="calendar" onPress={() => setReceipt(true)} />
  </> : token ? <>
   <Notice loading={preview.loading} error={preview.error} onRetry={preview.retry} />
   {preview.data ? <View style={styles.card}>
    <Text style={styles.category}>{categoryLabel(preview.data.categoryCode)}</Text><Text style={styles.title}>{preview.data.enrollment.packageName}</Text>
    <View style={styles.previewBalance}><View style={styles.metric}><Text style={styles.metricNumber}>{preview.data.enrollment.sessionsRemaining}</Text><Text style={a.muted}>Current balance</Text></View><Text translate={false} style={styles.arrow}>→</Text><View style={styles.metric}><Text style={[styles.metricNumber, { color: brand.accent }]}>{preview.data.expectedRemaining}</Text><Text style={a.muted}>After check-in</Text></View></View>
    <Fact label="Sessions deducted" value={String(preview.data.sessionsDeducted)} /><Fact label="Valid until" value={shortDate(preview.data.enrollment.expiryDate)} />
   </View> : null}
   <Button icon="check" label="Confirm check-in" busy={task.loading} disabled={!preview.data || preview.loading} onPress={() => void task.run(async () => { const confirmed = await api.confirmCheckIn(token); setResult(confirmed); setToken(''); })} />
   <Button secondary label="Scan another code" disabled={task.loading} onPress={reset} />
   <Text style={a.muted}>If confirmation is interrupted, check your history before trying again.</Text>
  </> : <>
   <View style={styles.card}>
    <View style={styles.heading}><View style={styles.icon}><AuthIcon name="camera" color={brand.accent} size={25} /></View><View style={{ flex: 1, gap: 5 }}><Text style={styles.title}>Scan at the front desk</Text><Text style={a.muted}>Point your camera at the ZAWANA QR code.</Text></View></View>
    {camera && permission?.granted && focused && foreground ? <View style={styles.camera}>
     <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={({ data }) => accept(data)} onMountError={() => { setCamera(false); task.setError('Camera could not start. Open device settings or use the front desk QR link.'); }} />
     <View pointerEvents="none" style={styles.scanFrame} />
    </View> : null}
    {cameraBlocked ? <Text style={a.muted}>Allow camera access in device settings, or use a QR link instead.</Text> : null}
    <Button icon="camera" label={camera ? 'Stop camera' : cameraBlocked ? 'Open camera settings' : 'Scan front desk QR'} onPress={toggleCamera} busy={task.loading} />
   </View>
   <QuietRow testID="check-in-use-link" title="Use a QR link instead" icon="retail" onPress={() => { setCamera(false); task.setError(null); setManual(true); }} />
   <QuietRow title="Check-in history" icon="calendar" onPress={() => router.push('/(member)/attendance')} />
  </>}
  <ContextSurface title="Use a QR link" icon="camera" variant="profile" visible={manual} onClose={() => setManual(false)} footer={<Button label="Review check-in" disabled={!input.trim()} onPress={() => accept(input)} />}>
   <Text style={a.muted}>Paste the complete ZAWANA QR link from the front desk.</Text>
   <TextInput accessibilityLabel="Front desk QR link" placeholder="https://thezawana.com/check-in#…" placeholderTextColor={brand.muted} value={input} onChangeText={setInput} autoCapitalize="none" autoCorrect={false} secureTextEntry style={styles.input} onSubmitEditing={() => { if (input.trim()) accept(input); }} />
   <Notice error={task.error} />
  </ContextSurface>
  <ContextSurface title="Check-in details" icon="calendar" variant="profile" visible={receipt && !!result} onClose={() => setReceipt(false)}>
   {result ? <><Fact label="Check-in reference" value={result.checkInId} /><Fact label="Category" value={categoryLabel(result.categoryCode)} /><Fact label="Sessions deducted" value={String(result.sessionsDeducted)} /></> : null}
  </ContextSurface>
 </MemberPage>;
}
const styles = StyleSheet.create({
 card: { padding: 20, gap: 18, borderRadius: 22, borderWidth: 1, borderColor: brand.border, backgroundColor: brand.surface },
 heading: { flexDirection: 'row', alignItems: 'center', gap: 14 },
 icon: { width: 48, height: 48, borderRadius: 16, backgroundColor: brand.goldSoft, alignItems: 'center', justifyContent: 'center' },
 title: { fontSize: 18, lineHeight: 25, fontWeight: '600', color: brand.navy },
 category: { fontSize: 12, lineHeight: 18, color: brand.accent, fontWeight: '600' },
 camera: { height: 260, borderRadius: 18, overflow: 'hidden', backgroundColor: brand.ink, justifyContent: 'center', alignItems: 'center' },
 scanFrame: { width: 180, height: 180, borderWidth: 2, borderColor: '#FFFFFFBB', borderRadius: 20 },
 input: { minHeight: 54, borderWidth: 1, borderColor: brand.border, borderRadius: 16, padding: 14, color: brand.ink, backgroundColor: brand.surface },
 balance: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 10, paddingTop: 4 },
 number: { fontSize: 36, lineHeight: 44, fontWeight: '600', color: brand.accent },
 previewBalance: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 16, borderRadius: 18, backgroundColor: brand.page },
 metric: { flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: 6 },
 metricNumber: { fontSize: 28, lineHeight: 35, fontWeight: '600', color: brand.navy },
 arrow: { fontSize: 22, color: brand.muted },
});
