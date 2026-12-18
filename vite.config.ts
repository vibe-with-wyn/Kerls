import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown, extraHeaders?: Record<string, string>) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  }
  res.end(JSON.stringify(payload));
}

function localPortalDevPlugin(): Plugin {
  return {
    name: 'kerls-local-portal-dev',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0];
        if (!url?.startsWith('/api/portal-')) return next();

        const expectedPass = process.env.PORTAL_PASSWORD || 'kerls-dev';
        const isAuthed = (req.headers.cookie || '').includes('kerls_local_portal=ok');

        if (url === '/api/portal-auth') {
          if (req.method === 'GET') {
            return sendJson(res, 200, { authenticated: isAuthed, configured: true, mode: 'local-dev' });
          }
          if (req.method === 'POST') {
            const body = await readJsonBody(req);
            if (body.password !== expectedPass) {
              return sendJson(res, 401, { error: 'Incorrect password (local default: kerls-dev)' });
            }
            return sendJson(
              res,
              200,
              { authenticated: true, mode: 'local-dev' },
              { 'Set-Cookie': 'kerls_local_portal=ok; Path=/; HttpOnly; SameSite=Strict' }
            );
          }
          if (req.method === 'DELETE') {
            return sendJson(
              res,
              200,
              { authenticated: false },
              { 'Set-Cookie': 'kerls_local_portal=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT' }
            );
          }
        }

        if (url === '/api/portal-publish' && req.method === 'GET') {
          if (!isAuthed) return sendJson(res, 401, { error: 'Unauthorized' });
          const outPath = path.resolve(process.cwd(), 'src/data/portfolio.json');
          const portfolio = JSON.parse(fs.readFileSync(outPath, 'utf8')) as unknown;
          return sendJson(res, 200, { ok: true, mode: 'local-dev', portfolio });
        }

        if (url === '/api/portal-publish' && req.method === 'POST') {
          if (!isAuthed) return sendJson(res, 401, { error: 'Unauthorized' });
          const body = await readJsonBody(req);
          if (!body.portfolio || typeof body.portfolio !== 'object') {
            return sendJson(res, 400, { error: 'Missing portfolio payload' });
          }
          const outPath = path.resolve(process.cwd(), 'src/data/portfolio.json');
          fs.writeFileSync(outPath, JSON.stringify(body.portfolio, null, 2) + '\n', 'utf8');
          return sendJson(res, 200, { ok: true, mode: 'local-dev' });
        }

        if (url === '/api/portal-local-upload' && req.method === 'POST') {
          if (!isAuthed) return sendJson(res, 401, { error: 'Unauthorized' });
          const body = await readJsonBody(req);
          const fileName = String(body.filename || 'upload.bin').replace(/[^a-zA-Z0-9._-]/g, '-');
          const dataBase64 = String(body.base64 || '');
          const uploadDir = path.resolve(process.cwd(), 'public/uploads');
          fs.mkdirSync(uploadDir, { recursive: true });
          const stampedName = `${Date.now()}-${fileName}`;
          fs.writeFileSync(path.join(uploadDir, stampedName), Buffer.from(dataBase64, 'base64'));
          return sendJson(res, 200, { url: `/uploads/${stampedName}`, mode: 'local-dev' });
        }

        return next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localPortalDevPlugin()],
  build: {
    target: 'esnext',
    cssMinify: true,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          motion: ['motion'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
