import { environment } from '../../../../environments/environment';

export function buildApiUrl(path: string): string {
  const base = environment.apiUrl.replace(/\/+$/, '');
  return `${base}/${path.replace(/^\/+/, '')}`;
}
