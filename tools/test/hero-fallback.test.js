// On phones the homepage keeps the top of the hero, and the top of the final
// call, clear for the 3D QuantAI mark. When the mark can't load (no WebGL, or
// the three.js download is blocked or fails), app.js adds .nogl to the page and
// that space used to stay empty, pushing "Book a 15-minute call" down the screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('without the 3D mark, phones get the hero and the final call without the space kept for it', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'assets', 'app.js'), 'utf8');
  assert.match(app, /classList\.add\('nogl'\)/, 'app.js still marks a failed 3D load with .nogl');
  // the phone block that keeps the space: from its .hero2 rule to the block's closing brace
  const start = html.indexOf('.hero2{align-items:flex-end;padding-top:46vh}');
  assert.ok(start > 0, 'the phone hero still keeps space for the mark');
  const block = html.slice(start, html.indexOf('\n}\n', start));
  assert.match(block, /\.nogl \.hero2\{min-height:0;padding-top:120px\}/);
  assert.match(block, /\.nogl \.final \.in\{padding-top:0\}/);
});
