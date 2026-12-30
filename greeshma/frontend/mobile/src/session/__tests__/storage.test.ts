import { getStoredRefreshToken, setStoredRefreshToken, clearStoredRefreshToken } from '../storage';

jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

describe('Session storage (no localStorage)', () => {
  it('stores, reads, and clears refresh token in memory on web', async () => {
    expect(await getStoredRefreshToken()).toBeNull();
    await setStoredRefreshToken('test-refresh-token-123');
    expect(await getStoredRefreshToken()).toBe('test-refresh-token-123');
    await clearStoredRefreshToken();
    expect(await getStoredRefreshToken()).toBeNull();
  });
});
