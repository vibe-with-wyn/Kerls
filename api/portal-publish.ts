import { isPortalAuthenticated } from './_auth';

const TARGET_FILE_PATH = 'src/data/portfolio.json';

export async function POST(request: Request): Promise<Response> {
  if (!isPortalAuthenticated(request)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const githubToken = process.env.GITHUB_TOKEN;
  const githubRepo = process.env.GITHUB_REPO; // format: owner/repo
  const githubBranch = process.env.GITHUB_BRANCH || 'main';

  if (!githubToken || !githubRepo) {
    return Response.json(
      { error: 'GITHUB_TOKEN or GITHUB_REPO is not configured in Vercel Environment Variables.' },
      { status: 500 }
    );
  }

  let portfolioPayload: unknown;
  let commitMessage = 'Update portfolio content via Kerls Portal';
  try {
    const body = (await request.json()) as { portfolio?: unknown; message?: string };
    portfolioPayload = body.portfolio;
    if (body.message?.trim()) commitMessage = body.message.trim();
  } catch {
    return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  if (!portfolioPayload || typeof portfolioPayload !== 'object') {
    return Response.json({ error: 'Missing portfolio data' }, { status: 400 });
  }

  const apiUrl = `https://api.github.com/repos/${githubRepo}/contents/${TARGET_FILE_PATH}`;
  const ghHeaders = {
    Authorization: `Bearer ${githubToken}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'kerls-portfolio-portal',
    'Content-Type': 'application/json',
  };

  try {
    // 1. Read current file SHA
    let sha: string | undefined;
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(githubBranch)}`, {
      headers: ghHeaders,
    });
    if (getRes.ok) {
      const existing = (await getRes.json()) as { sha?: string };
      sha = existing.sha;
    } else if (getRes.status !== 404) {
      const errText = await getRes.text();
      return Response.json(
        { error: `GitHub read failed (${getRes.status}): ${errText}` },
        { status: 502 }
      );
    }

    // 2. Commit formatted portfolio.json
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
      return Response.json(
        { error: `GitHub commit failed (${putRes.status}): ${errText}` },
        { status: 502 }
      );
    }

    const result = (await putRes.json()) as { commit?: { sha?: string; html_url?: string } };
    return Response.json({
      ok: true,
      mode: 'github',
      commitSha: result.commit?.sha,
      commitUrl: result.commit?.html_url,
    });
  } catch (err) {
    return Response.json(
      { error: (err as Error).message || 'Failed to publish to GitHub' },
      { status: 500 }
    );
  }
}
