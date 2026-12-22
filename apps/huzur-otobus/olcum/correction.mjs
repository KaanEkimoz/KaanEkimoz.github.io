// Builds src/correction.json: how far İETT's minutes were off, by stop, day
// type, hour and the minutes it said. From the recorder's iett_err table
// (5-12 Dec 2026, 15,121 comparisons):
//   npx -y wrangler@4 d1 execute huzur-otobus-olcum --remote --json \
//     --command "SELECT stop,dg,hour,eta,actual,t FROM iett_err" > /tmp/err.json
//   node correction.mjs /tmp/err.json
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const FIRST = 3, LAST = 45; // İETT is right about the last two minutes
export function buildTable(rows) {
  const groups = {}, table = {};
  for (const r of rows) (groups[r.stop + r.dg + r.hour] ??= []).push({ eta: r.eta, off: r.actual - r.eta, day: Math.floor((r.t + 10800000) / 86400000) });
  for (const stop of [...new Set(rows.map((r) => r.stop))].sort()) for (const dg of ['H', 'C', 'P']) for (let hour = 5; hour < 24; hour++) {
    const near = [-1, 0, 1].flatMap((h) => groups[stop + dg + (hour + h)] ?? []), shifts = [];
    for (let eta = FIRST; eta <= LAST; eta++) {
      const like = near.filter((r) => Math.abs(r.eta - eta) <= 3), offs = like.map((r) => r.off).sort((a, b) => a - b);
      // Nothing from a single day. Slightly under the middle (40%), so that a
      // corrected time rather sends someone out early than makes them miss the bus.
      shifts.push(offs.length < 20 || new Set(like.map((r) => r.day)).size < 2 ? 0 : Math.round(offs[Math.floor(0.4 * offs.length)]) || 0);
    }
    while (shifts.at(-1) === 0) shifts.pop();
    if (shifts.length) ((table[stop] ??= {})[dg] ??= {})[hour] = shifts;
  }
  return table;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const table = buildTable(JSON.parse(readFileSync(process.argv[2], 'utf8'))[0].results);
  writeFileSync(new URL('src/correction.json', import.meta.url), JSON.stringify(table).replace(/("\d{6}"|"[HCP]"):/g, '\n$1:') + '\n');
}
