/**
 * Card sizes for the /projects grid. Every row has to be full, whatever the
 * filter shows: a featured product takes a whole row, the rest are one column
 * wide, and just enough of them (products first) become two columns wide to
 * close the last gap. Runs at build time for the full list and in the browser
 * after each filter change.
 */
export type CardSize = 'sm' | 'lg' | 'full';
export type GridItem = { product: boolean; full: boolean; square: boolean };

/** Places spans the way `grid-auto-flow: dense` does; null when a hole is left. */
function place(spans: number[], cols: number): { row: number; col: number }[] | null {
  const taken: boolean[][] = [];
  const cells = spans.map((span) => {
    for (let row = 0; ; row++) {
      taken[row] ??= Array(cols).fill(false);
      for (let col = 0; col + span <= cols; col++) {
        if (taken[row].slice(col, col + span).some(Boolean)) continue;
        taken[row].fill(true, col, col + span);
        return { row, col };
      }
    }
  });
  return taken.every((r) => r.every(Boolean)) ? cells : null;
}

export function cardSizes(items: GridItem[], cols: number): CardSize[] {
  const base = items.map<CardSize>((i) => (i.full ? 'full' : 'sm'));
  const small = items.flatMap((i, n) => (i.full ? [] : [n]));
  if (small.length === 1) return base.map(() => 'full');
  const need = (cols - (small.length % cols)) % cols;
  if (need === 0) return base;

  // At most two cards grow, so trying every pick is cheap.
  const picks = need === 1 ? small.map((a) => [a]) : small.flatMap((a, k) => small.slice(k + 1).map((b) => [a, b]));
  let best = base;
  let bestScore = Infinity;
  for (const pick of picks) {
    const sizes = base.map<CardSize>((s, n) => (pick.includes(n) ? 'lg' : s));
    const cells = place(sizes.map((s) => (s === 'full' ? cols : s === 'lg' ? 2 : 1)), cols);
    if (!cells) continue;
    // The large card crops the cover to a banner. Covers that come with a square
    // version are drawn for cropping; the older ones aren't.
    const noSquare = pick.filter((n) => !items[n].square).length;
    const notProduct = pick.filter((n) => !items[n].product).length;
    // Cards the dense flow would show out of order.
    const moved = cells.filter((c, n) => n > 0 && (c.row < cells[n - 1].row || (c.row === cells[n - 1].row && c.col < cells[n - 1].col))).length;
    // Two large cards look better on opposite sides than stacked.
    const stacked = pick.length === 2 && cells[pick[0]].col === cells[pick[1]].col ? 1 : 0;
    const score = noSquare * 1e4 + notProduct * 1e3 + moved * 200 + stacked * 100 + pick.reduce((a, b) => a + b, 0);
    if (score < bestScore) [best, bestScore] = [sizes, score];
  }
  return best;
}
