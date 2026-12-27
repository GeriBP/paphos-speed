// How people move on the paintball field. The feet are put on the ground in the direction of the steps (forward, sideways, back, crouched), the hips follow,
// the chest leans and gives way, and the gun is held by both hands in the shoulder, across the chest in a sprint. Nothing here is recorded: every joint is worked out each frame.
import * as THREE from 'three';
import { HIP, SPINE, HEAD, ARM, FORE, THIGH, SHIN, FOOT } from './folk.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, { PI, sin, cos, hypot, abs, min, max, exp } = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angd = (a, b) => { let d = (b - a) % 6.28319; return d > PI ? d - 6.28319 : d < -PI ? d + 6.28319 : d; }, E = new THREE.Euler(0, 0, 0, 'YXZ'), rot = (q, x, y, z) => q.setFromEuler(E.set(x, y, z)), M = new THREE.Matrix4();
const a = new V3(), p = new V3(), X = new V3(), Y = new V3(), Z = new V3(), h = new V3(), t3 = new V3(), g3 = new V3(), pole = new V3(), HERE = new V3(), qp = new Q4(), qc = new Q4(), qg = new Q4(), qh = new Q4(), qi = new Q4(), qt = new Q4(), qf = new Q4(), ql = new Q4();
export const newMove = yaw => ({ hip: yaw, ph: 0, vx: 0, vz: 0, ax: 0, az: 0, k: 0, turn: 0, air: 0, up: 0, vy: 0, fl: 0, d: 0, dv: 0, rec: 0, hot: 0, spr: 0, zoom: 0, load: 0, jolt: 0, hp: 3 });

// two bones bent to reach a place: the first gets q (in the space of a, t and pole), the second bends about its own x. dir -1 knee, 1 elbow
function reach(from, to, L1, L2, pole, dir, q) {
  a.subVectors(to, from); const d = clamp(a.length(), abs(L1 - L2) + .06, (L1 + L2) * .996); a.normalize(); p.copy(pole).addScaledVector(a, -pole.dot(a)).normalize(); const u = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), bend = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  Y.copy(a).multiplyScalar(-cos(u)).addScaledVector(p, -sin(u)); X.crossVectors(p, a).multiplyScalar(dir).normalize(); Z.crossVectors(X, Y); q.setFromRotationMatrix(M.makeBasis(X, Y, Z)); return dir * bend;
}

// f: yaw and pitch of the gun, vx vz, low (crouched 0 to 1), up (height over the ground), down (0 standing to 1 on the ground), aiming, loading (0 to 1, or 0), flash
export function animate(body, gun, S, f, dt, now) {
  const B = body.userData.bones, J = body.userData.joints, e = r => 1 - exp(-dt * r), y0 = J[0][1], ankle = J[FOOT][1], alive = f.down <= 0;
  // ---------- how the body is moving
  { const k = e(13), ox = S.vx, oz = S.vz; S.vx += (f.vx - S.vx) * k; S.vz += (f.vz - S.vz) * k; if (dt > 0) { S.ax += ((S.vx - ox) / dt - S.ax) * e(9); S.az += ((S.vz - oz) / dt - S.az) * e(9); } }
  const s = hypot(S.vx, S.vz), r = s > .15 ? angd(f.yaw, Math.atan2(-S.vx, -S.vz)) : 0, mv = step(.1, 1.1, s), low = f.low;
  { const up = f.up || 0, fly = up > .07 ? 1 : 0; if (dt > 0) S.vy += ((up - S.up) / dt - S.vy) * e(25); if (!fly && S.fly) S.dv = -clamp(abs(S.vy) * .62, .8, 2.9); S.fly = fly; S.up = up; S.fl = clamp(S.fl + (fly ? dt / .17 : -dt / .13), 0, 1); S.air = step(0, 1, S.fl); S.dv += (-190 * S.d - 19 * S.dv) * dt; S.d = clamp(S.d + S.dv * dt, -.16, .05); }
  if (f.flash > .03) { S.rec = 1; S.hot = .55; } S.rec *= exp(-dt * 17); S.hot -= dt; if (f.hp < S.hp) S.jolt = 1; S.hp = f.hp; S.jolt *= exp(-dt * 7);
  S.spr += ((s > 5.2 && abs(r) < .8 && S.hot <= 0 && low < .1 && !f.aiming ? 1 : 0) - S.spr) * e(S.hot > 0 ? 24 : 9); S.zoom += ((f.aiming ? 1 : 0) - S.zoom) * e(14); const spr = S.spr, dn = f.down, fall = step(.12, 1, dn) ** 1.35, lie = step(.35, 1, dn);

  // ---------- the hips: they turn towards the steps as far as that looks natural; standing still they wait, and then turn with small steps
  const to = f.yaw - mix(.42, .12, mv) * (1 - spr) + .55 * sin(2 * r) * mv, off = angd(S.hip, to); if (alive) { if (mv < .5) { if (abs(off) > .5) S.turning = 1; if (abs(off) < .06) S.turning = 0; if (S.turning) S.hip += clamp(off, -5.5 * dt, 5.5 * dt); if (abs(angd(S.hip, to)) > 1.1) S.hip = to - Math.sign(off) * 1.1; } else { S.turning = 0; S.hip += off * e(11); } }
  S.turn += ((S.turning ? 1 : 0) - S.turn) * e(12); const H = S.hip, tw = angd(H, f.yaw), sh = sin(H), ch = cos(H), s1 = max(s, .9), fw = -(S.vx * sh + S.vz * ch) / s1, sd = (S.vx * ch - S.vz * sh) / s1, F = max(0, fw) ** 2, K = max(0, -fw) ** 2, side = sd * sd, rest = max(0, 1 - F - K - side);   // divided by at least .9 m/s: when somebody turns back the steps shrink and grow again, and do not flip over
  const af = clamp(-(S.ax * sh + S.az * ch) * .011, -.16, .16), as = clamp((S.ax * ch - S.az * sh) * .011, -.14, .14);

  // ---------- the steps
  const run = step(2.4, 4.9, s) * (1 - low), k = S.k += (min(1, s / 1.1) - S.k) * e(12), long = (F * (1.15 + .06 * s + .046 * s * s) + side * (.85 + .19 * s) + K * (.9 + .2 * s) + rest * .9) * mix(1, .74, low), stride = max(.42, long * max(.4, k)), Ls0 = (F * mix(.74, .84, run) + side * .5 + K * .6 + rest * .5) * mix(1, .8, low) * k, D = clamp(Ls0 / stride, .24, .62), Ls = stride * D * min(1, k * 1.2);
  S.ph = (S.ph + (s * dt / stride) * (1 - S.air * .85) + S.turn * (1 - mv) * dt * 2 + 1) % 1; const on = .13 * F - .34 * K, tip = -(mix(.55, .92, run) * F + .3 * side + .12 * K) * k, roll = q => q < 0 ? [-.12 * cos(q) - ankle * sin(q) + .12, ankle * cos(q) - .12 * sin(q)] : [.05 * cos(q) - ankle * sin(q) - .05, ankle * cos(q) + .05 * sin(q)];
  const lift = (mix(.07, .27 + .07 * spr, run) * F + .1 * side + .1 * K) * k * mix(1, .8, low), bob = cos((S.ph - D / 2) * 4 * PI) * k, beat = cos((S.ph - D / 2) * 2 * PI) * k, still = 1 - k, breath = sin(now * 1.7 + H) * .004;

  // ---------- pelvis and chest
  const lean = (.05 * run + .1 * spr) * fw + af + .1 * low, sink = .028 + .03 * run + .36 * low - S.d * (1 - low * .5), tilt = as * .7 + sd * .05 * run;
  h.set(-beat * mix(.02, .012, run) * (1 - fall), y0 - (sink - breath) + bob * mix(.012, -.03, run) + S.air * .02, .02 * low + (af + lean) * -.05);
  if (dn > 0) { h.y = mix(h.y, .135, fall) + sin(clamp((dn - .86) / .14, 0, 1) * PI) * .02; h.z = mix(h.z, .5, step(.05, .95, dn)); }
  rot(qp, mix(-lean, 1.42, lie), beat * mix(.06, .13, run) * F, mix(-tilt + beat * .035, .05, lie)); B[HIP].position.copy(h); B[HIP].quaternion.copy(qp);
  const crouchLean = .2 * low, cl = (.07 + .05 * run + .2 * spr) * mix(.35, 1, max(0, fw)) + af * .9 + crouchLean + (1 - F) * .03; rot(qc, f.pitch * .6 - cl + S.rec * .022 - S.jolt * .2 + S.d * .9, tw - .16 * (1 - spr) - beat * mix(.05, .1 + .1 * spr, run), -tilt * 1.1 - S.jolt * .12 + beat * .02);
  if (lie > 0) qc.slerp(rot(ql, 1.5, .1, .06), lie); B[SPINE].quaternion.copy(qi.copy(qp).invert()).multiply(qc);
  // the eyes stay on the target, the cheek goes to the gun
  rot(qt, f.pitch * .95 - .02 * spr + S.jolt * .12, tw - .04 + beat * .02 * spr, -(.09 + .1 * S.zoom) * (1 - spr)); if (lie > 0) qt.slerp(rot(ql, 1.32, .5, .1), lie); B[HEAD].quaternion.copy(qi.copy(qc).invert()).multiply(qt);

  // ---------- legs
  for (const q of [0, 1]) {
    const m = q ? 1 : -1, u = (S.ph + q * .5) % 1, T = J[THIGH + q], A = J[SHIN + q], C = J[FOOT + q], front = Ls * mix(.5, .43, run * F); let along, y, w = 0, tilt = 0;
    if (u < D) { const t = u / D; tilt = on * (1 - step(0, .25, t)) + tip * step(.45, 1.02, t) ** 1.3; along = front - Ls * t; y = 0; }
    else { w = (u - D) / (1 - D); const v = -.6 * min(2, (1 - D) / D), w2 = w * w, w3 = w2 * w; along = front - Ls + Ls * (3 * w2 - 2 * w3 + v * (w3 - 2 * w2 + w) + v * .5 * (w3 - w2)); y = lift * sin(PI * w ** mix(1, .72, F * run)) + (F * run * .05) * sin(PI * w); tilt = mix(mix(tip, -mix(.3, 1.25, run) * F * k - .22 * (1 - F) * k, step(0, .3, w)), on, step(.35, .95, w)); }
    // where this foot belongs when nobody is walking: left one in front, a little apart; wide and staggered when crouched; wide when stepping sideways
    const wide = mix(mix(.13, .085, k * F), .2, side * k) + .03 * low, stag = (q ? -.11 : .13) * mix(1, .25, k) + (q ? -.17 : .13) * low * mix(1, .45, k), small = S.turn * (1 - mv) * .06 * max(0, sin(u * 2 * PI)); tilt += (q ? -.62 : 0) * low * mix(1, .4, k);
    let fx = m * wide + sd * along + (q ? 0 : .01), fz = stag + fw * along, turnOut = m * mix(.24, .06, k) * (q ? -1.15 : -.35), fy = y + small; const tuck = clamp(1 - abs(S.vy) / 5, .15, 1), air = S.air; if (air > .01) { fx = mix(fx, m * .12, air * .7); fz = mix(fz, q ? -.2 : .14, air * .75); fy = mix(fy, (q ? .1 : .2) * tuck + .03, air); tilt = mix(tilt, -.55, air * .8); }
    if (dn > 0) { fx = mix(fx, q ? .2 : -.17, lie); fz = mix(fz, q ? .33 : .06, lie); fy = mix(fy, 0, step(0, .3, dn)); tilt = mix(tilt, q ? .95 : .04, lie); turnOut = mix(turnOut, q ? -.5 : .15, lie); }
    const o = roll(tilt); t3.set(fx, fy + o[1], -(fz + o[0])); HERE.set(T[0] - J[0][0], T[1] - J[0][1], T[2] - J[0][2]).applyQuaternion(qp).add(h); pole.set(m * (.1 + .16 * low + .12 * side), .12 + lie * 2, -1); const bend = reach(HERE, t3, hypot(T[1] - A[1], T[2] - A[2]), hypot(A[1] - C[1], A[2] - C[2]), pole, -1, qt);
    B[THIGH + q].quaternion.copy(qi.copy(qp).invert()).multiply(qt); B[SHIN + q].quaternion.setFromAxisAngle(X.set(1, 0, 0), bend); qf.copy(qt).multiply(B[SHIN + q].quaternion).invert(); B[FOOT + q].quaternion.copy(qf).multiply(rot(ql, tilt, turnOut, 0));
  }

  // ---------- the gun, in the space of the chest, and the hands on it
  const SP = J[SPINE], ld = f.loading > 0 ? sin(PI * clamp(f.loading, 0, 1)) ** .6 : 0, sway = beat * .012 * (1 - S.zoom * .7), z = S.zoom;
  g3.set(mix(mix(.098, .07, z), .03 + beat * .025, spr) + sway, mix(mix(1.375, 1.468, z), 1.2, spr) + (bob * -.008 - S.d * .25 + S.air * .02) - ld * .06, mix(mix(-.3, -.27, z), -.27, spr) + S.rec * .024);
  rot(qg, mix(f.pitch + S.rec * .03 - S.jolt * .25, f.pitch * .3 - .5, spr) + ld * .3 + sin(now * 1.7) * .004, mix(tw, tw + .95 + beat * .1, spr) + sway * .8, mix(-.02, .25, spr) - ld * .45); qg.premultiply(qi.copy(qc).invert());
  if (lie > 0) { g3.lerp(HERE.set(.43, 1.2, .03), lie); qg.slerp(rot(ql, -1.35, -.45, 1.2), lie); } gun.position.set(g3.x - SP[0], g3.y - SP[1], g3.z - SP[2]); gun.quaternion.copy(qg);
  for (const q of [0, 1]) {
    const m = q ? 1 : -1, T = J[ARM + q], A = J[FORE + q]; t3.set(q ? .005 : -.033, q ? -.053 : -.045, q ? .055 : -.105).applyQuaternion(qg).add(g3);
    if (!q && ld > 0) { const l = f.loading, belt = step(0, .22, l) * (1 - step(.34, .55, l)), top = step(.34, .55, l) * (1 - step(.8, 1, l)); t3.lerp(HERE.set(-.2, 1.03, -.13), belt); if (top) t3.lerp(HERE.set(-.03, .25 + .02 * sin(l * 60), -.03).applyQuaternion(qg).add(g3), top); }
    if (!q && lie > 0) t3.lerp(HERE.set(-.55, 1.5, .06), lie); HERE.set(T[0], T[1], T[2]); pole.set(m * mix(q ? .7 : .45, 1, lie), mix(-1, -.2, lie), mix(q ? .4 : -.05, .25, lie)); const bend = reach(HERE, t3, hypot(A[0] - T[0], A[1] - T[1]), .345, pole, 1, qt); B[ARM + q].quaternion.copy(qt); B[FORE + q].quaternion.copy(rot(ql, bend, m * (q ? .15 : .5), 0));
  }
  body.rotation.order = 'YXZ'; body.rotation.set(0, H, 0); return S;
}
