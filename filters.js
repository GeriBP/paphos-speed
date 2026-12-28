// Filters: the last step of the picture, which pushes its colours the way a photo filter does. The world and its light stay the same. post.js uses `look`.
// lo, hi: the tint of dark and of bright parts. lift: what is added to black (a faded print). con: contrast. sat: 0 grey, 1 as it is. vig: dark corners. glow: how far bright things shine
import * as THREE from 'three';
export const FILTERS = {
  none: { name: 'Original' },
  gold: { name: 'Golden hour', lo: [1.04, .98, .80], hi: [1.24, 1.13, .84], lift: [.02, .012, 0], con: .6, sat: .8, vig: .85, glow: 3 },
  street: { name: 'Street night', lo: [.74, 1.06, 1.12], hi: [1.04, 1.08, .96], lift: [0, .022, .032], con: .55, sat: 1.15, vig: 1, glow: 3.2 },
  steel: { name: 'Steel', lo: [.92, 1, 1.08], hi: [1.08, 1.08, 1.05], lift: [.004, .008, .014], con: .75, sat: .42, vig: .85, glow: 2 },
  arcade: { name: 'Arcade', lo: [.98, .96, 1.08], hi: [1.06, 1.02, .98], lift: [0, 0, .01], con: .45, sat: 1.42, vig: .45, glow: 2 },
  tape: { name: 'Old video', lo: [1.04, .96, 1.06], hi: [1.03, 1.02, .93], lift: [.05, .042, .06], con: .12, sat: .84, vig: .8, glow: 2.8 },
};
export const look = { on: 0, lo: new THREE.Vector3(), hi: new THREE.Vector3(), lift: new THREE.Vector3(), p: new THREE.Vector4(0, 1, 0, 1) };
export function setFilter(id) { const f = FILTERS[id]; look.on = f?.lo ? 1 : 0; if (!look.on) { look.p.set(0, 1, 0, 1); return; } look.lo.set(...f.lo); look.hi.set(...f.hi); look.lift.set(...f.lift); look.p.set(f.con, f.sat, f.vig, f.glow); }
