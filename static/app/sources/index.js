// The kinds of data source a config can name in "type".
//
// A type is an object with
//
//   refresh        seconds between two loads if the config does not say (0: load once)
//   defaultView    the view of a page that names none
//   async load(cfg)            fetch and tidy the data; throw if that fails
//   views: { name(data, page, ctx) }
//                  build the DOM node of a page from the data, or return null
//                  if there is nothing to show right now (the page is skipped).
//                  page is its entry in the config, so a view reads its own
//                  options from there. ctx: { now, t, time(date), weekday(date),
//                  locale, timeZone }.
//
// To add a type: write a module like the ones here and enter it below.
import schedule from './schedule.js';
import text from './text.js';

export const SOURCE_TYPES = { schedule, text };
