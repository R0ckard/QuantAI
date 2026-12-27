// The check is where people leave their details, so a screen reader user has
// to be able to tell what each box is for and what's wrong with it. Before
// this, the long-answer boxes had no name at all (the question was only a
// heading), and "This one's needed." appeared on screen without being tied to
// its field, so it was never read out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const app = fs.readFileSync(path.join(root, 'check', 'app.js'), 'utf8');

test('every text box the check draws is named by a label or its question', () => {
  const boxes = [...app.matchAll(/<(?:textarea|input)\b[^>]*>/g)].map((m) => m[0]).filter((t) => !/type="checkbox"/.test(t));
  assert.ok(boxes.length >= 3, 'expected the contact fields and two kinds of long answer');
  for (const t of boxes) {
    const id = (t.match(/\sid="([^"]+)"/) || [])[1];
    const labelled = /aria-labelledby="/.test(t) || (id && app.includes(`<label for="${id}"`));
    assert.ok(labelled, `no label: ${t.slice(0, 80)}`);
  }
});

test('error messages are tied to their fields and fields say when they are wrong', () => {
  for (const id of ['e-${id}', 'e-ta']) assert.ok(app.includes(`class="err-inline" id="${id}"`), id);
  assert.ok(app.includes('aria-describedby="${q.helper ? `h-${id} ` : \'\'}e-${id}"'));
  assert.ok(app.includes('aria-describedby="e-ta"'));
  assert.match(app, /setAttribute\('aria-invalid', String\(!valid\)\)/);
  assert.match(app, /setAttribute\('aria-invalid', 'true'\)/);
});
