// A conference programme in the schedule.json format of the c3voc
// (https://c3voc.de/schedule/schema.json), as the CCC event hub, pretalx and
// frab export it.
//
//   "fahrplan": { "type": "schedule", "url": "https://api.events.ccc.de/congress/2026/schedule.json" }
//
// Views, with the options a page can set:
//
//   rooms     one column per room: what runs now, what comes after
//             rooms: ["access", …]   which rooms, in this order (default: the first five)
//   upcoming  one list over several rooms: running events, then the next ones
//             rooms: […]             only these rooms (default: all)
//             limit: 30              at most this many entries
//             running: false         leave out what has already started
import { el, fetchChecked, safeColor } from '../util.js';

const MINUTE = 60000;

// "HH:MM", or "D:HH:MM" for something longer than a day
function durationMinutes(value) {
  const parts = String(value || '').split(':').map(Number);
  if (!parts.length || parts.some(Number.isNaN)) return 0;
  const [minutes = 0, hours = 0, days = 0] = parts.reverse();
  return (days * 24 + hours) * 60 + minutes;
}

function tidy(raw, room, trackColors) {
  const start = new Date(raw.date);
  if (Number.isNaN(start.getTime())) return null;
  let end = new Date(raw.end);
  if (Number.isNaN(end.getTime())) end = new Date(start.getTime() + durationMinutes(raw.duration) * MINUTE);
  return {
    id: raw.guid || raw.id,
    title: String(raw.title || '').trim(),
    start,
    end,
    room: raw.room || room,
    track: raw.track || '',
    color: trackColors.get(raw.track) || null,
    language: raw.language || '',
    speakers: (raw.persons || []).map((person) => person.public_name || person.name).filter(Boolean),
  };
}

function minutes(from, to) {
  return Math.max(0, Math.round((to - from) / MINUTE));
}

// Something that starts on another day gets its weekday: "Mi 11:00"
function startLabel(event, ctx) {
  const far = event.start - ctx.now > 12 * 60 * MINUTE;
  return (far ? ctx.weekday(event.start) + ' ' : '') + ctx.time(event.start);
}

function dayLabel(data, ctx) {
  const day = data.days.find((entry) => entry.start <= ctx.now && ctx.now < entry.end);
  return day ? ctx.t('day', { n: day.index }) : '';
}

function meta(event) {
  return [
    event.track && el('span', { class: 'ci-event-track' }, el('i', { class: 'ci-swatch' }), event.track),
    event.language && el('span', { class: 'ci-event-lang', text: event.language }),
  ];
}

function speakers(event) {
  return event.speakers.length ? el('div', { class: 'ci-event-speakers', text: event.speakers.join(', ') }) : null;
}

function track(event) {
  return event.color ? { '--ci-track': event.color } : null;
}

function roomColumn(name, data, ctx) {
  const open = data.events.filter((event) => event.room === name && event.end > ctx.now);
  const current = open.find((event) => event.start <= ctx.now);
  const later = open.filter((event) => event.start > ctx.now);
  const body = el('div', { class: 'card-body ci-room-body' });

  if (current) {
    const done = (ctx.now - current.start) / (current.end - current.start);
    body.append(el('div', { class: 'ci-now', style: track(current) },
      el('div', { class: 'ci-label', text: ctx.t('now') }),
      el('div', { class: 'ci-event-time', text: `${ctx.time(current.start)} – ${ctx.time(current.end)}` }),
      el('div', { class: 'ci-event-title', text: current.title }),
      speakers(current),
      el('div', { class: 'ci-event-meta' }, meta(current)),
      el('div', { class: 'ci-progress' },
        el('div', { class: 'progress', role: 'progressbar' },
          el('div', { class: 'progress-bar', style: { width: `${Math.min(100, Math.max(0, done * 100)).toFixed(1)}%` } })),
        el('div', { class: 'ci-remaining', text: ctx.t('remaining', { n: minutes(ctx.now, current.end) }) }))));
  } else if (later.length) {
    body.append(el('div', { class: 'ci-now ci-now-idle' },
      el('div', { class: 'ci-label', text: ctx.t('break') }),
      el('div', { class: 'ci-idle-text', text: ctx.t('continuesAt', { time: startLabel(later[0], ctx) }) })));
  } else {
    body.append(el('div', { class: 'ci-now ci-now-idle' },
      el('div', { class: 'ci-idle-text', text: ctx.t('noMore') })));
  }

  if (later.length) {
    body.append(
      el('div', { class: 'ci-label', text: ctx.t('next') }),
      el('div', { class: 'ci-next', 'data-fit': '' }, later.slice(0, 8).map((event) =>
        el('article', { class: 'ci-event', style: track(event) },
          el('div', { class: 'ci-event-time', text: startLabel(event, ctx) }),
          el('div', { class: 'ci-event-title', text: event.title }),
          speakers(event)))));
  }

  return {
    busy: open.length > 0,
    node: el('section', { class: 'card transparent ci-room' },
      el('h2', { class: 'card-header ci-room-name', text: name }), body),
  };
}

export default {
  refresh: 300,
  defaultView: 'rooms',

  async load(cfg) {
    const json = await (await fetchChecked(cfg.url)).json();
    const conference = json && json.schedule && json.schedule.conference;
    if (!conference || !Array.isArray(conference.days)) throw new Error('not a schedule.json');

    const trackColors = new Map();
    for (const entry of conference.tracks || []) {
      const color = safeColor(entry.color);
      if (color) trackColors.set(entry.name, color);
    }

    const events = [];
    const rooms = (conference.rooms || []).map((room) => room.name);
    for (const day of conference.days) {
      for (const [room, list] of Object.entries(day.rooms || {})) {
        if (!rooms.includes(room)) rooms.push(room);
        for (const raw of list) {
          const event = tidy(raw, room, trackColors);
          if (event) events.push(event);
        }
      }
    }
    events.sort((a, b) => a.start - b.start || a.room.localeCompare(b.room));

    return {
      title: conference.title || '',
      timeZone: conference.time_zone_name || null,
      rooms,
      days: conference.days.map((day) => ({ index: day.index, start: new Date(day.day_start), end: new Date(day.day_end) })),
      events,
    };
  },

  views: {
    rooms(data, page, ctx) {
      const names = Array.isArray(page.rooms) && page.rooms.length ? page.rooms : data.rooms.slice(0, 5);
      const columns = names.map((name) => roomColumn(name, data, ctx));
      if (!columns.some((column) => column.busy)) return null;
      return el('div', { class: 'ci-rooms', style: { '--ci-cols': String(columns.length) }, data: { subtitle: dayLabel(data, ctx) } },
        columns.map((column) => column.node));
    },

    upcoming(data, page, ctx) {
      const wanted = Array.isArray(page.rooms) && page.rooms.length ? new Set(page.rooms) : null;
      let events = data.events.filter((event) => event.end > ctx.now && (!wanted || wanted.has(event.room)));
      if (page.running === false) events = events.filter((event) => event.start > ctx.now);
      if (!events.length) return null;
      // what is running stands on top, the rest follows in order of its start
      const running = events.filter((event) => event.start <= ctx.now);
      const ahead = events.filter((event) => event.start > ctx.now);
      events = running.concat(ahead).slice(0, page.limit > 0 ? page.limit : 40);
      const oneRoom = wanted && wanted.size === 1;

      return el('div', { class: 'ci-list' + (oneRoom ? ' ci-list-one-room' : ''), 'data-fit': '', data: { subtitle: dayLabel(data, ctx) } },
        events.map((event) => {
          const isRunning = event.start <= ctx.now;
          const wait = minutes(ctx.now, event.start);
          return el('article', { class: 'ci-row' + (isRunning ? ' ci-row-running' : ''), style: track(event) },
            el('div', { class: 'ci-row-time' },
              isRunning
                ? [el('span', { class: 'ci-badge', text: ctx.t('running') }), el('small', { text: ctx.t('until', { time: ctx.time(event.end) }) })]
                : [el('span', { class: 'ci-event-time', text: startLabel(event, ctx) }), wait <= 60 && el('small', { text: ctx.t('inMinutes', { n: wait }) })]),
            !oneRoom && el('div', { class: 'ci-row-room', text: event.room }),
            el('div', { class: 'ci-row-main' },
              el('div', { class: 'ci-event-title', text: event.title }),
              speakers(event)),
            el('div', { class: 'ci-event-meta' }, meta(event)));
        }));
    },
  },
};
