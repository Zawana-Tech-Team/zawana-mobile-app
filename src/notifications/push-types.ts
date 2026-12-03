export type PushRegistration = { id: string; secret: string; binding: string; token: string; platform: 'android' | 'ios'; projectId: string; sound: boolean; language?: 'en' | 'my' };
export type PushProof = Pick<PushRegistration, 'id' | 'secret' | 'binding'>;
export type PushEnvelope = { notificationId: string; userId: string };
export type PushConfig = { configured: boolean; projectId: string | null };
export function pushConfig(v: unknown): PushConfig {
 if (!v || typeof v !== 'object' || !('configured' in v) || typeof v.configured !== 'boolean' || !('projectId' in v) || !(v.projectId === null || typeof v.projectId === 'string')) throw new Error('Mobile alert configuration could not be read.');
 return v as PushConfig;
}
export function pushEnvelope(v: unknown): PushEnvelope | null {
 if (!v || typeof v !== 'object' || !('notificationId' in v) || !('userId' in v) || typeof v.notificationId !== 'string' || typeof v.userId !== 'string' || !/^[A-Za-z0-9_-]{1,160}$/.test(v.notificationId) || !/^[A-Za-z0-9_-]{1,160}$/.test(v.userId)) return null;
 return { notificationId: v.notificationId, userId: v.userId };
}
export class PushDeduplication {
 private seen = new Set<string>();
 accept(value: PushEnvelope, owner: string | null, enabled: boolean) {
  if (!enabled || owner !== value.userId) return false;
  const key = `${value.userId}:${value.notificationId}`;
  if (this.seen.has(key)) return false;
  this.seen.add(key);
  if (this.seen.size > 500) this.seen.delete(this.seen.values().next().value!);
  return true;
 }
}
