import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { isPortalAuthenticated } from './_auth';

export async function POST(request: Request): Promise<Response> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json(
      { error: 'BLOB_READ_WRITE_TOKEN is not configured on Vercel.' },
      { status: 500 }
    );
  }

  const body = (await request.json()) as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        if (!isPortalAuthenticated(request)) {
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
        // Blob URL is saved when Kerls publishes portfolio.json
      },
    });

    return Response.json(jsonResponse);
  } catch (err) {
    const message = (err as Error).message || 'Upload token error';
    const status = message === 'Unauthorized' ? 401 : 400;
    return Response.json({ error: message }, { status });
  }
}
