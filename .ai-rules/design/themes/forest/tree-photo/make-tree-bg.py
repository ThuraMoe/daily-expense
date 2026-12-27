"""Forest theme, CANDIDATE background (not chosen yet): the owner's "big tree" photo.

The photo is a phone screenshot of someone else's social media post, so it is NOT kept in this
(public) repo. Ask the owner to send it again, then run:

    python3 -I make-tree-bg.py <screenshot.png> <out-dir>

It writes tree-bg-light.png and tree-bg-dark.png (780 x 1688, the phone at 2x) into <out-dir>:
  light: shady deep-green forest with soft sunbeams from one sun past the top right corner
         (approved look, 2026-12-27)
  dark:  the same photo graded to a moonlit night (approved look, 2026-12-27)
Crop numbers are for the 1080 x 2424 screenshot (status bar above y=159, the post's name bar
below y=1990, the app's buttons on the right past x=970; its back arrow is patched with leaves).
"""
import sys
from PIL import Image, ImageFilter
import numpy as np

src_path, out = sys.argv[1], sys.argv[2]
src = Image.open(src_path).convert('RGB')
# cover the app's back arrow (top left) with leaves from just beside it, feathered
patch = src.crop((90, 184, 140, 252)); mask = Image.new('L', patch.size, 0); mask.paste(255, (6, 6, 44, 62))
src.paste(patch, (25, 184), mask.filter(ImageFilter.GaussianBlur(4)))
im = src.crop((0, 159, 846, 1990)).resize((780, 1688), Image.LANCZOS)
a = np.asarray(im).astype(float) / 255; H, W = a.shape[:2]
l = (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11)[..., None]
save = lambda arr, name: Image.fromarray((np.clip(arr, 0, 1) * 255).astype('uint8')).save(f'{out}/{name}')

# ---- light: deep shade, calmer greens, misty sky kept soft ----
A = a * .6 + l * .4; A = np.power(A * np.array([.62, .78, .66]), 1.35)
sky = np.clip((l - .82) / .18, 0, 1); A = A * (1 - sky) + np.array([.62, .70, .62]) * sky
# sunbeams: uneven shafts from one sun, brighter through gaps in the leaves, fading with distance
rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:H, 0:W].astype(float); sx, sy = W + 80, -160
ang = np.arctan2(yy - sy, sx - xx); dist = np.hypot(xx - sx, yy - sy)
beam = np.zeros((H, W))
for c, w, s in [(.62, .020, .9), (.70, .035, .6), (.78, .014, 1.0), (.86, .045, .5), (.95, .018, .8), (1.05, .03, .55), (1.16, .022, .7), (1.27, .05, .35)]:
    beam += s * np.exp(-((ang - c) / w) ** 2)
gaps = np.asarray(Image.fromarray((l[..., 0] * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(14))).astype(float) / 255
beam *= (np.sin(dist / 90 + rng.random() * 6) * .25 + np.sin(dist / 37 + 2) * .12 + .8) * (.5 + gaps)
beam *= np.exp(-dist / 1700)
beam = np.asarray(Image.fromarray((np.clip(beam / np.percentile(beam, 99.7), 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(6))).astype(float) / 255
glow = np.exp(-(((xx - W) / 380) ** 2 + ((yy + 40) / 460) ** 2))
light = np.clip(beam * .42 + glow * .30, 0, 1)[..., None] * np.array([1, .96, .78])
save(1 - (1 - A) * (1 - light) + beam[..., None] * .05 * np.array([.9, .8, .2]), 'tree-bg-light.png')

# ---- dark: moonlit night ----
night = np.power(a * .55 + l * .45, 1.5) * np.array([.30, .42, .40]) + np.array([.02, .04, .04])
save(night, 'tree-bg-dark.png')
