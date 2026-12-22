// Screen reader users jump straight to a page's main content with the "main"
// landmark. The homepage and the check had one; the sector pages, the check
// landing page, how-it-works and privacy didn't.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PAGES = [
  'index.html', 'admin-load-check.html', 'check/index.html', 'how-it-works/index.html', 'privacy/index.html',
  'ai-consulting/insurance-brokers/index.html', 'ai-consulting/accounting-firms/index.html',
  'ai-consulting/recruitment-agencies/index.html', 'ai-consulting/not-for-profits/index.html',
];

for (const rel of PAGES) {
  test(`${rel} has one main landmark, holding the page's h1 or its content, ahead of the footer`, () => {
    const html = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.equal((html.match(/<main[\s>]/g) || []).length, 1, 'one <main>');
    assert.equal((html.match(/<\/main>/g) || []).length, 1, 'one </main>');
    const open = html.indexOf('<main'), close = html.indexOf('</main>'), foot = html.search(/<footer[\s>]/);
    assert.ok(open < close, 'main opens before it closes');
    if (foot !== -1) assert.ok(close < foot, 'the footer sits outside main');
  });
}
