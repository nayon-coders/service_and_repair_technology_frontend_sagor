const normalizeApiBaseUrl = (raw?: string): string => {
  if (!raw || !raw.trim()) return '/api/v1';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (trimmed.endsWith('/api/v1')) return trimmed;
  if (trimmed.endsWith('/api')) return `${trimmed}/v1`;
  return `${trimmed}/api/v1`;
};

export const config = {
  apiBaseUrl: normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
  appName: 'Business Management System',
  appVersion: '1.0.0',
  environment: import.meta.env.MODE || 'development',
};

