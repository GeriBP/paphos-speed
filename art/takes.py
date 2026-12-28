# Packs recorded sounds into audio/takes.bin, one file that sound.js loads. Sounds that are not in it are the ones of sfx.js.
#   python art/takes.py <library folder of JuiceSfxAi>          needs numpy, scipy and soundfile 0.12 or newer
# audio/takes.bin is not in git: most of the recordings were made with ElevenLabs, whose terms allow them inside a game but not as files of their own (see CREDITS.md).
# The file: 4 bytes with the length of the list, the list as JSON, one MP3. In the MP3 a click comes first, because some browsers put silence in front of an MP3 and others don't.
import io, json, os, struct, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt, sosfiltfilt
R, HERE = 44100, os.path.dirname(os.path.abspath(__file__)); LIB = sys.argv[1]
ATOMS = json.load(open(LIB + '/manifest.json', encoding='utf-8'))['atoms']; USED = set()
rng, db, s = np.random.default_rng(7), lambda g: 10 ** (g / 20), lambda t: int(round(t * R))


def rec(name, take, a=0, b=None):                                      # seconds a to b of one recording, both channels in one
    q = next(q for q in ATOMS[name]['takes'] if q['take'] == take); x, r = sf.read(LIB + '/' + q['file'], always_2d=True); USED.add(q['file'])
    if q['rejected']: raise SystemExit(f'{name} t{take} was rejected in the library')
    x = x.mean(1); x = resample_poly(x, 147, 160) if r == 48000 else x; assert r in (R, 48000); return x[s(a):None if b is None else s(b)]


def env(x, t): n = max(1, s(t)); c = np.cumsum(np.pad(x * x, (n - n // 2, n // 2))); return np.sqrt(np.maximum(c[n:] - c[:-n], 0) / n + 1e-14)      # the loudness around every moment
def shelf(x, g): return x + (db(g) - 1) * sosfiltfilt(butter(1, 230, 'low', fs=R, output='sos'), x)            # less of what a small speaker can't play
def begin(x, k=-24): e = env(x, .002); i = max(0, int(np.argmax(e > e.max() * db(k))) - s(.0015)); x = x[i:].copy(); x[:44] *= np.linspace(0, 1, 44); return x
def end(x, d, f=.35): x = x[:s(d)].copy(); n = int(len(x) * f); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; return x
def swell(x, at, d): i = int(np.argmax(env(x, .06))); x = np.concatenate([np.zeros(max(0, s(at) - i)), x[max(0, i - s(at)):]])[:s(d)]; n = s(at * .6); x[:n] *= np.linspace(0, 1, n) ** 2; return end(x, d, .5)      # loudest at second at
def mix(*L): out = np.zeros(max(len(x) + s(t) for x, g, t in L)); [out.__setitem__(slice(s(t), s(t) + len(x)), out[s(t):s(t) + len(x)] + x / abs(x).max() * db(g)) for x, g, t in L]; return out
def hit(name, take, d, a=0, b=None, low=-6, k=-14): return end(shelf(begin(rec(name, take, a, b), k), low), d)      # k: how loud it has to be to count as the start

def breath(name, take, a=.05, d=.55):                                  # air let go by a turbo: it swells for a moment, then sinks and gets duller. Starting or ending at once it would be a bang
    x = rec(name, take, a, a + d); t = np.arange(len(x)) / R; f = lambda hz: sosfiltfilt(butter(1, hz, 'low', fs=R, output='sos'), x); w = np.exp(-t / .12); x = f(7000) * w + f(2300) * (1 - w); x = sosfilt(butter(2, 450, 'high', fs=R, output='sos'), x)
    return end(x * np.sin(np.pi / 2 * np.clip(t / .03, 0, 1)) ** 2 * np.exp(-np.maximum(0, t - .07) / .13), d, .3)


# loops
def even(x, k=.8): return x / env(x, .16) ** k                         # the same loudness all the way
def chain(parts, f=.18):
    out, n = parts[0], s(f); t = np.linspace(0, 1, n)
    for p in parts[1:]: out = np.concatenate([out[:-n], out[-n:] * np.sqrt(1 - t) + p[:n] * np.sqrt(t), p[n:]])
    return out
def tone(x): return sosfiltfilt(butter(2, 420, 'high', fs=R, output='sos'), x)           # without the rumble of the car
def close(x, f=.25): m = s(f); n = len(x) - m; o = x[:n].copy(); t = np.arange(m) / m; o[:m] = x[:m] * np.sqrt(t) + x[n:] * np.sqrt(1 - t); return o
def closetone(x, lo, hi, w=.03):                                       # a held note: joined where the waves fit
    w = s(w); a = x[:w]; L = max(range(s(lo), min(s(hi), len(x) - w)), key=lambda i: np.dot(a, x[i:i + w]) / np.linalg.norm(x[i:i + w])); t = np.arange(w) / w; o = x[:L].copy(); o[:w] = x[:w] * t + x[L:L + w] * (1 - t); return o
def grains(src, d, n):                                                 # many short pieces of a few recordings, laid around a circle, so it has no seam
    out = np.zeros(s(d))
    for _ in range(n):
        x = src[rng.integers(len(src))]; m = s(rng.uniform(.05, .15)); e = env(x, .05)[:len(x) - m]; i = rng.choice(len(e), p=e / e.sum()); np.add.at(out, (np.arange(m) + rng.integers(len(out))) % len(out), x[i:i + m] / e.max() * np.hanning(m) * db(rng.uniform(-7, 2)))
    return out


# What is in the pack. The number is how loud a take is: the loudest 60 ms above 200 Hz in dB, for a loop all of it. It is what the sounds of sfx.js measure, so the mix fits both.
ONE = {
    'bump': (-16.5, lambda: [mix((hit('veh_car_door', d, .3, .1), 0, 0), (hit('mat_plastic_break', p, .24, pa), -4, 0), (hit('mat_metal_sheet_hit_light', m, .16), -13, 0)) for d, p, pa, m in [(4, 3, 0, 16), (3, 1, .08, 13), (1, 3, .03, 10), (2, 1, .1, 3)]]),
    'crunch': (-9.4, lambda: [mix((hit('veh_car_crash', c, d, low=-3), 0, 0), (hit('crash_metal_sheet', m, .6), -7, .01)) for c, m, d in [(3, 6, .95), (4, 2, 1.1), (1, 4, .95), (2, 6, 1)]]),
    'glass': (-12.8, lambda: [hit('mat_pane_break', 2, 1.1), hit('mat_pane_break', 3, 1), hit('mat_pane_break', 4, 1), hit('break_glass', 1, .7)]),
    'splash': (-16.7, lambda: [hit('elm_splash_big', 4, 1.5), hit('elm_splash_big', 2, 1.3), hit('elm_splash_big', 1, 1.3, .14)]),
    'whoosh': (-10.9, lambda: [swell(shelf(rec(n, t), -9), .24, .75) for n, t in [('veh_car_passby', 2), ('veh_car_passby', 1), ('whoosh_passby', 8), ('whoosh_passby', 1)]]),
    'shift': (-17.3, lambda: [hit('mac_gear_clunk', 1, .22), hit('mac_gear_clunk', 2, .24), hit('mac_gear_clunk', 3, .22), hit('act_lever_wood', 3, .22, .18)]),
    'step': (-21.1, lambda: [hit('step_concrete_sneaker', 3, .2), hit('step_concrete_sneaker', 8, .2), hit('step_concrete_sneaker', 12, .22), hit('step_concrete', 5, .09), hit('step_concrete', 2, .2, .04)]),
    'soft': (-15.1, lambda: [hit('step_gravel_sneaker', t, .3) for t in (12, 9, 4)] + [hit('step_gravel_boot', t, .28) for t in (5, 7)]),
    'open': (-16.4, lambda: [mix((hit('act_door_unlock', 2, .25, .15), 0, 0), (hit('mac_breaker', 2, .12), -5, .09)), mix((hit('act_door_unlock', 2, .25, .15), -2, .02), (hit('mac_breaker', 3, .12), 0, 0))]),
    'shut': (-15.3, lambda: [hit('veh_car_door', t, .42, .1, low=-9) for t in (1, 2, 3, 4)]),
    'click': (-19.5, lambda: [hit('click_plastic', t, .06) for t in (8, 5, 6)]),
    'up': (-12, lambda: [swell(shelf(rec('ui_whoosh_paper', t), -9), .07, .2) for t in (6, 2)]),
    'down': (-10.5, lambda: [swell(shelf(rec('swipe_air', t), -9), .05, .2) for t in (1, 21)]),
    'bird': (-5.5, lambda: [end(rec('cre_songbird_idle', t), 2.3, .15) for t in (3, 2)] + [end(rec('cre_songbird_idle', 4), 1.5, .2)] + [end(rec('cre_songbird_alert', t), 1, .2) for t in (2, 4)]),
    'start': (-12.9, lambda: [end(shelf(begin(rec('mac_engine_start', 2)), -4), .95, .14)]),
    'bov': (-24, lambda: [breath('burst_air', t) for t in (16, 3, 9, 2)]),
    'shutter': (-15, lambda: [hit('ui_shutter', t, .16) for t in (8, 3)]),
}
LOOP = {
    'squeal': (-14, lambda: close(even(tone(chain([rec('veh_car_skid', 1, .2, 1.62), rec('veh_car_skid', 3, .22, 1.7)]))))),
    'gravel': (-16, lambda: even(grains([rec('crunch_gravel', t) for t in (2, 3, 8, 5)] + [rec('step_gravel_boot', t, 0, .3) for t in (5, 7)], 3, 260), .4)),
    'scrape': (-14.1, lambda: close(even(chain([rec('mat_metal_sheet_scrape', 1, .2, 1.4), rec('mat_metal_beam_scrape', 4, .25, 1.6), rec('mat_metal_sheet_scrape', 3, .2, 1.5)])))),
    'waves': (-15.6, lambda: close(rec('wx_waves_beach', 2), 1)),
    'night': (-14, lambda: close(chain([rec('cre_crickets', 3, .1), rec('cre_crickets', 4, 1.45)]), .3)),
    'horn': (-14, lambda: closetone(rec('veh_horn_car', 4, .06, .56), .3, .45)),
}
hp = lambda x: sosfilt(np.vstack([butter(2, 200, 'high', fs=R, output='sos')] * 2), x); rms = lambda x: np.sqrt((x * x).mean() + 1e-14)
def loud(x): x = hp(x); n = s(.06); return rms(x) * np.sqrt(len(x) / n) if len(x) <= n else max(rms(x[i:i + n]) for i in range(0, len(x) - n + 1, 200))
low = butter(2, 45, 'high', fs=R, output='sos')

out, index, at = [np.zeros(s(.2))], {}, s(.2); CLICK = s(.06); out[0][CLICK] = .95           # the click is looked for in the first 0.15 s
def put(x, loop, level):                                               # a loop gets a piece of itself before and after, so that the MP3 fits at the seam
    global at
    x = x * db(level) / (rms(hp(x)) if loop else loud(x)); c = max(1e-9, (5.5 if loop else 9) * db(level)); x = c * np.tanh(x / c); g = abs(x).max() / .89; m = s(.06); y = np.concatenate([x[-m:], x, x[:m]]) if loop else np.concatenate([np.zeros(s(.004)), x, np.zeros(s(.05))]); o = at + (m if loop else s(.004)); out.append(y / g); at += len(y); return [o, len(x), round(float(g), 4)]
for k, (level, f) in ONE.items(): index[k] = [put(sosfilt(low, x), False, level) for x in f()]
for k, (level, f) in LOOP.items(): q = f(); index[k] = put(sosfiltfilt(low, np.tile(q, 3))[len(q):2 * len(q)], True, level)
x = np.concatenate(out + [np.zeros(s(.1))]); b = io.BytesIO(); sf.write(b, x, R, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=.35); mp3 = b.getvalue()

y, r = sf.read(io.BytesIO(mp3)); d = int(np.argmax(abs(y[:s(.15)]))) - CLICK; y = y[max(0, d):]; n = min(len(x), len(y)); e = rms(x[:n] - y[:n]) / rms(x[:n]); assert r == R and e < .25, (r, d, e)
L = json.dumps({'click': CLICK, 'rate': R, 'takes': index}, separators=(',', ':')).encode(); L += b' ' * (-len(L) % 4); os.makedirs(HERE + '/../audio', exist_ok=True); open(HERE + '/../audio/takes.bin', 'wb').write(struct.pack('<I', len(L)) + L + mp3)
print(f'audio/takes.bin: {len(ONE)} sounds with {sum(len(v) for k, v in index.items() if k in ONE)} takes, {len(LOOP)} loops, {len(x) / R:.0f} s, {(len(L) + len(mp3)) / 1e6:.2f} MB, from {len(USED)} recordings; the MP3 differs by {20 * np.log10(e):.0f} dB and starts {d} samples late')
