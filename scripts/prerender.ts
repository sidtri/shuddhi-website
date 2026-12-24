#!/usr/bin/env bun
/** Injects the server-rendered app HTML into dist/index.html for SEO + AI crawlers. */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dir, '..');
const entry = path.join(root, '.ssr', 'entry-server.js');
const indexFile = path.join(root, 'dist', 'index.html');

const mod = (await import(entry)) as { render: () => string };
const appHtml = mod.render();
const html = await readFile(indexFile, 'utf8');
const marker = '<div id="root"></div>';
if (!html.includes(marker)) {
  throw new Error('Could not find <div id="root"></div> in dist/index.html');
}
await writeFile(indexFile, html.replace(marker, `<div id="root">${appHtml}</div>`));
console.log(`Prerendered static HTML into dist/index.html (${appHtml.length} chars)`);
