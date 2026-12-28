// Draws the street map of the loading screen: tex/map.webp, and tex/map-lit.webp with the streets in gold. Run by hand after roads.json or the coast change:
//   node art/loadmap.js          (needs Playwright, see AGENTS.md; CHROME=/path/to/chrome uses your own browser)
// The places in #loadM of index.html and the castle in style.css (#loadM .lit) are parts of this frame: moving it moves them.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(root, f + '.json'))), roads = read('roads'), land = read('terrain'), N = roads[1];
const X = -3300, Z = -1600, W = 5973, H = 3360, WIDE = 2560;                  // the frame in metres, with open sea on the left for the words, and the width of the pictures
const line = a => { const o = [[a[0] / 10, a[1] / 10]]; let x = a[0], z = a[1]; for (let i = 2; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; o.push([x / 10, z / 10]); } return o; };
const path2 = p => 'M' + p.map(q => q.map(Math.round).join(' ')).join('L'), kinds = ['', '', ''];
for (const r of roads.slice(2)) {
  const [a, b, c] = r; if (c > 7) continue;                                    // no footpaths
  const p = [[N[a * 2] / 10, N[a * 2 + 1] / 10], ...(r.length > 6 ? line(r.slice(6)) : []), [N[b * 2] / 10, N[b * 2 + 1] / 10]];
  if (p.some(([x, z]) => x > X - 50 && x < X + W + 50 && z > Z - 50 && z < Z + H + 50)) kinds[c < 3 ? 0 : c < 5 ? 1 : 2] += path2(p);
}
const coast = land.slice(3 + land[0].nz).map(line).map(r => path2([...r, [9000, r.at(-1)[1]], [9000, r[0][1]]]) + 'Z').join('');     // the coast runs from north to south; the land lies east of it
const svg = streets => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X} ${Z} ${W} ${H}" width="${WIDE}" height="${WIDE * 9 / 16}" preserveAspectRatio="none" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M${X} ${Z}h${W}v${H}h${-W}Z" fill="#0a1730"/><path d="${coast}" fill="#10254a"/>${[2, 1, 0].map(k => `<path d="${kinds[k]}" stroke="${streets[k][0]}" stroke-width="${streets[k][1]}"/>`).join('')}</svg>`;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME }), g = await b.newPage();
  for (const [name, s, q] of [['map', svg([['#3a5a8c', 15], ['#2d4a78', 10], ['#243d66', 6]]), .82], ['map-lit', svg([['#ffd23e', 17], ['#ffd23e', 11], ['#d9b54a', 6.5]]), .62]]) {
    const u = await g.evaluate(async ([s, q]) => { const i = new Image(); i.src = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })); await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q); }, [s, q]);
    const d = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(path.join(root, 'tex', name + '.webp'), d); console.log(name, Math.round(d.length / 1024) + ' KB');
  }
  await b.close();
})();
