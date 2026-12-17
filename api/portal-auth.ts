import { createHmac, timingSafeEqual } from 'node:crypto';

const SESSION_COOKIE_NAME = 'kerls_portal_session';

function getSecret(): string {
  return process.env.PORTAL_SECRET || process.env.PORTAL_PASSWORD || 'kerls-portal-secret';
}

function safeEqual(aStr: string, bStr: string): boolean {
  const a = Buffer.from(aStr, 'utf8');
  const b = Buffer.from(bStr, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

function isAuthenticated(request: Request): boolean {
  if (!process.env.PORTAL_PASSWORD) return false;
  const header = request.headers.get('cookie') || '';
  const match = header
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!match) return false;

  const token = decodeURIComponent(match.slice(SESSION_COOKIE_NAME.length + 1));
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;

  const exp = Number(payload);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;

  const expectedSig = createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return safeEqual(sig, expectedSig);
}

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function buildCookie(token: string, maxAge: number): string {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  return [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
    maxAge <= 0 ? 'Expires=Thu, 01 Jan 1970 00:00:00 GMT' : '',
    isProd ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

export async function GET(request: Request): Promise<Response> {
  try {
    return json({
      authenticated: isAuthenticated(request),
      configured: Boolean(process.env.PORTAL_PASSWORD),
      mode: 'vercel',
    });
  } catch (err) {
    return json({ error: (err as Error).message || 'Auth check failed' }, 500);
  }
}

export async function POST(request: Request): Promise<Response> {
  const expected = process.env.PORTAL_PASSWORD;
  if (!expected) {
    return json(
      { error: 'PORTAL_PASSWORD is not configured in Vercel Environment Variables.' },
      500
    );
  }

  let password = '';
  try {
    const body = (await request.json()) as { password?: string };
    password = typeof body.password === 'string' ? body.password : '';
  } catch {
    return json({ error: 'Invalid request body' }, 400);
  }

  if (!password || !safeEqual(password, expected)) {
    return json({ error: 'Incorrect password' }, 401);
  }

  const maxAge = 60 * 60 * 24 * 7;
  const payload = String(Math.floor(Date.now() / 1000) + maxAge);
  const sig = createHmac('sha256', getSecret()).update(payload).digest('base64url');
  const token = `${payload}.${sig}`;

  return json(
    { authenticated: true, mode: 'vercel' },
    200,
    { 'Set-Cookie': buildCookie(token, maxAge) }
  );
}

export async function DELETE(): Promise<Response> {
  return json(
    { authenticated: false },
    200,
    { 'Set-Cookie': buildCookie('', 0) }
  );
}
