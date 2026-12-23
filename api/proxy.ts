import type { VercelRequest, VercelResponse } from '@vercel/node';

/** Same-origin /api/* → Fly. Browser never sees cross-origin / CORS flaps. */
const UPSTREAM = 'https://mahalyerp-api.fly.dev';

const SKIP = new Set([
  'connection',
  'content-length',
  'host',
  'transfer-encoding',
  'keep-alive',
]);

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Same-origin preflight — answer locally (never depend on Fly edge).
  if ((req.method || '').toUpperCase() === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  const raw = req.query.path;
  let joined = Array.isArray(raw) ? raw.filter(Boolean).join('/') : String(raw || '');
  joined = joined.replace(/^\/+/, '');
  if (!joined || joined === 'proxy') {
    res.status(404).json({ detail: 'missing path' });
    return;
  }
  if (!joined.endsWith('/')) joined += '/';

  const qsEntries = Object.entries(req.query).filter(([k]) => k !== 'path');
  const qs = new URLSearchParams();
  for (const [k, v] of qsEntries) {
    if (Array.isArray(v)) v.forEach((item) => qs.append(k, String(item)));
    else if (v != null) qs.set(k, String(v));
  }
  const search = qs.toString();
  const target = `${UPSTREAM}/api/${joined}${search ? `?${search}` : ''}`;

  const headers: Record<string, string> = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (!value || SKIP.has(key.toLowerCase())) continue;
    headers[key] = Array.isArray(value) ? value.join(',') : value;
  }

  const method = (req.method || 'GET').toUpperCase();
  let body: ArrayBuffer | string | undefined;
  if (method !== 'GET' && method !== 'HEAD' && req.body != null) {
    body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (!headers['content-type'] && !headers['Content-Type']) {
      headers['content-type'] = 'application/json';
    }
  }

  let lastStatus = 502;
  let lastBuf = Buffer.from(JSON.stringify({ detail: 'API proxy failed' }));
  let lastHeaders: Headers | null = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const upstream = await fetch(target, {
        method,
        headers,
        body: body as BodyInit | undefined,
      });
      const buf = Buffer.from(await upstream.arrayBuffer());
      // Retry Fly edge flaps / overloads
      if ([502, 503, 504].includes(upstream.status) && attempt < 2) {
        lastStatus = upstream.status;
        lastBuf = buf;
        lastHeaders = upstream.headers;
        await sleep(350 * (attempt + 1));
        continue;
      }
      res.status(upstream.status);
      upstream.headers.forEach((value, key) => {
        const lower = key.toLowerCase();
        if (SKIP.has(lower) || lower.startsWith('access-control-') || lower === 'content-encoding') {
          return;
        }
        res.setHeader(key, value);
      });
      res.send(buf);
      return;
    } catch (err) {
      lastStatus = 502;
      lastBuf = Buffer.from(
        JSON.stringify({
          detail: 'API proxy failed',
          error: err instanceof Error ? err.message : 'proxy_failed',
        }),
      );
      if (attempt < 2) {
        await sleep(350 * (attempt + 1));
        continue;
      }
    }
  }

  res.status(lastStatus);
  if (lastHeaders) {
    lastHeaders.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (SKIP.has(lower) || lower.startsWith('access-control-') || lower === 'content-encoding') {
        return;
      }
      res.setHeader(key, value);
    });
  } else {
    res.setHeader('content-type', 'application/json');
  }
  res.send(lastBuf);
}
