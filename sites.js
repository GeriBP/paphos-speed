// Places that are newer than the map data: the sand round Antasia and the grounds of the Soho Resort, whose master plan
// (46,000 m², two slab towers along Poseidonos Avenue, a pavilion between them, twenty villas round the edge) replaces what the map still shows.
export const SD = [.614, .789], SF = [-.789, .614];                        // along the avenue (south-east) and towards it
export const soho = (a, o) => [479 + SD[0] * a + SF[0] * o, 1716 + SD[1] * a + SF[1] * o];   // metres along / towards the avenue from the middle of the west tower
export const inSoho = (x, z) => { const a = (x - 479) * SD[0] + (z - 1716) * SD[1], o = (x - 479) * SF[0] + (z - 1716) * SF[1]; return a > -44 && a < 118 && o > -72 && o < 90; };
export const GONE = new Set([8615, 4534, 4535, 4537, 4538, 10347]);                     // cleared for the plaza
export const VILLAS = [4545, 4546, 4547, 4548, 4569, 4570, 4571, 4572, 4573, 4574, 4575, 4576, 4577, 4578, 4579, 4581, 4582, 4584, 4592, 4594];
const area = (k, P) => { const f = [k]; let a = 0, b = 0; for (const p of P) { const x = Math.round(p[0] * 10), z = Math.round(p[1] * 10); f.push(x - a, z - b); a = x; b = z; } return f; };
const box = (a0, a1, o0, o1) => [[a0, o0], [a1, o0], [a1, o1], [a0, o1]].map(p => soho(...p));
export function siteAreas(W) {
  const u = [.518, .855], n = [-.855, .518]; W.areas.push(area(5, [[-60, 3], [0, 3], [66, 3], [104, 3], [104, 46], [66, 46], [20, 46], [-60, 46]].map(([s, o]) => [250.5 + u[0] * s + n[0] * o, 1743 + u[1] * s + n[1] * o])));
  W.areas.push(area(1, box(-44, 118, -72, 90)), area(6, box(52, 112, 21, 44)));
  for (let r = 0; r < 3; r++) for (let a = 55; a < 110; a += 2.6) { const k = Math.round(a * 7 + r * 31) % 11; if (k < 2) continue; const p = soho(a, [24, 33.4, 41.6][r]); W.parked.push([Math.round(p[0] * 10), Math.round(p[1] * 10), Math.round(Math.atan2(SF[1], SF[0]) * 100), k % 8]); }
}
