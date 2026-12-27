// The check's progress bar is announced as a progress bar, so it has to say
// how far along it is. It only ever changed its width, so screen readers read
// "Progress" with no value on every screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('the progress bar reports its value as well as drawing it', () => {
  const page = fs.readFileSync(path.join(root, 'check', 'index.html'), 'utf8');
  assert.match(page, /role="progressbar"[^>]*aria-valuemin="0"[^>]*aria-valuemax="100"[^>]*><i id="bar">/);
  const app = fs.readFileSync(path.join(root, 'check', 'app.js'), 'utf8');
  assert.match(app, /\$\('#bar'\)\.parentElement\.setAttribute\('aria-valuenow', String\(pct\)\)/);
  assert.match(app, /aria-valuetext/);
});
