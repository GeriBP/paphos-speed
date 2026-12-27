// All sound is synthesised: engines (engine.js), turbo, tyres, wind, horn.
import { RATE, LEVELS, loop, starter, pop } from './engine.js';
let ac, out, o = {}, clips = null; export let ready = false;
const SETS = {}, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), setOf = kind => ({ sti: 'sti', cayman: 'six', s2000: 'vtec', evo: 'evo', gc8: 'gc8', golfr: 'golf', wagon: 'wrx', bike: 'vtec' })[kind] || 'four';
// the loops of one engine, a few at a time so that the game never stops for them
function build(set, now) { const S = SETS[set] ||= { L: [], done: false, i: 0 }; const step = () => { if (S.done) return; const i = S.i++, q = loop(set, LEVELS[i >> 1], !(i & 1)); S.L.push({ ...q, on: !(i & 1), k: i >> 1 }); if (S.i >= LEVELS.length * 2) S.done = true; else if (!now) setTimeout(step, 8); }; if (now) while (!S.done) step(); else setTimeout(step, 8); return S; }
export const prepare = (kind = 'sti') => { build(setOf(kind)); setTimeout(() => build('four'), 1500); };
const buf = (A, x) => { const b = A.createBuffer(1, x.length, RATE); b.getChannelData(0).set(x); return b; };

// a playing engine: all loops run in step and only their loudness changes
export function voice(A, set, to) {
  const S = build(set, true), g = A.createGain(), t = A.currentTime + .02; g.gain.value = 0; g.connect(to); const L = S.L.map(q => { const s = A.createBufferSource(), v = A.createGain(); if (!q.buf) { q.buf = buf(A, q.data); q.data = null; } s.buffer = q.buf; s.loop = true; v.gain.value = 0; s.connect(v).connect(g); s.start(t); return { ...q, s, v }; });
  return { set, g, stop() { for (const q of L) { q.s.stop(); q.v.disconnect(); } g.disconnect(); }, play(t, rpm, load, vol, ease = .03) {
    const x = clamp(rpm, 500, 9200); let k = 0; while (k < LEVELS.length - 2 && x > LEVELS[k + 1]) k++; const f = clamp(Math.log(x / LEVELS[k]) / Math.log(LEVELS[k + 1] / LEVELS[k]), 0, 1);
    for (const q of L) { q.s.playbackRate.setTargetAtTime(x / q.rpm, t, ease); q.v.gain.setTargetAtTime((q.k === k ? 1 - f : q.k === k + 1 ? f : 0) * (q.on ? load : 1 - load), t, ease); } g.gain.setTargetAtTime(vol, t, Math.min(.05, ease * 1.7));
  } };
}
// what the engine does at time t after the key is turned: cranking, catching with a flare, settling to idle
export const CRANK = .82, flare = t => t < CRANK ? 0 : 1250 * Math.exp(-(t - CRANK) / .42) * (1 - Math.exp(-(t - CRANK) / .06)) + 260 * Math.exp(-(t - CRANK) / 3.5);

export function startAudio(vol) {
  if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); wire(ac, vol); ready = true;
}
export function wire(ctx, vol) {                                           // also used by the tests, with an offline context
  ac = ctx; o = {}; out = ac.createGain(); out.gain.value = vol; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; out.connect(comp).connect(ac.destination);
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; o.nb = nb; far.clear();
  const G = (v = 0, to = out) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const F = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const osc = (type, to) => { const s = ac.createOscillator(); s.type = type; s.connect(to); s.start(); return s; };
  const noise = to => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.connect(to); s.start(); return s; };
  o.cab = F('lowpass', 9000, .5, out); o.boom = F('lowshelf', 130, 1, o.cab); o.boom.gain.value = 0; o.eng = o.boom; clips = { start: buf(ac, starter()), pop: buf(ac, pop()) }; o.v = null; o.on = false; o.t0 = -9; o.load = 0; o.peak = 0;
  o.turboG = G(0); o.turbo = osc('sine', o.turboG); o.spoolG = G(0); o.spool = F('bandpass', 2500, 7, o.spoolG); noise(o.spool); o.skidG = G(0); noise(F('bandpass', 1100, 3.5, o.skidG)); o.windG = G(0); o.wf = F('lowpass', 500, .4, o.windG); noise(o.wf);
  o.nosG = G(0); noise(F('bandpass', 6200, .7, o.nosG)); noise(F('bandpass', 900, 2, o.nosG)); o.hornG = G(0); osc('square', o.hornG).frequency.value = 415; osc('square', o.hornG).frequency.value = 523; o.hitG = G(0); noise(F('lowpass', 260, 1, o.hitG)); o.bovG = G(0); o.bf = F('bandpass', 3000, .8, o.bovG); noise(o.bf);
}
export function setVol(v) { if (out) out.gain.value = v; }
export function pauseAudio(p) { if (ac) p ? ac.suspend() : ac.resume(); }
const shot = (b, v, at = ac.currentTime, rate = 1, to = o.eng) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(to); s.start(at); };
const loud = (set, rpm, load) => (set === 'sti' || set === 'evo' || set === 'gc8' ? 1 : set === 'wrx' ? .85 : set === 'six' ? .85 : set === 'vtec' ? .72 + .3 * clamp((rpm - 5800) / 500, 0, 1) * load : .6) * (.62 + .22 * Math.min(1, rpm / 6500) + .5 * load);
export function engine(rpm, load, boost, skid, speed, on, { kind = 'sti', red = 7600, inside = false, running = false, tow = 0, lim = false, exh = 0, nos = 0, t = ac?.currentTime } = {}) {
  if (!ac) return; const set = setOf(kind), sti = set === 'sti';
  if (on && (!o.on || o.v?.set !== set)) { if (o.v && o.v.set !== set) { const w = o.v; w.g.gain.setTargetAtTime(0, t, .03); setTimeout(() => w.stop(), 400); o.v = null; } o.v ||= voice(ac, set, o.eng); o.t0 = running ? -9 : t; if (!running) shot(clips.start, sti ? .5 : .4, t, sti ? 1 : 1.12); } o.on = on;
  if (o.v) {
    const age = t - o.t0, crank = on && age < CRANK, wob = rpm < 1300 ? Math.sin(t * 5.1) * 9 + Math.sin(t * 13.7) * 7 : 0, r = Math.max(rpm, on ? Math.min(rpm + flare(age), 2300) : 0) + wob; let l = Math.max(load, age < CRANK + .3 && !crank ? .6 : 0);
    o.load += (l - o.load) * (lim ? .9 : .35);   // on the limiter the load jumps between full and nothing
    o.v.play(t, on ? r : 420, clamp(o.load, 0, 1), !on || crank ? 0 : loud(set, rpm, o.load) * (1 + .22 * exh) * (lim && load < .1 ? .3 : 1), lim ? .008 : on ? .03 : .16);
    if (sti || exh === 2) { o.peak = Math.max(o.peak - .02, load > .6 && rpm > 3900 ? 1 : 0); if (o.peak > .5 && load < .15 && !lim) { o.peak = 0; const n = 2 + Math.floor(Math.random() * 4); let at = t + .07; for (let i = 0; i < n; i++) { shot(clips.pop, .16 + Math.random() * .22, at, .8 + Math.random() * .5); at += .05 + Math.random() * .13; } } }   // crackle when you lift off
  }
  o.cab.frequency.setTargetAtTime(inside ? 1500 : 9000, t, .08); o.boom.gain.setTargetAtTime((inside ? 4 : 0) + exh * 3, t, .08); o.nosG.gain.setTargetAtTime((nos || 0) * .16, t, .04);
  o.turbo.frequency.setTargetAtTime(1900 + boost * 5600 + rpm * .12, t, .12); o.turboG.gain.setTargetAtTime(on ? boost * boost * .006 : 0, t, .1); o.spool.frequency.setTargetAtTime(1500 + boost * 3800, t, .12); o.spoolG.gain.setTargetAtTime(on ? boost * (.03 + load * .09) : 0, t, .1);
  o.skidG.gain.setTargetAtTime(skid * .3, t, .05); o.windG.gain.setTargetAtTime(Math.min(.28, speed * speed * .00012) * (1 - .65 * tow), t, .1); o.wf.frequency.setTargetAtTime(250 + speed * 16, t, .1);
}

// The cars of the other players: the nearest few, each from its own side, duller and quieter with distance.
// q: id, kind, rpm, load, skid, horn, d (metres from the camera), pan (-1 left to 1 right), away (m/s, for the pitch as it passes)
const REACH = 170, far = new Map();
function farCar(set) {
  const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, pan = ac.createStereoPanner?.() || ac.createGain(), air = ac.createBiquadFilter(), src = []; pan.connect(out); air.type = 'lowpass'; air.frequency.value = 6000; air.Q.value = .5; air.connect(pan);
  const skid = G(0, air), bp = ac.createBiquadFilter(), n = ac.createBufferSource(), horn = G(0, air); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 3.5; n.buffer = o.nb; n.loop = true; n.connect(bp).connect(skid); src.push(n); for (const f of [370, 466]) { const s = ac.createOscillator(); s.type = 'square'; s.frequency.value = f; s.connect(horn); src.push(s); } src.forEach(s => s.start());
  return { set, v: voice(ac, set, air), air, pan, skid, horn, load: 0, end() { const t = ac.currentTime; for (const g of [this.v.g, skid, horn]) g.gain.setTargetAtTime(0, t, .08); setTimeout(() => { this.v.stop(); src.forEach(s => s.stop()); pan.disconnect(); }, 600); } };
}
export function others(list, max = 5) {
  if (!ac || !o.nb) return; const t = ac.currentTime, L = list.filter(q => q.d < REACH && isFinite(q.pan)).sort((a, b) => a.d - b.d).slice(0, max), keep = new Set();
  for (const q of L) {
    const set = setOf(q.kind); if (!SETS[set]?.done) { if (!SETS[set]) build(set); continue; } let c = far.get(q.id); if (c && c.set !== set) { c.end(); c = null; } if (!c) far.set(q.id, c = farCar(set)); keep.add(q.id);
    const g = clamp((REACH - q.d) / 50, 0, 1) / (1 + (q.d / 14) ** 1.4), dop = 343 / (343 + clamp(q.away || 0, -90, 90)); c.load += (clamp(q.load, 0, 1) - c.load) * .2; c.v.play(t, q.rpm * dop, c.load, loud(set, q.rpm, c.load) * (1 + .22 * (q.exh || 0)) * g, .06);
    c.air.frequency.setTargetAtTime(700 + 7300 / (1 + (q.d / 40) ** 2), t, .1); c.pan.pan?.setTargetAtTime(clamp(q.pan, -1, 1) * .8, t, .08); c.skid.gain.setTargetAtTime(clamp(q.skid, 0, 1) * .3 * g, t, .06); c.horn.gain.setTargetAtTime(q.horn ? .07 * g * 1.6 : 0, t, .02);
  }
  for (const [id, c] of far) if (!keep.has(id)) { c.end(); far.delete(id); }
}
export const heardCars = () => [...far.keys()];
const blip = (g, v, d) => { if (!ac) return; const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); };
export const thump = v => o.hitG && blip(o.hitG, Math.min(1.6, v), .35), horn = on => o.hornG && o.hornG.gain.setTargetAtTime(on ? .07 : 0, ac.currentTime, .01);
export function bov(v) { if (!o.bovG) return; const t = ac.currentTime; o.bf.frequency.cancelScheduledValues(t); o.bf.frequency.setValueAtTime(4200, t); o.bf.frequency.exponentialRampToValueAtTime(1300, t + .3); blip(o.bovG, v * .34, .34); }   // the pressure let go between gears
// one ignition cut on the rev limiter
export const limiter = () => { if (ac && clips?.pop) shot(clips.pop, .42 + Math.random() * .12, ac.currentTime, .85 + Math.random() * .12); };
export const bang = v => { if (ac && clips?.pop && v > .02) { shot(clips.pop, v * .95, ac.currentTime, .5 + Math.random() * .22, out); shot(clips.pop, v * .4, ac.currentTime + .012, 1 + Math.random() * .4, out); } };   // anti-lag: a deep bang with a crack on top
export function beep(f = 660, d = .15) { if (!ac) return; const s = ac.createOscillator(), g = ac.createGain(); s.frequency.value = f; s.connect(g).connect(out); s.start(); blip(g, .16, d); s.stop(ac.currentTime + d + .05); }
// a big ball full of air: a hollow note that falls, v 0 to 1
export function bonk(v) { if (!ac) return; const t = ac.currentTime, s = ac.createOscillator(), g = ac.createGain(); s.type = 'triangle'; s.frequency.setValueAtTime(250 + v * 130, t); s.frequency.exponentialRampToValueAtTime(95, t + .16); s.connect(g).connect(out); s.start(); blip(g, .05 + v * .5, .24); s.stop(t + .3); }
// a speed camera: the click of the shutter and the whine of the flash charging again
export function shutter() { if (!ac || !o.nb) return; const t = ac.currentTime; for (const [d, f, v] of [[0, 3800, .5], [.07, 2600, .36], [.14, 4200, .3]]) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = o.nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 1.2; s.connect(b).connect(g).connect(out); g.gain.setValueAtTime(v, t + d); g.gain.exponentialRampToValueAtTime(.0001, t + d + .045); s.start(t + d, d); s.stop(t + d + .06); } const w = ac.createOscillator(), g = ac.createGain(); w.frequency.setValueAtTime(2400, t + .2); w.frequency.exponentialRampToValueAtTime(7200, t + .9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.012, t + .3); g.gain.linearRampToValueAtTime(0, t + .95); w.connect(g).connect(out); w.start(t); w.stop(t + 1); }
// a part going on in the workshop: the rattle of an air wrench, then the clunk
export function fitted(id) { if (!ac || !o.nb) return; const t = ac.currentTime, puff = (at, f, v, d) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = o.nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 2; s.connect(b).connect(g).connect(out); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0001, at + d); s.start(at, Math.random()); s.stop(at + d + .02); }; if (!/^(vy|fi|ti|ne)$/.test(id)) for (const [a, n] of [[0, 9], [.38, 7]]) for (let i = 0; i < n; i++) puff(t + a + i * .032, 2300 + i * 90, .5, .03); else puff(t, 5200, .2, .5); puff(t + .72, 240, 1.1, .16); }
// paintball: the gun, the ball that bursts, the mark of a hit and the hopper being filled
const puff = (f, q, v, d, at = 0, to = f) => { if (!ac || !o.nb) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = o.nb; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + d); s.connect(b).connect(g).connect(out); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.start(t, Math.random()); s.stop(t + d + .02); };
export const marker = v => { puff(1500, .8, v * 1.1, .07, 0, 420); puff(190, 1.6, v * 1.5, .06); puff(5200, .7, v * .3, .035); }, splat = v => { puff(900, .9, v * 1.3, .1, 0, 260); puff(3600, 1.4, v * .4, .05); }, tick = k => { puff(k ? 5200 : 3900, 9, .9, .05); if (k) puff(6400, 9, .8, .08, .06); }, rattle = () => { for (let i = 0; i < 12; i++) puff(2300 + Math.random() * 1700, 7, .22, .03, .12 + i * .075 + Math.random() * .03); puff(700, 3, .6, .05, 1.3); };
