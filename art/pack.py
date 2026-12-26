# packs the output of sky.c into sky.json (tables) and clouds_<time>.webp (colour above, opacity below)
import numpy as np, json, base64, sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
SET = {  # tint of the light, glow of the town at the horizon, thickness of the air, night, strength of lamps, ambient fill, exposure
 'day': dict(tint=[1, 1, 1], add=[0, 0, 0], air=1.0, night=0, lamps=0, fill=1.0, ex=.74),
 'sunset': dict(tint=[1.0, .92, .95], add=[0, 0, 0], air=1.5, night=.35, lamps=.5, fill=1.75, ex=.98),
 'night': dict(tint=[.42, .60, 1.0], add=[.011, .0075, .005], air=1.2, night=1, lamps=1, fill=1.1, ex=2.6)}
J = {}
for k, s in SET.items():
    j = json.load(open(f'{src}/{k}.sky.json')); L = np.fromfile(f'{src}/{k}.sky.f32', 'f4').reshape(128, 128, 3)
    C = np.fromfile(f'{src}/{k}.cloud.rgba', 'u1'); W = 4096 if C.size == 4096 * 768 * 4 else 2048; C = C.reshape(-1, W, 4)
    I = np.concatenate([C[..., :3], np.repeat(C[..., 3:], 3, 2)]); Image.fromarray(I).save(f'{out}/clouds_{k}.webp', quality=95, method=6, use_sharp_yuv=True)
    J[k] = {**j, **s, 'lut': base64.b64encode(L.astype('<f2').tobytes()).decode()}
json.dump(J, open(f'{out}/sky.json', 'w'))
