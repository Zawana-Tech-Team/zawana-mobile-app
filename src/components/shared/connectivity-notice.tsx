import { LocalizedText as Text } from '@/localization/provider';
import { useConnectivity } from '@/connectivity/provider';
import { brand } from '@/design/tokens';
export function ConnectivityNotice() { const { offline } = useConnectivity(); return offline ? <Text accessibilityLiveRegion="polite" style={{ color: brand.ink, backgroundColor: brand.goldSoft, paddingHorizontal: 20, paddingVertical: 10, fontSize: 12 }}>You’re offline. Reconnect to book, pay, request a refund or check in.</Text> : null; }
