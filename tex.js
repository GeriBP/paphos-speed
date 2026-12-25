// Seamless pictures for ground and walls (painted by art/textures.py), shared by all materials through patch() in world.js.
import * as THREE from 'three';
const blank = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
export const TEX = { tAsph: { value: blank(128, 128, 128) }, tSoil: { value: blank(150, 130, 100) }, tSoilN: { value: blank(128, 128, 128) }, tGrass: { value: blank(80, 110, 40) }, tWall: { value: blank(128, 128, 128) }, tNoise: { value: blank(128, 128, 128) }, tWater: { value: blank(128, 128, 128) } };
const FILES = { tAsph: 'asphalt', tSoil: 'soil', tSoilN: 'soil_n', tGrass: 'grass', tWall: 'wall', tNoise: 'noise', tWater: 'water' }, COLOUR = ['tSoil', 'tGrass'];
export function loadTextures(phone) {
  return Promise.all(Object.entries(FILES).map(([k, f]) => new Promise(done => { const i = new Image(); i.onerror = () => done(); i.onload = () => { let s = i; if (phone && i.width > 512) { s = document.createElement('canvas'); s.width = s.height = 512; s.getContext('2d').drawImage(i, 0, 0, 512, 512); } const t = new THREE.Texture(s); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = phone ? 4 : 8; t.flipY = false; if (COLOUR.includes(k)) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; TEX[k].value = t; done(); }; i.src = `./tex/${f}.webp`; })));
}
export const TEXF = `uniform sampler2D tAsph,tSoil,tSoilN,tGrass,tWall,tNoise,tWater;
float h21(vec2 p){p=mod(p,431.);p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){return clamp((texture2D(tNoise,p*.13).r-.5)*1.25+.5,0.,1.);}
vec3 vn3(vec2 p){return texture2D(tNoise,p*.13).rgb;}
vec3 tilt(vec3 n,vec2 d){vec3 w=(vec4(n,0.)*viewMatrix).xyz;return normalize((viewMatrix*vec4(normalize(w+vec3(d.x,0.,d.y)),0.)).xyz);}
`;
