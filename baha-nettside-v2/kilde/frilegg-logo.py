from PIL import Image
import numpy as np
from scipy import ndimage
im=np.array(Image.open('orig.jpg').convert('RGB')).astype(float)
H,W,_=im.shape
bg=np.array([245,241,232.])
inner=np.zeros((H,W),bool); inner[10:840, 12:1195]=True
# gold reference: saturated pixels in wordmark region
reg=im[300:500,420:1010].reshape(-1,3)
sat=reg[:,0]-reg[:,2]
gold=np.median(reg[sat>sat.max()-25],axis=0); print('gold',gold)
black=np.array([22,18,16.])
M=np.stack([gold-bg,black-bg],1) # 3x2
P=(im-bg).reshape(-1,3).T
t,_,_,_=np.linalg.lstsq(M,P,rcond=None)
t=np.clip(t,0,1).T.reshape(H,W,2)
a=np.clip(t.sum(2),0,1)
a=np.clip((a-0.08)/0.84,0,1)
content=(a>0.2)&inner
lab,n=ndimage.label(content)
sizes=ndimage.sum(content,lab,range(1,n+1))
oval=ndimage.binary_fill_holes(lab==lab[420,300])
keep=np.zeros(n+1,bool); keep[1:]=sizes>25
mask=ndimage.binary_dilation(keep[lab]|oval,iterations=2)&inner
A=np.where(mask,np.where(oval,1.0,a),0)
w=t/np.maximum(t.sum(2,keepdims=True),1e-6)
C=w[...,:1]*gold+w[...,1:]*black
# for nearly-pure pixels use real color shading? keep flat brand colors outside oval
C=np.where(oval[...,None],im,C)
ys2,xs2=np.where(A>0.03)
y0,y1,x0,x1=ys2.min(),ys2.max()+1,xs2.min(),xs2.max()+1
print('bbox',y0,y1,x0,x1)
pad=2
rgba=np.dstack([C,A*255]).round().astype(np.uint8)
#Image.fromarray(rgba[y0-pad:y1+pad,x0-pad:x1+pad],'RGBA').save('baha-logo.png',optimize=True)
oy,ox=np.where(oval)
Image.fromarray(rgba[oy.min()-pad:oy.max()+1+pad, ox.min()-pad:ox.max()+1+pad],'RGBA').save('baha-monogram.png',optimize=True)
# --- original (lys bakgrunn)
Image.fromarray(rgba[y0-pad:y1+pad,x0-pad:x1+pad],'RGBA').save('baha-logo.png',optimize=True)
# --- mørk variant: «CAFÉ • BAR» (svart under ordmerket) farges lys elfenben/gull
ivory=np.array([239,226,196.])
reg=np.zeros((H,W),bool); reg[500:560,420:1010]=True
Cd=np.where(reg[...,None], w[...,:1]*gold+w[...,1:]*ivory, C)
Cd=np.where(oval[...,None],im,Cd)
dark=np.dstack([Cd,A*255]).round().astype(np.uint8)
Image.fromarray(dark[y0-pad:y1+pad,x0-pad:x1+pad],'RGBA').save('baha-logo-mork.png',optimize=True)
