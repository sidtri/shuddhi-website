#!/usr/bin/env bun
/**
 * Pulls Shuddhi totals from the GA4 Data API and writes public/stats.json.
 *
 * Requires:
 *   GA4_PROPERTY_ID                 numeric GA4 property id
 *   GOOGLE_APPLICATION_CREDENTIALS  path to a Google service-account JSON key
 *   (or GA4_SERVICE_ACCOUNT_JSON containing the JSON itself)
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  buildStats,
  Ga4Client,
  loadAuth,
  type ReportResponse,
} from './ga4.ts';

const args = process.argv.slice(2);
function argValue(name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

const root = path.resolve(import.meta.dir, '..');
const outPath = argValue('--out') ?? path.join(root, 'public', 'stats.json');

async function main() {
  const reportPath = argValue('--from-report');
  let report: ReportResponse;
  if (reportPath) {
    report = JSON.parse(await readFile(reportPath, 'utf8')) as ReportResponse;
  } else {
    const propertyId = process.env.GA4_PROPERTY_ID?.trim();
    if (!propertyId) {
      throw new Error(
        'Set GA4_PROPERTY_ID (numeric property id) in .env or the environment.',
      );
    }
    const auth = await loadAuth(root);
    const client = new Ga4Client(propertyId, auth);
    report = await client.runReport();
  }

  const stats = buildStats(report);
  await writeFile(outPath, `${JSON.stringify(stats, null, 2)}\n`);
  console.log(
    `Synced GA4 stats → ${path.relative(root, outPath)}: ` +
      `${stats.imagesProcessed} images, ${stats.photosCleansed} cleansed, ` +
      `${stats.cleanupsCompleted} cleanups`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
