import { Platform, Linking } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { randomUUID } from 'expo-crypto';
import { secureDeviceStorage } from '@/auth/storage';
import type { AuthApi } from '@/auth/api';
import { PushDeduplication, pushEnvelope, type PushEnvelope, type PushProof, type PushRegistration } from './push-types';
const installKey = 'zawana.push.install.v1', registrationKey = 'zawana.push.registration.v1', pendingKey = 'zawana.push.revoke.v1';
let owner: string | null = null, sound = false;
const visible = new PushDeduplication(), opened = new PushDeduplication();
export const nativePushSupported = true;
Notifications.setNotificationHandler({ handleNotification: async notification => {
 const data = pushEnvelope(notification.request.content.data), show = !!data && visible.accept(data, owner, !!owner);
 return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show && sound, shouldSetBadge: false };
} });
export function setPushOwner(next: string | null, audible = false) { owner = next; sound = audible; if (!next) { void Notifications.dismissAllNotificationsAsync().catch(() => {}); void Notifications.clearLastNotificationResponseAsync().catch(() => {}); } }
export async function prepareNativePush(projectId: string, audible: boolean, binding: string, requestPermission: boolean): Promise<PushRegistration | null> {
 const embeddedProject = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
 if (embeddedProject !== projectId) throw new Error('This app build cannot enable alerts on this server.');
 if (Platform.OS === 'android') {
  await Notifications.setNotificationChannelAsync('zawana-alerts', { name: 'ZAWANA alerts', importance: Notifications.AndroidImportance.DEFAULT, sound: 'default' });
  await Notifications.setNotificationChannelAsync('zawana-silent', { name: 'ZAWANA silent updates', importance: Notifications.AndroidImportance.LOW, sound: null, enableVibrate: false });
 }
 let permission = await Notifications.getPermissionsAsync();
 if (!permission.granted && permission.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL && requestPermission) permission = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: true } });
 if (!permission.granted && permission.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL) return null;
 let installation: { id: string; secret: string };
 const saved = await secureDeviceStorage.getItem(installKey);
 if (saved) { installation = JSON.parse(saved); if (!/^[a-f0-9-]{36}$/.test(installation.id) || !/^[a-f0-9]{64}$/.test(installation.secret)) throw new Error('Mobile alerts need to be reset on this device.'); }
 else { installation = { id: randomUUID(), secret: randomUUID().replaceAll('-', '') + randomUUID().replaceAll('-', '') }; await secureDeviceStorage.setItem(installKey, JSON.stringify(installation)); }
 const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
 return { ...installation, token, projectId, binding, sound: audible, platform: Platform.OS === 'ios' ? 'ios' : 'android' };
}
export async function rememberPushRegistration(registration: PushRegistration, userId: string) {
 const proof = { id: registration.id, secret: registration.secret, binding: registration.binding, userId };
 await secureDeviceStorage.setItem(registrationKey, JSON.stringify(proof));
}
export async function flushPushRevocation(api: AuthApi) {
 const saved = await secureDeviceStorage.getItem(pendingKey); if (!saved) return;
 const proof: PushProof = JSON.parse(saved); await api.revokeNativePush(proof); await secureDeviceStorage.removeItem(pendingKey);
}
export async function disableNativePush(api: AuthApi, userId?: string) {
 setPushOwner(null);
 const saved = await secureDeviceStorage.getItem(registrationKey); if (!saved) return;
 const { userId: registeredUser, ...proof } = JSON.parse(saved) as PushProof & { userId: string };
 if (userId && registeredUser !== userId) return;
 await secureDeviceStorage.setItem(pendingKey, JSON.stringify(proof));
 await api.revokeNativePush(proof); await secureDeviceStorage.removeItem(pendingKey);
 // A later registration may already belong to a different account; do not clear that proof.
 if (await secureDeviceStorage.getItem(registrationKey) === saved) await secureDeviceStorage.removeItem(registrationKey);
}
export function listenForPush(onReceive: () => void, onOpen: (value: PushEnvelope) => void, onRotate: () => void) {
 const receive = Notifications.addNotificationReceivedListener(() => onReceive());
 const open = (response: Notifications.NotificationResponse | null) => {
  if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
  const data = pushEnvelope(response.notification.request.content.data);
  if (data && opened.accept(data, data.userId, true)) onOpen(data);
 };
 const response = Notifications.addNotificationResponseReceivedListener(open), rotate = Notifications.addPushTokenListener(onRotate);
 open(Notifications.getLastNotificationResponse());
 return () => { receive.remove(); response.remove(); rotate.remove(); };
}
export async function openPushSettings() { await Linking.openSettings(); }
