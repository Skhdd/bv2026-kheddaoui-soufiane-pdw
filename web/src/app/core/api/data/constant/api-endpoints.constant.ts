export const API_ENDPOINTS = {
  health: {
    live: '/health/live',
    ready: '/health/ready',
  },
  auth: {
    register: '/api/auth/register',
    login: '/api/auth/login',
    refresh: '/api/auth/refresh',
    logout: '/api/auth/logout',
    logoutAll: '/api/auth/logout-all',
  },
  account: {
    me: '/api/account/me',
  },
} as const;
