/**
 * Starts a 3D scene when its element first comes near the screen, and cleans it
 * up before a client-side navigation. Without WebGL the page stays as it is.
 */
export function lazyScene(selector: string, start: (root: HTMLElement) => Promise<() => void>) {
  let stop: (() => void) | null = null;
  let io: IntersectionObserver | null = null;
  let turn = 0;

  const end = () => {
    turn++;
    io?.disconnect();
    io = null;
    stop?.();
    stop = null;
  };
  document.addEventListener('astro:page-load', () => {
    end();
    const root = document.querySelector<HTMLElement>(selector);
    if (!root) return;
    const mine = turn;
    io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io?.disconnect();
      io = null;
      // Let the text paint and the page settle first.
      const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200));
      idle(async () => {
        if (mine !== turn) return;
        try {
          const fn = await start(root);
          if (mine !== turn) return fn();
          stop = fn;
          root.classList.add('on');
        } catch (e) {
          console.warn('3D scene skipped:', e);
        }
      });
    }, { rootMargin: '300px' });
    io.observe(root);
  });
  document.addEventListener('astro:before-swap', end);
}
