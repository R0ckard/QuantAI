// A link with ?sector=ins should open the check with "Insurance broking"
// already picked. It only worked for someone who had saved progress: on a
// first visit, with nothing saved, load() returned before the sector from the
// link was applied, so every broker arriving from a cold email saw the sector
// question blank (found 2 Jan 2027, before the 5 Jan emails).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sectorFromSearch, restore } from '../../check/resume.js';
import { byId } from '../../check/questions.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const OPTIONS = byId['1.6'].options;
const fresh = () => ({ sessionId: 'new', src: '', ref: '', came: {}, screen: 0, answers: {}, probes: {}, submitted: null });
const link = (search) => ({ sector: sectorFromSearch(search, OPTIONS), src: '', ref: '', maxScreen: 40 });

test('a first visit to ?sector=ins starts with insurance broking picked', () => {
  const s = restore(fresh(), null, link('?sector=ins&utm_source=cold&utm_medium=email&utm_campaign=insurance-email-2'));
  assert.equal(s.answers['1.6'], 'INS');
  assert.equal(s.screen, 0);
});

test('the other sector links and the uppercase codes work on a first visit too', () => {
  for (const [search, want] of [['?sector=acc', 'ACC'], ['?sector=rec', 'REC'], ['?sector=nfp', 'NFP'], ['?sector=INS', 'INS'], ['?sector=ACC', 'ACC']]) {
    assert.equal(restore(fresh(), null, link(search)).answers['1.6'], want, search);
  }
});

test('an unknown or missing sector leaves the question blank', () => {
  assert.equal(restore(fresh(), null, link('?sector=bogus')).answers['1.6'], undefined);
  assert.equal(restore(fresh(), null, link('')).answers['1.6'], undefined);
});

test('saved progress comes back, and the link fills the sector only if they have not picked one', () => {
  const saved = JSON.stringify({ sessionId: 'old', screen: 5, answers: { '1.1': 'Sam' } });
  const s = restore(fresh(), saved, link('?sector=ins'));
  assert.equal(s.sessionId, 'old');
  assert.equal(s.screen, 5);
  assert.equal(s.answers['1.1'], 'Sam');
  assert.equal(s.answers['1.6'], 'INS');
  const picked = JSON.stringify({ screen: 5, answers: { '1.6': 'ACC' } });
  assert.equal(restore(fresh(), picked, link('?sector=ins')).answers['1.6'], 'ACC');
});

test('a saved visit never reopens on the submit or results screen, and bad storage is ignored', () => {
  const late = JSON.stringify({ screen: 99, answers: {} });
  assert.equal(restore(fresh(), late, link('')).screen, 40);
  assert.equal(restore(fresh(), '{not json', link('?sector=ins')).answers['1.6'], 'INS');
});

test('app.js loads through restore(), so the first-visit path is the one tested here', () => {
  const app = fs.readFileSync(path.join(root, 'check', 'app.js'), 'utf8');
  assert.match(app, /state = restore\(state, raw, \{/);
  assert.ok(!/if \(!raw\) return;/.test(app));
});
