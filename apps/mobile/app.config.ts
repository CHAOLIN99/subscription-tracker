import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Subscription Tracker',
  slug: 'subscription-tracker',
  version: '1.0.0',
  scheme: 'subscription-tracker',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  ios: { bundleIdentifier: 'io.github.chaolin99.subscriptiontracker' },
  android: {
    package: 'io.github.chaolin99.subscriptiontracker',
    adaptiveIcon: {
      foregroundImage: './assets/icon-foreground.png',
      monochromeImage: './assets/icon-monochrome.png',
      backgroundColor: '#0a5cd6',
    },
  },
  plugins: [
    'expo-router',
    [
      'expo-notifications',
      { icon: './assets/icon-notification.png', color: '#0a5cd6' },
    ],
    'expo-background-task',
    'expo-sharing',
  ],
};

export default config;
