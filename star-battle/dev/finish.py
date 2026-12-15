import numpy as np, cv2 as cv, json,base64
import os
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
from PIL import Image,ImageDraw,ImageFont
np.random.seed(75)
r=np.random.rand
def waves(size,k,fall=.62):
 b=np.zeros((size,size),'f')
 for i in range(10):
  n=k*2**i
  if n>size:break
  b+=cv.resize((r(n,n)-.5).astype('f'),(size,size),interpolation=cv.INTER_CUBIC)*fall**i
 return b
def encode(a,ext='.jpg'):
 return 'data:image/'+('jpeg' if ext=='.jpg' else 'png')+';base64,'+base64.b64encode(cv.imencode(ext,a,[cv.IMWRITE_JPEG_QUALITY,94] if ext=='.jpg' else [])[1]).decode()
size=1536
a=Image.new('L',(size,size),67);d=ImageDraw.Draw(a)
try:
 font=ImageFont.truetype('consolab.ttf',14)
except OSError:
 font=ImageFont.load_default()
def panel(x,y,w,h):
 if max(w,h)>180 and (r()<.8 or min(w,h)>201):
  k=np.random.randint(75,max(w,h)-75)
  if w>h:panel(x,y,k,h);panel(x+k,y,w-k,h)
  else:panel(x,y,w,k);panel(x,y+k,w,h-k)
  return
 v=int(205+49*r())
 d.rounded_rectangle((x+1,y+1,x+w-2,y+h-2),5,v,145,1)
 d.line((x+5,y+3,x+w-6,y+3),255,2)
 d.line((x+4,y+4,x+4,y+h-6),242,1)
 for i in [x+7,x+w-9]:
  for j in [y+7,y+h-9]:
   d.ellipse((i-1,j-1,i+2,j+2),79)
 if r()<.38:
  d.rectangle((x+11,y+12,x+36,y+18),123)
  d.line((x+12,y+14,x+33,y+14),185)
 if r()<.07:
  for i in range(6):d.line((x+17,y+25+6*i,x+w-16,y+25+6*i),64,3)
 if r()<.17:d.text((x+17,y+h-30),str(int(r()*900+100)),font=font,fill=127)
for x in range(0,size,512):
 for y in range(0,size,512):panel(x,y,512,512)
for i in range(3500):
 x,y=r(2)*size
 d.line((x,y,x+r()*4-2,y+r()*24),int(142+r()*113))
p=np.array(a).astype('f')
n=waves(size,12,.71)
p+=np.minimum(n,0)*45+waves(size,128)*17+np.random.randn(size,size)*7
p=np.clip(p,0,255).astype('uint8')
out={'plates':encode(p)}
N=512
y,x=np.indices((N,N),dtype='f')/N*2-1
rad=np.hypot(x,y)
for i in range(3):
 f=waves(N,5,.71);g=waves(N,15,.72)
 v=np.clip((1-rad*1.43+.28*f+.18*g)*1.4,0,1)
 fire=np.stack([v**3.91,v**1.72,np.clip(v*1.66,0,1)],axis=2)
 alpha=np.clip(v*1.66,0,1)*np.clip((1-rad)*5,0,1)
 rgb=fire/np.maximum(fire.max(axis=2)[:,:,None],.001)
 out['blast'+str(i)]=encode(np.uint8(np.dstack([rgb,alpha])*255),'.png')
out['env']=encode(cv.resize(cv.imread('assets/orbit.jpg'),(1024,512)))
open('assets/surfaces.js','w').write('const surfaces='+json.dumps(out)+';')
