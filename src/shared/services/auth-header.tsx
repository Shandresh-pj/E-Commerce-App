import { getStoredAuthToken } from './customerSession';

export async function authHeader(): Promise<Record<string, string>> {
  try {
    const tok = await getStoredAuthToken();
    if (tok && tok.trim().length > 0) {
      const formattedToken = tok.startsWith('Bearer ') ? tok : 'Bearer ' + tok;
      return { Authorization: formattedToken };
    }
  } catch {
    // ignore token lookup errors
  }
  return { Authorization: '' };
}

export async function authHeaderNew() {
  return authHeader();
}
