// The motion of the menus. How things come and go is in style.css, under "motion". Here is only what CSS can't know: what was just chosen, and where the highlight has to go.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, frame = requestAnimationFrame.bind(window), OUT = 'cubic-bezier(.16,.84,.3,1)', ends = new WeakMap(), sums = new WeakMap();

// The parts of a panel come in one after another when it opens. Only then: many lists are made anew while the panel is open, and would do it again at every click
export function arrive(panel, ms = 700) { panel.classList.add('arrive'); clearTimeout(ends.get(panel)); ends.set(panel, setTimeout(() => panel.classList.remove('arrive'), ms)); }
// what was just chosen. For lists that are made anew at every click, so that CSS has nothing to change from
export const pop = e => { if (e && !calm) e.animate({ scale: [.9, 1.06, 1] }, { duration: 260, easing: 'ease-out' }); };
// another page in the same place: it comes from the right (dx > 0) or from the left
export const slide = (e, dx) => { if (dx && !calm) e.animate({ opacity: [0, 1], translate: [`${dx}px 0`, '0 0'] }, { duration: 240, easing: OUT }); };
// a number runs to its new value
export function roll(e, to, text) {
  const from = sums.get(e) ?? to, t0 = performance.now(); sums.set(e, to); if (calm || from === to) { if (e.dataset.roll !== String(to)) e.textContent = text(to); return; } e.dataset.roll = to;
  const run = () => { if (sums.get(e) !== to) return; const k = Math.min(1, (performance.now() - t0) / 420); e.textContent = text(k < 1 ? Math.round(from + (to - from) * (1 - (1 - k) ** 3)) : to); if (k < 1) frame(run); else delete e.dataset.roll; }; run();
}
// 3, 2, 1, Go: each one lands. The text is written at every picture, so look whether it is a new one
export function beat(e) { let was = ''; new MutationObserver(() => { const t = e.textContent; if (t === was) return; was = t; if (t && !calm) e.animate({ opacity: [0, 1], scale: [1.7, 1] }, { duration: 220, easing: OUT }); }).observe(e, { childList: true }); }
// One highlight for a row of buttons, that slides to the pressed one. It is drawn by .glide::before; the buttons themselves have no colour when pressed
export function glide(row) {
  const place = run => {
    const b = row.querySelector(':scope>[aria-pressed=true],:scope>[aria-expanded=true]'); row.classList.toggle('still', !run || !row.classList.contains('lit')); row.classList.toggle('lit', !!b);
    if (b?.offsetWidth) for (const [k, v] of [['x', b.offsetLeft], ['y', b.offsetTop], ['w', b.offsetWidth], ['h', b.offsetHeight]]) row.style.setProperty(`--${k}`, `${v}px`);
  };
  row.classList.add('glide'); new MutationObserver(L => place(!L.some(q => q.type === 'childList'))).observe(row, { subtree: true, childList: true, attributeFilter: ['aria-pressed', 'aria-expanded'] });
  new ResizeObserver(() => place()).observe(row);                          // also when it is shown for the first time, and when the font arrives
}
