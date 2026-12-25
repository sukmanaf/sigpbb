/**
 * Helper untuk menyusun URL SISMIOP Bapenda.
 * Mendukung format:
 * 1. Path relatif di .env: SISMIOP_API_URL=/sismiop_dev/sig_api atau /sismiop_dev atau /sismiop
 *    (Secara otomatis digabung dengan base URL default https://bapenda.pasuruankota.go.id:6363)
 * 2. Full URL di .env: SISMIOP_API_URL=https://bapenda.pasuruankota.go.id:6363/sismiop_dev/sig_api
 */
export function getSismiopUrl(endpoint: string = ''): string {
  const defaultBase = (process.env.SISMIOP_BASE_URL || 'https://bapenda.pasuruankota.go.id:6363').trim();
  const rawApiUrl = (process.env.SISMIOP_API_URL || '/sismiop_dev/sig_api').trim();

  let fullUrl: string;

  // Jika diawali http:// atau https://
  if (rawApiUrl.startsWith('http://') || rawApiUrl.startsWith('https://')) {
    fullUrl = rawApiUrl.replace(/\/+$/, '');
  } else {
    // Jika diawali path /sismioxxx
    const base = defaultBase.replace(/\/+$/, '');
    const path = rawApiUrl.startsWith('/') ? rawApiUrl : `/${rawApiUrl}`;
    fullUrl = `${base}${path}`.replace(/\/+$/, '');
  }

  if (!endpoint) return fullUrl;

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${fullUrl}${cleanEndpoint}`;
}

