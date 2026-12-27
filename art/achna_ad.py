# The billboard at the small roundabout: tex/achna.webp. Needs two pictures of the same view, with the car and without it (tests/gfx.js), and Saira Condensed Black
#   python art/achna_ad.py car.png empty.png SairaCondensed-Black.ttf
import sys
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont
car, bg = [Image.open(f).convert('RGB') for f in sys.argv[1:3]]
box = (240, 200, 2040, 1100); car, bg = car.crop(box), bg.crop(box)
W, H = 1536, 768; car, bg = car.resize((W, H), 1), bg.resize((W, H), 1)
# speed: everything behind the car is smeared sideways, the car stays sharp
m = ImageChops.difference(car, bg).convert('L').point(lambda v: 255 if v > 14 else 0).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1.2))
smear = bg.resize((W // 24, H), 4).resize((W, H), 3)
im = Image.composite(car, Image.blend(bg, smear, .85), m); im = ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(1.5)).enhance(1.15)
S = 2; o = Image.new('RGBA', (W * S, H * S)); d = ImageDraw.Draw(o); P = lambda *p: [(x * S, y * S) for x, y in p]
RED, YEL, INK = (224, 18, 27), (255, 212, 0), (13, 16, 22); F = lambda n: ImageFont.truetype(sys.argv[3], n * S)
# slanted colours along the top and at the lower left, where the way goes
d.polygon(P((0, 0), (1010, 0), (900, 330), (0, 330)), RED); d.polygon(P((1010, 0), (1040, 0), (930, 330), (900, 330)), YEL)
d.polygon(P((0, 330), (640, 330), (494, 768), (0, 768)), INK); d.polygon(P((640, 330), (670, 330), (524, 768), (494, 768)), YEL)
def text(s, x, y, w, n, c):
    f = F(n); b = f.getbbox(s); t = Image.new('L', (b[2] + 8, b[3] + 8)); ImageDraw.Draw(t).text((0, 0), s, 255, f); t = t.crop(t.getbbox()); t = t.resize((w * S, int(n * S * .74)), 1); sh = int(t.height * .16); q = Image.new('L', (t.width + sh, t.height)); q.paste(t); q = q.transform(q.size, 0, (1, .16, -sh, 0, 1, 0), 3); o.paste(c + (255,), (x * S, y * S), q)
text('ACHNA', 40, 26, 850, 232, (255, 255, 255)); text('SPEEDWAY', 40, 226, 780, 116, YEL)
d.polygon(P((44, 520), (220, 366), (220, 462), (470, 462), (438, 578), (220, 578), (220, 674)), YEL)
text('PAPHOS POINT', 60, 690, 380, 70, (255, 255, 255))
for i in range(40):
    for j in range(2): d.rectangle(P((540 + i * 26, 716 + j * 26), (566 + i * 26, 742 + j * 26)), (255, 255, 255) if (i + j) % 2 else INK)
o = o.resize((W, H), 1); im.paste(o, (0, 0), o); im.save('tex/achna.webp', quality=82, method=6)
