"""Make tileable brush grain and sandy road textures."""
import cv2, numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
rng=np.random.default_rng(8)
def noise(n,sx,sy):
    f=gaussian_filter(rng.normal(size=(n,n)),(sy,sx),mode='wrap')
    return f/f.std()
n=1024
f=noise(n,31,26)*.4+noise(n,9,11)*.3+noise(n,4,3)*.25+noise(n,1,1)*.23+noise(n,.15,.4)*.18
g=noise(n,3,8)*.5+noise(n,1.1,2)*.4+noise(n,.4,.6)*.4
h=noise(n,17,21)*.6+noise(n,.75,1)*.3+noise(n,4,2)*.4
for i in range(11500):
 x,y=rng.integers(0,n,2); w=int(rng.exponential(1.4));d=int(w*rng.uniform(.45,1.25))
 v=rng.uniform(-1,.9)
 cv2.ellipse(f,(x+1,y+1),(w,d),0,0,360,v-.9,-1)
 cv2.ellipse(f,(x,y),(w,d),0,0,360,v+.3,-1)
Image.fromarray(np.uint8(np.clip(np.stack([f,g,h],axis=-1)*55+128,0,255))).save('public/grain.webp',quality=92)
