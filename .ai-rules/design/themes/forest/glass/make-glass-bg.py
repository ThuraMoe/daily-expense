"""New Forest backgrounds from the owner's two pictures: light = sunny big tree by a misty stream (portrait),
dark = moonlit forest stream (landscape, cut to portrait round the moon and the falls).
The very bottom fades softly into the colour of the Add expense bar."""
from PIL import Image
import numpy as np
import os
I = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'originals') + '/'   # the owner's original photos
O='/tmp/claude-0/s/699798406211/scratchpad/newbg/'
W,H=780,1688
def fit(im, x0):
    s=H/im.size[1]; im=im.resize((round(im.size[0]*s),H),Image.LANCZOS); x=round(x0*s); return im.crop((x,0,x+W,H))
def fade(im, col, a=.70, b=.87):
    arr=np.asarray(im.convert('RGB')).astype(float); y=np.linspace(0,1,H)[:,None,None]
    t=np.clip((y-a)/(b-a),0,1); t=t*t*(3-2*t)                 # smooth ease, no hard line
    return Image.fromarray((arr*(1-t)+np.array(col)*t).astype('uint8'))
light=fit(Image.open(I+'forest-light-original.webp').convert('RGB'), 400)    # misty fir valley at sunrise: sun and hills at the top, fog and firs below
from PIL import ImageFilter
light=light.filter(ImageFilter.UnsharpMask(2,60,2))   # the wide picture is enlarged about 2x for a phone; sharpen a touch
dark=fit(Image.open(I+'forest-dark-original.webp').convert('RGB'), 1000)    # moon top right, the falls lower left
fade(light,(246,242,231),.86,.98).save(O+'bg-light.png'); fade(dark,(10,19,15)).save(O+'bg-dark.png')

# Dark, second cut: zoom a little and lift the picture so the moon sits right of the page title, above the money card.
src=Image.open(I+'forest-dark-original.webp').convert('RGB'); s=H/src.size[1]*1.07
big=src.resize((round(src.size[0]*s),round(src.size[1]*s)),Image.LANCZOS)
mx,my=1390*s,167*s                                   # the moon in the picture
x0,y0=round(mx-690),round(my-232); dark2=big.crop((x0,y0,x0+W,y0+H))
# fireflies, painted in (no animation): a warm yellow-green core with a soft glow; small and dim far away, larger near the water
import random
from PIL import ImageFilter, ImageChops
random.seed(23)
glow=Image.new('RGB',(W,H),(0,0,0)); core=Image.new('RGB',(W,H),(0,0,0))
from PIL import ImageDraw
dg,dc=ImageDraw.Draw(glow),ImageDraw.Draw(core)
for i in range(46):
    y=random.triangular(.38,.86,.72)*H; near=(y/H-.38)/.48       # more and bigger lower down
    x=random.uniform(.03,.97)*W
    r=1.2+near*2.4*random.uniform(.6,1.2); g=r*random.uniform(5,8); b=random.uniform(.55,1)
    col=(int(225*b),int(245*b),int(120*b))
    dg.ellipse((x-g,y-g,x+g,y+g),fill=tuple(int(c*.30) for c in col))
    dc.ellipse((x-r,y-r,x+r,y+r),fill=(int(250*b),int(255*b),int(190*b)))
glow=glow.filter(ImageFilter.GaussianBlur(9)); core=core.filter(ImageFilter.GaussianBlur(.9))
dark2=ImageChops.add(ImageChops.add(dark2,glow),core)
fade(dark2,(10,19,15)).save(O+'bg-dark.png')

# App light pictures (2026-12-28): the owner sent a bigger light photo (originals/forest-light-original-large.jpeg,
# 2688x1512), because the 1344x756 one looked blurry on phones. The app uses it at full size, never enlarged:
#   src/theme/forest/bg-light.webp       the same slice as above (x from 29.76% of the width), 699x1512, bottom faded (q86)
#   src/theme/forest/bg-light-wide.webp  the whole photo at 1920x1080, for screens 768px and wider (q84)
big = Image.open(I + 'forest-light-original-large.jpeg').convert('RGB'); BW, BH = big.size
SW = round(BH * W / H); sx = round(0.2976 * BW)
arr = np.asarray(big.crop((sx, 0, sx + SW, BH))).astype(float); yy = np.linspace(0, 1, BH)[:, None, None]
t = np.clip((yy - .86) / (.98 - .86), 0, 1); t = t * t * (3 - 2 * t)
Image.fromarray((arr * (1 - t) + np.array((246, 242, 231)) * t).astype('uint8')).save(O + 'bg-light.webp', 'WEBP', quality=86, method=6)
big.resize((1920, round(1920 * BH / BW)), Image.LANCZOS).save(O + 'bg-light-wide.webp', 'WEBP', quality=84, method=6)
