const fs = require('fs');
const path = require('path');
const {
  AndroidConfig,
  withAndroidManifest,
  withAppBuildGradle,
  withDangerousMod,
} = require('@expo/config-plugins');

const SERVICE_NAME = '.MiStockWearableService';
const PLAY_SERVICES_DEPENDENCY = 'com.google.android.gms:play-services-wearable:19.0.0';

function withWearableManifest(config) {
  return withAndroidManifest(config, (modConfig) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(modConfig.modResults);
    const services = application.service || (application.service = []);
    const alreadyAdded = services.some((service) => service.$['android:name'] === SERVICE_NAME);
    if (!alreadyAdded) {
      services.push({
        $: {
          'android:name': SERVICE_NAME,
          'android:exported': 'true',
          'android:permission': 'com.google.android.gms.wearable.BIND_LISTENER',
        },
        'intent-filter': [{
          action: [{ $: { 'android:name': 'com.google.android.gms.wearable.MESSAGE_RECEIVED' } }],
          data: [{ $: { 'android:scheme': 'wear', 'android:host': '*', 'android:pathPrefix': '/mistock/' } }],
        }],
      });
    }
    return modConfig;
  });
}

function withWearableDependency(config) {
  return withAppBuildGradle(config, (modConfig) => {
    const contents = modConfig.modResults.contents;
    if (contents.includes(PLAY_SERVICES_DEPENDENCY)) return modConfig;
    const dependency = modConfig.modResults.language === 'kotlin'
      ? `    implementation("${PLAY_SERVICES_DEPENDENCY}")`
      : `    implementation '${PLAY_SERVICES_DEPENDENCY}'`;
    modConfig.modResults.contents = `${contents.trimEnd()}\n\ndependencies {\n${dependency}\n}\n`;
    return modConfig;
  });
}

function withWearableServiceSource(config) {
  return withDangerousMod(config, ['android', async (modConfig) => {
    const packageDirectory = path.join(
      modConfig.modRequest.platformProjectRoot,
      'app', 'src', 'main', 'java', 'com', 'mistock', 'mobile',
    );
    fs.mkdirSync(packageDirectory, { recursive: true });
    fs.copyFileSync(
      path.join(__dirname, 'templates', 'MiStockWearableService.kt'),
      path.join(packageDirectory, 'MiStockWearableService.kt'),
    );
    return modConfig;
  }]);
}

module.exports = function withMiStockWearable(config) {
  config = withWearableManifest(config);
  config = withWearableDependency(config);
  config = withWearableServiceSource(config);
  return config;
};
