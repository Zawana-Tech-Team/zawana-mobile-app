import { AuthError } from '../auth/errors.ts';
/** Persist the operation before sending it so retrying after a timeout/restart reuses the server receipt. */
export async function activatePackage(api: { purchaseBadmintonPackage: (id: string, requestKey: string) => Promise<unknown> }, storage: { getItem: (key: string) => Promise<string | null>; setItem: (key: string, value: string) => Promise<void>; removeItem: (key: string) => Promise<void> }, userId: string, packageId: string, createKey: () => string) {
 const storageKey = `zawana.package-purchase.v1.${userId}.${packageId}`;
 const previous = await storage.getItem(storageKey);
 if (previous && !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(previous)) throw new AuthError('invalidInput', 'This pending activation needs review. Please contact ZAWANA.');
 const requestKey = previous || createKey();
 if (!previous) await storage.setItem(storageKey, requestKey);
 const result = await api.purchaseBadmintonPackage(packageId, requestKey);
 await storage.removeItem(storageKey).catch(() => {});
 return result;
}
