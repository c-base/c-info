// A fixed text: an announcement, a welcome, opening hours.
//
//   "hinweis": { "type": "text", "heading": "Willkommen", "text": ["Erste Zeile", "Zweite Zeile"] }
//
// or, to change the text without touching the config, a plain text file:
//
//   "hinweis": { "type": "text", "url": "hinweis.txt", "refresh": 60 }
import { el, fetchChecked } from '../util.js';

export default {
  refresh: 0,
  defaultView: 'text',

  async load(cfg) {
    let text = Array.isArray(cfg.text) ? cfg.text.join('\n') : String(cfg.text || '');
    if (cfg.url) text = await (await fetchChecked(cfg.url)).text();
    return { heading: cfg.heading || '', text: text.trim() };
  },

  views: {
    text(data) {
      if (!data.heading && !data.text) return null;
      return el('div', { class: 'ci-text' },
        data.heading && el('h2', { class: 'ci-text-heading', text: data.heading }),
        data.text && el('p', { class: 'ci-text-body', text: data.text }));
    },
  },
};
