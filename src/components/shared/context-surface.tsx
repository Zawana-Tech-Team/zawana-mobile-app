import { LocalizedText as Text, useLanguage } from "@/localization/provider";
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet,  View, useWindowDimensions} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthIcon, type AuthIconName } from '../auth/ui/auth-icon';
import { brand, ui } from '@/design/tokens';
/** RN Modal supplies the web focus trap/Escape handling. One surface handles safe areas and keyboards. */
export function ContextSurface({ title, visible, onClose, busy = false, children, closeLabel, footer, variant = 'default', icon = 'person' }: { title: string; visible: boolean; onClose: () => void; busy?: boolean; children: ReactNode; closeLabel?: string; footer?: ReactNode; variant?: 'default' | 'profile'; icon?: AuthIconName }) {
 const { t } = useLanguage();
 const inset = useSafeAreaInsets(), reduced = useReducedMotion(), { width } = useWindowDimensions(), desktop = width >= 768, profile = variant === 'profile';
 return <Modal visible={visible} transparent animationType={reduced ? 'none' : desktop ? 'fade' : 'slide'} onRequestClose={() => { if (!busy) onClose(); }}>
  <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.scrim, desktop && { justifyContent: 'center', padding: 24 }, profile && { backgroundColor: '#26272270', paddingBottom: desktop ? 24 : Math.max(inset.bottom, 16) }]}>
   <Pressable style={StyleSheet.absoluteFill} disabled={busy} onPress={onClose} accessibilityRole="button" accessibilityLabel={`${t('Close')}, ${t(title)}`} />
   <View accessibilityViewIsModal accessibilityLabel={t(title)} onAccessibilityEscape={() => { if (!busy) onClose(); }} style={[styles.surface, { maxHeight: '90%', paddingBottom: Math.max(20, inset.bottom), marginTop: inset.top + 16 }, desktop && { borderRadius: ui.radius.dialog, maxWidth: 520, marginTop: 0 }, profile && { width: Math.min(width - 32, 460), borderRadius: 28, paddingTop: 0, paddingBottom: 20 }]}>
    {!desktop && !profile ? <View style={styles.handle} /> : null}
    {profile ? <View style={styles.profileHeading}>
     <View style={styles.emblem} accessible={false}><View style={styles.emblemOrbit} /><AuthIcon name={icon} size={25} color={brand.accent} /></View>
     <Text accessibilityRole="header" style={styles.title}>{title}</Text>
     <Pressable disabled={busy} onPress={onClose} accessibilityRole="button" accessibilityState={{ disabled: busy }} accessibilityLabel={`${t('Close')}, ${t(title)}`} style={styles.profileClose}><Text translate={false} style={styles.cross}>×</Text></Pressable>
    </View> : <View style={styles.heading}><Text accessibilityRole="header" style={styles.title}>{title}</Text>{!footer ? <Pressable disabled={busy} onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel ? t(closeLabel) : `${t('Done')}, ${t(title)}`} style={styles.close}><Text style={styles.closeText}>Done</Text></Pressable> : null}</View>}
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.body, profile && { paddingTop: 8, gap: 18 }]}>{children}</ScrollView>
    {footer ? <View style={[styles.footer, profile && { paddingTop: 16 }]}>{footer}</View> : null}
   </View>
  </KeyboardAvoidingView>
 </Modal>;
}
const styles = StyleSheet.create({ profileHeading: { padding: 24, paddingBottom: 18, flexDirection: 'row', alignItems: 'center', gap: 12 }, emblem: { width: 48, height: 48, borderRadius: 16, backgroundColor: brand.goldSoft, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }, emblemOrbit: { position: 'absolute', width: 60, height: 60, borderRadius: 30, borderWidth: 1, borderColor: '#DEAF4640', right: -20, top: -20 }, profileClose: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#EEEBE3', alignItems: 'center', justifyContent: 'center' }, cross: { color: brand.muted, fontSize: 26, lineHeight: 32 }, scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#080D2A66' }, surface: { width: '100%', maxWidth: 600, alignSelf: 'center', backgroundColor: brand.page, borderTopLeftRadius: ui.radius.sheet, borderTopRightRadius: ui.radius.sheet, paddingTop: 12 }, handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: brand.border }, heading: { paddingHorizontal: ui.spacing.lg, paddingTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }, title: { color: brand.navy, fontSize: ui.type.title, lineHeight: 30, fontWeight: '700', letterSpacing: -.5, flex: 1 }, close: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' }, closeText: { color: brand.navy, fontWeight: '600', fontSize: 13 }, body: { padding: ui.spacing.lg, paddingTop: ui.spacing.md, gap: 16 }, footer: { paddingHorizontal: ui.spacing.lg, gap: 10 } });
