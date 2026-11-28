import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
});

const PUBLIC_FILES = new Set(['index.html', 'styles.css']);
const PUBLIC_PREFIXES = ['src/', 'assets/'];

function resolvePublicPath(urlPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPathname);
  } catch {
    return { errorStatus: 400 };
  }

  if (decoded.includes('\0')) {
    return { errorStatus: 400 };
  }

  const normalized = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  if (!normalized || normalized.split('/').some((seg) => seg === '..' || seg.startsWith('.'))) {
    return { errorStatus: 404 };
  }

  const isAllowed =
    PUBLIC_FILES.has(normalized) ||
    PUBLIC_PREFIXES.some((prefix) => normalized.startsWith(prefix));
  if (!isAllowed) {
    return { errorStatus: 404 };
  }

  const resolved = path.resolve(ROOT_DIR, normalized);
  if (!resolved.startsWith(ROOT_DIR + path.sep)) {
    return { errorStatus: 404 };
  }

  return { filePath: resolved };
}

function getCacheControl(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.html') return 'no-cache';
  if (filePath.includes(`${path.sep}assets${path.sep}`)) return 'public, max-age=3600';
  return 'public, max-age=300';
}

function sendJson(res, statusCode, payload, method = 'GET') {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(method === 'HEAD' ? undefined : body);
}

function sendText(res, statusCode, text, method = 'GET', extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(method === 'HEAD' ? undefined : text);
}

/**
 * HTTP request handler serving KESTREL // 320 static game files and health checks.
 * Exported as default so serverless Node adapters can mount it without calling listen().
 */
export default async function handleRequest(req, res) {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    sendText(res, 405, 'Method Not Allowed', method, { Allow: 'GET, HEAD' });
    return;
  }

  const requestUrl = new URL(req.url || '/', 'http://localhost');
  if (requestUrl.pathname === '/health' || requestUrl.pathname === '/api/health') {
    sendJson(
      res,
      200,
      { ok: true, service: 'kestrel-320', uptime: Math.round(process.uptime()) },
      method,
    );
    return;
  }

  const { filePath, errorStatus } = resolvePublicPath(requestUrl.pathname);
  if (errorStatus) {
    sendText(res, errorStatus, errorStatus === 400 ? 'Bad Request' : 'Not Found', method);
    return;
  }

  let fileStats;
  try {
    fileStats = await stat(filePath);
  } catch {
    sendText(res, 404, 'Not Found', method);
    return;
  }

  if (!fileStats.isFile()) {
    sendText(res, 404, 'Not Found', method);
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': fileStats.size,
    'Cache-Control': getCacheControl(filePath),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
  });

  if (method === 'HEAD') {
    res.end();
    return;
  }

  const stream = createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) {
      sendText(res, 500, 'Internal Server Error', method);
    } else {
      res.destroy();
    }
  });
  stream.pipe(res);
}

export function createAppServer() {
  return http.createServer((req, res) => {
    handleRequest(req, res).catch(() => {
      if (!res.headersSent) {
        sendText(res, 500, 'Internal Server Error', req.method);
      } else {
        res.destroy();
      }
    });
  });
}

if (!process.env.VERCEL && !process.env.KESTREL_NO_LISTEN) {
  const server = createAppServer();
  // Omit host so Node listens dual-stack on both IPv4 and IPv6 (required by Laravel Cloud).
  server.listen(PORT, () => {
    console.log(`KESTREL // 320 listening on port ${PORT}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
