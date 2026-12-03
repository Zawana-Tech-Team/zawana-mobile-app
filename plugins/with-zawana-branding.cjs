const { copyFile, mkdir } = require('node:fs/promises');
const path = require('node:path');
const { AndroidConfig, withAndroidColors, withAndroidManifest, withDangerousMod, withMainApplication } = require('expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

/** Native defaults only; delivery/permission handling remains with the notification provider. */
module.exports = function withZawanaBranding(config) {
  config = withAndroidManifest(config, mod => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    // React Native updates font metrics in onConfigurationChanged. Keep one JS
    // auth tree alive rather than recreating it during a system text-size change.
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(mod.modResults);
    const changes = new Set((activity.$['android:configChanges'] || '').split('|').filter(Boolean));
    changes.add('fontScale');
    activity.$['android:configChanges'] = [...changes].join('|');
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(application, 'com.google.firebase.messaging.default_notification_icon', '@drawable/ic_zawana_notification', 'resource');
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(application, 'com.google.firebase.messaging.default_notification_color', '@color/zawana_notification_color', 'resource');
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(application, 'com.google.firebase.messaging.default_notification_channel_id', 'zawana_updates', 'value');
    return mod;
  });
  config = withAndroidColors(config, mod => {
    const colors = mod.modResults.resources.color ?? [];
    mod.modResults.resources.color = [...colors.filter(color => color.$.name !== 'zawana_notification_color'), { $: { name: 'zawana_notification_color' }, _: '#161442' }];
    return mod;
  });
  config = withDangerousMod(config, ['android', async mod => {
    const destination = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/drawable-xxxhdpi');
    await mkdir(destination, { recursive: true });
    await copyFile(path.join(mod.modRequest.projectRoot, 'assets/brand/android/notification.png'), path.join(destination, 'ic_zawana_notification.png'));
    return mod;
  }]);
  config = withMainApplication(config, mod => {
    if (mod.modResults.language !== 'kt') throw new Error('ZAWANA notification branding expects the Expo Kotlin MainApplication template.');
    mod.modResults.contents = mergeContents({
      tag: 'zawana-notification-channel',
      src: mod.modResults.contents,
      anchor: /super\.onCreate\(\)/,
      offset: 1,
      comment: '//',
      newSrc: `    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
      val manager = getSystemService(android.content.Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
      val channel = android.app.NotificationChannel("zawana_updates", "ZAWANA updates", android.app.NotificationManager.IMPORTANCE_DEFAULT)
      channel.description = "Booking and club updates from ZAWANA"
      manager.createNotificationChannel(channel)
    }`,
    }).contents;
    return mod;
  });
  return config;
};
