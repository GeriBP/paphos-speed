// How driving feels. The camera hangs back when the car pulls and closes in when it brakes, jolts as a gear goes in, leans into bends and trembles at speed.
// The lens opens with the pull, and the road runs past in long streaks. All of it follows the car's own figures (physics.js), so a quicker car feels quicker.
// With "Speed effect" off, or when the system asks for less motion, nothing here does anything.
import * as THREE from 'three';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// a weight on a spring. w: how fast it answers, z: below 1 it swings past and comes back. Small steps, so it moves the same at every frame rate
const spring = (w, z) => { const q = { x: 0, v: 0, to(dt, t) { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { q.v += ((t - q.x) * w * w - 2 * z * w * q.v) * h; q.x += q.v * h; } return q.x; }, rest() { q.x = q.v = 0; } }; return q; };
const pull = spring(7, .5), lean = spring(6, .7), nod = spring(13, .4), lens = spring(6, .75), all = [pull, lean, nod, lens];
let car = null, gear = 0, hit = 0, nos = 0, jolt = 0, t = 0, went = 0; const wave = (f, p) => Math.sin(t * f + p) * .5 + Math.sin(t * f * 1.71 + p * 2.3) * .3 + Math.sin(t * f * 2.63 + p * 3.7) * .2;
// back: metres the chase camera stays further behind. fov: degrees to add
export const feel = { back: 0, fov: 0, side: 0, roll: 0, pitch: 0, x: 0, y: 0 };
// for post.js: m turns a place in the world into metres to the right of the car, above the road and along the way you came; k: how strong the streaks are
export const road = { m: new THREE.Matrix4(), k: 0 };
// s: the car you are in. A friend's car has only some of the fields
export function feelCar(dt, s, on) {
  if (!on || !s) { car = null; road.k = jolt = 0; for (const q of all) q.rest(); for (const k in feel) feel[k] = 0; return feel; }
  if (car !== s) { car = s; gear = s.gear || 0; hit = nos = jolt = 0; for (const q of all) q.rest(); }
  t += dt; const v = s.speed || 0, fast = clamp((v - 20) / 40, 0, 1), bend = clamp((v - 14) / 36, 0, 1), ax = clamp(s.ax || 0, -11, 11), side = clamp((s.r || 0) * (s.vx || 0), -11, 11) * bend,          // bend: in town the camera stays level in a turn, it only leans when you are quick
     no = s.nosOn || 0, h = s.hit || 0;
  if ((s.gear || 0) > gear && v > 4) { pull.v -= 3.2; nod.v -= .16; lens.v -= 14; } gear = s.gear || 0;       // the push stops for a moment, then comes back
  if (no > .1 && nos <= .1) { pull.v += 5; lens.v += 45; } nos = no;
  if (h > hit + .12) { jolt = Math.max(jolt, Math.min(1, h)); nod.v -= .9 * jolt; lean.v += (Math.sin(t * 97) > 0 ? 1 : -1) * .5 * jolt; pull.v -= 5 * jolt; } hit = h; jolt *= Math.exp(-dt * 5);
  feel.back = clamp(pull.to(dt, ax * (ax > 0 ? .13 : .1) + no * .5 - fast * .9), -2.1, 1.9);
  feel.fov = lens.to(dt, ax * (ax > 0 ? .75 : .6) + no * 9 + fast * 3 - 4 * clamp(1 - v / 14, 0, 1));
  const rough = s.onRoad === false ? clamp(v / 22, 0, 1) * .0055 : 0, a = fast * fast * .0026 + no * .0035 + rough + jolt * .022;
  feel.roll = lean.to(dt, side * .0026) + wave(31, 1) * a; feel.pitch = nod.to(dt, ax * .0021) + wave(37, 4) * a; feel.side = side * .018; feel.x = wave(29, 2) * a * 2.2; feel.y = wave(41, 6) * a * 3;
  went = (went + v * dt) % 4096; const th = v > 5 && s.wx !== undefined ? Math.atan2(-s.wx, -s.wz) : s.th, sn = Math.sin(th), cs = Math.cos(th);
  road.m.set(cs, 0, -sn, -cs * s.x + sn * s.z, 0, 1, 0, -(s.y || 0), -sn, 0, -cs, sn * s.x + cs * s.z + went, 0, 0, 0, 1); road.k = clamp((v - 15) / 35, 0, 1) * .8;
  return feel;
}
// after the camera has been placed. cab: from inside the car or on the bonnet there is little room to move
export function feelCam(cam, cab) { const p = cab ? .12 : 1, r = cab ? .7 : 1; cam.translateX((feel.side + feel.x) * p); cam.translateY(feel.y * p); cam.rotateZ(feel.roll * r); cam.rotateX(feel.pitch * r); }
// how many frames long the shutter stays open: a fixed time, so that the smear is as long at 144 pictures a second as at 40
export const shutter = (dt, v) => Math.min(3, .022 * clamp((v - 9) / 34, 0, 1) / Math.max(dt, 1 / 240));
