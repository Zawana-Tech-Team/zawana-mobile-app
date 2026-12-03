const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
// SDK 57 Router consumes named exports; patched query-string exposes a default object.
// Resolve only Router's imports through the adapter, keeping the patched parser intact.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'query-string' && /[\\/]node_modules[\\/]expo-router[\\/]/.test(context.originModulePath)) {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'src/compat/query-string.ts') };
  }
  return context.resolveRequest(context, moduleName, platform);
};
module.exports = withNativeWind(config, { input: './src/global.css' });
