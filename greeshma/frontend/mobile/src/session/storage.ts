import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const REFRESH_TOKEN_KEY = 'astroconnect.refreshToken';
let webMemoryRefreshToken: string | null = null;

export async function getStoredRefreshToken() {
  try {
    if (Platform.OS === 'web') {
      return webMemoryRefreshToken;
    }
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setStoredRefreshToken(token: string) {
  if (Platform.OS === 'web') {
    webMemoryRefreshToken = token;
    return;
  }
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
}

export async function clearStoredRefreshToken() {
  try {
    if (Platform.OS === 'web') {
      webMemoryRefreshToken = null;
      return;
    }
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  } catch {
  }
}
