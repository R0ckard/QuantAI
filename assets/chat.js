// The site chat (Dec 2026). A small panel in the corner that talks to the
// check's worker (POST /api/chat), offers one next step at a time and, when a
// visitor asks to be contacted, a short form (POST /api/chat/lead).
//
// The opening line is written here, per page, so the first thing anyone sees
// costs nothing. Every reply from the worker goes in as text, never as HTML.
// If the worker can't be reached the chat says so and points to the call and
// the check, so a visitor is never left with nothing.
import { CONFIG } from '/check/config.js';

const BOOK_URL = 'https://cal.com/dave-richardson/15min';
const STORE = 'qa-chat-v1';
const HELLO = "Hi, I'm QuantAI's chat assistant, and I'm an AI.";
const OPENERS = {
  home: `${HELLO} Ask me anything about the audit, or tell me what takes up most of your team's week.`,
  'insurance-brokers': `${HELLO} Is it renewals, chasing claims or something else that takes up most of your team's week?`,
  'accounting-firms': `${HELLO} Is it chasing clients for documents, file notes or something else that takes up most of your team's week?`,
  'recruitment-agencies': `${HELLO} Is it chasing candidates, typing the same details twice or something else that takes up most of your team's week?`,
  'not-for-profits': `${HELLO} Is it grant applications, reporting or something else that takes up most of your team's week?`,
};
const OFFLINE = "Sorry, the chat can't be reached right now. The free 15-minute call or the 6-minute check will get you a straight answer.";

const m = location.pathname.match(/^\/ai-consulting\/([a-z-]+)\/?/);
const page = m && OPENERS[m[1]] ? m[1] : 'home';

function load() {
  try { const s = JSON.parse(sessionStorage.getItem(STORE)); if (s && s.sessionId && Array.isArray(s.log)) return s; } catch (e) { /* fresh start */ }
  return { sessionId: crypto.randomUUID(), log: [], open: false };
}
const state = load();
const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* private mode */ } };

const el = (tag, attrs = {}, text) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};

const root = el('div', { class: 'qa-chat' });
const openBtn = el('button', { class: 'qc-open', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'qc-panel' });
openBtn.append(el('span', { class: 'dot', 'aria-hidden': 'true' }), document.createTextNode('Questions? Ask us'));
const panel = el('div', { class: 'qc-panel', id: 'qc-panel', role: 'dialog', 'aria-label': 'QuantAI chat' });
const head = el('div', { class: 'qc-head' });
const title = el('div');
title.append(el('b', {}, 'QuantAI chat'), el('small', {}, "You're talking to an AI, and someone at QuantAI reads the chats."));
const closeBtn = el('button', { class: 'qc-close', type: 'button', 'aria-label': 'Close the chat' }, '×');
head.append(title, closeBtn);
const log = el('div', { class: 'qc-log', 'aria-live': 'polite' });
const form = el('form', { class: 'qc-in' });
const label = el('label', { class: 'sr', for: 'qc-text' }, 'Your message');
const input = el('textarea', { id: 'qc-text', rows: '1', maxlength: '1000', placeholder: 'Type your question' });
const send = el('button', { type: 'submit' }, 'Send');
form.append(label, input, send);
panel.append(head, log, form);
root.append(openBtn, panel);

function actionRow(action) {
  if (!action || action.type === 'none') return null;
  const row = el('div', { class: 'qc-act' });
  if (action.type === 'book') {
    row.append(el('a', { href: BOOK_URL, target: '_blank', rel: 'noopener' }, 'Book the free 15-minute call'));
  } else if (action.type === 'check') {
    const url = typeof action.url === 'string' && action.url.startsWith('/check/') ? action.url : '/check/';
    row.append(el('a', { href: url }, 'Take the 6-minute check'));
  } else if (action.type === 'details') {
    const b = el('button', { type: 'button' }, 'Leave your details');
    b.addEventListener('click', () => { row.replaceWith(leadForm()); });
    row.append(b);
  } else if (action.type === 'offline') {
    row.append(el('a', { href: BOOK_URL, target: '_blank', rel: 'noopener' }, 'Book the free 15-minute call'), el('a', { href: '/check/' }, 'Take the 6-minute check'));
  }
  return row;
}

function render() {
  log.textContent = '';
  log.append(el('div', { class: 'qc-msg bot' }, OPENERS[page]));
  state.log.forEach((t, i) => {
    log.append(el('div', { class: `qc-msg ${t.role === 'user' ? 'me' : 'bot'}` }, t.content));
    // Only the newest reply keeps its button, so old offers don't pile up.
    if (t.role === 'assistant' && i === state.log.length - 1 && !(state.leadSent && t.action && t.action.type === 'details')) { const r = actionRow(t.action); if (r) log.append(r); }
  });
  if (state.leadSent) log.append(el('div', { class: 'qc-msg bot' }, "Thanks, we've got your details and we'll be in touch."));
  log.scrollTop = log.scrollHeight;
}

function setOpen(on) {
  state.open = on;
  root.classList.toggle('on', on);
  openBtn.setAttribute('aria-expanded', String(on));
  save();
  if (on) { render(); input.focus(); } else { openBtn.focus(); }
}

async function api(path, body) {
  const r = await fetch(`${CONFIG.API_BASE}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || `http_${r.status}`), { code: j.error });
  return j;
}

let busy = false;
async function ask(text) {
  if (busy || !text) return;
  busy = true; send.disabled = true;
  state.log.push({ role: 'user', content: text.slice(0, 1000) });
  save(); render();
  const wait = el('div', { class: 'qc-msg bot wait' }, 'Writing a reply…');
  log.append(wait); log.scrollTop = log.scrollHeight;
  try {
    if (!CONFIG.API_BASE) throw new Error('no_api');
    const j = await api('/api/chat', { sessionId: state.sessionId, page, messages: state.log.map(t => ({ role: t.role, content: t.content })) });
    state.log.push({ role: 'assistant', content: String(j.reply || OFFLINE), action: j.action || { type: 'none' } });
    if (window.gtag) window.gtag('event', 'chat_turn', { page, action: (j.action && j.action.type) || 'none' });
  } catch (e) {
    state.log.push({ role: 'assistant', content: e.code === 'slow_down' ? "That's a lot of messages in a short time, so let's pause there. The free 15-minute call is the quickest way to carry on." : OFFLINE, action: { type: 'offline' } });
  }
  busy = false; send.disabled = false;
  save(); render(); input.focus();
}

function leadForm() {
  const f = el('form', { class: 'qc-form', novalidate: '' });
  const field = (id, text, type = 'text', req = false) => {
    const wrap = el('div');
    const inp = type === 'textarea' ? el('textarea', { id, name: id, rows: '2', maxlength: '600' }) : el('input', { id, name: id, type, maxlength: '200', autocomplete: type === 'email' ? 'email' : (id === 'qc-name' ? 'name' : 'organization') });
    if (req) inp.required = true;
    wrap.append(el('label', { for: id }, text), inp);
    return [wrap, inp];
  };
  const [nw, name] = field('qc-name', 'Your name', 'text', true);
  const [ew, email] = field('qc-email', 'Email', 'email', true);
  const [bw, business] = field('qc-biz', 'Business (optional)');
  const [tw, note] = field('qc-note', 'Anything we should know (optional)', 'textarea');
  const hp = el('div', { class: 'hp', 'aria-hidden': 'true' });
  const website = el('input', { name: 'website', tabindex: '-1', autocomplete: 'off' });
  hp.append(website);
  const words = el('p');
  words.append(document.createTextNode("We'll use these details to reply to you about this chat, and nothing else. "), el('a', { href: '/privacy/' }, 'Privacy policy'));
  const err = el('p', { class: 'err', role: 'alert' });
  const go = el('div', { class: 'qc-act' });
  const submit = el('button', { type: 'submit' }, 'Send my details');
  go.append(submit);
  f.append(nw, ew, bw, tw, hp, words, err, go);
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    err.textContent = '';
    if (!name.value.trim()) { err.textContent = 'Please add your name.'; name.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email.value.trim())) { err.textContent = 'Please check your email address.'; email.focus(); return; }
    submit.disabled = true;
    try {
      await api('/api/chat/lead', { sessionId: state.sessionId, page, name: name.value, email: email.value, business: business.value, note: note.value, website: website.value });
      state.leadSent = true; save(); render();
      if (window.gtag) window.gtag('event', 'chat_lead', { page });
    } catch (e) {
      submit.disabled = false;
      err.textContent = e.code === 'email_invalid' ? 'Please check your email address.' : "That didn't send. Please try again, or book the free call instead.";
    }
  });
  setTimeout(() => name.focus(), 0);
  return f;
}

openBtn.addEventListener('click', () => setOpen(true));
closeBtn.addEventListener('click', () => setOpen(false));
root.addEventListener('keydown', e => { if (e.key === 'Escape' && state.open) setOpen(false); });
form.addEventListener('submit', e => { e.preventDefault(); const t = input.value.trim(); input.value = ''; ask(t); });
input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });

document.body.append(root);
if (state.open) setOpen(true);
