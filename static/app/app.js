// c-info: an info screen that cycles through pages; each page shows one data
// source in one view. What is shown comes from config.json (see README.md).
//
// Address parameters, for a single screen without a config of its own:
//   ?config=other.json   another configuration
//   ?theme=40c3          this theme, whatever config and keyboard said
//   ?page=2              only this page, no cycling
//   ?now=2026-12-28T14:00   pretend it is this time (the clock keeps running)
import { THEMES, DEFAULT_THEME, applyTheme, nextTheme } from './themes.js';
import { SOURCE_TYPES } from './sources/index.js';
import { translator } from './i18n.js';
import { el, fit, fetchChecked } from './util.js';

const THEME_KEY = 'c-info-theme';
const RERENDER_SECONDS = 15;   // times on the page move on
const RETRY_SECONDS = 30;      // next try while a source has never loaded
const MIN_REFRESH_SECONDS = 30;

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);

function storedTheme() {
  try { return localStorage.getItem(THEME_KEY); } catch (error) { return null; }
}

// before anything is fetched, so the screen does not start in another theme
let theme = applyTheme(params.get('theme') || storedTheme() || DEFAULT_THEME);

// ?now= shifts the clock instead of stopping it
const pretended = params.get('now') ? new Date(params.get('now')) : null;
const clockOffset = pretended && !Number.isNaN(pretended.getTime()) ? pretended.getTime() - Date.now() : 0;
const now = () => new Date(Date.now() + clockOffset);

let config = { pages: [], sources: {} };
let t = translator('de');
const sources = {};   // name -> { name, cfg, type, data, error, updatedAt }
let pages = [];
let index = 0;
let paused = false;
let turnTimer = null;
let started = false;

function formats(timeZone) {
  const locale = config.locale || 'de';
  const make = (options) => {
    try { return new Intl.DateTimeFormat(locale, { ...options, timeZone: timeZone || undefined }); }
    catch (error) { return new Intl.DateTimeFormat(locale, options); }   // a time zone the browser does not know
  };
  const time = make({ hour: '2-digit', minute: '2-digit' });
  const weekday = make({ weekday: 'short' });
  const date = make({ weekday: 'long', day: 'numeric', month: 'long' });
  return {
    time: (value) => time.format(value),
    weekday: (value) => weekday.format(value).replace(/\.$/, ''),
    date: (value) => date.format(value),
  };
}

function message(text, detail) {
  return el('div', { class: 'ci-message' }, el('p', { text }), detail && el('small', { text: detail }));
}

// The node of a page, or null if the page has nothing to show right now.
function build(page) {
  const name = page.title || page.source;
  const source = sources[page.source];
  if (!source) return message(t('unknownSource', { page: name, name: page.source }));
  if (!source.type) return message(t('unknownType', { name: source.name, type: source.cfg.type }));
  const viewName = page.view || source.type.defaultView;
  const view = source.type.views[viewName];
  if (!view) return message(t('unknownView', { page: name, view: viewName }));
  if (!source.data) {
    return source.error
      ? message(t('unreachable', { label: source.label }), String(source.error.message || source.error))
      : message(t('loading', { label: source.label }));
  }
  const timeZone = page.timezone || config.timezone || source.data.timeZone;
  try {
    return view(source.data, page, { now: now(), t, locale: config.locale || 'de', timeZone, ...formats(timeZone) });
  } catch (error) {
    console.error(error);
    return message(t('viewFailed', { page: name }), String(error.message || error));
  }
}

// Show the page at `start`, or the nearest one in `direction` that has
// something to show. `turned` says whether this is a change of page (which
// restarts the countdown) or the same page with newer content.
function show(start, direction = 1, turned = false) {
  let node = null;
  let found = start;
  for (let step = 0; step < pages.length && !node; step++) {
    found = (((start + step * direction) % pages.length) + pages.length) % pages.length;
    node = build(pages[found]);
  }
  if (!node) {
    node = message(t('nothing'));
    found = start;
  }
  // with a single page that has content, turning the page lands on it again: no fade then
  const changed = found !== index || !started;
  started = true;
  index = found;
  const page = pages[index] || {};

  $('ci-title').textContent = page.title || config.title || 'c-info';
  $('ci-subtitle').textContent = node.dataset.subtitle || '';
  const frame = el('div', { class: 'ci-page' + (changed ? ' ci-page-enter' : '') }, node);
  $('ci-main').replaceChildren(frame);
  fit(frame);

  renderFooter(page);
  if (changed || turned) schedule();
}

function renderFooter(page) {
  const source = sources[page.source];
  let status = '';
  if (source && source.updatedAt) {
    const time = formats(config.timezone).time(source.updatedAt);
    status = t(source.error ? 'stale' : 'updated', { label: source.label, time });
  }
  $('ci-status').textContent = status;
  $('ci-status').classList.toggle('ci-status-stale', Boolean(status && source.error));

  const dots = pages.length > 1
    ? pages.map((entry, i) => el('i', { class: 'ci-dot' + (i === index ? ' ci-dot-current' : '') }))
    : [];
  if (paused) dots.unshift(el('span', { class: 'ci-paused', text: t('paused') }));
  $('ci-pager').replaceChildren(...dots);
}

// Start the wait for the next page, and the line that shows how long it takes.
function schedule() {
  clearTimeout(turnTimer);
  const bar = $('ci-countdown');
  bar.style.animation = 'none';
  if (paused || pages.length < 2) return;
  const seconds = Math.max(3, Number(pages[index].duration) || Number(config.duration) || 20);
  void bar.offsetWidth;   // let the browser notice that the animation is gone, so it starts over
  bar.style.animation = `ci-countdown ${seconds}s linear forwards`;
  turnTimer = setTimeout(() => show(index + 1, 1, true), seconds * 1000);
}

async function refresh(source) {
  try {
    source.data = await source.type.load(source.cfg);
    source.error = null;
    source.updatedAt = now();
  } catch (error) {
    console.error(`${source.name}:`, error);
    source.error = error;   // the last good data stays on the screen
  }
  let seconds = Number(source.cfg.refresh ?? source.type.refresh) || 0;
  if (seconds > 0) seconds = Math.max(MIN_REFRESH_SECONDS, seconds);
  if (!source.data) seconds = RETRY_SECONDS;
  if (seconds > 0) source.timer = setTimeout(() => refresh(source), seconds * 1000);
  show(index);
}

function tickClock() {
  const format = formats(config.timezone);
  const time = now();
  $('ci-time').textContent = format.time(time);
  $('ci-date').textContent = format.date(time);
}

let toastTimer = null;
function toast(text) {
  let box = document.querySelector('.ci-toast');
  if (!box) document.body.append(box = el('div', { class: 'ci-toast', role: 'status' }));
  box.textContent = text;
  box.classList.add('ci-toast-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('ci-toast-visible'), 2500);
}

function onKey(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  switch (event.key) {
    case 'ArrowRight': case 'PageDown': case ' ':
      show(index + 1, 1, true);
      break;
    case 'ArrowLeft': case 'PageUp':
      show(index - 1, -1, true);
      break;
    case 'p':
      paused = !paused;
      renderFooter(pages[index] || {});
      schedule();
      break;
    case 't':
      theme = applyTheme(nextTheme(theme, config.themes));
      try { localStorage.setItem(THEME_KEY, theme); } catch (error) { /* then it holds until the next reload */ }
      toast(THEMES[theme].label);
      show(index);   // other fonts, other heights: fit again
      document.fonts.ready.then(() => show(index));
      break;
    case 'r':
      for (const source of Object.values(sources)) {
        clearTimeout(source.timer);
        if (source.used) refresh(source);
      }
      break;
    default:
      return;
  }
  event.preventDefault();
}

async function main() {
  const file = params.get('config') || 'config.json';
  try {
    config = await (await fetchChecked(file, 15000)).json();
  } catch (error) {
    console.error(error);
    $('ci-main').replaceChildren(message(t('configFailed', { file }), String(error.message || error)));
    setTimeout(() => location.reload(), RETRY_SECONDS * 1000);
    return;
  }

  t = translator(config.locale);
  document.documentElement.lang = String(config.locale || 'de').slice(0, 2);
  document.title = config.title || 'c-info';
  theme = applyTheme(params.get('theme') || storedTheme() || config.theme);

  pages = Array.isArray(config.pages) ? config.pages.filter((page) => page && page.enabled !== false) : [];
  const only = Number(params.get('page'));
  if (only >= 1 && only <= pages.length) pages = [pages[only - 1]];

  for (const [name, cfg] of Object.entries(config.sources || {})) {
    sources[name] = { name, cfg, label: cfg.label || name, type: SOURCE_TYPES[cfg.type] || null, data: null, error: null, updatedAt: null };
  }

  tickClock();
  setInterval(tickClock, 1000);
  show(0, 1, true);
  // only what a page shows is loaded
  const used = new Set(pages.map((page) => page.source));
  for (const source of Object.values(sources)) {
    source.used = Boolean(source.type) && used.has(source.name);
    if (source.used) refresh(source);
  }
  setInterval(() => show(index), RERENDER_SECONDS * 1000);
  document.addEventListener('keydown', onKey);
  // the first layout may have been measured with a fallback font
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => show(index));
  window.addEventListener('resize', () => show(index));
}

main();
