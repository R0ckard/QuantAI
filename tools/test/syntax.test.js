// Every script the site serves must parse. On 21 Nov 2026 an unescaped
// apostrophe ('This one's needed.') went into check/app.js, the browser
// refused the whole file, and the check showed a blank page to everyone
// until 11 Dec. The model tests import model.js and questions.js, never
// app.js, so nothing caught it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SKIP = new Set(['node_modules', '.git', 'tools', 'worker']);

function scripts(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (SKIP.has(e.name)) return [];
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return scripts(p);
    return e.name.endsWith('.js') ? [p] : [];
  });
}

test('every served script parses', () => {
  const files = scripts(root);
  assert.ok(files.some((f) => f.endsWith(path.join('check', 'app.js'))), 'check/app.js was not found');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'syntax-'));
  const broken = [];
  for (const f of files) {
    // .mjs so module syntax (import/export) is accepted.
    const copy = path.join(tmp, 'x.mjs');
    fs.copyFileSync(f, copy);
    try {
      execFileSync(process.execPath, ['--check', copy], { stdio: 'pipe' });
    } catch (err) {
      broken.push(`${path.relative(root, f)}\n${String(err.stderr).split('\n').slice(1, 3).join('\n')}`);
    }
  }
  assert.deepEqual(broken, []);
});

test('every inline script in a page parses', () => {
  const pages = (function walk(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      if (SKIP.has(e.name)) return [];
      const p = path.join(dir, e.name);
      if (e.isDirectory()) return walk(p);
      return e.name.endsWith('.html') ? [p] : [];
    });
  })(root);
  const broken = [];
  for (const page of pages) {
    const html = fs.readFileSync(page, 'utf8');
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")(?![^>]*type="importmap")[^>]*>([\s\S]*?)<\/script>/g)) {
      try {
        new Function(m[1]);
      } catch (err) {
        broken.push(`${path.relative(root, page)}: ${err.message}`);
      }
    }
  }
  assert.deepEqual(broken, []);
});
