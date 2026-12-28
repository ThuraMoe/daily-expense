"""Sharp-edged plant cut-outs: no fades or soft rims. Leaves that the photo crop cut off at the top or left
are removed whole (split the mask into single leaves by shrinking it, drop the ones on those borders, grow back)."""
from PIL import Image, ImageFilter
import numpy as np
from collections import deque
O='/tmp/claude-0/s/699798406211/scratchpad/plants/'
def comps(k):
    h,w=k.shape; lab=np.zeros((h,w),int); n=0; info=[]
    for y0 in range(h):
        for x0 in np.nonzero(k[y0]&(lab[y0]==0))[0]:
            if lab[y0,x0]: continue
            n+=1; q=deque([(y0,x0)]); lab[y0,x0]=n; c=0; ys=[1e9,-1]; xs=[1e9,-1]
            while q:
                y,x=q.popleft(); c+=1; ys=[min(ys[0],y),max(ys[1],y)]; xs=[min(xs[0],x),max(xs[1],x)]
                for Y,X in ((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
                    if 0<=Y<h and 0<=X<w and k[Y,X] and not lab[Y,X]: lab[Y,X]=n; q.append((Y,X))
            info.append((n,c,ys[0],ys[1],xs[0],xs[1]))
    return lab,info
def sharpen(name, shrink=9, cut=('top','left'), minsize=150, src=None):
    im=Image.open(O+(src or name+'-raw')+'.png'); a=np.asarray(im); h,w=a.shape[:2]
    k=a[...,3]>120
    core=np.asarray(Image.fromarray((k*255).astype('uint8')).filter(ImageFilter.MinFilter(shrink)))>0
    lab,info=comps(core); keep=np.zeros_like(k); m=shrink//2+2
    for n,sz,y0,y1,x0,x1 in info:
        bad=('top' in cut and y0<=m) or ('left' in cut and x0<=m) or ('right' in cut and x1>=w-1-m)
        if not bad and sz>minsize: keep|=lab==n
    grown=np.asarray(Image.fromarray((keep*255).astype('uint8')).filter(ImageFilter.MaxFilter(shrink+4)))>0
    fin=grown&k
    # drop crumbs left after growing back
    lab2,info2=comps(fin); fin2=np.zeros_like(fin)
    for n,sz,*_ in info2:
        if sz>minsize: fin2|=lab2==n
    A=Image.fromarray((fin2*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6))
    out=im.copy(); out.putalpha(A); bb=A.point(lambda v:255 if v>20 else 0).getbbox()
    out.crop(bb).save(O+name+'.png'); print(name, bb)
