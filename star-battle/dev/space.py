import numpy as np, cv2 as cv, os
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
from PIL import Image
np.random.seed(462)
rand=np.random.rand
h,w=1440,2560
y,x=np.indices((h,w),dtype=np.float32)/h
def sat(v):return np.clip(v,0,1)
def color(c,f):return np.array(c,np.float32)*f[:,:,None]
def fb(n,s=.59,t=1):
    a=np.zeros_like(x)
    for i in range(11):
        ny=int(n*2**i)
        if ny>2000:break
        a+=cv.resize((rand(ny,int(ny*1.78*t))-.5).astype(np.float32),(w,h),interpolation=cv.INTER_CUBIC)*s**i
    return a
def map2(img,u,v):
    return cv.remap(img,(u*img.shape[1]).astype('f'),(v*img.shape[0]).astype('f'),cv.INTER_CUBIC,borderMode=cv.BORDER_WRAP)
def load(f):
    return np.asarray(Image.open('dev/'+f).convert('RGB'),np.float32)/255
r=np.hypot(x-1.71,y-1.43)
a=1.325
sx=.954;sy=1.43-np.sqrt(a*a-(sx-1.71)**2)-.012
sun=np.hypot(x-sx,y-sy)
n=fb(4,.72)
band=np.exp(-((y+.56*x-.82+n*.08)/.18)**2)
sky=color([7,13,23],1+.5*n)+color([28,60,92],(band+.12)*sat(.35+fb(6,.75))**2)
sky+=color([150,104,73],np.exp(-sun*5)*sat(.38+fb(5,.67)))
for i in range(9000):
    u,v=int(rand()*w),int(rand()*h)
    bright=rand()**4*(.4+band[v,u])+.03
    clr=np.array([.9+rand()*.3,1,1.34-rand()*.53])*bright
    sky[v,u]+=clr*176
    if bright>.59:
        t=13
        if u<t or u>=w-t or v<t or v>=h-t: continue
        j,k=np.indices((2*t+1,2*t+1))-t
        d=np.hypot(j,k)
        sky[v-t:v+t+1,u-t:u+t+1]+=color(clr,130*np.exp(-d*d/1.6)+46*np.exp(-d/4))
for cx,cy,R in [(.735,.178,.048)]:
    X=(x-cx)/R;Y=(y-cy)/R
    Z=np.sqrt(sat(1-X*X-Y*Y))
    light=sat(.8*X+.55*Y-.285*Z)
    moon=map2(load('moon.jpg'),np.arctan2(X,Z)/6.28+.5,np.arcsin(np.clip(Y,-1,1))/np.pi+.5)
    sky[Z>0]=(color([11,17,26],1+moon[:,:,0]*.7)+moon*color([327,303,271],light**.73))[Z>0]
edge=r-a
sky+=color([46,134,210],np.exp(-np.abs(edge)*50))+color([88,164,254],np.exp(-np.abs(edge)*230))
X=(x-1.71)/a;Y=(y-1.43)/a;Z=np.sqrt(sat(1-X*X-Y*Y))
u=.516+np.arctan2(X,Z)/6.283
v=.57+np.arcsin(np.clip(Y,-1,1))/3.14
light=sat(-X*.514-Y*.57-Z*.78)
f=fb(10,.68,.6)
c=map2(np.asarray(Image.open('dev/clouds.png').convert('RGBA'),np.float32)[:,:,3]/255,u*1.7,v*1.7)
clouds=sat(c*.62+.17+f*.37+fb(56,.72)*.34)**2
land=fb(5,.66)
for file in ['earth.jpg']:
    if os.path.exists('dev/'+file) and os.path.getsize('dev/'+file)>510000:
        tex=map2(load(file),u,v);land=(tex[:,:,1]-tex[:,:,2]) * 3+.17+land*.14; break
lit=light**.69
surface=color([18,56,100],1-land*.55)+color([98,69,45],sat(land*2))
surface+=color([201,202,201],clouds)
ocean=surface*(.094+lit[:,:,None])+color([4,11,24],1+f*.25)
city=map2(load('lights.png'),u,v)[:,:,0]
ocean+=color([255,155,58],city*sat(1-light*10)*(.8+rand(h,w)))
ocean+=color([61,146,247],np.exp(-Z*3.5))+color([161,202,255],np.exp(-Z*13))
sky[Z>0]=ocean[Z>0]
sky+=color([255,134,54],np.exp(-sun*5.7)*.8+np.exp(-sun*24)*1.6)
sky+=color([255,213,150],np.exp(-sun*55)*4.8+np.exp(-np.abs(y-sy)*420-np.abs(x-sx)*5)*.61)
sky+=color([255,171,81],np.exp(-np.abs(edge)*85-sun*5.3))
sky+=np.random.normal(0,1.48,(h,w,1))
out=Image.fromarray(np.clip(sky,0,255).astype('uint8'))
out.save('assets/orbit.jpg',quality=94,subsampling=0)
out.resize((960,540)).save('dev/sky.jpg')
