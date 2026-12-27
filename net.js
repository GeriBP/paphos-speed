// The connection between the players: a named room on the claude.ai page, a shared clock and compact number packing.
// Everything travels as "presence": each player keeps one small object up to date and everybody else always sees the latest one.
// Whatever arrives was written by another player's page, so it is checked here and in multi.js before it is used.
export const MAX = 8;
const now = () => performance.now() / 1000, ABC = 'abcdefghjkmnpqrstuvwxyz';                 // no i, l, o: easy to read out loud
export const newCode = () => Array.from({ length: 4 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');
export const cleanCode = s => String(s).toLowerCase().replace(/[^a-z]/g, '').slice(0, 4);
export const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
export const cleanName = s => typeof s === 'string' ? s.replace(/[\p{C}]/gu, '').trim().slice(0, 14) || 'Driver' : 'Driver';

export const cleanTitle = s => (typeof s === 'string' ? s.replace(/[\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24) : '') || 'Paphos drive';

let lobby;                                                                // the page's own room, or null when this visitor cannot use it
export const available = () => lobby ||= (async () => { try { return await window.claude?.use?.('room') || null; } catch { return null; } })();
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- numbers as text, 6 bits a character
const C64 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', D64 = Object.fromEntries([...C64].map((c, i) => [c, i]));
export const enc = (v, n) => { v = Math.max(0, Math.min(64 ** n - 1, Math.round(v))); let s = ''; while (n--) { s = C64[v % 64] + s; v = Math.floor(v / 64); } return s; };
export const dec = (s, i, n) => { let v = 0; while (n--) v = v * 64 + (D64[s[i++]] ?? 0); return v; };

export class Net {
  constructor(room, code, name) { this.room = room; this.code = code; this.name = name; this.off = 0; this.synced = false; this.S = []; this.heard = new Map(); this.dead = false; this.max = MAX; }
  // join a game by its code, or open a new one. o: { create, title, max, pub, pass } for a new game, { pass } to join one with a password
  static async open(code, name, o = {}) {
    const L = await available(), create = !!o.create; if (!L) throw new Error('off'); if (L.list) return Net.direct(L, code, name, o);
    for (let k = 0; ; k++) {
      const c = create ? newCode() : code, room = await L.join('paphos-' + c), n = new Net(room, c, name); let P = [];
      for (let i = 0; i < (create ? 8 : 40); i++) { await wait(150); P = n.others(); if (P.length) break; }
      if (P.length) { await wait(500); P = n.others(); }                 // the rest of the players answer a moment later
      if (create && P.length && k < 5) { await room.leave(); continue; } if (!create && !P.length) { await room.leave(); throw new Error('none'); } if (P.length >= MAX) { await room.leave(); throw new Error('full'); }
      n.j = Date.now(); n.me = room.peers().find(p => p.sameTab)?.peer; const fail = () => { n.dead = true; }; room.onPeers(() => { }, fail); room.onConnection(() => { }, fail); await n.set({ j: n.j, n: name }); return n;
    }
  }
  // our own server knows its games: it says at once whether a code is taken, full, unknown or locked, and keeps to the limit of players
  static async direct(L, code, name, o) {
    for (let k = 0; ; k++) {
      const c = o.create ? newCode() : code; let room; try { room = await L.join('paphos-' + c, o); } catch (e) { if (e.message === 'taken' && k < 5) continue; throw e; }
      const n = new Net(room, c, name), fail = () => { n.dead = true; }, i = room.info || {}; n.title = i.pub ? cleanTitle(i.title) : ''; n.pub = !!i.pub; n.lock = !!i.lock; n.pass = o.pass || ''; n.max = num(i.max, 2, MAX, MAX);
      n.j = Date.now(); n.me = room.peers().find(p => p.sameTab)?.peer; room.onPeers(() => { }, fail); room.onConnection(() => { }, fail); await n.set({ j: n.j, n: name }); return n;
    }
  }
  others() { return this.room.peers().filter(p => !p.sameTab && p.kind === 'viewer' && typeof p.presence.j === 'number'); }
  set(patch) { return this.room.presence(patch).catch(e => { if (!['upstream_error', 'invalid_argument'].includes(e?.code)) this.dead = true; else if (e.code === 'invalid_argument') console.error('presence', e.message); }); }
  leave() { this.dead = true; return this.room.leave().catch(() => { }); }

  // ---------- one clock for everybody: the host's. Guests stamp what they send, the host sends the stamp back.
  clk() { return now() + this.off; }
  raw() { return Math.round(now() * 1000) / 1000; }
  stamp(id, p) { if (typeof p === 'number') this.heard.set(id, [p, now()]); }                 // host: note when a guest's stamp arrived
  echoes(ids) { const o = {}; for (const id of ids) { const h = this.heard.get(id); if (h) o[id] = [h[0], Math.round((now() - h[1]) * 1000) / 1000]; } return o; }
  sync(H, echo) {                                                         // guest: H is the host's clock when it sent
    if (typeof H !== 'number') return; const r = now(), e = Array.isArray(echo) ? r - num(echo[0], 0, 1e9) - num(echo[1], 0, 60) : -1;
    if (e < 0 || e > 3) { if (!this.synced) this.off = H - r; this.synced ||= 'rough'; return; }
    this.S.push([e, H + e / 2 - r]); if (this.S.length > 40) this.S.shift(); const b = this.S.reduce((a, q) => q[0] < a[0] ? q : a), d = b[1] - this.off; this.rtt = b[0]; this.off += this.synced !== true || Math.abs(d) > .4 ? d : d * .08; this.synced = true;
  }
}
