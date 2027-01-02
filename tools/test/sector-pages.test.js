// The sector pages (brief Phase 2, addendum v3 row 8). Each mock-up audit's
// money is run through the check's own model, so the site tells one story;
// the shared half has not drifted; and each page carries what it must.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { score, CONSTANTS, formatAUD } from '../../check/model.js';
import { QUESTIONS } from '../../check/questions.js';
import { build, sectorPages, sharedPages } from '../shared.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

// Each page's stated assumptions, as check answers: hours a week (2.2) and
// what an hour costs (4.1), with the document questions kept small so the
// section 2 figure is the one used, exactly as the page's arithmetic shows.
const MOCKUPS = {
  'insurance-brokers': { sector: 'INS', hours: 'H30', cost: 'C50', words: ['30 hours a week', '$50 an hour'] },
  'accounting-firms': { sector: 'ACC', hours: 'H30', cost: 'C75', words: ['30 hours a week', '$75 an hour'] },
  'recruitment-agencies': { sector: 'REC', hours: 'H60', cost: 'C50', words: ['60 hours a week', '$50 an hour'] },
  'not-for-profits': { sector: 'NFP', hours: 'H60', cost: 'C35', words: ['60 hours a week', '$35 an hour'] },
};

test('there is a page for each mock-up, and nothing else', () => {
  const found = sectorPages().map(f => path.basename(path.dirname(f))).sort();
  assert.deepEqual(found, Object.keys(MOCKUPS).sort());
});

for (const [slug, m] of Object.entries(MOCKUPS)) {
  const html = read(`ai-consulting/${slug}/index.html`);

  test(`${slug}: the mock-up's money is the check's own arithmetic`, () => {
    const s = score({ '2.1': ['REKEY'], '2.2': m.hours, '2.4': 'D_NONE', '3.1': ['DOC_NONE'], '3.2': 'T10', '3.3': 'N3', '4.1': m.cost, '4.2': 'B_NA' });
    assert.equal(s.inputsAgree, true);
    for (const w of m.words) assert.ok(html.includes(w), w);
    assert.ok(html.includes(`× ${CONSTANTS.WEEKS} working weeks`));
    assert.ok(html.includes(`= ${formatAUD(s.total)} a year spent on it`), formatAUD(s.total));
    assert.ok(html.includes(`${CONSTANTS.RECOVERABLE_LOW * 100}% to ${CONSTANTS.RECOVERABLE_HIGH * 100}%`));
    assert.ok(html.includes(`${formatAUD(s.recoverableLow)} to ${formatAUD(s.recoverableHigh)} a year`), `${s.recoverableLow} to ${s.recoverableHigh}`);
    const h = n => n.toLocaleString('en-AU');
    assert.ok(html.includes(`${h(s.hoursLow)} to ${h(s.hoursHigh)} hours`));
  });

  test(`${slug}: labelled, linked to the check with its sector, and readable by search`, () => {
    // Labelled once, plainly, straight under the mock-up's heading (conversion brief, 28 Oct 2026),
    // and its money is followed by the call to action.
    assert.ok(html.includes('<div class="kick">An example audit</div>'));
    assert.ok(/<\/h3>\n\s*<p class="label">Example (NFP )?scenario<\/p>/.test(html));
    // Never "fictional" or "made-up" (Dave, 27 Oct and 1 Nov 2026): the label says it once.
    assert.ok(!/fictional|made-up/i.test(html));
    assert.ok(html.includes('<!-- shared:mockup-cta -->'));
    const codes = QUESTIONS.find(q => q.id === '1.6').options.map(o => o[0]);
    assert.ok(codes.includes(m.sector));
    assert.ok(html.includes(`/check/?sector=${m.sector}`));
    // No utm tags on a link inside the site: they would hide where the person really came from.
    assert.ok(!/href="\/check\/[^"]*utm_/.test(html));
    assert.ok(html.includes(`<link rel="canonical" href="https://quantai.com.au/ai-consulting/${slug}/">`));
    assert.ok(html.includes('G-VQC3NV1XM8'));
    // The three fixed tiers, and no founding offer anywhere (pricing update, 21 Nov 2026).
    for (const p of ['$2,000', '$5,000', '$10,000']) assert.ok(html.includes(p), p);
    assert.ok(!/founding|\$1,500/i.test(html));
    const questions = (html.match(/<details><summary>/g) || []).length;
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(schema['@type'], 'FAQPage');
    assert.equal(schema.mainEntity.length, questions);
  });

  test(`${slug}: the shared half is up to date`, () => {
    assert.equal(build(html), html, 'run npm run shared');
    // Every sector page links to every other one, through the shared footer.
    for (const other of Object.keys(MOCKUPS)) assert.ok(html.includes(`href="/ai-consulting/${other}/"`), other);
  });
}

test('no long dashes anywhere a prospect reads, and every sector page is in the sitemap', () => {
  const files = [...sectorPages(), ...fs.readdirSync(path.join(root, 'shared')).map(f => path.join(root, 'shared', f))];
  for (const f of files) assert.ok(!/[–—]/.test(fs.readFileSync(f, 'utf8')), f);
  const sitemap = read('sitemap.xml');
  for (const slug of Object.keys(MOCKUPS)) assert.ok(sitemap.includes(`https://quantai.com.au/ai-consulting/${slug}/`));
});

test('the homepage describes the audit the same way as the shared half', () => {
  const html = read('index.html');
  assert.equal(build(html), html, 'run npm run shared');
  // The homepage has its own design (Dec 2026), so it carries only the shared
  // questions. Its prices must still say exactly what the shared price block says.
  assert.ok(html.includes('<!-- shared:core-faq -->'), 'core-faq');
  const shared = read('shared/how-the-audit-works.html');
  const amounts = [...shared.matchAll(/class="amt">([^<]+)</g)].map(m => m[1].trim());
  const scopes = [...shared.matchAll(/class="scope">([^<]+)</g)].map(m => m[1].trim());
  assert.equal(amounts.length, 3);
  for (const a of amounts) assert.ok(html.includes(`class="amt">${a}<`), a);
  for (const s of scopes) assert.ok(html.includes(s), s);
  const questions = (html.match(/<details><summary>/g) || []).length;
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(schema['@type'], 'FAQPage');
  assert.equal(schema.mainEntity.length, questions);
  assert.ok(!/[–—]/.test(html));
  assert.ok(!/puts a number|carries a number/.test(html));
  for (const slug of Object.keys(MOCKUPS)) assert.ok(html.includes(`href="/ai-consulting/${slug}/"`), slug);
  assert.ok(html.includes('id="sectors"'));
  assert.equal(sharedPages()[0], path.join(root, 'index.html'));
});

test('there is a privacy policy, written plainly, and every page that collects anything links to it', () => {
  const page = read('privacy/index.html');
  assert.ok(!/[–—]/.test(page));
  assert.match(page, /<link rel="canonical" href="https:\/\/quantai\.com\.au\/privacy\/">/);
  assert.match(page, /ABN 30 724 947 983/);
  assert.match(read('sitemap.xml'), /quantai\.com\.au\/privacy\//);
  for (const f of [...sharedPages(), path.join(root, 'check/index.html')]) {
    assert.match(fs.readFileSync(f, 'utf8'), /href="\/privacy\/"/, f);
  }
});

test('the menu on the homepage, the check landing page, the check and every sector page reaches all the sector pages, at any width', () => {
  for (const file of [...sharedPages(), path.join(root, 'admin-load-check.html'), path.join(root, 'check/index.html')]) {
    const html = fs.readFileSync(file, 'utf8');
    const nav = html.match(/<(div|nav) class="nav"[\s\S]*?class="navtoggle"[\s\S]*?<\/button>/)[0];
    for (const slug of Object.keys(MOCKUPS)) assert.ok(nav.includes(`href="/ai-consulting/${slug}/"`), `${file}: ${slug}`);
    assert.ok(nav.includes('class="navtoggle"'), file);
    // Nothing in the menu is hidden on a phone any more: it folds behind the Menu button.
    assert.ok(!nav.includes('class="hide"'), file);
    assert.ok(html.includes('href="/assets/nav.css"') && html.includes('src="/assets/nav.js"'), file);
    assert.ok(!html.includes('Free, on Zoom'), file);
  }
});
