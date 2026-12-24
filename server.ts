/**
 * Optional Bun server for near-realtime Shuddhi stats + static site hosting.
 *
 *   bun run build && bun run serve
 *
 * Without GA4 credentials the API falls back to public/stats.json and the
 * static site works exactly as before.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  buildLiveStats,
  buildStats,
  Ga4Client,
  loadAuth,
  type LiveStats,
  type Stats,
} from './scripts/ga4.ts';

const root = import.meta.dir;
const dist = path.join(root, 'dist');
const publicDir = path.join(root, 'public');
const port = Number(process.env.PORT ?? 8787);

let client: Ga4Client | null = null;
const propertyId = process.env.GA4_PROPERTY_ID?.trim();
if (propertyId) {
  try {
    const auth = await loadAuth(root);
    client = new Ga4Client(propertyId, auth);
  } catch {
    client = null;
  }
}

const CORE_TTL_MS = 60_000;
const LIVE_TTL_MS = 10_000;

let coreCache: { at: number; stats: Stats } | null = null;
let liveCache: { at: number; live: LiveStats } | null = null;

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

async function getStats(): Promise<Stats & { live?: LiveStats }> {
  const base = await readJson<Stats>(path.join(publicDir, 'stats.json'), {
    imagesProcessed: 0,
    photosCleansed: 0,
    keptSafe: 0,
    keepsakes: 0,
    cleanupsCompleted: 0,
    updatedAt: '',
    source: 'manual',
  });
  let stats: Stats;
  if (client) {
    if (!coreCache || Date.now() - coreCache.at > CORE_TTL_MS) {
      try {
        const report = await client.runReport();
        coreCache = { at: Date.now(), stats: buildStats(report) };
      } catch {
        coreCache = null;
      }
    }
    stats = coreCache?.stats ?? base;
  } else {
    stats = base;
  }
  const live = await getLive();
  return live ? { ...stats, live } : stats;
}

async function getLive(): Promise<LiveStats | null> {
  if (!client) return null;
  if (liveCache && Date.now() - liveCache.at <= LIVE_TTL_MS) {
    return liveCache.live;
  }
  try {
    const [totals, events] = await Promise.all([
      client.runRealtimeReport({
        metrics: [{ name: 'activeUsers' }, { name: 'eventCount' }],
      }),
      client.runRealtimeReport({
        dimensions: [{ name: 'eventName' }],
        metrics: [{ name: 'eventCount' }],
      }),
    ]);
    const live = buildLiveStats(totals, events);
    liveCache = { at: Date.now(), live };
    return live;
  } catch {
    return liveCache?.live ?? null;
  }
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

async function resolveStatic(pathname: string): Promise<string | null> {
  const clean = pathname === '/' ? '/index.html' : pathname;
  const safe = path.normalize(clean).replace(/^([/\\])+/, '');
  if (safe.startsWith('..')) return null;
  for (const base of [dist, publicDir]) {
    const candidate = path.join(base, safe);
    try {
      const file = Bun.file(candidate);
      if (await file.exists()) return candidate;
    } catch {
      // keep looking
    }
  }
  return null;
}

Bun.serve({
  port,
  async fetch(request) {
    const url = new URL(request.url);
    const pathname = decodeURIComponent(url.pathname);

    if (pathname === '/api/live') {
      const live = await getLive();
      return Response.json(live ?? { available: false });
    }

    if (pathname === '/api/stats') {
      return Response.json(await getStats(), {
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    const file = await resolveStatic(pathname);
    if (file) {
      const ext = path.extname(file).toLowerCase();
      return new Response(Bun.file(file), {
        headers: {
          'Content-Type': MIME[ext] ?? 'application/octet-stream',
          ...(ext === '.html' ? { 'Cache-Control': 'no-cache' } : {}),
        },
      });
    }

    // SPA fallback
    const index = Bun.file(path.join(dist, 'index.html'));
    if (await index.exists()) {
      return new Response(index, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    return new Response('Not found. Run `bun run build` first.', {
      status: 404,
    });
  },
});

console.log(
  `Shuddhi server on http://localhost:${port} ` +
    `(${client ? 'GA4 live + core stats' : 'manual public/stats.json'})`,
);
