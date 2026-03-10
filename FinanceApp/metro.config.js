const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Support .wasm asset type (needed for expo-sqlite web worker)
config.resolver.assetExts = [...(config.resolver.assetExts || []), 'wasm'];

module.exports = config;
