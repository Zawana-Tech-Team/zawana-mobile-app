import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const require = createRequire(import.meta.url);
const { getConfig } = require('expo/config');
const root = fileURLToPath(new URL('../', import.meta.url));

function config(overrides = {}) {
  const keys = ['APP_ENV', 'EAS_BUILD_PROFILE', 'EAS_BUILD_PLATFORM', 'EXPO_PUBLIC_API_URL',
    'ANDROID_PACKAGE', 'EXPO_PUBLIC_FIREBASE_PROJECT_ID', 'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID',
    'FIREBASE_ANDROID_CONFIG', 'FIREBASE_IOS_CONFIG', 'GOOGLE_IOS_URL_SCHEME'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  try {
    keys.forEach(key => delete process.env[key]);
    Object.assign(process.env, { APP_ENV: 'preview', EAS_BUILD_PROFILE: 'preview',
      EXPO_PUBLIC_API_URL: 'https://thezawana.com/api', ...overrides });
    return getConfig(root).exp;
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test('release config preserves identity and branding and disables cleartext traffic', () => {
  const exp = config();
  assert.equal(exp.android.package, 'com.zawana.mobile');
  assert.equal(exp.version, '1.0.2');
  assert.equal(exp.name, 'ZAWANA');
  assert.equal(exp.icon, './assets/brand/android/icon.png');
  assert.deepEqual(exp.scheme, ['zawana', 'zawanamobileapp']);
  assert.equal(exp.extra.eas.projectId, '104df23b-6450-4217-be6c-7d1ecf98689f');
  assert.equal(exp.slug, 'zawana-mobile-app');
  assert.equal(exp.android.adaptiveIcon.backgroundColor, '#FFFFFF');
  assert.ok(exp.android.adaptiveIcon.monochromeImage.includes('assets/brand/android/'));
  const splash = exp.plugins.find(p => Array.isArray(p) && p[0] === 'expo-splash-screen');
  assert.equal(splash[1].backgroundColor, '#FFFFFF');
  assert.equal(splash[1].image, './assets/brand/android/splash.png');
  assert.ok(exp.android.permissions.includes('android.permission.CAMERA'));
  assert.ok(exp.android.blockedPermissions.includes('android.permission.RECORD_AUDIO'));
  const properties = exp.plugins.find(p => Array.isArray(p) && p[0] === 'expo-build-properties');
  assert.equal(properties[1].android.usesCleartextTraffic, false);
});

test('preview and production reject missing, insecure, local and credential-bearing API endpoints', () => {
  for (const profile of ['preview', 'production', 'production-apk']) {
    for (const url of ['', 'not-a-url', 'http://thezawana.com/api', 'https://localhost/api',
      'https://10.0.2.2:8000/api', 'https://api.local/api', 'https://user:password@thezawana.com/api',
      'https://thezawana.com/api?token=secret', 'https://thezawana.com/api#secret']) {
      assert.throws(() => config({ EAS_BUILD_PROFILE: profile, EXPO_PUBLIC_API_URL: url }),
        /HTTPS|public HTTPS/);
    }
  }
});

test('a local development APP_ENV cannot bypass preview release validation', () => {
  assert.throws(() => config({ APP_ENV: 'development', EXPO_PUBLIC_API_URL: 'http://10.0.2.2:8000' }), /HTTPS/);
  const exp = config({ APP_ENV: 'development', EAS_BUILD_PROFILE: 'development',
    EXPO_PUBLIC_API_URL: 'http://10.0.2.2:8000' });
  const properties = exp.plugins.find(p => Array.isArray(p) && p[0] === 'expo-build-properties');
  assert.equal(properties[1].android.usesCleartextTraffic, true);
});

test('Android builds reject missing Firebase files and package identifier overrides', () => {
  assert.throws(() => config({ EAS_BUILD_PLATFORM: 'android',
    FIREBASE_ANDROID_CONFIG: '/missing/zawana-google-services.json' }), /Supply FIREBASE_ANDROID_CONFIG/);
  assert.throws(() => config({ ANDROID_PACKAGE: 'com.other.app' }), /existing Android application ID/);
});

test('Android Firebase files must match package, project and Google web client', () => {
  const dir = mkdtempSync(join(tmpdir(), 'zawana-firebase-config-'));
  const file = join(dir, 'google-services.json');
  const firebase = (packageName) => ({ project_info: { project_id: 'expected-project' }, client: [{
    client_info: { android_client_info: { package_name: packageName } },
    oauth_client: [{ client_type: 3, client_id: 'expected-web-client' }],
  }] });
  const env = { EAS_BUILD_PLATFORM: 'android', FIREBASE_ANDROID_CONFIG: file };
  try {
    writeFileSync(file, JSON.stringify(firebase('com.other.app')));
    assert.throws(() => config(env), /registered Android application ID/);
    writeFileSync(file, JSON.stringify(firebase('com.zawana.mobile')));
    assert.throws(() => config({ ...env, EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'wrong-project' }), /same Firebase project/);
    assert.throws(() => config({ ...env, EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: 'wrong-client' }), /type 3 OAuth client/);
    assert.equal(config({ ...env, EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'expected-project',
      EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: 'expected-web-client' }).android.package, 'com.zawana.mobile');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// EAS native-folder exclusions must not omit nested branding asset folders.
test('EAS archive retains native branding assets and plugin while excluding root native projects', () => {
  const ignore = require('ignore')().add(readFileSync(join(root, '.easignore'), 'utf8'));
  assert.equal(ignore.ignores('android/app/build.gradle'), true);
  assert.equal(ignore.ignores('ios/Podfile'), true);
  for (const path of ['assets/brand/android/icon.png', 'assets/brand/android/adaptive-foreground.png',
    'assets/brand/android/adaptive-monochrome.png', 'assets/brand/android/splash.png',
    'assets/brand/android/notification.png', 'plugins/with-zawana-branding.cjs']) {
    assert.equal(ignore.ignores(path), false, `${path} must be uploaded to EAS`);
    assert.ok(readFileSync(join(root, path)).length > 0);
  }
});

test('only the named emulator acceptance profile enables local API transport', () => {
  assert.equal(config().extra.localAcceptance, false);
  const qa = config({ EAS_BUILD_PROFILE: 'development-acceptance', EXPO_PUBLIC_API_URL: 'http://10.0.2.2:8000/api' });
  assert.equal(qa.extra.localAcceptance, true);
  const development = config({ EAS_BUILD_PROFILE: 'development', APP_ENV: 'development', EXPO_PUBLIC_API_URL: 'http://10.0.2.2:8000/api' });
  assert.equal(development.extra.localAcceptance, false);
});
