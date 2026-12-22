// İETT's own public sources, no key needed: the stop page on iett.istanbul for
// arrival minutes, and İBB's open data services for bus positions and the
// timetable. (iett-middle asks for an API key since December 2026.)
import { clock, seenAt } from './model.js';
import correction from './correction.json' with { type: 'json' };

const SITE = 'https://iett.istanbul', IBB = 'https://api.ibb.gov.tr/iett';

const decode = (s) => s
  .replace(/&#(x[\da-f]+|\d+);/gi, (_, n) => { const cp = n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n); return cp <= 0x10ffff ? String.fromCodePoint(cp) : ''; })
  .replace(/&nbsp;/gi, ' ').replace(/&quot;/gi, '"').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&amp;/gi, '&').trim().replace(/\s+/g, ' ');

export function destinationLabel(raw) {
  const v = String(raw ?? '').split(/\s+[-–—]\s+/).at(-1).trim();
  return /^HAC[Iİ]\s*OSMAN(?:\s+METRO)?$/iu.test(v) ? 'Hacıosman' : v;
}

// Rows marked "B" are buses that haven't started or have no signal: no minutes.
export function parseArrivals(html) {
  if (!html.includes('departure-times-header') || !html.includes('content-header')) throw Error('unexpected stop page');
  const out = [];
  for (const row of html.matchAll(/<span>\s*(25A|25Y)\s*<\/span>\s*<p>([^<]*)<b>([^<]*)<\/b>/gi)) {
    const raw = decode(row[3]), unsure = /\bB\b/.test(raw), m = raw.match(/\b(\d{1,3})\s*dk\b/i);
    if (!m && !unsure) continue;
    out.push({ line: row[1].toUpperCase(), destination: destinationLabel(decode(row[2])), minutes: unsure ? null : Number(m[1]) });
  }
  return out.sort((a, b) => (a.minutes ?? 999) - (b.minutes ?? 999));
}

function soapRows(xml, method) {
  const m = xml.match(new RegExp(`<${method}Result>([^]*?)</${method}Result>`));
  if (!m) throw Error('unexpected answer to ' + method);
  const rows = JSON.parse(decode(m[1]));
  if (!Array.isArray(rows)) throw Error('unexpected answer to ' + method);
  return rows;
}

// Positions of one line's buses. Fleet numbers come as O1209 here; the recorder
// has stored them as O-1209 from the start.
export function parseBuses(xml, line, now) {
  return soapRows(xml, 'GetHatOtoKonum_json').flatMap((x) => {
    const lat = Number(x.enlem), lon = Number(x.boylam), seen = seenAt(x.son_konum_zamani, now);
    const direction = String(x.guzergahkodu ?? '').match(/_([GD])_/)?.[1], kapino = String(x.kapino ?? '').trim().replace(/^([A-ZÇĞİÖŞÜ]+)(\d+)$/, '$1-$2');
    if (x.hatkodu !== line || !direction || !kapino || seen == null || !(lat > 40.9 && lat < 41.4 && lon > 28.8 && lon < 29.4)) return [];
    return [{ kapino, line, direction, lat, lon, seen }];
  });
}

// { G: { H: ['06:00', ...], C, P }, D: ... }. İBB calls weekdays "I".
export function parseTimetable(xml) {
  const rows = soapRows(xml, 'GetPlanlananSeferSaati_json'), out = {};
  for (const dir of ['G', 'D']) {
    out[dir] = {};
    for (const [day, code] of [['H', 'I'], ['C', 'C'], ['P', 'P']])
      out[dir][day] = [...new Set(rows.filter((x) => x.SYON === dir && x.SGUNTIPI === code && /^\d\d:\d\d$/.test(x.DT)).map((x) => x.DT))].sort();
    if (!out[dir].H.length) throw Error('empty timetable');
  }
  return out;
}

async function text(url, init = {}) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000), ...init });
  if (!r.ok) throw Error(url + ' ' + r.status);
  return r.text();
}
function soap(env, service, method, line, wait = 8000) {
  const body = `<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><${method} xmlns="http://tempuri.org/"><HatKodu>${line}</HatKodu></${method}></soap:Body></soap:Envelope>`;
  return text((env.IBB_API || IBB) + service, { method: 'POST', body, signal: AbortSignal.timeout(wait), headers: { 'content-type': 'text/xml; charset=utf-8', soapaction: `"http://tempuri.org/${method}"` } });
}
// IETT_SITE and IBB_API can point at a stand-in server when testing locally.
export const fetchArrivals = async (env, stop) => parseArrivals(await text((env.IETT_SITE || SITE) + '/tr/RouteStation/GetStationInfo?langid=1&dcode=' + stop));
export const fetchBuses = async (env, line, now, wait) => parseBuses(await soap(env, '/FiloDurum/SeferGerceklesme.asmx', 'GetHatOtoKonum_json', line, wait), line, now);
export const fetchTimetable = async (env, line) => parseTimetable(await soap(env, '/UlasimAnaVeri/PlanlananSeferSaati.asmx', 'GetPlanlananSeferSaati_json', line));

// İETT's minutes corrected by how far they were off at this hour of this kind of
// day (../correction.mjs), or null where there is nothing to correct.
export function corrected(stop, minutes, now, table = correction) {
  if (!Number.isInteger(minutes)) return null;
  const c = clock(now), shift = table[stop]?.[c.dg]?.[c.hour]?.[minutes - 3];
  return shift ? Math.max(1, minutes + shift) : null;
}

// What the page shows for a stop. Each source is asked about once per 25 s
// however many people have the page open. Only finished answers are kept: a
// Worker can't wait on another request's fetch. A source that failed is left
// alone for 25 s too, positions for 3 minutes: İBB's server answers in 0.2 s in
// Turkey but not at all to Cloudflare's data centres abroad (seen from Amsterdam,
// 22 Dec 2026), and arrivals shouldn't wait for it.
const HOLD = 25000, BUS_WAIT = 1500, BUS_BREAK = 180000, FRESH = 300000, held = new Map();
async function hold(key, now, action, rest = HOLD) {
  let e = held.get(key);
  if (!e || now - e.at >= (e.error ? rest : HOLD)) {
    e = await action().then((value) => ({ at: now, value }), (error) => ({ at: now, error }));
    held.set(key, e);
  }
  if (e.error) throw e.error;
  return e.value;
}
export async function liveFor(env, stop, directions, now) {
  const lines = Object.keys(directions);
  const [a, ...b] = await Promise.allSettled([
    hold('stop' + stop, now, () => fetchArrivals(env, stop)),
    ...lines.map((l) => hold('line' + l, now, () => fetchBuses(env, l, now, BUS_WAIT), BUS_BREAK)),
  ]);
  const ok = b.filter((x) => x.status === 'fulfilled');
  return {
    checkedAt: now,
    arrivals: a.status === 'fulfilled' ? a.value.map((r) => { const usual = corrected(stop, r.minutes, now); return usual == null ? r : { ...r, usual }; }) : null,
    buses: ok.length
      ? ok.flatMap((x) => x.value).filter((x) => x.direction === directions[x.line] && now - x.seen <= FRESH).map(({ line, lat, lon, seen, direction }) => ({ line, lat, lon, seen, direction }))
      : null,
    missingLines: lines.filter((_, i) => b[i].status === 'rejected'),
  };
}
