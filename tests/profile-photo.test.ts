import test from 'node:test';
import assert from 'node:assert/strict';
import { setPendingProfilePhoto, bindPendingProfilePhoto, pendingProfilePhoto, clearPendingProfilePhoto } from '../src/auth/profile-photo.ts';
test('staged profile photos are exposed only after binding to the registered account', () => {
 clearPendingProfilePhoto(); setPendingProfilePhoto('data:image/png;base64,test');
 assert.equal(pendingProfilePhoto('member'), null);
 bindPendingProfilePhoto('member');
 assert.equal(pendingProfilePhoto('member'), 'data:image/png;base64,test');
 assert.equal(pendingProfilePhoto('other'), null);
 bindPendingProfilePhoto('other');
 assert.equal(pendingProfilePhoto('other'), null);
});
test('a different owner cannot clear a retryable photo, while sign-out clears it', () => {
 setPendingProfilePhoto('photo'); bindPendingProfilePhoto('member'); clearPendingProfilePhoto('other');
 assert.equal(pendingProfilePhoto('member'), 'photo'); clearPendingProfilePhoto();
 assert.equal(pendingProfilePhoto('member'), null);
});
test('reselecting a photo requires a fresh owner binding before upload', () => {
 setPendingProfilePhoto('first'); bindPendingProfilePhoto('member');
 setPendingProfilePhoto('second'); assert.equal(pendingProfilePhoto('member'), null);
 bindPendingProfilePhoto('member'); assert.equal(pendingProfilePhoto('member'), 'second');
 clearPendingProfilePhoto('member'); assert.equal(pendingProfilePhoto('member'), null);
});
