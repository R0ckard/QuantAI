// GitHub Pages serves /404.html for any address it can't find. Without one,
// visitors on an old or mistyped link got GitHub's own grey "File not found"
// page with no way back to the site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('there is a site 404 page that stays out of search and leads back in', () => {
  const file = path.join(root, '404.html');
  assert.ok(fs.existsSync(file), '404.html is missing');
  const html = fs.readFileSync(file, 'utf8');
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(html, /rel="canonical"/, 'a 404 page should not claim a canonical address');
  // GitHub Pages serves it at any depth, so every local link and asset must be root-relative.
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const u = m[1];
    if (/^(https?:|mailto:|#)/.test(u)) continue;
    assert.ok(u.startsWith('/'), `relative path in 404.html: ${u}`);
    const local = path.join(root, u.split(/[?#]/)[0]);
    assert.ok(fs.existsSync(local), `404.html points at something missing: ${u}`);
  }
  for (const want of ['href="/"', 'href="/check/"', 'cal.com/dave-richardson/15min']) assert.ok(html.includes(want), want);
});
