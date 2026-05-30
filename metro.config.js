/**
 * Metro bundler configuration for NITUME MIMI.
 * Windows: disable Watchman (often breaks paths with spaces, e.g. "NITUME MIMI").
 */
const path = require('path');
const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

const projectRoot = __dirname;

const config = {
  projectRoot,
  watchFolders: [projectRoot],
  resolver: {
    useWatchman: false,
  },
  watcher: {
    healthCheck: {
      enabled: false,
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(projectRoot), config);
