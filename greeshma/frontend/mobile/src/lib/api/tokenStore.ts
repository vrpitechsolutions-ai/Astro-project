let accessToken: string | null = null;
let refreshToken: string | null = null;
let refreshHandler: (() => Promise<string | null>) | null = null;
let unauthorizedHandler: (() => Promise<void> | void) | null = null;

export const tokenStore = {
  getAccessToken() {
    return accessToken;
  },
  setAccessToken(token: string | null) {
    accessToken = token;
  },
  getRefreshToken() {
    return refreshToken;
  },
  setRefreshToken(token: string | null) {
    refreshToken = token;
  },
  setRefreshHandler(handler: (() => Promise<string | null>) | null) {
    refreshHandler = handler;
  },
  getRefreshHandler() {
    return refreshHandler;
  },
  setUnauthorizedHandler(handler: (() => Promise<void> | void) | null) {
    unauthorizedHandler = handler;
  },
  getUnauthorizedHandler() {
    return unauthorizedHandler;
  },
  clear() {
    accessToken = null;
    refreshToken = null;
  },
};
