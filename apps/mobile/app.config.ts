import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Subscription Tracker',
  slug: 'subscription-tracker',
  version: '1.0.0',
  scheme: 'subscription-tracker',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  ios: { bundleIdentifier: 'io.github.chaolin99.subscriptiontracker' },
  android: { package: 'io.github.chaolin99.subscriptiontracker' },
  plugins: [
    'expo-router',
    'expo-notifications',
    'expo-background-task',
    'expo-sharing',
  ],
};

export default config;
