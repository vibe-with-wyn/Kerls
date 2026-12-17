import {
  buildSessionCookie,
  createSessionToken,
  isPortalAuthenticated,
  verifyPortalPassword,
} from './_auth';

export async function GET(request: Request): Promise<Response> {
  const configured = Boolean(process.env.PORTAL_PASSWORD);
  const authenticated = isPortalAuthenticated(request);
  return Response.json({ authenticated, configured, mode: 'vercel' });
}

export async function POST(request: Request): Promise<Response> {
  if (!process.env.PORTAL_PASSWORD) {
    return Response.json(
      { error: 'PORTAL_PASSWORD is not configured in Vercel Environment Variables.' },
      { status: 500 }
    );
  }

  let password = '';
  try {
    const body = (await request.json()) as { password?: string };
    password = typeof body.password === 'string' ? body.password : '';
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 });
  }

  if (!verifyPortalPassword(password)) {
    return Response.json({ error: 'Incorrect password' }, { status: 401 });
  }

  const maxAge = 60 * 60 * 24 * 7;
  const token = createSessionToken(maxAge);

  return new Response(JSON.stringify({ authenticated: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': buildSessionCookie(token, maxAge),
    },
  });
}

export async function DELETE(): Promise<Response> {
  return new Response(JSON.stringify({ authenticated: false }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': buildSessionCookie('', 0),
    },
  });
}
