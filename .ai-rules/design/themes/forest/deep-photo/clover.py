"""Single clovers cut from the reference photo (keep only the blob at the crop centre), then set on a moss cushion."""
import sys; sys.path.insert(0,'/tmp/claude-0/s/699798406211/scratchpad/plants')
from PIL import Image, ImageFilter
import numpy as np
from collections import deque
REF='/root/.claude/projects/-home-user-daily-expense/262cc9d6-f96c-5f80-87aa-df637147a5ca/tool-results/image-8c08b4cec063afca8b5d42b85219f457ce97f179b2f31ee9ddcb4008e0039b7d.webp'
O='/tmp/claude-0/s/699798406211/scratchpad/plants/'
src=Image.open(REF).convert('RGB')
smooth=lambda x,a,b: np.clip((x-a)/(b-a),0,1)
def lstd(im,r=3):
    L=np.asarray(im.convert('L')).astype(float)/255
    bl=lambda z: np.asarray(Image.fromarray((np.clip(z,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
    return np.sqrt(np.clip(bl(L*L)-bl(L)**2,0,1))
def one(box, reach=None):
    im=src.crop(box); a=np.asarray(im).astype(float)/255; r,g,b=a[...,0],a[...,1],a[...,2]
    m=smooth(.075-lstd(im),0,.03)*smooth(g-r,.08,.18)*smooth(g,.28,.4)
    M=Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MinFilter(3))
    k=np.asarray(M)>110; h,w=k.shape
    # flood from the centre: keep only the clover in the middle
    seen=np.zeros_like(k); q=deque()
    cy,cx=h//2,w//2
    best=min(((y,x) for y in range(h) for x in range(w) if k[y,x]), key=lambda p:(p[0]-cy)**2+(p[1]-cx)**2)
    q.append(best); seen[best]=True
    while q:
        y,x=q.popleft()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            Y,X=y+dy,x+dx
            if 0<=Y<h and 0<=X<w and k[Y,X] and not seen[Y,X]: seen[Y,X]=True; q.append((Y,X))
    if reach:
        yy,xx=np.mgrid[0:h,0:w]; seen=seen&(np.hypot(xx-reach[0],yy-reach[1])<reach[2])
    # a neighbour joined by a thin bridge: split it off by shrinking, drop the pieces that touch the crop's edge, grow back
    from sharp import comps
    core=np.asarray(Image.fromarray((seen*255).astype('uint8')).filter(ImageFilter.MinFilter(5)))>0
    lab,info=comps(core); own=np.zeros_like(seen)
    for n,sz,y0,y1,x0,x1 in info:
        if not (x1>=w-4 or y1>=h-4 or x0<=3 or y0<=3) and sz>20: own|=lab==n
    seen=(np.asarray(Image.fromarray((own*255).astype('uint8')).filter(ImageFilter.MaxFilter(9)))>0)&seen
    lab,info=comps(seen); big=max(info,key=lambda t:t[1])[0]; seen=lab==big   # only the clover itself, no crumbs
    A=Image.fromarray((seen*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.6))
    out=im.convert('RGBA'); out.putalpha(A); return out.crop(A.point(lambda v:255 if v>10 else 0).getbbox())
cl=[one((900,680,1240,960),(160,138,99))]   # the one clover that cuts out whole
cl[0].save(O+'clover-one0.png')
# the first clover cut is the clean one: drop the bit of a neighbour in its lower right, then make turned / mirrored copies
c0=cl[0]
cl=[c0, c0.transpose(Image.FLIP_LEFT_RIGHT).rotate(14,expand=True,resample=Image.BICUBIC), c0.rotate(-22,expand=True,resample=Image.BICUBIC), c0.transpose(Image.FLIP_LEFT_RIGHT).rotate(-8,expand=True,resample=Image.BICUBIC), c0.rotate(30,expand=True,resample=Image.BICUBIC)]
# far leaves a touch darker and softer, so the patch has depth
def depth(im,k): 
    from PIL import ImageEnhance
    return ImageEnhance.Brightness(im).enhance(k)
# moss cushion (same photo's moss) for the base
moss=src.crop((1560,260,2000,520))
def cushion(w,h,seed):
    m=moss.resize((w,h),Image.LANCZOS); yy,xx=np.mgrid[0:h,0:w]
    d=1-np.hypot((xx-w/2)/(w*.5),(yy-h*1.05)/(h*1.0))
    L=np.asarray(m.convert('L')).astype(float)/255; hi=L-np.asarray(m.convert('L').filter(ImageFilter.GaussianBlur(3))).astype(float)/255
    al=np.clip(smooth(d,-.04,.12)+hi*3*smooth(d,-.14,.0),0,1)*smooth(d,-.14,-.05)
    from PIL import ImageEnhance
    m=ImageEnhance.Color(ImageEnhance.Brightness(m).enhance(1.12)).enhance(1.25)
    o=m.convert('RGBA'); o.putalpha(Image.fromarray((al*255).astype('uint8'))); return o
def compose(name, W, H, items, base_h):
    c=Image.new('RGBA',(W,H),(0,0,0,0))
    for (i,x,y,s) in items:
        im=cl[i] if s>=.5 else depth(cl[i],.82); im=im.resize((int(im.size[0]*s),int(im.size[1]*s)),Image.LANCZOS); c.alpha_composite(im,(int(x-im.size[0]/2),int(y-im.size[1]/2)))
    c=c
    c.crop(c.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox()).save(O+name+'.png')
compose('clover', 300, 220, [(3,70,110,.42),(4,235,100,.4),(0,125,90,.58),(1,200,120,.55),(2,150,150,.5)], 88)
compose('clover2', 240, 170, [(1,85,100,.5),(2,160,95,.46)], 66)

compose('clover1', 170, 150, [(3,95,85,.62)], 0)
compose('clover3', 230, 160, [(2,70,95,.5),(4,150,80,.44),(1,170,120,.4)], 0)
