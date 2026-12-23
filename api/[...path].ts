import type { VercelRequest, VercelResponse } from '@vercel/node';

/** Same-origin /api/* → Fly (avoids browser CORS when the edge flaps). */
const UPSTREAM = 'https://mahalyerp-api.fly.dev';

const SKIP = new Set([
  'connection',
  'content-length',
  'host',
  'transfer-encoding',
  'keep-alive',
]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const parts = req.query.path;
  const joined = Array.isArray(parts) ? parts.filter(Boolean).join('/') : String(parts || '');
  const incomingPath = (req.url || '').split('?')[0] || '';
  const slash = incomingPath.endsWith('/') ? '/' : '';
  const qsIdx = (req.url || '').indexOf('?');
  const qs = qsIdx >= 0 ? (req.url || '').slice(qsIdx) : '';
  const target = `${UPSTREAM}/api/${joined}${slash}${qs}`.replace(/([^:]\/)\/+/g, '$1');

  const headers: Record<string, string> = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (!value || SKIP.has(key.toLowerCase())) continue;
    headers[key] = Array.isArray(value) ? value.join(',') : value;
  }

  const method = (req.method || 'GET').toUpperCase();
  const init: RequestInit = { method, headers };
  if (method !== 'GET' && method !== 'HEAD' && req.body != null) {
    init.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (!headers['content-type'] && !headers['Content-Type']) {
      headers['content-type'] = 'application/json';
    }
  }

  try {
    const upstream = await fetch(target, init);
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.status(upstream.status);
    upstream.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (SKIP.has(lower) || lower.startsWith('access-control-') || lower === 'content-encoding') {
        return;
      }
      res.setHeader(key, value);
    });
    res.send(buf);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'proxy_failed';
    res.status(502).json({ detail: 'API proxy failed', error: message });
  }
}
