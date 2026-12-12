// Huzur Otobüs recorder. Every 2 minutes while buses run it stores where the 25A and 25Y buses
// are and what İETT predicts for the two Huzur Mahallesi stops. When a bus
// reaches a stop it records how long it really took from each point of its
// approach, so the page can show travel times measured at this hour of this
// kind of day (which is where traffic shows) instead of İETT's guess.
// GET /tahmin?durak=<stop> returns the latest estimates; GET /durum how much
// has been learned. Nothing about the page's users is stored.
import page from '../../src/page.html';
import {
  STOPS, LINES, PLAN_STOP, AT_STOP_M, START_ZONE_M, readRoutes, project, seenAt, clock, crossing,
  tripOf, legsOf, scheduledBefore, nextDeparture, binOf, summarize, pick, estimate, busHours,
} from './model.js';

const API = 'https://iettapi.pcislocked.net/v1';
const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const ORIGINS = new Set([
  'https://kaanusta.dev', 'https://www.kaanusta.dev', 'https://huzur-otobus.slopedleaf129.chatgpt.site',
  'http://localhost:4321', 'http://127.0.0.1:4321',
]);

let routes;
const getRoutes = () => (routes ??= readRoutes(page));

// IETT_API can point the Worker at a stand-in server when testing locally.
async function getJSON(env, path) {
  const r = await fetch((env.IETT_API || API) + path, { signal: AbortSignal.timeout(8000), headers: { accept: 'application/json' } });
  if (!r.ok) throw Error(path + ' ' + r.status);
  return r.json();
}
async function readMeta(env, k) {
  const r = await env.DB.prepare('SELECT v, at FROM meta WHERE k = ?').bind(k).first();
  return r ? { v: JSON.parse(r.v), at: r.at } : null;
}
const putMeta = (env, k, v, at) =>
  env.DB.prepare('INSERT INTO meta (k, v, at) VALUES (?, ?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v, at = excluded.at').bind(k, JSON.stringify(v), at);

// İETT timetable of the Sarıyer-side departures from Hacıosman, refreshed daily.
async function getPlan(env, now) {
  const old = await readMeta(env, 'plan');
  if (old && now - old.at < DAY) return old.v;
  try {
    const plan = {};
    for (const line of LINES) {
      const rows = await getJSON(env, '/routes/' + line + '/schedule');
      plan[line] = {};
      for (const d of ['H', 'C', 'P'])
        plan[line][d] = [...new Set(rows.filter((x) => x.direction === STOPS[PLAN_STOP][line] && x.day_type === d && /^\d\d:\d\d$/.test(x.departure_time)).map((x) => x.departure_time))].sort();
      if (!plan[line].H.length) throw Error('empty timetable');
    }
    await putMeta(env, 'plan', plan, now).run();
    return plan;
  } catch {
    return old?.v ?? null;
  }
}

// Typical figures for this day type and the hours around now, from the last 35 days.
async function buildStats(env, now) {
  const c = clock(now), hours = [c.hour - 1, c.hour, c.hour + 1].map((h) => (h + 24) % 24), since = now - 35 * DAY;
  const q = (sql, ...args) => env.DB.prepare(sql).bind(...args).all().then((r) => r.results);
  const [legs, legsAll, lags, lagsAll] = await Promise.all([
    q('SELECT stop, line, rembin, mins FROM leg WHERE dg = ? AND hour IN (?, ?, ?) AND pass_t > ?', c.dg, ...hours, since),
    q('SELECT stop, line, rembin, mins FROM leg WHERE hour IN (?, ?, ?) AND pass_t > ?', ...hours, since),
    q('SELECT line, lag FROM lag WHERE dg = ? AND hour IN (?, ?, ?) AND pass_t > ?', c.dg, ...hours, since),
    q('SELECT line, lag FROM lag WHERE hour IN (?, ?, ?) AND pass_t > ?', ...hours, since),
  ]);
  const legKey = (r) => r.stop + '|' + r.line + '|' + r.rembin;
  return {
    key: c.dg + c.hour,
    legs: summarize(legs, legKey, (r) => r.mins),
    legsAll: summarize(legsAll, legKey, (r) => r.mins),
    lag: summarize(lags, (r) => r.line, (r) => r.lag),
    lagAll: summarize(lagsAll, (r) => r.line, (r) => r.lag),
  };
}

function histFor(stats, stop, line, rem) {
  const b = binOf(rem), at = (k) => pick(stats.legs, stats.legsAll, stop + '|' + line + '|' + k);
  const here = at(b);
  if (here) return here;
  const lo = at(b - 1), hi = at(b + 1);
  return lo && hi ? { m: (lo.m + hi.m) / 2, n: Math.min(lo.n, hi.n) } : null;
}

async function record(env, now) {
  const R = getRoutes(), stopIds = Object.keys(STOPS);
  const [busRes, arrRes] = await Promise.all([
    Promise.allSettled(LINES.map((l) => getJSON(env, '/routes/' + l + '/buses'))),
    Promise.allSettled(stopIds.map((s) => getJSON(env, '/stops/' + s + '/arrivals'))),
  ]);
  const all = (sql, ...a) => env.DB.prepare(sql).bind(...a).all().then((r) => r.results);
  const [recent, recentPasses] = await Promise.all([
    all('SELECT kapino, stop, line, t, rem, term FROM pos WHERE t > ?', now - 20 * MIN),
    all('SELECT kapino, stop FROM pass WHERE t > ?', now - 20 * MIN),
  ]);
  const last = new Map();
  for (const r of recent) {
    const k = r.kapino + '|' + r.stop, o = last.get(k);
    if (!o || r.t > o.t) last.set(k, r);
  }
  const passedRecently = new Set(recentPasses.map((r) => r.kapino + '|' + r.stop));

  // Where each bus is along the routes that serve a Huzur stop.
  const samples = [];
  busRes.forEach((res, i) => {
    if (res.status !== 'fulfilled' || !Array.isArray(res.value)) return;
    const line = LINES[i];
    for (const b of res.value) {
      const kapino = String(b.kapino ?? ''), lat = Number(b.latitude), lon = Number(b.longitude), t = seenAt(b.last_seen, now);
      if (!kapino || t == null || (b.route_code && b.route_code !== line) || !(lat > 40.9 && lat < 41.4 && lon > 28.8 && lon < 29.4)) continue;
      for (const stop of stopIds) {
        if (STOPS[stop][line] !== b.direction_letter) continue;
        const route = R[stop][line], prev = last.get(kapino + '|' + stop);
        const recentPrev = prev && t >= prev.t && t - prev.t <= 6 * MIN && prev.rem > -300;
        const p = project(route, [lat, lon], recentPrev ? route.stopS - prev.rem : null);
        if (p) samples.push({ kapino, stop, line, t, rem: Math.round(route.stopS - p.s), term: p.s < START_ZONE_M ? 1 : 0 });
      }
    }
  });

  // İETT's own predictions, kept so its error can be measured.
  const preds = [];
  arrRes.forEach((res, i) => {
    if (res.status !== 'fulfilled' || !Array.isArray(res.value)) return;
    const stop = stopIds[i];
    for (const a of res.value)
      if (STOPS[stop][a.route_code] && a.kapino && Number.isInteger(a.eta_minutes) && a.eta_minutes <= 90)
        preds.push({ stop, line: a.route_code, kapino: String(a.kapino), eta: a.eta_minutes });
  });

  const writes = [
    ...samples.map((s) => env.DB.prepare('INSERT OR IGNORE INTO pos (kapino, stop, line, t, rem, term) VALUES (?, ?, ?, ?, ?, ?)').bind(s.kapino, s.stop, s.line, s.t, s.rem, s.term)),
    ...preds.map((p) => env.DB.prepare('INSERT OR IGNORE INTO pred (stop, line, kapino, t, eta) VALUES (?, ?, ?, ?, ?)').bind(p.stop, p.line, p.kapino, now, p.eta)),
  ];
  if (writes.length) await env.DB.batch(writes);

  // Buses that reached a stop since the last sample.
  const plan = await getPlan(env, now);
  for (const s of samples) {
    const k = s.kapino + '|' + s.stop, prev = last.get(k);
    if (!prev || passedRecently.has(k)) continue;
    const passT = crossing(prev, s);
    if (passT == null) continue;
    passedRecently.add(k);
    const rows = await all('SELECT t, rem, term FROM pos WHERE kapino = ? AND stop = ? AND t BETWEEN ? AND ? ORDER BY t', s.kapino, s.stop, passT - 90 * MIN, passT);
    const trip = tripOf(rows, passT), c = clock(passT), out = [];
    out.push(env.DB.prepare('INSERT OR IGNORE INTO pass (kapino, stop, line, t) VALUES (?, ?, ?, ?)').bind(s.kapino, s.stop, s.line, passT));
    for (const g of legsOf(trip, passT)) {
      const gc = clock(g.t);
      out.push(env.DB.prepare('INSERT INTO leg (stop, line, dg, hour, rembin, rem, mins, pass_t) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(s.stop, s.line, gc.dg, gc.hour, binOf(g.rem), g.rem, Math.round(g.mins * 100) / 100, passT));
    }
    // Sarıyer side: how long after its timetable departure the bus reached Huzur.
    if (s.stop === PLAN_STOP && trip[0]?.term && plan) {
      const sched = scheduledBefore(plan[s.line]?.[c.dg], passT);
      if (sched) out.push(env.DB.prepare('INSERT INTO lag (line, dg, hour, dep, lag, pass_t) VALUES (?, ?, ?, ?, ?, ?)').bind(s.line, c.dg, Number(sched.dep.slice(0, 2)), sched.dep, sched.lag, passT));
    }
    const said = await all('SELECT t, eta FROM pred WHERE kapino = ? AND stop = ? AND t BETWEEN ? AND ?', s.kapino, s.stop, (trip[0]?.t ?? passT) - MIN, passT);
    for (const p of said) {
      const pc = clock(p.t);
      out.push(env.DB.prepare('INSERT INTO iett_err (stop, line, dg, hour, eta, actual, t) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(s.stop, s.line, pc.dg, pc.hour, p.eta, Math.round(((passT - p.t) / MIN) * 100) / 100, p.t));
    }
    await env.DB.batch(out);
  }

  // Estimates for the page.
  let stats = (await readMeta(env, 'stats'))?.v;
  const meta = [];
  if (!stats || stats.key !== clock(now).dg + clock(now).hour || !stats.builtAt || now - stats.builtAt > HOUR) {
    stats = { ...(await buildStats(env, now)), builtAt: now };
    meta.push(putMeta(env, 'stats', stats, now));
  }
  const fresh = await all('SELECT stop, line, rem, mins FROM leg WHERE pass_t > ?', now - HOUR);
  const latest = { checkedAt: now, stops: {} };
  for (const stop of stopIds) {
    const arrivals = preds.filter((p) => p.stop === stop).map((p) => {
      const s = samples.find((x) => x.kapino === p.kapino && x.stop === stop);
      let est = null, from = null;
      if (s && !s.term) {
        const recentMins = fresh.filter((g) => g.stop === stop && g.line === p.line && Math.abs(g.rem - s.rem) <= Math.max(150, 0.15 * s.rem)).map((g) => g.mins);
        est = estimate({ hist: histFor(stats, stop, p.line, s.rem), recent: recentMins, ageMin: (now - s.t) / MIN });
        if (est != null) from = 'gps';
      } else if (s && stop === PLAN_STOP && plan) {
        const lag = pick(stats.lag, stats.lagAll, p.line), wait = nextDeparture(plan[p.line]?.[clock(now).dg], now);
        if (lag && wait != null && wait <= 40) { est = Math.max(0, Math.round(wait + lag.m)); from = 'plan'; }
      }
      return { line: p.line, iett: p.eta, est, from };
    }).sort((a, b) => (a.est ?? a.iett) - (b.est ?? b.iett));
    latest.stops[stop] = { arrivals };
  }
  const plans = {};
  for (const line of LINES) {
    const lag = pick(stats.lag, stats.lagAll, line);
    if (lag) plans[line] = { min: Math.round(lag.m), n: lag.n };
  }
  latest.stops[PLAN_STOP].plan = plans;
  meta.push(putMeta(env, 'latest', latest, now));

  // Raw samples are only needed for a few hours; what was learned is kept for 120 days.
  const pruned = await readMeta(env, 'pruned');
  if (!pruned || now - pruned.at > DAY) {
    meta.push(
      env.DB.prepare('DELETE FROM pos WHERE t < ?').bind(now - 2 * DAY),
      env.DB.prepare('DELETE FROM pred WHERE t < ?').bind(now - 2 * DAY),
      ...['pass', 'iett_err'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE t < ?`).bind(now - 120 * DAY)),
      ...['leg', 'lag'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE pass_t < ?`).bind(now - 120 * DAY)),
      putMeta(env, 'pruned', {}, now),
    );
  }
  await env.DB.batch(meta);
  return { samples: samples.length, preds: preds.length };
}

function respond(req, body, status = 200) {
  const res = new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'Origin' },
  });
  const origin = req.headers.get('Origin');
  if (ORIGINS.has(origin)) res.headers.set('Access-Control-Allow-Origin', origin);
  return res;
}

let cached = null;
export default {
  async scheduled(_event, env, ctx) {
    const now = Date.now();
    if (busHours(now)) ctx.waitUntil(record(env, now));
  },
  async fetch(req, env) {
    const u = new URL(req.url);
    if (req.method === 'OPTIONS') {
      const res = new Response(null, { status: 204, headers: { vary: 'Origin' } });
      if (ORIGINS.has(req.headers.get('Origin'))) {
        res.headers.set('Access-Control-Allow-Origin', req.headers.get('Origin'));
        res.headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
      }
      return res;
    }
    if (req.method !== 'GET') return new Response('Method not allowed', { status: 405 });
    if (u.pathname === '/tahmin') {
      const stop = u.searchParams.get('durak');
      if (!STOPS[stop]) return respond(req, { error: 'Bilinmeyen durak' }, 400);
      if (!cached || Date.now() - cached.read > 15000) cached = { read: Date.now(), latest: (await readMeta(env, 'latest'))?.v ?? null };
      const l = cached.latest;
      return respond(req, l ? { checkedAt: l.checkedAt, ...l.stops[stop] } : { checkedAt: null, arrivals: [] });
    }
    if (u.pathname === '/durum') {
      const r = await env.DB.prepare(
        "SELECT (SELECT COUNT(*) FROM pass) AS passes, (SELECT MIN(t) FROM pass) AS since, (SELECT COUNT(*) FROM leg) AS legs, (SELECT COUNT(*) FROM lag) AS lags, (SELECT at FROM meta WHERE k = 'latest') AS lastRun",
      ).first();
      return respond(req, r);
    }
    return new Response('Bulunamadı', { status: 404 });
  },
};
