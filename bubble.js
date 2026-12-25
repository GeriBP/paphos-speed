// A speech bubble over somebody's head. The game goes on meanwhile: E answers, walking away ends the talk.
import * as THREE from 'three';

export function makeBubble(G, id, name) {
  const el = (t, k, x) => { const e = document.createElement(t); if (k) e.id = k; if (x) e.textContent = x; return e; }, box = el('div', id), say = el('p', id + 'Say'), sub = el('small', id + 'Sub'), row = el('div'), v = new THREE.Vector3(); let left = 0;
  box.className = 'bubble'; box.hidden = true; box.setAttribute('role', 'status'); box.append(el('b', '', name), say, sub, row); document.body.append(box);
  const B = {
    get open() { return !box.hidden; },
    show(text, small = '', o = {}) { say.textContent = text; say.lang = o.lang || 'en'; sub.textContent = small; sub.hidden = !small; row.replaceChildren(...(o.buttons || []).map(([k, t, f]) => { const b = el('button', k, t); b.onclick = f; return b; })); left = o.time || 25; box.style.visibility = 'hidden'; box.hidden = false; },
    close() { box.hidden = true; },
    update(dt, x, y, z) {                                                   // keeps to the place over the head, inside the screen, and left of the buttons at the top when it reaches up to them
      if (box.hidden) return; left -= dt; if (left <= 0) return B.close(); v.set(x, y, z).project(G.cam); const on = v.z < 1, w = box.offsetWidth / 2 + 10, h = box.offsetHeight + 22, W = innerWidth, H = innerHeight; box.style.visibility = on ? '' : 'hidden'; if (!on) return;
      const px = (v.x + 1) / 2 * W, qy = Math.max(h, Math.min(H - 110, (1 - v.y) / 2 * H)), r = document.getElementById('bRetos')?.getBoundingClientRect(), edge = r?.width && W > 700 && qy - h < r.bottom - 10 ? r.left : W, qx = Math.max(w, Math.min(edge - w, px)); box.style.transform = `translate(${qx.toFixed(1)}px,${qy.toFixed(1)}px) translate(-50%,-100%)`; box.style.setProperty('--tip', `${Math.max(-w + 30, Math.min(w - 30, px - qx)).toFixed(0)}px`); },
  };
  return B;
}
