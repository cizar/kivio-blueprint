import Constants from 'expo-constants';

export const CORE_URL =
  (Constants.expoConfig?.extra?.coreUrl as string | undefined) ?? 'http://localhost:8787';
