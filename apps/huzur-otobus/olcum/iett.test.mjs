import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { parseArrivals, parseBuses, parseTimetable, fetchBuses, liveFor, corrected } from './src/iett.js';
import { STOPS } from './src/model.js';
import { buildTable } from './correction.mjs';

// Shapes copied from the real answers of 22 Dec 2026, 18:30.
const now = Date.parse('2026-12-22T15:30:30Z');
const item = (line, text, when) => `<div class="line-item"><div class="content">\n<span>${line}</span>\n<p>${text} <b>${when}</b></p></div></div>`;
const stopPage = (...items) => `<div class="departure-times-header"><b>Notlar</b></div><div class="line-list"><div class="content content-header"></div>${items.join('')}</div>`;
const soap = (method, rows) => `<?xml version="1.0"?><soap:Envelope><soap:Body><${method}Response xmlns="http://tempuri.org/"><${method}Result>${JSON.stringify(rows).replace(/&/g, '&amp;')}</${method}Result></${method}Response></soap:Body></soap:Envelope>`;
const bus = (line, dir, more = {}) => ({ kapino: 'O1203', boylam: '29.03145', enlem: '41.1397', hatkodu: line, guzergahkodu: `${line}_${dir}_D0`, son_konum_zamani: '2026-12-22 18:29:51', ...more });

test('stop page: rows of both lines in order, B rows without minutes', () => {
  const html = stopPage(item('25A', 'RUMELİ KAVAĞI  -  HACIOSMAN METRO', '(18:47) 18 dk'), item('25Y', 'YENİ UYUM   -  HACIOSMAN METRO', '(18:30) 1 dk'), item('40', 'X - Y', '(18:30) 1 dk'), item('25A', 'HACIOSMAN METRO  -  RUMELİ KAVAĞI', '(18:55) B 25 dk'));
  assert.deepEqual(parseArrivals(html), [
    { line: '25Y', destination: 'Hacıosman', minutes: 1 }, { line: '25A', destination: 'Hacıosman', minutes: 18 }, { line: '25A', destination: 'RUMELİ KAVAĞI', minutes: null },
  ]);
  assert.deepEqual(parseArrivals(stopPage()), [], 'an empty list is an answer');
  assert.throws(() => parseArrivals('<h1>Bakım</h1>'));
});

test('positions: direction from the route code, Istanbul time, stale and foreign rows dropped', () => {
  const xml = soap('GetHatOtoKonum_json', [bus('25A', 'D'), bus('25A', 'G', { guzergahkodu: '25A_G_D3007', kapino: 'K1110' }), bus('25A', 'G', { son_konum_zamani: '2026-12-22 18:10:00' }), bus('25Y', 'G'), bus('25A', 'G', { enlem: '0', boylam: '0' })]);
  assert.deepEqual(parseBuses(xml, '25A', now).map((b) => [b.kapino, b.direction, b.seen]), [['O-1203', 'D', Date.parse('2026-12-22T15:29:51Z')], ['K-1110', 'G', Date.parse('2026-12-22T15:29:51Z')]]);
  assert.throws(() => parseBuses('Policy Falsified', '25A', now));
});

test('timetable: weekday code I becomes H, variants of a route are merged', () => {
  const row = (SYON, SGUNTIPI, DT) => ({ SYON, SGUNTIPI, DT });
  const t = parseTimetable(soap('GetPlanlananSeferSaati_json', [row('G', 'I', '07:40'), row('G', 'I', '06:00'), row('G', 'I', '06:00'), row('G', 'C', '08:25'), row('D', 'I', '06:25')]));
  assert.deepEqual(t, { G: { H: ['06:00', '07:40'], C: ['08:25'], P: [] }, D: { H: ['06:25'], C: [], P: [] } });
  assert.throws(() => parseTimetable(soap('GetPlanlananSeferSaati_json', [])), /empty timetable/);
});

test('live answer: only buses of the chosen side, sources asked once per 25 s, partial failures kept apart', async () => {
  const real = globalThis.fetch, asked = [];
  let failArrivals = false, failGps = false;
  globalThis.fetch = async (url, init) => {
    const line = init.body?.match(/<HatKodu>(.*?)</)?.[1];
    asked.push(line ?? String(url).slice(-6));
    if (line ? failGps : failArrivals) return new Response('', { status: 503 });
    return new Response(line ? soap('GetHatOtoKonum_json', [bus(line, 'G'), bus(line, 'D')]) : stopPage(item('25A', 'RUMELİ KAVAĞI - HACIOSMAN METRO', '(18:47) 18 dk')));
  };
  try {
    const a = await liveFor({}, '114071', STOPS['114071'], now);
    assert.deepEqual(a.buses.map((b) => b.line + b.direction), ['25AG', '25YD']);
    assert.ok(a.buses.every((b) => !('kapino' in b)));
    assert.equal(a.arrivals[0].minutes, 18, 'İETT\'s own figure stays');
    const b = await liveFor({}, '114072', STOPS['114072'], now + 10000);
    assert.deepEqual(b.buses.map((x) => x.line + x.direction), ['25AD', '25YG']);
    assert.deepEqual(asked, ['114071', '25A', '25Y', '114072'], 'positions are shared by both sides');
    failArrivals = true;
    const c = await liveFor({}, '114071', STOPS['114071'], now + 60000);
    assert.equal(c.arrivals, null); assert.equal(c.buses.length, 2);
    failGps = true;
    const n = asked.length, d = await liveFor({}, '114071', STOPS['114071'], now + 90000);
    assert.deepEqual([d.arrivals, d.buses, d.missingLines], [null, null, ['25A', '25Y']]);
    await liveFor({}, '114071', STOPS['114071'], now + 95000);
    assert.equal(asked.length, n + 3, 'a failure is not retried at once');
    await liveFor({}, '114071', STOPS['114071'], now + 130000);
    assert.equal(asked.length, n + 4, 'positions rest for 3 minutes, arrivals are asked again');
    failGps = false;
    assert.equal((await liveFor({}, '114071', STOPS['114071'], now + 280000)).missingLines.length, 0, 'and then come back');
    failGps = true;
    await assert.rejects(fetchBuses({}, '25A', now), /503/);
  } finally { globalThis.fetch = real; }
});

test('correction: built from at least two days, leans early, leaves unknown hours alone', () => {
  const at = (d, h) => Date.parse(`2026-12-${d}T${h}:10:00+03:00`), rows = [];
  for (const d of ['05', '12']) for (let i = 0; i < 10; i++) rows.push({ stop: '114071', dg: 'C', hour: 14, eta: 20, actual: 20 + i, t: at(d, 14) });
  for (let i = 0; i < 40; i++) rows.push({ stop: '114071', dg: 'P', hour: 14, eta: 20, actual: 30, t: at('06', 14) });
  const t = buildTable(rows), sat = at('19', 14);
  assert.equal(corrected('114071', 20, sat, t), 24, '40% point, not the middle');
  assert.equal(corrected('114071', 2, sat, t), null);
  assert.equal(corrected('114071', null, sat, t), null);
  assert.equal(corrected('114071', 20, at('20', 14), t), null, 'one Sunday is not enough');
  assert.equal(corrected('114071', 20, at('19', 20), t), null);
  assert.equal(corrected('114071', 3, sat, { 114071: { C: { 14: [-4] } } }), 1, 'never below a minute');
  assert.ok(corrected('114071', 20, sat) > 20, 'the shipped table: Saturday afternoons run late');
});
