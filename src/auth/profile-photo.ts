// Image contents stay in memory; drafts persist only native local URIs.
let pendingPhoto: { data: string; ownerId: string | null } | null = null;
export function setPendingProfilePhoto(dataUrl: string | null) { pendingPhoto = dataUrl ? { data: dataUrl, ownerId: null } : null; }
export function bindPendingProfilePhoto(ownerId: string) { if (pendingPhoto && pendingPhoto.ownerId === null) pendingPhoto.ownerId = ownerId; }
export function pendingProfilePhoto(ownerId: string) { return pendingPhoto?.ownerId === ownerId ? pendingPhoto.data : null; }
export function clearPendingProfilePhoto(ownerId?: string) { if (!ownerId || pendingPhoto?.ownerId === ownerId) pendingPhoto = null; }
