import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  readRoutes, project, seenAt, clock, crossing, tripOf, legsOf, scheduledBefore, nextDeparture,
  summarize, pick, estimate, binOf, START_ZONE_M, busHours, activePairs,
} from './src/model.js';

const routes = readRoutes(readFileSync(new URL('../src/page.html', import.meta.url), 'utf8'));
const at = (iso) => Date.parse(iso + '+03:00');

// A real 25A run (O-1209, Friday 4 Dec 2026) from Hacıosman Metro to Huzur
// Mahallesi on the Sarıyer side, as iett-middle reported it: Istanbul wall
// time wrongly marked +0000.
const run = [
  ['2026-12-04T23:00:08.000+0000', 41.13993, 29.03138],
  ['2026-12-04T23:01:54.000+0000', 41.13996, 29.03105],
  ['2026-12-04T23:02:25.000+0000', 41.13918, 29.03247],
  ['2026-12-04T23:02:57.000+0000', 41.13789, 29.03599],
  ['2026-12-04T23:03:28.000+0000', 41.13758, 29.03779],
  ['2026-12-04T23:03:59.000+0000', 41.13735, 29.03919],
  ['2026-12-04T23:04:29.000+0000', 41.13612, 29.04303],
  ['2026-12-04T23:04:59.000+0000', 41.13584, 29.04464],
  ['2026-12-04T23:05:20.000+0000', 41.1358, 29.04592],
  ['2026-12-04T23:05:50.000+0000', 41.13684, 29.05116],
];

function samples() {
  const route = routes['114072']['25A'];
  let prev = null;
  return run.map(([stamp, lat, lon]) => {
    const t = seenAt(stamp, Date.parse(stamp.slice(0, 19) + '+03:00') + 30000);
    const p = project(route, [lat, lon], prev);
    prev = p.s;
    return { t, rem: Math.round(route.stopS - p.s), term: p.s < START_ZONE_M ? 1 : 0 };
  });
}

test('time stamps: zone-less Istanbul time, mislabelled UTC, stale', () => {
  const now = at('2026-12-04T23:00:30');
  assert.equal(seenAt('2026-12-04 22:59:54', now), at('2026-12-04T22:59:54'));
  assert.equal(seenAt('2026-12-04T23:00:08.000+0000', now), at('2026-12-04T23:00:08'));
  assert.equal(seenAt('2026-12-04T20:00:08.000+0000', now), at('2026-12-04T23:00:08'));
  assert.equal(seenAt('2026-12-04T23:59:22.000+0000', at('2026-12-05T01:41:00')), null);
  assert.equal(seenAt('', now), null);
});

test('Istanbul day type and hour', () => {
  assert.deepEqual(clock(at('2026-12-04T23:04:00')), { dg: 'H', hour: 23, min: 23 * 60 + 4 });
  assert.equal(clock(at('2026-12-05T08:00:00')).dg, 'C');
  assert.equal(clock(at('2026-12-06T08:00:00')).dg, 'P');
});

test('a real run: distance to Huzur shrinks and the arrival is caught at 23:04:5x', () => {
  const s = samples();
  assert.equal(s[0].term, 1, 'waiting at Hacıosman');
  assert.ok(s[0].rem > 1500 && s[0].rem < 2500, 'Hacıosman is about 2 km before Huzur: ' + s[0].rem);
  for (let i = 1; i < 8; i++) assert.ok(s[i].rem <= s[i - 1].rem, 'moving towards the stop');
  assert.ok(Math.abs(s[7].rem) < 60, 'at the stop: ' + s[7].rem);
  assert.ok(s.at(-1).rem < -300, 'past the stop');
  let passT = null;
  for (let i = 1; i < s.length && passT == null; i++) passT = crossing(s[i - 1], s[i]);
  assert.ok(passT >= at('2026-12-04T23:04:29') && passT <= at('2026-12-04T23:05:20'), new Date(passT).toISOString());

  const trip = tripOf(s, passT), legs = legsOf(trip, passT);
  assert.equal(trip[0].t, s[0].t, 'the whole approach belongs to the trip');
  assert.ok(legs.every((g) => g.rem > 25 && g.mins > 0));
  assert.ok(!legs.some((g) => g.t === s[0].t), 'waiting at the terminus is not a road leg');
  // 23:00 departure, at Huzur about 23:05.
  const sched = scheduledBefore(['22:30', '23:00', '23:50'], passT);
  assert.equal(sched.dep, '23:00');
  assert.ok(sched.lag >= 4 && sched.lag <= 6);
});

test('a trip ends where an earlier approach of the same bus begins', () => {
  const rows = [
    { t: 0, rem: 300 }, { t: 60000, rem: -200 }, // earlier pass
    { t: 30 * 60000, rem: 1800 }, { t: 31 * 60000, rem: 900 }, { t: 32 * 60000, rem: 10 },
  ];
  assert.deepEqual(tripOf(rows, 32 * 60000).map((r) => r.rem), [1800, 900, 10]);
  assert.equal(crossing({ t: 0, rem: 30 }, { t: 7 * 60000, rem: -100 }), null, 'samples too far apart');
  assert.equal(crossing({ t: 0, rem: 20 }, { t: 60000, rem: -100 }), null, 'already at the stop');
});

test('next departure and statistics', () => {
  assert.equal(nextDeparture(['08:00', '08:30'], at('2026-12-04T08:10:00')), 20);
  assert.equal(nextDeparture(['08:00'], at('2026-12-04T08:00:30')), -0.5);
  assert.equal(nextDeparture(['08:00'], at('2026-12-04T09:00:00')), null);
  const stats = summarize([1, 2, 3, 10].map((m) => ({ k: 'a', m })), (r) => r.k, (r) => r.m);
  assert.deepEqual(stats.a, { m: 2.5, n: 4 });
  assert.equal(pick({ a: { m: 1, n: 3 } }, { a: { m: 2, n: 5 } }, 'a'), null, 'too few samples');
  assert.deepEqual(pick({ a: { m: 1, n: 3 } }, { a: { m: 2, n: 6 } }, 'a'), { m: 2, n: 6 });
  assert.equal(binOf(1290), 6);
});

test('estimates blend the usual time with the last hour and nothing is guessed without data', () => {
  assert.equal(estimate({ hist: null, recent: [] }), null);
  assert.equal(estimate({ hist: null, recent: [9] }), null, 'one recent bus is not enough alone');
  assert.equal(estimate({ hist: null, recent: [9, 11] }), 10);
  assert.equal(estimate({ hist: { m: 6, n: 10 }, recent: [] }), 6);
  // Traffic today: the last two buses took 12 minutes where 6 is usual.
  assert.equal(estimate({ hist: { m: 6, n: 10 }, recent: [12, 12] }), 10);
  assert.equal(estimate({ hist: { m: 6, n: 10 }, recent: [], ageMin: 1 }), 5, 'old GPS sample');
});

test('the loop at Hacıosman Metro: a bus waiting there is at the start of the route', () => {
  const route = routes['114072']['25A'];
  assert.ok(project(route, [41.13993, 29.03138]).s < START_ZONE_M);
  assert.ok(project(route, [41.13993, 29.03138], 60).s < START_ZONE_M, 'a minute after being at the start');
  assert.ok(project(route, [41.13918, 29.03247], 30).s > 500, 'leaving the loop');
});

test('recorder rests from 00:30 to 05:30 Istanbul time', () => {
  assert.equal(busHours(at('2026-12-12T00:29:00')), true);
  assert.equal(busHours(at('2026-12-12T00:30:00')), false);
  assert.equal(busHours(at('2026-12-12T03:00:00')), false);
  assert.equal(busHours(at('2026-12-12T05:29:00')), false);
  assert.equal(busHours(at('2026-12-12T05:30:00')), true);
  assert.equal(busHours(at('2026-12-12T23:50:00')), true);
});

test('the timetable decides which stops and lines are watched', () => {
  const byDir = {
    '25A': { G: { H: ['10:00'], C: [], P: [] }, D: { H: ['23:50'], C: [], P: [] } },
    '25Y': { G: { H: [], C: [], P: [] }, D: { H: [], C: [], P: [] } },
  };
  const on = (iso) => [...activePairs(byDir, at(iso))].sort();
  assert.deepEqual(on('2026-12-07T09:54:00'), [], 'more than 5 minutes before the departure');
  assert.deepEqual(on('2026-12-07T09:56:00'), ['114071|25A']);
  assert.deepEqual(on('2026-12-07T10:50:00'), ['114071|25A'], 'still within 50 minutes');
  assert.deepEqual(on('2026-12-07T10:51:00'), []);
  assert.deepEqual(on('2026-12-08T00:20:00'), ['114072|25A'], 'yesterday\'s 23:50 departure after midnight');
  assert.equal(activePairs(null, at('2026-12-07T03:00:00')).size, 4, 'no timetable: watch everything');
});
