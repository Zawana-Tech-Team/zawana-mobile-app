import type { AuthApi } from '@/auth/api';
import type { PushEnvelope, PushRegistration } from './push-types';
export const nativePushSupported = false;
export async function prepareNativePush(projectId: string, sound: boolean, binding: string, requestPermission: boolean): Promise<PushRegistration | null> { void projectId; void sound; void binding; void requestPermission; return null; }
export function setPushOwner(owner: string | null, sound = false) { void owner; void sound; }
export async function rememberPushRegistration(registration: PushRegistration, userId: string) { void registration; void userId; }
export async function disableNativePush(api: AuthApi, userId?: string) { void api; void userId; }
export async function flushPushRevocation(api: AuthApi) { void api; }
export function listenForPush(onReceive: () => void, onOpen: (value: PushEnvelope) => void, onRotate: () => void) { void onReceive; void onOpen; void onRotate; return () => {}; }
export async function openPushSettings() {}
