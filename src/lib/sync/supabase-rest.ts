/** Browser-side Supabase Auth REST helpers. Only the publishable/anon key belongs here. */
export interface SupabaseSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: { id: string; email?: string };
}

const URL_KEY = 'NEXT_PUBLIC_SUPABASE_URL';
const KEY_KEY = 'NEXT_PUBLIC_SUPABASE_ANON_KEY';
const SESSION_KEY = 'pinbox-supabase-session-v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSupabaseSession(value: unknown): value is SupabaseSession {
  if (!isRecord(value) || !isRecord(value.user)) return false;
  return typeof value.access_token === 'string'
    && value.access_token.length > 0
    && typeof value.refresh_token === 'string'
    && value.refresh_token.length > 0
    && typeof value.expires_at === 'number'
    && Number.isFinite(value.expires_at)
    && typeof value.user.id === 'string'
    && value.user.id.length > 0
    && (value.user.email === undefined || typeof value.user.email === 'string');
}

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, '');
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return url && key ? { url, key } : null;
}

export function getSupabaseConfigIssue() {
  const missing = [!process.env.NEXT_PUBLIC_SUPABASE_URL && URL_KEY, !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && KEY_KEY].filter(Boolean);
  return missing.length ? `Configure ${missing.join(' and ')} in .env.local to enable cloud sync.` : '';
}

export function readSession(): SupabaseSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session: unknown = JSON.parse(raw);
    return isSupabaseSession(session) ? session : null;
  } catch { return null; }
}

function saveSession(session: SupabaseSession | null) {
  if (typeof window === 'undefined') return;
  if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new CustomEvent('pinbox-auth-change'));
}

async function authRequest(path: string, body?: unknown, token?: string, method: 'POST' | 'PUT' = 'POST'): Promise<unknown> {
  const config = getSupabaseConfig();
  if (!config) throw new Error(getSupabaseConfigIssue());
  const response = await fetch(`${config.url}/auth/v1/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', apikey: config.key, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body ?? {}),
  });
  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = isRecord(data)
      ? [data.msg, data.message, data.error_description, data.error, data.code].find((value) => typeof value === 'string')
      : undefined;
    if (response.status === 429) throw new Error('Too many attempts. Please wait before trying again.');
    if (/invalid login credentials/i.test(String(message))) throw new Error('Email or password is incorrect.');
    throw new Error(typeof message === 'string' ? message : `Authentication request failed (${response.status}).`);
  }
  return data;
}

function sessionFrom(data: unknown): SupabaseSession {
  if (!isRecord(data) || !isRecord(data.user)
    || typeof data.access_token !== 'string'
    || typeof data.refresh_token !== 'string'
    || typeof data.user.id !== 'string') {
    throw new Error('Supabase did not return a complete session.');
  }
  const expiresIn = Number(data.expires_in ?? 3600);
  if (!Number.isFinite(expiresIn) || expiresIn <= 0) throw new Error('Supabase returned an invalid session expiry.');
  const user = {
    id: data.user.id,
    ...(typeof data.user.email === 'string' ? { email: data.user.email } : {}),
  };
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + expiresIn,
    user,
  };
}

export async function signIn(email: string, password: string) {
  const data = await authRequest('token?grant_type=password', { email: email.trim(), password });
  const session = sessionFrom(data); saveSession(session); return session;
}

/** Returns null when email confirmation is required before Supabase issues a session. */
export async function signUp(email: string, password: string): Promise<SupabaseSession | null> {
  const data = await authRequest('signup', { email: email.trim(), password });
  if (!isRecord(data) || !data.access_token || !data.refresh_token) return null;
  const session = sessionFrom(data); saveSession(session); return session;
}

export async function resendConfirmation(email: string) {
  await authRequest('resend', { type: 'signup', email: email.trim() });
}

export async function requestPasswordReset(email: string) {
  const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/?auth=recovery` : undefined;
  await authRequest(`recover${redirectTo ? `?redirect_to=${encodeURIComponent(redirectTo)}` : ''}`, { email: email.trim() });
}

/** Consume Supabase recovery tokens returned in the URL hash, then remove tokens from browser history. */
export async function consumeRecoveryFromUrl(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.location.hash) return false;
  const params = new URLSearchParams(window.location.hash.slice(1));
  if (params.get('type') !== 'recovery') return false;
  const config = getSupabaseConfig();
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (!config || !accessToken || !refreshToken) throw new Error('The password reset link is incomplete. Request a new one.');
  const response = await fetch(`${config.url}/auth/v1/user`, { headers: { apikey: config.key, Authorization: `Bearer ${accessToken}` } });
  const user: unknown = await response.json().catch(() => ({}));
  if (!response.ok || !isRecord(user) || typeof user.id !== 'string' || user.id.length === 0) {
    throw new Error('This password reset link has expired. Request a new one.');
  }
  saveSession({
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_at: Math.floor(Date.now() / 1000) + Number(params.get('expires_in') || 3600),
    user: {
      id: user.id,
      ...(typeof user.email === 'string' ? { email: user.email } : {}),
    },
  });
  window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
  return true;
}

export async function updatePassword(password: string) {
  const session = await getValidSession();
  await authRequest('user', { password }, session.access_token, 'PUT');
}

export async function signOut() {
  const session = readSession();
  if (session && getSupabaseConfig()) {
    try { await authRequest('logout', {}, session.access_token); } catch { /* Local sign-out must still work offline. */ }
  }
  saveSession(null);
}

export async function getValidSession(): Promise<SupabaseSession> {
  const session = readSession();
  if (!session) throw new Error('Sign in to enable cloud sync.');
  if (session.expires_at > Math.floor(Date.now() / 1000) + 90) return session;
  try {
    const data = await authRequest('token?grant_type=refresh_token', { refresh_token: session.refresh_token });
    const refreshed = sessionFrom(data); saveSession(refreshed); return refreshed;
  } catch (error) {
    // Keep the session through temporary network failures; clear only a rejected refresh token.
    if (error instanceof Error && /refresh token.*(not found|invalid|expired)|invalid refresh token/i.test(error.message)) saveSession(null);
    throw error;
  }
}

export async function supabaseFetch<T>(table: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE', options: { query?: string; body?: unknown; prefer?: string; range?: { from: number; to: number } } = {}): Promise<T> {
  const config = getSupabaseConfig();
  if (!config) throw new Error(getSupabaseConfigIssue());
  const session = await getValidSession();
  const response = await fetch(`${config.url}/rest/v1/${table}${options.query ? `?${options.query}` : ''}`, {
    method,
    headers: { apikey: config.key, Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json', Prefer: options.prefer || 'resolution=merge-duplicates,return=representation', ...(options.range ? { Range: `${options.range.from}-${options.range.to}`, 'Range-Unit': 'items' } : {}) },
    ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
  });
  if (!response.ok) {
    const data: unknown = await response.json().catch(() => ({}));
    const message = isRecord(data) ? data.message ?? data.details : undefined;
    throw new Error(typeof message === 'string' ? message : `Cloud sync failed (${response.status}).`);
  }
  if (response.status === 204) return [] as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : []) as T;
}
