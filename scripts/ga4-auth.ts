#!/usr/bin/env bun
/**
 * One-time local OAuth flow for GA4 Data API access.
 *
 * Uses a Desktop OAuth client JSON saved as .ga4-oauth-client.json (or pass
 * --client path). Opens Google consent in your browser, listens on localhost,
 * and writes .ga4-oauth-token.json with a refresh token.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dir, '..');
const args = process.argv.slice(2);
function argValue(name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

const clientPath = path.resolve(
  root,
  argValue('--client') ??
    process.env.GA4_OAUTH_CLIENT ??
    '.ga4-oauth-client.json',
);
const tokenPath = path.resolve(
  root,
  argValue('--out') ??
    process.env.GA4_OAUTH_TOKEN ??
    '.ga4-oauth-token.json',
);
const port = Number(argValue('--port') ?? 53682);
const redirectUri = `http://localhost:${port}/oauth2callback`;

const rawClient = JSON.parse(await readFile(clientPath, 'utf8'));
const client = rawClient.installed ?? rawClient.web ?? rawClient;
const clientId = String(client.client_id ?? '');
const clientSecret = String(client.client_secret ?? '');
const tokenUri = String(
  client.token_uri ?? 'https://oauth2.googleapis.com/token',
);
if (!clientId || !clientSecret) {
  console.error('OAuth client JSON is missing client_id/client_secret');
  process.exit(1);
}

const state = crypto.randomUUID();
const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
authUrl.searchParams.set('client_id', clientId);
authUrl.searchParams.set('redirect_uri', redirectUri);
authUrl.searchParams.set('response_type', 'code');
authUrl.searchParams.set(
  'scope',
  'https://www.googleapis.com/auth/analytics.readonly',
);
authUrl.searchParams.set('access_type', 'offline');
authUrl.searchParams.set('prompt', 'consent');
authUrl.searchParams.set('state', state);

let finish!: (ok: boolean) => void;
const done = new Promise<boolean>((resolve) => {
  finish = resolve;
});

const server = Bun.serve({
  hostname: '127.0.0.1',
  port,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname !== '/oauth2callback') {
      return new Response('Waiting for Google OAuth callback…', {
        status: 404,
      });
    }
    if (url.searchParams.get('state') !== state) {
      finish(false);
      return new Response('Invalid state parameter.', { status: 400 });
    }
    const error = url.searchParams.get('error');
    if (error) {
      finish(false);
      return new Response(`Google returned an error: ${error}`, {
        status: 400,
      });
    }
    const code = url.searchParams.get('code');
    if (!code) {
      finish(false);
      return new Response('Missing authorization code.', { status: 400 });
    }
    try {
      const tokenRes = await fetch(tokenUri, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      const tokenJson = (await tokenRes.json()) as {
        refresh_token?: string;
        error?: string;
        error_description?: string;
      };
      if (!tokenRes.ok || !tokenJson.refresh_token) {
        finish(false);
        return new Response(
          `Token exchange failed: ${tokenJson.error_description ?? tokenJson.error ?? tokenRes.status}`,
          { status: 400 },
        );
      }
      await writeFile(
        tokenPath,
        `${JSON.stringify(
          {
            client_id: clientId,
            client_secret: clientSecret,
            refresh_token: tokenJson.refresh_token,
            token_uri: tokenUri,
          },
          null,
          2,
        )}\n`,
      );
      finish(true);
      return new Response(
        '<html><body style="font-family:sans-serif;padding:40px"><h2>Shuddhi stats authorized ✅</h2><p>You can close this tab and return to the terminal.</p></body></html>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
      );
    } catch (err) {
      finish(false);
      return new Response(`Token exchange error: ${err}`, { status: 500 });
    }
  },
});

console.log('\nOpen this URL in your browser and approve read-only access:\n');
console.log(authUrl.toString());
console.log('');
try {
  Bun.spawn(['xdg-open', authUrl.toString()], {
    stdio: ['ignore', 'ignore', 'ignore'],
  });
} catch {
  // Browser launch is best-effort.
}

const ok = await done;
server.stop();
if (!ok) {
  console.error('Authorization failed.');
  process.exit(1);
}
console.log(`Saved OAuth refresh token → ${path.relative(root, tokenPath)}`);
