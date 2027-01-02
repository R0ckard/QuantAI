// Where a visit to the check starts: saved progress from an earlier visit, if
// there is any, and then the sector the link named. Kept apart from app.js so
// the tests can run it without a browser.

// A sector page or a cold email links here with ?sector=ins (any code from
// question 1.6, in either case) and that answer starts picked. It is only a
// head start: the question is still shown and they can change it.
export function sectorFromSearch(search, options) {
  const want = (new URLSearchParams(search || '').get('sector') || '').trim().toUpperCase();
  const hit = want && options.find(o => o[0] === want);
  return hit ? hit[0] : '';
}

// state: the fresh state for this visit. raw: what localStorage held, or null.
// link: { sector, src, ref } from this page's address, and maxScreen, the last
// screen a saved visit may reopen on (never the submit or results screen).
export function restore(state, raw, link) {
  let next = state;
  if (raw) {
    try {
      const saved = JSON.parse(raw);
      if (saved && saved.answers && typeof saved.screen === 'number') {
        next = { ...state, ...saved, submitted: null };
        if (link.src) next.src = link.src;
        if (link.ref) next.ref = link.ref;
        if (next.screen > link.maxScreen) next.screen = link.maxScreen;
      }
    } catch (e) { /* saved progress unreadable, start fresh */ }
  }
  // The sector from the link goes in on a first visit too, when nothing is
  // saved yet, and never over a sector they've already picked themselves.
  if (link.sector && !(next.answers && next.answers['1.6'])) {
    next = { ...next, answers: { ...next.answers, '1.6': link.sector } };
  }
  return next;
}
