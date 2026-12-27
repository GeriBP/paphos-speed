// The start screen beside the cars: public games that anybody can join, and what is new. The same list of games is in the Friends panel.
// Names of games are typed by other players: they only ever go in as text.
import { available, cleanTitle, cleanCode, num, MAX } from './net.js';
import { NEWS } from './news.js';

const $ = i => document.getElementById(i), el = (t, x, c) => { const e = document.createElement(t); if (x !== undefined) e.textContent = x; if (c) e.className = c; return e; };
const EVERY = 8000;

export function makeMenu(G) {
  let L = null, rooms = null, failed = 0, wish = null, busy = false, drawn = '', read = 0;
  const M = { get wish() { return wish; }, get rooms() { return rooms; } }, title = $('title'), menu = $('menu');

  $('news').replaceChildren(...NEWS.slice(0, 3).map(n => { const li = el('li'), i = el('img'), d = el('div'); i.src = `./tex/${n.pic}.webp`; i.alt = ''; i.width = 256; i.height = 144; d.append(el('b', n.t), el('span', n.s), el('time', n.day)); li.append(i, d); return li; }));

  function row(r) {
    const li = el('li'), d = el('div'), b = el('button'), full = r.players >= r.max, on = wish?.code === r.code; d.append(el('b', r.title), el('span', `${r.players} of ${r.max} players`));
    b.type = 'button'; b.dataset.code = r.code; b.textContent = on ? 'Joining' : full ? 'Full' : 'Join'; b.disabled = full && !on; if (on) b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-label', `${on ? 'Joining' : full ? 'Full:' : 'Join'} ${r.title}`); b.onclick = () => pick(r); li.append(d, b); return li;
  }
  function draw() {
    const key = JSON.stringify([rooms, failed > 1, wish]); if (key === drawn) return; drawn = key; const none = failed > 1 ? 'The list of public games is not available right now.' : rooms ? 'Nobody has a public game open right now.' : 'Looking for public games';
    for (const id of ['roomsT', 'roomsN']) { const U = $(id), at = U.contains(document.activeElement) && document.activeElement.dataset.code; U.replaceChildren(...(rooms?.length ? rooms.map(row) : [el('li', none, 'none')])); if (at) U.querySelector(`[data-code="${at}"]`)?.focus({ focusVisible: false }); }
    $('tMenu').lastElementChild.textContent = rooms?.length || ''; $('menuNew').setAttribute('aria-pressed', String(!!wish?.open));
  }
  // while the city still loads the choice is kept, and a second press takes it back
  function pick(r) {
    if (!G.playing()) { const same = wish && (r.open ? wish.open : wish.code === r.code); wish = same ? null : r.open ? { open: true } : { code: r.code }; $('loadMsg').textContent = !wish ? '' : r.open ? 'You can open your game as soon as the city is ready.' : `You join "${r.title}" as soon as the city is ready.`; keepName(); sheet(false); draw(); if (!wish) return; }
    G.go({ code: r.code });
  }
  const keepName = () => { G.save.name = $('menuName').value.replace(/[\p{C}]/gu, '').trim().slice(0, 14); G.store(); };
  $('menuName').value = G.save.name || ''; $('menuName').onchange = keepName; $('menuNew').onclick = () => pick({ open: true });

  async function load() {
    if (rooms && performance.now() - read > 2 * EVERY) { rooms = null; draw(); }                                         // an old list is worse than none
    if (busy || !L || document.hidden || G.playing() && !G.inLobby()) return; busy = true;
    try { const A = await L.list(); rooms = (Array.isArray(A) ? A : []).slice(0, 30).filter(r => r && cleanCode(r.code).length === 4).map(r => ({ code: cleanCode(r.code), title: cleanTitle(r.title), players: num(r.players, 1, MAX, 1) | 0, max: num(r.max, 2, MAX, MAX) | 0 })); failed = 0; read = performance.now(); } catch { if (++failed > 1) rooms = null; }
    busy = false; draw();
  }
  available().then(l => { if (!l?.list) return; L = l; $('menuR').hidden = $('netPubL').hidden = false; draw(); load(); setInterval(load, EVERY); document.addEventListener('visibilitychange', load); });

  // on small screens the menu is a sheet of its own
  function sheet(on) { if (title.classList.contains('menuOn') === on) return; title.classList.toggle('menuOn', on); $('tMenu').setAttribute('aria-expanded', String(on)); if (on) { load(); $('menuX').focus({ focusVisible: false }); } else $('tMenu').focus({ focusVisible: false }); }
  $('tMenu').onclick = () => sheet(true); $('menuX').onclick = () => sheet(false); menu.addEventListener('keydown', e => { if (e.key === 'Escape') sheet(false); });
  M.look = load; return M;
}
