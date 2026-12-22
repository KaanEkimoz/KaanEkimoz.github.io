// Pure logic for the Huzur Otobüs recorder: no network or database here, so the
// rules can be tested in Node (see ../model.test.mjs).

// Which direction of each line stops at each Huzur Mahallesi stop.
export const STOPS = { '114071': { '25A': 'G', '25Y': 'D' }, '114072': { '25A': 'D', '25Y': 'G' } };
export const LINES = ['25A', '25Y'];
// On the Sarıyer side every bus starts at Hacıosman Metro, four stops earlier.
export const PLAN_STOP = '114072';
// A bus within this many metres (along the route) of the stop has reached it.
export const AT_STOP_M = 25;
// A bus this close to the start of its route is waiting at its terminus.
export const START_ZONE_M = 150;
const MIN = 60000;

// The page already carries the road geometry of both lines and the stop
// coordinates; read them from it so there is one copy.
export function readRoutes(html) {
  const geo = JSON.parse(html.match(/const routeGeometry=(\{.*?\});\n/)[1]);
  const stops = JSON.parse(html.match(/const stops=(\{[^}]*\})/)[1].replace(/'/g, '"'));
  const out = {};
  for (const [stop, lines] of Object.entries(STOPS)) {
    out[stop] = {};
    for (const line of Object.keys(lines)) out[stop][line] = buildRoute(geo[stop][line], stops[stop]);
  }
  return out;
}

const RAD = Math.PI / 180, EARTH = 6371000;
export function buildRoute(segments, stopLatLon) {
  const pts = [];
  for (const seg of segments) for (const p of seg) {
    const last = pts.at(-1);
    if (!last || last[0] !== p[0] || last[1] !== p[1]) pts.push(p);
  }
  const kx = EARTH * RAD * Math.cos(pts[0][0] * RAD), ky = EARTH * RAD;
  const xy = ([lat, lon]) => [lon * kx, lat * ky];
  const P = pts.map(xy), S = [0];
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const route = { P, S, xy, length: S.at(-1) };
  route.stopS = project(route, stopLatLon).s;
  return route;
}

// Distance along the route (s, metres from its start) of a GPS point, or null
// when the point is off the route. prevS, the bus's position a minute or two
// earlier, settles places where the road passes near itself (the loop at
// Hacıosman Metro): buses don't go backwards or jump far ahead.
export function project(route, latLon, prevS = null) {
  const [qx, qy] = route.xy(latLon), { P, S } = route;
  let best = null;
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1], dx = P[i][0] - ax, dy = P[i][1] - ay, len2 = dx * dx + dy * dy;
    const f = len2 ? Math.max(0, Math.min(1, ((qx - ax) * dx + (qy - ay) * dy) / len2)) : 0;
    const d = Math.hypot(qx - (ax + f * dx), qy - (ay + f * dy)), s = S[i - 1] + f * (S[i] - S[i - 1]);
    const score = d + (prevS == null ? 0 : Math.max(0, prevS - s - 100) * 0.5 + Math.max(0, s - prevS - 1200) * 0.2);
    if (!best || score < best.score) best = { s, d, score };
  }
  return best && best.d <= 120 ? { s: best.s, d: best.d } : null;
}

// GPS time stamps come in several shapes: ISO with a zone, Istanbul wall time
// without one, and sometimes Istanbul wall time wrongly marked as UTC.
// Anything older than 10 minutes is stale.
export function seenAt(stamp, now) {
  const s = String(stamp ?? '').trim();
  if (!s) return null;
  let t = /(?:Z|[+-]\d\d:?\d\d)$/i.test(s)
    ? Date.parse(s.replace(' ', 'T').replace(/([+-]\d\d)(\d\d)$/, '$1:$2'))
    : Date.parse(s.replace(' ', 'T') + '+03:00');
  if (!Number.isFinite(t)) return null;
  if (t > now + 2 * MIN && t - 3 * 60 * MIN >= now - 10 * MIN) t -= 3 * 60 * MIN;
  return t >= now - 10 * MIN && t <= now + 2 * MIN ? t : null;
}

// Istanbul has been UTC+3 all year since 2016. Day types follow İETT's
// timetable: H weekday, C Saturday, P Sunday.
export function clock(t) {
  const d = new Date(t + 3 * 60 * MIN), dow = d.getUTCDay();
  return { dg: dow === 6 ? 'C' : dow === 0 ? 'P' : 'H', hour: d.getUTCHours(), min: d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60 };
}

// 25A and 25Y run from about 06:00 to midnight (no bus has passed Huzur between
// 00:00 and 06:00 since recording began), so the recorder rests 00:30–05:30 and
// doesn't load İETT's services for nothing.
export function busHours(t) {
  const m = clock(t).min;
  return m >= 5 * 60 + 30 || m < 30;
}

// The moment a bus reached the stop between two samples, or null.
export function crossing(prev, cur) {
  if (!(prev.rem > AT_STOP_M && cur.rem <= AT_STOP_M) || cur.t <= prev.t || cur.t - prev.t > 6 * MIN) return null;
  return Math.round(prev.t + ((prev.rem - AT_STOP_M) / (prev.rem - cur.rem)) * (cur.t - prev.t));
}

// The samples of the approach that ended at the stop: walk back from the pass
// while the samples are close in time and the bus was further away.
export function tripOf(rows, passT) {
  const before = rows.filter((r) => r.t <= passT).sort((a, b) => a.t - b.t), trip = [];
  for (let i = before.length - 1; i >= 0; i--) {
    const r = before[i], next = trip[0];
    if (next && (next.t - r.t > 10 * MIN || r.rem < next.rem - 150)) break;
    trip.unshift(r);
  }
  return trip;
}

// One "leg" per sample of the trip: how far the bus was and how long it then
// took to reach the stop. Samples of a bus waiting at its terminus are left
// out, because the wait depends on the timetable, not the road.
export function legsOf(trip, passT) {
  return trip.filter((r) => r.rem > AT_STOP_M && !r.term && r.t < passT).map((r) => ({ t: r.t, rem: r.rem, mins: (passT - r.t) / MIN }));
}

const minuteOf = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
// The timetable departure from Hacıosman a bus that reached Huzur at passT
// most likely was: the latest one 1.5 to 30 minutes earlier.
export function scheduledBefore(times, passT) {
  const now = clock(passT).min;
  let best = null;
  for (const hhmm of times ?? []) {
    const lag = now - minuteOf(hhmm);
    if (lag >= 1.5 && lag <= 30 && (!best || lag < best.lag)) best = { dep: hhmm, lag: Math.round(lag * 10) / 10 };
  }
  return best;
}
// Minutes from now to the next timetable departure (one that left up to a
// minute ago still counts).
export function nextDeparture(times, now) {
  const m = clock(now).min;
  const next = (times ?? []).map(minuteOf).filter((d) => d >= m - 1).sort((a, b) => a - b)[0];
  return next == null ? null : next - m;
}

// How long after its timetable departure a bus can still be on its way to each
// stop, in minutes. Measured from the terminus to Huzur over 5-7 Dec 2026
// (stop 114071: 17-36 min for 25A, 24-51 for 25Y; 114072 from Hacıosman: 3-25 min),
// plus room for late departures.
export const TRIP_MIN = { '114071': { '25A': 50, '25Y': 65 }, '114072': { '25A': 35, '25Y': 35 } };
// Start watching this many minutes before a departure.
const LEAD_MIN = 5;

// Which stop|line pairs can have a bus on the way now, by the timetable of both
// directions (byDir[line][direction][dayType] = ['HH:MM', ...]). Departures of
// the day before count after midnight. Without a timetable every pair counts.
export function activePairs(byDir, now) {
  const all = new Set(Object.entries(STOPS).flatMap(([s, lines]) => Object.keys(lines).map((l) => s + '|' + l)));
  if (!byDir) return all;
  const today = clock(now), yday = clock(now - 24 * 60 * MIN), out = new Set();
  for (const key of all) {
    const [stop, line] = key.split('|'), dir = STOPS[stop][line], span = TRIP_MIN[stop][line];
    const hit = (times, m) => (times ?? []).some((hhmm) => { const d = minuteOf(hhmm); return d - LEAD_MIN <= m && m <= d + span; });
    if (hit(byDir[line]?.[dir]?.[today.dg], today.min) || hit(byDir[line]?.[dir]?.[yday.dg], today.min + 24 * 60)) out.add(key);
  }
  return out;
}

export const binOf = (rem) => Math.round(rem / 200);
export function median(values) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export function summarize(rows, key, value) {
  const groups = {};
  for (const r of rows) (groups[key(r)] ??= []).push(value(r));
  const out = {};
  for (const [k, v] of Object.entries(groups)) out[k] = { m: Math.round(median(v) * 10) / 10, n: v.length };
  return out;
}
// Same day type and hour first; otherwise every day type at this hour.
export function pick(specific, all, k) {
  if (specific?.[k]?.n >= 4) return specific[k];
  if (all?.[k]?.n >= 6) return all[k];
  return null;
}

// Minutes until a bus reaches the stop, from where it is now.
//  hist   typical minutes from this distance at this hour ({m, n}) or null
//  recent minutes measured from this distance by buses in the last hour
//  ageMin how old the GPS sample is
export function estimate({ hist, recent, ageMin = 0 }) {
  const r = recent.length ? median(recent) : null;
  let est = null;
  if (hist) {
    const w = r == null ? 0 : Math.min(0.7, 0.35 * recent.length);
    est = hist.m * (1 - w) + (r ?? 0) * w;
  } else if (recent.length >= 2) est = r;
  return est == null ? null : Math.max(0, Math.round(est - ageMin));
}
