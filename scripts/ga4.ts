/** Shared GA4 Data API helpers for the sync script and the Bun server. */
import { createSign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export type Credentials = {
  client_email: string;
  private_key: string;
  token_uri?: string;
};

export type OAuthToken = {
  client_id: string;
  client_secret: string;
  refresh_token: string;
  token_uri?: string;
};

export type Ga4Auth =
  | ({ kind: 'service_account' } & Credentials)
  | ({ kind: 'oauth' } & OAuthToken);

export type ReportResponse = {
  rows?: Array<{
    dimensionValues?: Array<{ value?: string }>;
    metricValues?: Array<{ value?: string }>;
  }>;
};

export type Stats = {
  imagesProcessed: number;
  photosCleansed: number;
  keptSafe: number;
  keepsakes: number;
  cleanupsCompleted: number;
  updatedAt: string;
  source?: 'ga4' | 'manual';
};

export type LiveStats = {
  available: true;
  activeUsers: number;
  eventsLast30Min: number;
  cleanupsLast30Min: number;
  updatedAt: string;
};

export type EventTotals = { count: number; value: number };

export function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

export async function loadAuth(root: string): Promise<Ga4Auth> {
  const resolve = (file: string) =>
    path.isAbsolute(file) ? file : path.join(root, file);

  // Prefer a one-time OAuth token when present.
  const oauthFile = resolve(
    process.env.GA4_OAUTH_TOKEN ?? '.ga4-oauth-token.json',
  );
  try {
    const token = JSON.parse(await readFile(oauthFile, 'utf8')) as OAuthToken;
    if (token.refresh_token && token.client_id && token.client_secret) {
      return { kind: 'oauth', ...token };
    }
  } catch {
    // Fall back to a service account key.
  }

  const inline = process.env.GA4_SERVICE_ACCOUNT_JSON?.trim();
  if (inline) {
    return { kind: 'service_account', ...(JSON.parse(inline) as Credentials) };
  }
  const file = resolve(
    process.env.GOOGLE_APPLICATION_CREDENTIALS ?? '.ga4-service-account.json',
  );
  const raw = await readFile(file, 'utf8');
  return { kind: 'service_account', ...(JSON.parse(raw) as Credentials) };
}

export class Ga4Client {
  constructor(
    private readonly propertyId: string,
    private readonly auth: Ga4Auth,
  ) {}

  private accessToken = '';
  private expiresAt = 0;

  private async getAccessToken(): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    if (this.accessToken && this.expiresAt - 60 > now) {
      return this.accessToken;
    }
    const tokenUri =
      (this.auth.kind === 'oauth'
        ? this.auth.token_uri
        : this.auth.token_uri) ?? 'https://oauth2.googleapis.com/token';

    let body: URLSearchParams;
    if (this.auth.kind === 'oauth') {
      body = new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: this.auth.client_id,
        client_secret: this.auth.client_secret,
        refresh_token: this.auth.refresh_token,
      });
    } else {
      const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
      const claims = b64url(
        JSON.stringify({
          iss: this.auth.client_email,
          scope: 'https://www.googleapis.com/auth/analytics.readonly',
          aud: tokenUri,
          iat: now,
          exp: now + 3600,
        }),
      );
      const signer = createSign('RSA-SHA256');
      signer.update(`${header}.${claims}`);
      signer.end();
      const signature = signer
        .sign(this.auth.private_key)
        .toString('base64url');
      body = new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${header}.${claims}.${signature}`,
      });
    }

    const response = await fetch(tokenUri, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!response.ok) {
      throw new Error(`OAuth token request failed (${response.status})`);
    }
    const json = (await response.json()) as {
      access_token?: string;
      expires_in?: number;
    };
    if (!json.access_token) {
      throw new Error('No access_token returned by OAuth');
    }
    this.accessToken = json.access_token;
    this.expiresAt = now + (json.expires_in ?? 3600);
    return this.accessToken;
  }

  async runReport(): Promise<ReportResponse> {
    const token = await this.getAccessToken();
    const url = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(
      this.propertyId,
    )}:runReport`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        dateRanges: [{ startDate: '2020-01-01', endDate: 'today' }],
        dimensions: [{ name: 'eventName' }],
        metrics: [{ name: 'eventCount' }, { name: 'eventValue' }],
        limit: 1000,
      }),
    });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`GA4 runReport failed (${response.status}): ${body}`);
    }
    return (await response.json()) as ReportResponse;
  }

  async runRealtimeReport(body: Record<string, unknown>): Promise<ReportResponse> {
    const token = await this.getAccessToken();
    const url = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(
      this.propertyId,
    )}:runRealtimeReport`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `GA4 runRealtimeReport failed (${response.status}): ${body}`,
      );
    }
    return (await response.json()) as ReportResponse;
  }
}

export function rollUp(report: ReportResponse): Record<string, EventTotals> {
  const totals: Record<string, EventTotals> = {};
  for (const row of report.rows ?? []) {
    const name = row.dimensionValues?.[0]?.value;
    if (!name) continue;
    const count = Number(row.metricValues?.[0]?.value ?? 0) || 0;
    const value = Number(row.metricValues?.[1]?.value ?? 0) || 0;
    totals[name] = {
      count: (totals[name]?.count ?? 0) + count,
      value: (totals[name]?.value ?? 0) + value,
    };
  }
  return totals;
}

export function buildStats(report: ReportResponse): Stats {
  const events = rollUp(report);
  return {
    imagesProcessed: Math.round(events.scan_completed?.value ?? 0),
    photosCleansed: Math.round(events.trash_deleted?.value ?? 0),
    keptSafe: Math.round(events.photos_kept?.value ?? 0),
    keepsakes: Math.round(events.album_created?.count ?? 0),
    cleanupsCompleted: Math.round(events.scan_completed?.count ?? 0),
    updatedAt: new Date().toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
    }),
    source: 'ga4',
  };
}

export function buildLiveStats(
  totalsReport: ReportResponse,
  eventsReport: ReportResponse,
): LiveStats {
  const totals = totalsReport.rows?.[0]?.metricValues ?? [];
  const activeUsers = Math.round(Number(totals[0]?.value ?? 0) || 0);
  const eventsLast30Min = Math.round(Number(totals[1]?.value ?? 0) || 0);
  let cleanupsLast30Min = 0;
  for (const row of eventsReport.rows ?? []) {
    const name = row.dimensionValues?.[0]?.value;
    const count = Math.round(Number(row.metricValues?.[0]?.value ?? 0) || 0);
    if (name === 'scan_completed' || name === 'scan_started') {
      cleanupsLast30Min += count;
    }
  }
  return {
    available: true,
    activeUsers,
    eventsLast30Min,
    cleanupsLast30Min,
    updatedAt: new Date().toISOString(),
  };
}
