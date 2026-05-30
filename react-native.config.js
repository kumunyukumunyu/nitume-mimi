module.exports = {
  project: {
    ios: {},
    android: {},
  },
  assets: ['./src/assets/fonts/'],
  dependencies: {
  // Android: OSM via WebView (OsmWebMap). react-native-maps uses Google Maps SDK and requires an API key.
    'react-native-maps': {
      platforms: {
        android: null,
      },
    },
  },
};
