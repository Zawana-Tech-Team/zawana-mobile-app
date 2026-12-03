import { useLanguage, LocalizedText as Text } from "@/localization/provider";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { router, usePathname, type Href } from 'expo-router';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { brand } from '@/design/tokens';
import { tabMotion } from '@/design/motion';
import { AuthIcon, type AuthIconName } from '../auth/ui/auth-icon';
import { SelectionPressable } from '../booking/selection-pressable';

const destinationPath = (href: Href) => (typeof href === 'string' ? href : href.pathname).replace(/\/\([^/]+\)/g, '').replace(/\/$/, '') || '/';
const NavigationContext = createContext<{ pending: boolean; navigate: (href: Href, currentPath: string) => void } | null>(null);

/** Lives above the stack so rapid taps stay locked when the outgoing tab unmounts. */
export function TabNavigationProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [pending, setPending] = useState(false);
  const locked = useRef(false);
  const target = useRef('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const reduced = useReducedMotion();
  const unlock = useCallback(() => { locked.current = false; setPending(false); }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!locked.current || target.current !== pathname) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(unlock, reduced ? 120 : tabMotion.duration + 60);
  }, [pathname, reduced, unlock]);
  const navigate = useCallback((href: Href, currentPath: string) => {
    if (locked.current || destinationPath(href) === currentPath) return;
    locked.current = true;
    target.current = destinationPath(href);
    setPending(true);
    // Release after arrival and motion; recover if routing never commits.
    timer.current = setTimeout(unlock, 2000);
    try { router.replace(href); } catch (error) { clearTimeout(timer.current); unlock(); throw error; }
  }, [unlock]);
  const value = useMemo(() => ({ pending, navigate }), [pending, navigate]);
  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export function useTabNavigation() {
  const context = useContext(NavigationContext);
  const pathname = usePathname();
  if (!context) throw new Error('Tab navigation requires TabNavigationProvider.');
  return {
    pending: context.pending,
    isCurrent: (href: Href) => destinationPath(href) === pathname,
    navigate: (href: Href) => context.navigate(href, pathname),
  };
}

export function NavigationTab({ label, icon, selected, disabled, onPress, testID, badge = 0 }: {
  label: string; icon: AuthIconName; selected: boolean; disabled: boolean; onPress: () => void; testID?: string; badge?: number;
}) {
  const { t, language } = useLanguage();
  const { width } = useWindowDimensions();
  const emphasis = useSharedValue(0);
  useEffect(() => { emphasis.set(withTiming(selected ? 1 : 0, tabMotion)); }, [selected, emphasis]);
  const iconMotion = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(emphasis.get(), [0, 1], ['#FFF5D400', brand.goldSoft]),
    transform: [{ translateY: -emphasis.get() * 1.5 }],
  }));
  const indicatorMotion = useAnimatedStyle(() => ({ opacity: emphasis.get(), transform: [{ scaleX: .4 + emphasis.get() * .6 }] }));
  return <SelectionPressable testID={testID} restColor="transparent" disabled={disabled} onPress={onPress}
    accessibilityRole="tab" accessibilityLabel={`${t(label)}${badge > 0 ? `, ${t(`${badge} pending actions`)}` : ''}`} accessibilityState={{ selected, disabled }} aria-selected={selected} style={s.tab}>
    <Animated.View style={[s.icon, iconMotion]}><AuthIcon name={icon} size={21} color={selected ? brand.accent : brand.muted} />{badge > 0 ? <View style={{ position: 'absolute', right: -9, top: -5, paddingHorizontal: 4, minWidth: 20, minHeight: 18, borderRadius: 9, backgroundColor: brand.gold, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 9, fontWeight: '700', color: brand.ink }}>+{badge}</Text></View> : null}</Animated.View>
    <Animated.Text style={[s.label, language === 'my' && { lineHeight: 20 }, width < 360 && { fontSize: 9 }, selected && s.selectedLabel]}>{t(label)}</Animated.Text>
    <Animated.View style={[s.indicator, indicatorMotion]} />
  </SelectionPressable>;
}

const s = StyleSheet.create({
  tab: { flex: 1, minHeight: 54, alignItems: 'center', gap: 3, paddingHorizontal: 2 },
  icon: { width: 42, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 10, lineHeight: 14, color: brand.muted, textAlign: 'center' },
  selectedLabel: { color: brand.navy, fontWeight: '700' },
  indicator: { width: 16, height: 3, borderRadius: 2, backgroundColor: brand.gold },
});
