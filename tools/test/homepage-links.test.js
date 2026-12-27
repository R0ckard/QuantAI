// Links from other pages into a homepage section must name a section that
// exists. The Dec 2026 redesign renamed the homepage's sections (#audit became
// #how, #mockup became #example), and the check landing page's menu, its FAQ
// and the how-it-works page kept pointing at the old names, so those links
// dropped people at the top of the homepage instead of the part they asked for.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SKIP = new Set(['node_modules', '.git', 'tools', 'worker', 'docs', 'shared']);

function pages(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (SKIP.has(e.name)) return [];
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return pages(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}

test('every link to a homepage section names a section the homepage has', () => {
  const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const ids = new Set([...home.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const wrong = [];
  for (const file of pages(root)) {
    const html = fs.readFileSync(file, 'utf8');
    for (const m of html.matchAll(/href="(?:https:\/\/quantai\.com\.au)?\/(?:index\.html)?#([^"]+)"/g)) {
      if (!ids.has(m[1])) wrong.push(`${path.relative(root, file)} → #${m[1]}`);
    }
  }
  assert.deepEqual(wrong, []);
});
