// Mix your own car colour: a square for strength and brightness, a bar for the hue, and the hex code. One dialog for every place that offers it.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hx = v => Math.round(v * 255).toString(16).padStart(2, '0');
export const isHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/.test(c);
export const toHex = s => { let t = String(s).trim().toLowerCase().replace(/^#/, ''); if (/^[0-9a-f]{3}$/.test(t)) t = [...t].map(c => c + c).join(''); return isHex('#' + t) ? '#' + t : null; };
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
export function hsv(c) { const [r, g, b] = rgb(c), v = Math.max(r, g, b), d = v - Math.min(r, g, b); return [d ? ((v === r ? (g - b) / d : v === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360 : 0, v ? d / v : 0, v]; }
export const fromHsv = (h, s, v) => '#' + [5, 3, 1].map(n => { const k = (n + h / 60) % 6; return hx(v - v * s * Math.max(0, Math.min(k, 4 - k, 1))); }).join('');
// the same colour, light enough to read on the dark name tags and lists
export function bright(c) { const [r, g, b] = rgb(c), l = .3 * r + .59 * g + .11 * b, k = l < .45 ? (.45 - l) / (1 - l) : 0; return '#' + [r, g, b].map(v => hx(v + (1 - v) * k)).join(''); }

let D = null, h = 0, s = 0, v = 0, live = null, done = null, ok = false;
const $ = q => D.querySelector(q), hex = () => fromHsv(h, s, v);
function show(typing) {
  const c = hex(); D.style.setProperty('--h', `hsl(${h} 100% 50%)`); D.style.setProperty('--c', c); $('.dot').style.left = `${s * 100}%`; $('.dot').style.top = `${(1 - v) * 100}%`; $('.hue').value = h; if (!typing) $('.hex').value = c.toUpperCase(); $('.hex').setAttribute('aria-invalid', 'false'); $('.sv').setAttribute('aria-valuetext', `strength ${Math.round(s * 100)} %, brightness ${Math.round(v * 100)} %`); $('.sv').setAttribute('aria-valuenow', Math.round(v * 100)); live?.(c);
}
function make() {
  D = document.createElement('dialog'); D.id = 'mixP'; D.setAttribute('aria-label', 'Your own colour');
  D.innerHTML = '<b>Your own colour</b><div class="sv" tabindex="0" role="slider" aria-label="Strength and brightness" aria-valuemin="0" aria-valuemax="100"><i class="dot"></i></div><input class="hue" type="range" min="0" max="359" step="1" aria-label="Hue"><div class="row"><i class="now"></i><label>Hex code<input class="hex" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false"></label></div><div class="row"><button type="button" class="use">Use this colour</button><button type="button" class="no">Cancel</button></div>';
  document.body.append(D); const q = $('.sv'), at = e => { const r = q.getBoundingClientRect(); s = clamp((e.clientX - r.left) / r.width, 0, 1); v = 1 - clamp((e.clientY - r.top) / r.height, 0, 1); show(); };
  q.onpointerdown = e => { q.setPointerCapture(e.pointerId); at(e); }; q.onpointermove = e => { if (q.hasPointerCapture(e.pointerId)) at(e); };
  q.onkeydown = e => { const m = { ArrowLeft: [-.02, 0], ArrowRight: [.02, 0], ArrowUp: [0, .02], ArrowDown: [0, -.02] }[e.key]; if (!m) return; e.preventDefault(); s = clamp(s + m[0], 0, 1); v = clamp(v + m[1], 0, 1); show(); };
  $('.hue').oninput = e => { h = +e.target.value; show(); }; const E = $('.hex');
  E.oninput = () => { const c = toHex(E.value); E.setAttribute('aria-invalid', !c); if (!c) return; const n = hsv(c); if (n[1] && n[2]) h = n[0]; [, s, v] = n; show(true); }; E.onchange = () => show();
  E.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('.use').click(); } }; const end = () => { const f = done, c = ok ? hex() : null; live = done = null; f?.(c); };
  $('.use').onclick = () => { ok = true; end(); D.close(); }; $('.no').onclick = () => { end(); D.close(); };
  for (const t of ['keydown', 'keyup']) D.addEventListener(t, e => e.stopPropagation());   // the game does not hear these keys
  D.onclose = end;                                                        // the Esc key ends here too
}
// start: the colour to begin with; onLive(hex) while mixing; onDone(hex), or onDone(null) after Cancel
export function mix(start, onDone, onLive) { if (!D) make(); if (D.open) return; [h, s, v] = hsv(isHex(start) ? start : '#1c4590'); ok = false; done = onDone; live = onLive; D.showModal(); show(); }
