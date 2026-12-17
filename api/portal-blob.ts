import { createHmac, timingSafeEqual } from 'node:crypto';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';

const SESSION_COOKIE_NAME = 'kerls_portal_session';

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

export async function POST(request: Request): Promise<Response> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return new Response(
      JSON.stringify({ error: 'BLOB_READ_WRITE_TOKEN is not configured on Vercel.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const body = (await request.json()) as HandleUploadBody;
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        if (!isAuthenticated(request)) {
          throw new Error('Unauthorized');
        }
        return {
          allowedContentTypes: [
            'image/webp',
            'image/jpeg',
            'image/png',
            'audio/mpeg',
            'audio/mp3',
            'audio/wav',
            'audio/ogg',
            'audio/mp4',
            'audio/aac',
            'video/mp4',
          ],
          maximumSizeInBytes: 45 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {
        // Blob URL is persisted when Kerls publishes portfolio.json
      },
    });

    return new Response(JSON.stringify(jsonResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = (err as Error).message || 'Upload token error';
    const status = message === 'Unauthorized' ? 401 : 400;
    return new Response(JSON.stringify({ error: message }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
