# c-info

An info screen for the browser: it cycles through pages, and each page shows
one data source in one view. Data sources, pages and theme are set in
`config.json`. There is no build step and no backend, only static files.

## Running it

```sh
git submodule update --init      # the c-base-bootstrap theme
python3 -m http.server 8000      # or any other web server on this directory
```

Then open <http://localhost:8000/>, in full screen for a real screen (`F11`
or `chromium --kiosk http://…`). It does not run straight from a file
(`file://`), because the browser then loads neither the modules nor the
configuration.

## Configuration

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

| Key | Meaning |
| --- | --- |
| `title` | title of the browser window, and heading of pages without a `title` of their own |
| `locale` | language of the labels and times: `de` or `en` (`en-GB` for the 24-hour clock) |
| `timezone` | time zone of all times, e.g. `Europe/Berlin`. Without it the clock runs in the time zone of the browser, and the times of a schedule are shown in the schedule's own. |
| `theme` | the theme the screen starts with, see below |
| `themes` | optional: which themes the `t` key steps through, and in which order |
| `duration` | seconds per page unless the page says otherwise (default 20) |
| `sources` | the data sources, each under a name of your choice |
| `pages` | the pages, in the order they are shown |

Every data source has a `type`, optionally a `label` (shown at the bottom
left) and `refresh` (seconds between two loads, at least 30). Every page names
its `source`, optionally `view`, `title`, `duration` and `"enabled": false` to
switch it off; everything else is an option of the view.

A page that has nothing to show right now (no more events in these rooms) is
skipped. If a data source cannot be reached, the last data stays on the
screen, and the bottom left says that there is no connection.

### Data source `schedule`

A programme in the
[schedule.json format of the c3voc](https://c3voc.de/schedule/), as the CCC
event hub, pretalx and frab export it. For the 40C3:
`https://api.events.ccc.de/congress/2026/schedule.json` – this is the export
behind <https://fahrplan.events.ccc.de/congress/2026/fahrplan/>, and besides
the five halls it contains the stages and rooms of the assemblies.

| View | shows | Options |
| --- | --- | --- |
| `rooms` | one column per room: what runs now and what comes after | `rooms`: names of the rooms in the order wanted (default: the first five) |
| `upcoming` | one list over several rooms: running events, then the next ones | `rooms`: only these rooms (default: all), `limit`: at most this many entries, `"running": false`: leave out what has already started |

The names of the rooms have to be written as in the schedule
(`"c-base workshops"`, `"c-tage"`).

### Data source `text`

A fixed text, such as an announcement:

```json
"notice": { "type": "text", "heading": "Welcome", "text": ["First line", "Second line"] }
```

With `"url": "notice.txt"` instead of `text` the text comes from a file and
can be changed without touching the configuration (set `refresh` so that the
screen notices the change).

### Adding a kind of data source

Write a module in `static/app/sources/` along the lines of `text.js` and enter
it in `sources/index.js`; that file also says what a type has to provide
(`load` fetches the data, each view in `views` builds a page from it). The
browser fetches the data itself: a foreign server has to allow that with CORS
headers, otherwise it takes a proxy on your own server.

## Themes

| Name | Look |
| --- | --- |
| `c-base` | [c-base-bootstrap](https://github.com/c-base/c-base-bootstrap) (Bootstrap 5, branch `bootstrap5`), blue, with the picture of the station |
| `c-base-amber` | its colour variant "amber": amber on black, scanlines, headings in Orbitron |
| `c-base-lime` | its colour variant "lime": like blue, with a green accent |
| `40c3` | the design of the 40C3, "MODEL_CITIZENS", after its styleguide V1.4, dark |
| `40c3-light` | the same on a light ground |

Which theme applies, in this order: `?theme=…` in the address, otherwise the
one last chosen with the `t` key (the browser remembers it), otherwise `theme`
from the configuration.

The c-base-bootstrap theme is a git submodule at `static/c-base-bootstrap/`.
The files of the 40C3 are in `static/40c3/` (origin and licences in the
`README.txt` there).

A theme of your own: create `static/app/themes/<name>.css` that sets the
`--ci-*` variables of `static/app/app.css` under `[data-theme="<name>"]`,
link the file in `index.html` and enter the theme in `static/app/themes.js`.

## Address and keys

For several screens from one installation:

| Parameter | Effect |
| --- | --- |
| `?config=hall.json` | another configuration |
| `?theme=40c3` | this theme |
| `?page=2` | only this page, no cycling |
| `?now=2026-12-28T14:00` | pretend it is this time – for trying things out outside the event |

| Key | Effect |
| --- | --- |
| `→` / space, `←` | next, previous page |
| `p` | pause and resume the cycling |
| `t` | next theme |
| `r` | reload the data now |

## Layout of the project

```
index.html               frame: header with the clock, page, footer
config.json              data sources, pages, theme
static/app/app.js        load the configuration, fetch the data, turn the pages
static/app/sources/      one file per kind of data source, with its views
static/app/themes.js     the list of themes
static/app/app.css       layout; everything a theme may change is a --ci-* variable
static/app/themes/       per theme, the variables and rules it changes
static/c-base-bootstrap/ submodule
static/40c3/             fonts, logos and graphics of the 40C3
```

All sizes follow the size of the screen (1 rem follows its width and height),
so the layout is the same on a monitor and on a 4K television. What does not
fit on the page is dropped from the end; a screen cannot scroll.
