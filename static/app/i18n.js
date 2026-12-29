const STRINGS = {
  de: {
    now: 'Jetzt',
    next: 'Danach',
    break: 'Pause',
    continuesAt: 'weiter um {time}',
    noMore: 'Keine weiteren Veranstaltungen',
    running: 'läuft',
    until: 'bis {time}',
    remaining: 'noch {n} min',
    inMinutes: 'in {n} min',
    day: 'Tag {n}',
    loading: 'Lade {label} …',
    unreachable: '{label} ist nicht erreichbar',
    nothing: 'Gerade gibt es nichts anzuzeigen',
    updated: '{label} · Stand {time}',
    stale: '{label} · keine Verbindung, Stand {time}',
    paused: 'angehalten',
    unknownSource: 'Seite „{page}“: Datenquelle „{name}“ ist nicht konfiguriert',
    unknownType: 'Datenquelle „{name}“: Typ „{type}“ gibt es nicht',
    unknownView: 'Seite „{page}“: Ansicht „{view}“ gibt es für diese Datenquelle nicht',
    viewFailed: 'Seite „{page}“ lässt sich nicht darstellen',
    configFailed: 'Konfiguration {file} lässt sich nicht laden',
  },
  en: {
    now: 'Now',
    next: 'Up next',
    break: 'Break',
    continuesAt: 'continues at {time}',
    noMore: 'No further events',
    running: 'running',
    until: 'until {time}',
    remaining: '{n} min left',
    inMinutes: 'in {n} min',
    day: 'Day {n}',
    loading: 'Loading {label} …',
    unreachable: '{label} cannot be reached',
    nothing: 'Nothing to show right now',
    updated: '{label} · as of {time}',
    stale: '{label} · no connection, as of {time}',
    paused: 'paused',
    unknownSource: 'Page "{page}": data source "{name}" is not configured',
    unknownType: 'Data source "{name}": there is no type "{type}"',
    unknownView: 'Page "{page}": this data source has no view "{view}"',
    viewFailed: 'Page "{page}" cannot be displayed',
    configFailed: 'Configuration {file} cannot be loaded',
  },
};

export function translator(locale) {
  const table = STRINGS[String(locale || 'de').slice(0, 2)] || STRINGS.de;
  return (key, values = {}) =>
    (table[key] || STRINGS.de[key] || key).replace(/\{(\w+)\}/g, (match, name) => (name in values ? values[name] : match));
}
