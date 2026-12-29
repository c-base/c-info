// The themes of the screen. A theme is a set of attributes on <html>; the
// stylesheets (linked in index.html) hang their rules on them:
//
//   data-theme        every theme, the key below
//   data-cbase-theme  the colour variants of c-base-bootstrap (amber, lime)
//
// To add a theme: write static/app/themes/<name>.css that sets the --ci-*
// variables of app.css under [data-theme="<name>"], link it in index.html
// and add an entry here.
export const THEMES = {
  'c-base': { label: 'c-base blau' },
  'c-base-amber': { label: 'c-base amber', cbase: 'amber' },
  'c-base-lime': { label: 'c-base lime', cbase: 'lime' },
  '40c3': { label: '40C3' },
  '40c3-light': { label: '40C3 hell' },
};

export const DEFAULT_THEME = 'c-base';

export function applyTheme(name) {
  const key = THEMES[name] ? name : DEFAULT_THEME;
  const root = document.documentElement;
  root.setAttribute('data-theme', key);
  if (THEMES[key].cbase) root.setAttribute('data-cbase-theme', THEMES[key].cbase);
  else root.removeAttribute('data-cbase-theme');
  return key;
}

export function nextTheme(current, order) {
  const keys = (order && order.length ? order : Object.keys(THEMES)).filter((key) => THEMES[key]);
  return keys[(keys.indexOf(current) + 1) % keys.length];
}
