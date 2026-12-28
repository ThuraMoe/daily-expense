"""Deep forest background from the owner's photos, lit like the golden park photo.
python3 -I make-deep.py <upload-dir> <out.png>"""
import sys
from PIL import Image, ImageFilter, ImageEnhance
import numpy as np

U, out = sys.argv[1], sys.argv[2]
W, H = 780, 1688
ld = lambda n: Image.open(f'{U}/{n}-image.jpg').convert('RGB')
arr = lambda im: np.asarray(im).astype(float) / 255
img = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))

# ---- base: the waterfall jungle (mist, tall trees, rocks) ----
wf = ld('38fe8ffa')
# hide the people: cover them with the mist / rock right beside them
for (x0, y0, x1, y1, dx) in [(752, 1352, 822, 1402, -80), (895, 1350, 922, 1372, -40), (960, 1300, 995, 1356, 45)]:
    patch = wf.crop((x0 + dx, y0, x1 + dx, y1)); m = Image.new('L', patch.size, 0); m.paste(255, (4, 4, patch.size[0] - 4, patch.size[1] - 4))
    wf.paste(patch, (x0, y0), m.filter(ImageFilter.GaussianBlur(3)))
base = arr(wf.crop((0, 0, 1060, 2295)).resize((W, H), Image.LANCZOS))

# ---- the ruins forest canopy (IMG_1081) across the top, fading into the waterfall jungle ----
rn = arr(ld('52cc81df').resize((W, int(W * 2576 / 1449)), Image.LANCZOS))
yy, xx = np.mgrid[0:H, 0:W]
fade = np.clip((700 - yy) / 380, 0, 1) ** 1.2
# keep the waterfall where the ruins photo is just bright sky, so the haze stays
rl = rn[:H].mean(axis=2) if rn.shape[0] >= H else None
top = np.zeros_like(base); top[:rn.shape[0]] = rn[:H]
m = fade * np.clip((0.9 - top.mean(axis=2)) / 0.2, 0, 1)
m = np.asarray(img(m[..., None].repeat(3, 2)).filter(ImageFilter.GaussianBlur(3))).astype(float)[..., 0] / 255
base = base * (1 - m[..., None]) + top * 0.9 * m[..., None]

# ---- golden-hour light from the first photo ----
l = (base[..., 0] * .3 + base[..., 1] * .59 + base[..., 2] * .11)[..., None]
yy, xx = np.mgrid[0:H, 0:W].astype(float)
# grade: deep green-teal shadows, warm golden highlights (like low sun through trees)
shadow = np.array([.05, .14, .09]); warm = np.array([1.0, .86, .55])
g = base * (0.78 + 0.1 * l) * np.array([.92, 1.0, .82])
g = g * (1 - l * .35) + (g * warm * 1.25) * (l * .35)
g = g * (1 - (1 - l) * .25) + shadow * ((1 - l) * .25)
# sky -> warm hazy glow
sky = np.clip((l[..., 0] - .72) / .2, 0, 1) * np.clip(1 - yy / 1100, 0, 1)
skyc = np.array([1.0, .88, .62]) * (0.9 + 0.1 * np.clip(1 - np.hypot(xx - W, yy) / 900, 0, 1)[..., None])
g = g * (1 - sky[..., None]) + skyc * sky[..., None]
# sun just past the top right, with soft shafts through the mist (screen blend)
sx, sy = W + 40, 120
ang = np.arctan2(yy - sy, sx - xx); dist = np.hypot(xx - sx, yy - sy)
beam = np.zeros((H, W))
for c, w, s in [(.30, .025, .8), (.40, .04, .55), (.52, .018, .9), (.63, .05, .45), (.75, .022, .7), (.88, .035, .5), (1.0, .02, .6)]:
    beam += s * np.exp(-((ang - c) / w) ** 2)
mist = np.asarray(img(l[..., 0:1].repeat(3, 2)).filter(ImageFilter.GaussianBlur(16))).astype(float)[..., 0] / 255
beam *= (.35 + mist * 1.1) * np.exp(-dist / 1500)
beam = np.asarray(img((np.clip(beam / np.percentile(beam, 99.7), 0, 1))[..., None].repeat(3, 2)).filter(ImageFilter.GaussianBlur(7))).astype(float)[..., 0] / 255
glow = np.exp(-(((xx - sx) / 330) ** 2 + ((yy - sy) / 330) ** 2))
core = np.exp(-(((xx - sx) / 70) ** 2 + ((yy - sy) / 70) ** 2))
light = np.clip(beam * .38 + glow * .45 + core * .6, 0, 1)[..., None] * np.array([1, .9, .66])
g = 1 - (1 - g) * (1 - light)
# warm rim light on edges facing the sun (leaves and rocks catching the low sun)
edge = np.clip(np.asarray(img(l.repeat(3, 2)).filter(ImageFilter.FIND_EDGES)).astype(float)[..., 0] / 255 * 2, 0, 1)
g += edge[..., None] * np.clip(1 - dist / 1300, 0, 1)[..., None] * .10 * np.array([1, .8, .4])

# ---- foreground: wild flowers cut out by their colour, standing on the rock at the bottom left ----
import colorsys
def cutout(name, box, keep):
    p = ld(name).crop(box); a = arr(p)
    hsv = np.asarray(p.convert('HSV')).astype(float) / 255
    m = keep(hsv) * 1.0
    m = np.asarray(img(m[..., None].repeat(3, 2)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2))).astype(float)[..., 0] / 255
    return a, m
def place(a, m, size, at, bright=1.0):
    A = arr(img(a).resize(size, Image.LANCZOS)) * bright; M = np.asarray(img(m[..., None].repeat(3, 2)).resize(size, Image.LANCZOS)).astype(float)[..., 0] / 255
    X, Y = at; h, w = M.shape; reg = g[Y:Y + h, X:X + w]; mm = M[:reg.shape[0], :reg.shape[1], None]
    # a touch of the warm sun on the flowers too
    g[Y:Y + h, X:X + w] = reg * (1 - mm) + (A[:reg.shape[0], :reg.shape[1]] * np.array([1.05, .95, .9])) * mm
# (flower cut-outs tried and left out: without their stems they looked pasted on)

# fine grain so the pieces sit together
g += (np.random.default_rng(3).random((H, W, 1)) - .5) * .025
img(g).save(out)
# night: the same scene by moonlight
lum = (g[..., 0] * .3 + g[..., 1] * .59 + g[..., 2] * .11)[..., None]
night = np.power(np.clip(g * .5 + lum * .5, 0, 1), 1.5) * np.array([.30, .42, .40]) + np.array([.02, .04, .04])
img(night).save(out.replace('.png', '-dark.png'))
