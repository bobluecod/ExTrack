const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Allow Metro to bundle .wasm files (needed for expo-sqlite web support).
config.resolver.assetExts = [...config.resolver.assetExts, "wasm"];

module.exports = config;
