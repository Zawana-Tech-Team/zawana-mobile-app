import { createContext, useCallback, useContext, useEffect, useState, forwardRef, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, type TextProps, type TextInputProps } from 'react-native';
import { useAuth } from '@/auth/auth-provider';
import { bookingStorage } from '@/booking/storage';
import { translateText } from './translate';
type Preferences = { language: 'en' | 'my'; sound: boolean; pushEnabled: boolean; pushPrompted: boolean };
const initial: Preferences = { language: 'en', sound: false, pushEnabled: false, pushPrompted: false };
const Context = createContext<{ language: 'en' | 'my'; sound: boolean; pushEnabled: boolean; pushPrompted: boolean; ready: boolean; setPreferences: (change: Partial<Preferences>) => Promise<void>; t: (value: string) => string } | null>(null);
export function LanguageProvider({ children }: { children: ReactNode }) {
 const { user } = useAuth(), key = `zawana.preferences.v1.${user?.id ?? 'signed-out'}`;
 const [saved, setSaved] = useState<{ key: string; value: Preferences } | null>(null);
 const current = saved?.key === key, value = current ? saved.value : initial;
 useEffect(() => { let active = true; void bookingStorage.getItem(key).then(raw => { let parsed = initial; try { const data = JSON.parse(raw ?? 'null'); if (data && ['en','my'].includes(data.language) && typeof data.sound === 'boolean') parsed = { ...initial, ...data, pushEnabled: data.pushEnabled === true, pushPrompted: data.pushPrompted === true }; } catch {} if (active) setSaved({ key, value: parsed }); }).catch(() => { if (active) setSaved({ key, value: initial }); }); return () => { active = false; }; }, [key]);
 const t = useCallback((text: string) => translateText(text, value.language), [value.language]);
 const setPreferences = async (change: Partial<Preferences>) => { const next = { ...value, ...change }; await bookingStorage.setItem(key, JSON.stringify(next)); setSaved({ key, value: next }); };
 return <Context.Provider value={{ ...value, ready: current, setPreferences, t }}>{children}</Context.Provider>;
}
export function useLanguage() { const context = useContext(Context); if (!context) throw new Error('LanguageProvider is required'); return context; }
/** Translate interface strings, retaining names, references and unmatched server content verbatim. */
export function LocalizedText({ children, translate = true, ...props }: TextProps & { translate?: boolean }) { const { t } = useLanguage(); const localize = (node: ReactNode): ReactNode => typeof node === 'string' && translate ? t(node) : Array.isArray(node) ? node.map(localize) : node; const { language } = useLanguage(); const metrics = StyleSheet.flatten(props.style); return <Text {...props} style={[props.style, language === 'my' ? { lineHeight: Math.max(metrics?.lineHeight ?? 0, (metrics?.fontSize ?? 14) * 1.65) } : undefined]}>{localize(children)}</Text>; }

export const LocalizedTextInput = forwardRef<TextInput, TextInputProps>(function LocalizedTextInput(props, ref) { const { t } = useLanguage(); return <TextInput {...props} ref={ref} placeholder={props.placeholder ? t(props.placeholder) : undefined} accessibilityLabel={props.accessibilityLabel ? t(props.accessibilityLabel) : undefined} />; });
