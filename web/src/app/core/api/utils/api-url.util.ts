import { environment } from '../../../../environments/environment';

export function buildApiUrl(path: string): string {
  const base = environment.apiUrl.replace(/\/+$/, '');
  return `${base}/${path.replace(/^\/+/, '')}`;
}

export function isApiRequest(url: string): boolean {
  const base = buildApiUrl('/api');
  const path = url.split(/[?#]/)[0];

  return path === base || path.startsWith(`${base}/`);
}

export function isApiEndpoint(url: string, endpoint: string): boolean {
  return url.split(/[?#]/)[0] === buildApiUrl(endpoint);
}
