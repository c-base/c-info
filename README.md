# c-info

Ein Info-Screen für den Browser: Er blättert durch Seiten, jede Seite zeigt
eine Datenquelle in einer Ansicht. Datenquellen, Seiten und Theme stehen in
`config.json`. Es gibt keinen Build-Schritt und kein Backend, nur statische
Dateien.

## Starten

```sh
git submodule update --init      # das Theme c-base-bootstrap
python3 -m http.server 8000      # oder jeder andere Webserver auf dieses Verzeichnis
```

Dann <http://localhost:8000/> öffnen, für einen Bildschirm im Vollbild
(`F11` oder `chromium --kiosk http://…`). Direkt als Datei (`file://`) läuft
es nicht, weil der Browser dann weder die Module noch die Konfiguration lädt.

## Konfiguration

`config.json`:

```json
{
  "title": "c-info",
  "locale": "de",
  "theme": "c-base",
  "sources": {
    "fahrplan": {
      "type": "schedule",
      "label": "Fahrplan 40C3",
      "url": "https://api.events.ccc.de/congress/2026/schedule.json",
      "refresh": 300
    }
  },
  "pages": [
    { "title": "Fahrplan", "source": "fahrplan", "view": "rooms",
      "rooms": ["access", "distribute", "fork", "inspect", "modify"], "duration": 25 }
  ]
}
```

| Schlüssel | Bedeutung |
| --- | --- |
| `title` | Titel des Browserfensters und Überschrift von Seiten ohne eigenen `title` |
| `locale` | Sprache der Beschriftung und der Zeitangaben: `de` oder `en` (`en-GB` für 24 Stunden) |
| `timezone` | Zeitzone aller Zeitangaben, z. B. `Europe/Berlin`. Ohne Angabe läuft die Uhr in der Zeitzone des Browsers, und die Zeiten eines Fahrplans stehen in dessen eigener. |
| `theme` | Theme, mit dem der Bildschirm startet, siehe unten |
| `themes` | optional: Auswahl und Reihenfolge der Themes für die Taste `t` |
| `duration` | Sekunden pro Seite, wenn die Seite nichts anderes sagt (sonst 20) |
| `sources` | die Datenquellen, jede unter einem frei gewählten Namen |
| `pages` | die Seiten in der Reihenfolge, in der sie gezeigt werden |

Jede Datenquelle hat einen `type`, optional ein `label` (steht unten links)
und `refresh` (Sekunden zwischen zwei Abrufen, mindestens 30). Jede Seite
nennt ihre `source`, optional `view`, `title`, `duration` und
`"enabled": false` zum Abschalten; alles Weitere sind Optionen der Ansicht.

Eine Seite, die gerade nichts zu zeigen hat (kein Programm mehr in diesen
Räumen), wird übersprungen. Ist eine Datenquelle nicht erreichbar, bleibt der
letzte Stand stehen, und unten links steht „keine Verbindung“.

### Datenquelle `schedule`

Ein Programm im
[schedule.json-Format des c3voc](https://c3voc.de/schedule/), wie es der Hub
des CCC, pretalx und frab ausgeben. Für den 40C3:
`https://api.events.ccc.de/congress/2026/schedule.json` – das ist der Export
hinter <https://fahrplan.events.ccc.de/congress/2026/fahrplan/> und enthält
neben den fünf Sälen auch die Bühnen und Räume der Assemblies.

| Ansicht | zeigt | Optionen |
| --- | --- | --- |
| `rooms` | eine Spalte je Raum: was jetzt läuft und was danach kommt | `rooms`: Namen der Räume in der gewünschten Reihenfolge (ohne Angabe die ersten fünf) |
| `upcoming` | eine Liste über mehrere Räume: Laufendes, dann das Nächste | `rooms`: nur diese Räume (ohne Angabe alle), `limit`: höchstens so viele Einträge, `"running": false`: Laufendes weglassen |

Die Namen der Räume müssen so geschrieben sein wie im Fahrplan
(`"c-base workshops"`, `"c-tage"`).

### Datenquelle `text`

Ein fester Text, etwa ein Hinweis:

```json
"hinweis": { "type": "text", "heading": "Willkommen", "text": ["Erste Zeile", "Zweite Zeile"] }
```

Mit `"url": "hinweis.txt"` statt `text` kommt der Text aus einer Datei und
lässt sich ändern, ohne die Konfiguration anzufassen (`refresh` setzen, damit
der Bildschirm die Änderung bemerkt).

### Eine neue Art von Datenquelle

Ein Modul in `static/app/sources/` nach dem Muster von `text.js` schreiben
und in `sources/index.js` eintragen; dort steht auch, was ein Typ mitbringen
muss (`load` holt die Daten, jede Ansicht in `views` baut daraus eine Seite).
Der Browser ruft die Daten selbst ab: Ein fremder Server muss das mit
CORS-Kopfzeilen erlauben, sonst braucht es einen Proxy auf dem eigenen Server.

## Themes

| Name | Aussehen |
| --- | --- |
| `c-base` | [c-base-bootstrap](https://github.com/c-base/c-base-bootstrap) (Bootstrap 5, Zweig `bootstrap5`), blau, mit dem Stationsbild |
| `c-base-amber` | dessen Farbvariante „amber“: Bernstein auf Schwarz, Scanlines, Überschriften in Orbitron |
| `c-base-lime` | dessen Farbvariante „lime“: wie blau, mit grünem Akzent |
| `40c3` | das Design des 40C3 „MODEL_CITIZENS“ nach dem Styleguide V1.4, dunkel |
| `40c3-light` | dasselbe auf hellem Grund |

Welches Theme gilt, in dieser Reihenfolge: `?theme=…` in der Adresse, sonst
das zuletzt mit der Taste `t` gewählte (der Browser merkt es sich), sonst
`theme` aus der Konfiguration.

Das Theme c-base-bootstrap ist ein Git-Submodul unter
`static/c-base-bootstrap/`, wie in c-logistics. Die Dateien des 40C3 liegen
unter `static/40c3/` (Herkunft und Lizenzen in `README.txt` dort).

Ein eigenes Theme: `static/app/themes/<name>.css` anlegen, das unter
`[data-theme="<name>"]` die Variablen `--ci-*` aus `static/app/app.css`
setzt, die Datei in `index.html` einbinden und das Theme in
`static/app/themes.js` eintragen.

## Adresse und Tasten

Für mehrere Bildschirme mit einer Installation:

| Parameter | Wirkung |
| --- | --- |
| `?config=halle.json` | eine andere Konfiguration |
| `?theme=40c3` | dieses Theme |
| `?page=2` | nur diese Seite, ohne Blättern |
| `?now=2026-12-28T14:00` | so tun, als wäre es dann – zum Ausprobieren außerhalb der Veranstaltung |

| Taste | Wirkung |
| --- | --- |
| `→` / Leertaste, `←` | nächste, vorige Seite |
| `p` | Blättern anhalten und fortsetzen |
| `t` | nächstes Theme |
| `r` | Daten sofort neu laden |

## Aufbau

```
index.html               Gerüst: Kopf mit Uhr, Seite, Fuß
config.json              Datenquellen, Seiten, Theme
static/app/app.js        Konfiguration laden, Daten abrufen, blättern
static/app/sources/      eine Datei je Art von Datenquelle, mit ihren Ansichten
static/app/themes.js     die Liste der Themes
static/app/app.css       Layout; alles Themenabhängige als Variable --ci-*
static/app/themes/       je Theme, was es an Variablen und Regeln ändert
static/c-base-bootstrap/ Submodul
static/40c3/             Schriften, Logos und Grafiken des 40C3
```

Die Größen hängen an der Bildschirmgröße (1 rem folgt Breite und Höhe), das
Layout ist also auf einem Monitor und auf einem 4K-Fernseher dasselbe. Was
nicht auf die Seite passt, fällt am Ende weg; ein Bildschirm kann nicht
scrollen.
