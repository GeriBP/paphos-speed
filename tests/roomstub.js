// stands in for claude.ai's room between tabs of one browser: same calls and limits, with network delay and loss. window.LAG = [ms, jitter ms, loss]
(() => { const id = Math.random().toString(36).slice(2, 14), LAG = () => window.LAG || [70, 50, .03], freeze = o => Object.freeze(o);
  function room(name) {
    const bc = new BroadcastChannel('room-' + name), P = new Map(), H = new Set(); let mine = {}, dirty = 0, snap = freeze([]), left = 0, bytes = 0, sent = 0; const build = () => { snap = freeze([...P.values()]); }, put = (peer, pr) => { P.set(peer, freeze({ peer, by: null, isMe: true, sameTab: peer === id, kind: 'viewer', guest: false, presence: freeze(pr), updatedAt: Date.now() })); build(); };
    const post = (m, sure) => { const [l, j, x] = LAG(); if (!sure && Math.random() < x) return; const s = JSON.stringify(m); bytes += s.length; sent++; setTimeout(() => { try { bc.postMessage(s); } catch { } }, l + Math.random() * j); };
    bc.onmessage = e => { if (left) return; const m = JSON.parse(e.data); if (m.bye) { P.delete(m.id); build(); return; } if (m.hi) post({ id, pr: mine, q: ++room.q }, 1); if (m.pr) { const o = P.get(m.id); if (o && o.q > m.q) return; put(m.id, m.pr); } };
    put(id, {}); post({ id, hi: 1 }, 1); const T = setInterval(() => { if (dirty) { dirty = 0; post({ id, pr: mine }); } }, 33);
    const R = { name, peers: () => snap, connected: () => true, onPeers: () => () => { }, onConnection: () => () => { }, stat: () => ({ bytes, sent, size: JSON.stringify(mine).length }), presence(p) { if (left) return Promise.reject({ code: 'invalid_argument', message: 'left' }); const o = { ...mine }; for (const k in p) p[k] === null ? delete o[k] : o[k] = p[k]; if (JSON.stringify(o).length > 4096) return Promise.reject({ code: 'invalid_argument', message: 'over 4 KiB' }); mine = JSON.parse(JSON.stringify(o)); put(id, mine); dirty = 1; return Promise.resolve(); }, leave() { left = 1; clearInterval(T); bc.postMessage(JSON.stringify({ id, bye: 1 })); bc.close(); return Promise.resolve(); } }; return R;
  }
  window.claude = { use: async n => n === 'room' && !window.NOROOM ? { ...room('lobby'), join: async n => (window.LASTROOM = room(n)) } : null };
})();
