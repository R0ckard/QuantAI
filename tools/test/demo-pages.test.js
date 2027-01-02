// The five demonstration projects and the internal folders (2 Jan 2027).
// Dave's call: stop publishing tools/ and worker/, and keep the demos but put
// them on the site's current design, with the shared menu and footer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const DEMOS = fs.readdirSync(root).filter((d) => /^0[1-5]_/.test(d));

function htmlIn(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return htmlIn(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}

test('Jekyll leaves tools/, worker/, docs/ and CLAUDE.md out of the published site', () => {
  const config = read('_config.yml');
  const exclude = config.slice(config.indexOf('exclude:'), config.indexOf('defaults:'));
  assert.match(exclude, /^\s+- tools\/$/m);
  assert.match(exclude, /^\s+- worker\/$/m);
  // The internal notes too: docs/ holds status notes and the archive with the
  // retired founding offer. The leading slash keeps the demos' own docs/ published.
  assert.match(exclude, /^\s+- \/docs\/$/m);
  assert.match(exclude, /^\s+- CLAUDE\.md$/m);
  assert.match(exclude, /^\s+- node_modules\/$/m, 'Jekyll\'s own default excludes are kept');
});

test('every demonstration folder gets the demo layout for its Markdown pages', () => {
  assert.equal(DEMOS.length, 5);
  const config = read('_config.yml');
  for (const d of DEMOS) {
    assert.ok(config.includes(`path: "${d}"`), d);
    assert.ok(config.includes(`project_home: "/${d}/"`), d);
  }
  const layout = read('_layouts/demo.html');
  assert.ok(layout.includes('{{ content }}'));
  assert.ok(layout.includes('href="/assets/sector.css"') && layout.includes('href="/assets/nav.css"') && layout.includes('src="/assets/nav.js"'));
  assert.ok(layout.includes('class="navtoggle"') && layout.includes('href="/privacy/"'));
  assert.ok(!/[–—]/.test(layout));
});

test('every HTML page in the demonstration folders has the site menu and footer', () => {
  const pages = DEMOS.flatMap((d) => htmlIn(path.join(root, d)));
  assert.ok(pages.length >= 18, String(pages.length));
  for (const f of pages) {
    const html = fs.readFileSync(f, 'utf8');
    const rel = path.relative(root, f);
    assert.equal((html.match(/class="nav qa-frame"/g) || []).length, 1, rel);
    assert.ok(html.indexOf('class="nav qa-frame"') < html.search(/<(header|main|div class="stage")[\s>]/) || !/<(header|main)[\s>]/.test(html), `${rel}: menu comes first`);
    assert.ok(html.includes('qa-frame-foot') && html.includes('href="/privacy/"'), rel);
    assert.ok(html.includes('href="/assets/demo.css"') && html.includes('src="/assets/nav.js"'), rel);
    // The walkthroughs' own slide controls were renamed so the site menu's
    // styles and script can't reach them.
    assert.ok(!/class="nav"/.test(html) && !/(^|[^-\w])\.nav\{/m.test(html), rel);
  }
});

test('on a phone the menu starts folded: nothing sets the links to show after the shared menu rules', () => {
  // On 2 Jan the check and the demo pages went live with the links showing
  // under the bar on a phone, because their own .nav .links rule won over
  // assets/nav.css, which hides them below 981px until Menu is pressed.
  const check = read('check/index.html');
  assert.ok(check.indexOf('href="check.css"') < check.indexOf('href="/assets/nav.css"'), 'check.css loads before nav.css');
  const demo = read('assets/demo.css');
  const outside = demo.replace(/@media\(min-width:981px\)\{[^\n]*\}\}/g, '');
  assert.ok(!/\.links\{display:flex/.test(outside), 'demo.css shows the links in a row only on a wide screen');
});

test('the tidy-up after Alan\'s re-check: no raw Markdown or build fragments, one logo, the same menu on the check', () => {
  const config = read('_config.yml');
  const exclude = config.slice(config.indexOf('exclude:'), config.indexOf('optional_front_matter:'));
  for (const item of ['/README.md', 'shared/', 'assets/img/CREDITS.md', 'check/package.json']) {
    assert.ok(exclude.includes(`  - ${item}\n`), item);
  }
  assert.match(config, /optional_front_matter:\n  remove_originals: true/);
  assert.match(config, /readme_index:\n  remove_originals: true/);
  for (const f of DEMOS.flatMap((d) => htmlIn(path.join(root, d)))) {
    assert.ok(!fs.readFileSync(f, 'utf8').includes('<svg class="qa-logo"'), `${path.relative(root, f)} shows the logo once, in the site menu`);
  }
  const check = read('check/index.html');
  const nav = check.match(/<nav class="links"[\s\S]*?<\/nav>/)[0];
  assert.ok(nav.includes('href="/#how"') && nav.includes('href="/#price"'), 'the check menu matches the other pages');
});
