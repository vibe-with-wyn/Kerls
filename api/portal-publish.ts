import { createHmac, timingSafeEqual } from 'node:crypto';

const SESSION_COOKIE_NAME = 'kerls_portal_session';
const TARGET_FILE_PATH = 'src/data/portfolio.json';

function isAuthenticated(request: Request): boolean {
  const expected = process.env.PORTAL_PASSWORD;
  if (!expected) return false;
  const secret = process.env.PORTAL_SECRET || expected;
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

  const expectedSig = createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!isAuthenticated(request)) {
    return json({ error: 'Unauthorized' }, 401);
  }

  const githubToken = process.env.GITHUB_TOKEN;
  const githubRepo = process.env.GITHUB_REPO;
  const githubBranch = process.env.GITHUB_BRANCH || 'main';

  if (!githubToken || !githubRepo) {
    return json(
      { error: 'GITHUB_TOKEN or GITHUB_REPO is not configured in Vercel Environment Variables.' },
      500
    );
  }

  let portfolioPayload: unknown;
  let commitMessage = 'Update portfolio content via Kerls Portal';
  try {
    const body = (await request.json()) as { portfolio?: unknown; message?: string };
    portfolioPayload = body.portfolio;
    if (body.message?.trim()) commitMessage = body.message.trim();
  } catch {
    return json({ error: 'Invalid JSON payload' }, 400);
  }

  if (!portfolioPayload || typeof portfolioPayload !== 'object') {
    return json({ error: 'Missing portfolio data' }, 400);
  }

  const apiUrl = `https://api.github.com/repos/${githubRepo}/contents/${TARGET_FILE_PATH}`;
  const ghHeaders = {
    Authorization: `Bearer ${githubToken}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'kerls-portfolio-portal',
    'Content-Type': 'application/json',
  };

  try {
    let sha: string | undefined;
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(githubBranch)}`, {
      headers: ghHeaders,
    });
    if (getRes.ok) {
      const existing = (await getRes.json()) as { sha?: string };
      sha = existing.sha;
    } else if (getRes.status !== 404) {
      const errText = await getRes.text();
      return json({ error: `GitHub read failed (${getRes.status}): ${errText}` }, 502);
    }

    const formattedJson = JSON.stringify(portfolioPayload, null, 2) + '\n';
    const contentBase64 = Buffer.from(formattedJson, 'utf8').toString('base64');

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers: ghHeaders,
      body: JSON.stringify({
        message: commitMessage,
        content: contentBase64,
        branch: githubBranch,
        ...(sha ? { sha } : {}),
      }),
    });

    if (!putRes.ok) {
      const errText = await putRes.text();
      return json({ error: `GitHub commit failed (${putRes.status}): ${errText}` }, 502);
    }

    const result = (await putRes.json()) as { commit?: { sha?: string; html_url?: string } };
    return json({
      ok: true,
      mode: 'github',
      commitSha: result.commit?.sha,
      commitUrl: result.commit?.html_url,
    });
  } catch (err) {
    return json({ error: (err as Error).message || 'Failed to publish to GitHub' }, 500);
  }
}
