// Search and answer-engine basics (Dec 2026): every page's structured data
// parses, the homepage's audit prices in its structured data match the shared
// price block, the sitemap only lists pages that exist and may be indexed, and
// the lead magnet template stays out of search until it's a real page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const SKIP = new Set(['node_modules', '.git', 'tools', 'worker', 'shared']);

function pages(dir = root) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (SKIP.has(e.name)) return [];
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return pages(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}
const blocks = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);

test('every block of structured data on every page parses', () => {
  for (const f of pages()) {
    for (const b of blocks(fs.readFileSync(f, 'utf8'))) {
      assert.doesNotThrow(() => JSON.parse(b), path.relative(root, f));
    }
  }
});

test("the homepage's structured data describes the business and prices the audit as the price block does", () => {
  const html = read('index.html');
  const graph = blocks(html).map(b => JSON.parse(b)).find(b => b['@graph']);
  assert.ok(graph, 'site-schema block');
  const org = graph['@graph'].find(n => n['@type'] === 'ProfessionalService');
  assert.equal(org.name, 'QuantAI');
  assert.equal(org.identifier.value, '30 724 947 983');
  assert.ok(html.includes(`ABN ${org.identifier.value}`), 'ABN matches the footer');
  const audit = graph['@graph'].find(n => n['@type'] === 'Service');
  const paid = audit.offers.filter(o => +o.price > 0);
  const shared = read('shared/how-the-audit-works.html');
  const amounts = [...shared.matchAll(/class="amt">\$([\d,]+)/g)].map(m => m[1].replace(/,/g, ''));
  assert.deepEqual(paid.map(o => o.price), amounts);
  for (const o of paid) {
    assert.equal(o.priceCurrency, 'AUD');
    assert.equal(o.priceSpecification.valueAddedTaxIncluded, false, 'prices are + GST');
    assert.ok(shared.includes(o.description), o.name);
  }
});

test('every sector page names its service and links back to the homepage', () => {
  for (const slug of fs.readdirSync(path.join(root, 'ai-consulting'))) {
    const graph = blocks(read(`ai-consulting/${slug}/index.html`)).map(b => JSON.parse(b)).find(b => b['@graph']);
    assert.ok(graph, slug);
    const service = graph['@graph'].find(n => n['@type'] === 'Service');
    assert.equal(service.url, `https://quantai.com.au/ai-consulting/${slug}/`);
    assert.equal(service.provider['@id'], 'https://quantai.com.au/#org');
    assert.ok(graph['@graph'].some(n => n['@type'] === 'BreadcrumbList'), slug);
  }
});

test('the sitemap lists every page that may be indexed, and only those', () => {
  const locs = [...read('sitemap.xml').matchAll(/<loc>https:\/\/quantai\.com\.au\/([^<]*)<\/loc>/g)].map(m => m[1]);
  const file = loc => (loc === '' || loc.endsWith('/')) ? `${loc}index.html` : loc;
  for (const loc of locs) {
    const html = read(file(loc));
    assert.ok(!/<meta name="robots" content="[^"]*noindex/.test(html), `${loc} is noindex`);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://quantai\\.com\\.au/${loc.replace(/[.]/g, '\\.')}">`), `${loc} canonical`);
  }
  for (const must of ['', 'admin-load-check.html', 'how-it-works/', 'privacy/', ...fs.readdirSync(path.join(root, 'ai-consulting')).map(s => `ai-consulting/${s}/`)]) {
    assert.ok(locs.includes(must), `sitemap is missing /${must}`);
  }
  assert.match(read('robots.txt'), /^Sitemap: https:\/\/quantai\.com\.au\/sitemap\.xml$/m);
});

test('the lead magnet template stays out of search and sends nothing', () => {
  const html = read('_templates/lead-magnet/index.html');
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.ok(!read('sitemap.xml').includes('_templates'));
  assert.match(read('robots.txt'), /^Disallow: \/_templates\/$/m);
  assert.match(html, /<form[^>]*data-template/);
  assert.ok(!/<form[^>]*action=/.test(html), 'no form action yet');
  assert.match(html, /href="\/privacy\/"/);
  assert.ok(!/[–—]/.test(html));
});

test('llms.txt quotes the same audit prices as the price block', () => {
  const txt = read('llms.txt');
  const shared = read('shared/how-the-audit-works.html');
  for (const a of [...shared.matchAll(/class="amt">(\$[\d,]+)/g)].map(m => m[1])) assert.ok(txt.includes(`${a} + GST`), a);
  assert.ok(!/[–—]/.test(txt));
});
