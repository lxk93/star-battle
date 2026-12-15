# Render the five orbital backdrops offline. Run with Python, NumPy, Pillow and OpenCV.
import io, json, base64, time, sys
from pathlib import Path
import numpy as np
from PIL import Image
import cv2 as cv



root=Path(__file__).resolve().parents[1]
H=720 if '--draft' in sys.argv else 1260
W=H*16//9
Y,X=np.indices((H,W),dtype=np.float32)/H
M=1.77778
PI=np.float32(np.pi)
def vec(c):return np.array(c,dtype='f')
def rgb(c,x):return x[...,None]*vec(c)
def lum(x):return np.clip(x,0,1)
def mix(a,b,t):
    t=lum(t)[...,None]
    return a*(1-t)+b*t
def blob(x,y,s):return np.exp(-((x*x+y*y)/(s*s)))
def load(name):return np.asarray(Image.open(root/name).convert('L'),'f')/255
def noise(n=4,k=.65,bias=1,max_freq=1600):
    out=np.zeros((H,W),'f'); amp=1
    while n<=max_freq:
        g=rng.random((max(2,int(n)),max(2,int(n*bias*M))),dtype='f')-.5
        out+=amp*cv.resize(g,(W,H),interpolation=cv.INTER_CUBIC)
        amp*=k;n*=2
    return out
def warp(src,u,v):
    return cv.remap(src,(u*src.shape[1]).astype('f'),(v*src.shape[0]).astype('f'),cv.INTER_LINEAR,borderMode=cv.BORDER_WRAP)
def blur(x,r):
    return cv.GaussianBlur(x,(0,0),max(.4,r*H))
def bloom(x,r):
    scale=max(1,int(r*H/3))
    if scale==1:return blur(x,r)
    return cv.resize(cv.GaussianBlur(cv.resize(x,(W//scale,H//scale),interpolation=cv.INTER_AREA),(0,0),r*H/scale),(W,H),interpolation=cv.INTER_CUBIC)
def cloud(band,pal,den=1):
    # Fractal hydrogen clouds sculpted by dust lanes and reflected light.
    a=noise(4,.71); b=noise(7,.62)
    wind=warp(noise(6,.69),X/M+.085*a,Y+.083*b)
    dye=warp(noise(12,.7),X/M+.041*b,Y+.055*a)
    drift=band+.13*wind+.04*a
    band=np.exp(-(drift/.21)**2)
    veil=(.13+.87*band)*(den*lum(.55+.55*dye-.12*b+.41*wind)**2)
    clouds=rgb(pal[0],.79+.22*b)+rgb(pal[1],veil)
    clouds+=rgb(pal[2],np.exp(-np.abs(drift)*19)*lum(.58+.47*a+.57*dye)**2*den)
    clouds*=np.maximum(.23,1.0-lum(wind*.8-b*.62+.15)**2*.85)[...,None]
    # Anisotropic stellar point spread function, bright diffraction spikes.
    stars=np.zeros((H,W,3),'f')
    N=int(H*13)
    u=rng.integers(W,size=N);v=rng.integers(H,size=N)
    intensity=(.12+rng.random(N)**3)*(.41+band[v,u])*H/1180
    light=vec([1,.92,.83])+vec([-.31,.05,.59])*rng.random((N,1))
    stars[v,u]=light*intensity[:,None]*211
    clouds+=stars+blur(stars,.00085)*.84+blur(stars,.0029)*1.28
    for i in range(28):
        cx,cy=rng.random()*M,rng.random()
        a,b=int(cx*H),int(cy*H)
        r=int(.043*H)
        if not (r<a<W-r and r<b<H-r):continue
        xx=X[:r*2,:r*2]-r/H;yy=Y[:r*2,:r*2]-r/H
        gleam=blob(xx,yy,.00153)+.096*blob(xx*.088,yy,.00095)+.038*blob(xx,yy*.126,.0012)
        gleam+=.22*blob(xx,yy,.005)+.064*blob(xx,yy,.017)
        clouds[b-r:b+r,a-r:a+r]+=rgb([214,224,255],gleam)
    return clouds
def sun(sky,x,y,c=(255,162,80),k=1):
    dx=X-x;dy=Y-y
    r=np.hypot(dx,dy)
    sky+=rgb(c,k*(1.14*np.exp(-r*33)+.36*np.exp(-r*6.9)+.42*np.exp(-np.abs(dy)*680-np.abs(dx)*5)))
    sky+=rgb((255,242,212),k*blob(dx,dy,.016)*2.03)
def moontex(x,y,z):
    return warp(load('dev/moon.jpg'),np.arctan2(x,z)/(2*PI)+.193,np.arcsin(np.clip(y,-1,1))/PI+.48)
def shrapnel(sky,x,y,r,light,base):
    # Independently shaded rubble silhouettes. Tiny stones use subpixel scattering.
    if r<.0011:
        a,b=int(x*H),int(y*H)
        if 0<=a<W and 0<=b<H:sky[b,a]+=vec(light)*rng.random()*.47
        return
    rr=max(3,int(H*r*1.76));a,b=int(x*H),int(y*H)
    if a<-rr or a>W+rr or b<-rr or b>H+rr:return
    i,j=max(0,b-rr),max(0,a-rr)
    src=sky[i:b+rr,j:a+rr]
    if not src.size:return
    shape=src.shape[:2];yy,xx=np.indices(shape,dtype='f')
    xx=(xx+j-a)/(r*H);yy=(yy+i-b)/(r*H)
    phi=rng.random()*6.28
    u=xx*np.cos(phi)+yy*np.sin(phi);v=(yy*np.cos(phi)-xx*np.sin(phi))*rng.uniform(.85,1.83)
    crag=np.arctan2(v,u)
    r2=np.hypot(u,v)+.105*np.sin(crag*5+phi*4)+.087*np.cos(crag*7-phi)
    rock=lum((1-r2)*r*H)
    if r>.004:
        def patch(n):
            return cv.resize(rng.random((n,n),dtype='f'),shape[::-1],interpolation=cv.INTER_CUBIC)-.5
        h=lum(1-r2**2)**.55+.27*patch(4)+.16*patch(12)+.096*patch(37)
        sy,sx=np.gradient(h)
        f=lum((sx*rr*.36+sy*rr*.29-.19)*.46)
    else:f=lum(-xx*.8-yy*.65-.43)
    src[:]=mix(src,vec(base)+rgb(light,f**1.76*(.29+.69*lum(r2))),rock)
def front():
    img=np.asarray(Image.open(root/'assets/orbit.jpg').resize((W,H),Image.Resampling.LANCZOS),'f')
    # Hold back the high-contrast core for reticle readability.
    img*=1-rgb([.31,.32,.32],blob(X-.948,Y-.324,.17))
    img+=rgb([47,110,190],np.exp(-np.abs(np.hypot(X-1.71,Y-1.43)-1.325)*38)*.13)
    return img

def magma():
    sky=cloud(Y+.55*X-1.14,[(10,7,17),(111,50,40),(231,144,77)],1.06)
    cx,cy,r=.011,1.04,.866
    x=(X-cx)/r;y=(Y-cy)/r
    z=np.sqrt(lum(1-x*x-y*y))
    u=np.arctan2(x,z)/(2*PI)+.233
    v=np.arcsin(np.clip(y,-1,1))/PI+.7
    light=lum(x*.51-y*.76-z*.82)
    stone=moontex(x,y,z)
    coarse=warp(noise(18,.61),u*2,v*2)
    fine=warp(noise(74,.69),u*3,v*3)
    ridges=warp(noise(12,.41),u*4+coarse*.026,v*3+coarse*.047)
    # Rifts emit through molten fissures in a dark, rough basalt crust.
    f=np.abs(ridges+.046*fine)-.013*coarse
    lava=lum(.46+coarse*.58+fine*.39)*np.exp(-lum(f)*56)
    lava+=lum(fine*.58+coarse*.29-.244)**2*.81
    lava*=lum(1.24-light*.64)
    planet=rgb([26,18,25],.54+.58*stone+.24*fine)
    planet+=rgb([148,76,55],light*(.43+.24*coarse+stone*.75+.21*fine))
    planet+=rgb([252,56,8],lava*1.8)+rgb([247,174,31],lava**2*1.85)
    planet+=rgb([252,49,8],bloom(lava,.006)*1.82+bloom(lava,.029)*1.04)
    edge=np.hypot(X-cx,Y-cy)-r
    a=lum(.18+light+.14*fine)
    sky=mix(sky,planet,lum(-edge*H))
    sky+=rgb([255,63,12],np.exp(-np.abs(edge)*43)*a*.89)
    sky+=rgb([255,170,70],np.exp(-np.abs(edge)*228)*a)
    sun(sky,.585,.375)
    for i in range(830):
        x=rng.uniform(.7,1.9)
        y=1.77-x*.896+rng.normal()*.091
        rr=rng.uniform(.00042,.003)*(1+(i%79==0)*4.5)
        shrapnel(sky,x,y,rr,[255,120,58],[14,10,17])
    for u,v,r in [(1.38,.498,.027),(1.45,.416,.014),(1.28,.624,.009),(1.55,.18,.053),(1.636,.19,.013),(1.51,.274,.009),(1.12,.851,.041)]:
        shrapnel(sky,u,v,r,[211,93,54],[11,7,13])
    return sky


def veil():
    sky=cloud((Y-.43)+.51*np.sin(X*3.1-1.9),[(8,8,24),(88,45,187),(249,90,193)],1.2)
    sky+=rgb([66,121,210],blob(X-.37,Y-.56,.31)*lum(noise(7,.75)*.69+.45))
    cx,cy,R=1.309,.428,.255
    x=(X-cx)/R;y=(Y-cy)/R
    sky+=rgb([134,59,254],np.exp(-np.abs(np.hypot(x,y)-1)*3)*.48)
    # Fractured natural satellite, with individual plates sheared away from the core.
    n=noise(15,.62)
    u=x+n*.049;v=y+.075*noise(24,.56)
    height=lum(.69-u*.56-v*.48)
    nearest=np.full_like(x,8);nxt=nearest.copy();idx=np.zeros((H,W),'i')
    for j in range(30):
        sx,sy=rng.uniform(-1.24,1.24,2).astype('f')
        d=(u-sx)**2+(v-sy)**2
        nxt=np.minimum(nxt,np.maximum(nearest,d))
        idx[d<nearest]=j
        nearest=np.minimum(nearest,d)
    crack=np.sqrt(nxt)-np.sqrt(nearest)
    opening=.011+rng.random(30,dtype='f')[idx]*.048*height**3
    r=np.hypot(x,y)+.018*n
    z=np.sqrt(lum(1-r*r))
    crust=moontex(x+(idx%3)*.07,y,z)
    light=lum(-x*.85-y*.28-z*.17)**.73
    body=rgb([13,15,34],.57+crust)+rgb([112,118,217],light*(.21+1.3*crust+n*.14))
    glint=lum(1.08-z)**4*light+np.exp(-np.abs(crack-opening)*85)*.72
    body+=rgb([195,106,252],glint)
    broken=blob(x+.8,y+.5,.61)*lum(.89+n*.52)
    split=lum((crack-opening)*280)*lum((1-r-broken*.78)*170)
    sky=mix(sky,body,split)
    glow=np.exp(-np.abs(np.maximum(crack,opening)-opening)*129)*lum((1-r-broken)*10)
    sky+=rgb([141,33,254],bloom(glow,.015)*.65)
    for i in range(860):
        x=rng.normal()*.155+1.049
        y=.198+(x-1.049)*.83+rng.normal()*.064
        if np.hypot(x-cx,y-cy)>R*.74:shrapnel(sky,x,y,(.00039+.0016*rng.random())*(4.6 if i%16==0 else 1),[163,127,254],[9,8,28])
    for i in range(28):
        x=1.07+rng.normal()*.07
        y=.224+rng.normal()*.07
        shrapnel(sky,x,y,rng.uniform(.005,.026),[179,148,248],[17,16,27])
    # Ion arcs refract through dense violet dust. Fractal branches dissipate in the cloud.
    out=np.zeros((H,W),'f')
    def arc(a,b,level,amp):
        length=np.hypot(*(b-a))
        if length<4/H:
            cv.line(out,tuple(np.int32(a*H)),tuple(np.int32(b*H)),float(amp),1)
            return
        d=(a+b)*.5+rng.normal(0,length*.117,2)
        arc(a,d,level,amp)
        arc(d,b,level,amp)
        if level>0 and rng.random()<.35 and length>.014:
            arc(d,d+(b-a)*.35+rng.normal(0,length*.24,2),level-1,amp*.52)
    for i,(a,b) in enumerate([((.29,.675),(.604,.242)),((.29,.675),(-.015,.511)),((1.09,.314),(.77,.03)),((1.479,.573),(1.792,.76))]):
        arc(vec(a),vec(b),3,1-i*.093)
    sky+=rgb([243,241,255],out*.89+blur(out,.002)*2)
    sky+=rgb([148,44,252],bloom(out,.009)*9+bloom(out,.041)*16)
    sky+=rgb([101,77,248],blob(X-.29,Y-.675,.14)*lum(n*.56+.51))
    sun(sky,.29,.675,[109,75,255],.54)
    return sky

def frost():
    sky=cloud(Y-.47*X+.172,[(5,14,26),(17,106,119),(63,191,174)],.93)
    cx,cy,R=.487,.402,.312
    x=(X-cx)/R;y=(Y-cy)/R
    # Cloud bands over a gaseous giant. Shear the flow across tilted latitudes.
    r=np.hypot(x,y);z=np.sqrt(lum(1-x*x-y*y))
    t=np.float32(.379)
    a=x*np.cos(t)+y*np.sin(t);b=y*np.cos(t)-x*np.sin(t)
    lat=np.arcsin(np.clip(b*.986+z*.167,-1,1))/PI+.51
    lng=np.arctan2(a,z)/PI*.51+.54
    eddies=noise(28,.72)
    fluid=warp(noise(14,.73,.62),lng+.025*eddies,lat*1.96)
    bands=warp(noise(37,.71,.049),lng+.021*fluid,lat*2.97+fluid*.034+eddies*.005)
    rough=warp(noise(126,.72,.23),lng,lat*2.24+fluid*.032)
    lit=lum(.72*x-.58*y-.69*z)
    body=rgb([8,19,40],.85+.14*bands)
    body+=rgb([50,166,192],lit**.71*lum(.81+bands*.41+fluid*.17))
    body+=rgb([163,189,192],lit**.8*lum(.37+bands*.57+rough*.41)**1.79)
    body+=rgb([115,208,220],np.exp(-z*5)*lit)
    sky=mix(sky,body,lum((1-r)*260))
    sky+=rgb([70,231,245],(.24+lit)*(.51*np.exp(-np.abs(r-1)*31)+.84*np.exp(-np.abs(r-1)*159)))
    # Shadow and sharp divisions in an elliptical ring of ice.
    rr=np.hypot(a,b*5.7)
    bands=warp(noise(167,.72,.022),a*.15+.5,rr*1.66)
    opacity=lum((rr-1.186)*9)*lum((3.11-rr)*6)*(.7+.27*bands+.09*np.sin(1300*rr))
    for c,w,k in [(1.55,.042,.68),(1.91,.076,.96),(2.38,.25,.76),(2.83,.049,.7)]:
        opacity*=1-k*lum((w-np.abs(rr-c))*110)
    behind=lum((r-1)*360)
    visible=lum(behind+lum(b*70))
    eclipse=lum(1.16+a*.64)+.12
    ring=rgb([144,206,229],lum(.67+bands*.42+.113*np.sin(rr*62))*eclipse)
    ring+=rgb([179,224,234],(.39*blob(rr-2.14,b*.13,.12)+.62*np.exp(-np.abs(rr-1.987)*116))*eclipse)
    sky=mix(sky,ring,opacity*visible)
    sun(sky,.836,.325,[150,235,242],.79)
    # Curving auroral curtains above the frozen limb of a nearby satellite.
    d=np.hypot(X-1.761,Y-1.826)-1.273
    sky=mix(sky,rgb([6,14,27],1+eddies*.25),lum(-d*H))
    sky+=rgb([33,152,201],np.exp(-np.abs(d)*45)*.87)
    sky+=rgb([179,252,255],np.exp(-np.abs(d)*373)*.68)
    for j in range(3):
        u=X-.29*Y+.012*eddies
        w=warp(noise(2,.82,73),X/M-.22*Y+.002*fluid,Y*.07)
        edge=d-.022*(np.sin(u*21+1.4*j)+np.cos(48*u-j*.7))-.044-j*.042
        light=lum(.45+w*.54)*np.exp(-np.abs(edge)*16)*lum(d*90)*lum(edge*110+1)
        sky+=rgb([24,170-34*j,119+j*13],light*lum((X-1.07)*3.53))
    return sky

def abyss():
    sky=cloud(Y+.48*X-1.02,[(11,8,19),(99,47,50),(161,94,44)],.67)
    cx,cy,R=1.083,.391,.183
    x=(X-cx)/R;y=(Y-cy)/R
    angle=np.float32(-.154)
    a=x*np.cos(angle)+y*np.sin(angle)
    b=y*np.cos(angle)-x*np.sin(angle)
    r=np.hypot(a,b)
    # Warp background starfield through the gravitational lens of the eclipse.
    fac=np.maximum(.02,1-1.17/np.maximum(.41,r*r))
    sky=warp(sky,((X-cx)*fac+cx)/M,(Y-cy)*fac+cy)
    sky+=rgb([197,48,12],np.exp(-np.abs(r-1)*1.24)*.36)
    sky*=lum((r-1)*3)[...,None]
    sky+=vec([2,2,6])
    # Direct and bent images of a differentially rotating accretion disc.
    turbulence=noise(8,.65)
    finer=noise(178,.61,.079)
    texture=noise(38,.71,.117)
    def dust(distance,theta,width):
        p=distance*width
        azim=theta/(2*PI)
        whirl=warp(texture,azim+p*.096,p*.336+.044*turbulence)
        solid=warp(finer,azim-.21*p,p*.397+.022*whirl)
        density=lum(.62+.53*whirl+.41*solid+.137*turbulence)
        return density
    # The far side curves above and below the photon sphere.
    for sign in [-1,1]:
        Rb=r+sign*.125*b
        thickness=.649 if sign<0 else .365
        band=lum(1-(Rb-1.07)/thickness)**2
        band*=lum((Rb-1.071)*39)*lum(sign*b*6+.14)*lum((r-1)*17)
        density=dust(Rb,np.arctan2(b,a),4)
        k=band*(.72+.64*density)*(.77-.34*a)
        sky+=rgb([252,125,44],k)+rgb([124,144,111],k**2*.63)
        sky+=rgb([255,153,89],np.exp(-np.abs(Rb-1.153)*170)*lum(sign*b*6)*.33*lum((r-1)*15))
    # Thin, strongly magnified parallel streamlines in front of the silhouette.
    d=b-.086*np.exp(-np.abs(a))
    rr=np.hypot(a,d*9)
    swirl=dust(rr,np.arctan2(d*9,a),1.36)
    flare=(.85-.19*a)*np.exp(-lum((rr-1.61)*.2)*4.11)
    dens=lum((rr-1.47)*7)*(.48+.93*swirl)*flare*lum(d*29+.42)*lum(5.91-rr)
    sky+=rgb([231,113,42],dens)+rgb([94,102,74],dens**2)
    sky+=rgb([84,38,12],np.exp(-np.abs(d)*2.73)*lum(2.4-.67*r))
    # Event horizon, photon ring and Doppler hotspot.
    mask=lum((r-.98)*27)+lum((b-.098)*16)
    sky*=lum(mask+.047)[...,None]
    edge=(np.exp(-np.abs(r-1.015)*258)*1.5+.48*np.exp(-np.abs(r-1.01)*21))*(1-.43*a)
    sky+=rgb([255,183,117],edge)
    sky+=rgb([255,203,96],np.exp(-np.abs(r-1.008)*57)*.48)
    hot=blob(a+1.1,b-.156,.19)
    sky+=rgb([255,167,87],hot*1.32+.37*np.exp(-np.abs(b-.156)*105-np.abs(a+1.1)*.9))
    sky+=bloom(lum((sky-115)/132),.019)*52
    for i in range(560):
        p=rng.uniform(-.47,.68)
        q=rng.choice([-1,1])*rng.uniform(.2,1.26)
        py=cy+q*angle+p*abs(q)*.66
        shrapnel(sky,cx+q,py,rng.uniform(.00023,.0011),[252,163,84],[16,16,19])
    return sky

def build():
    global rng
    scenes=[]
    for fn,seed in zip((front,magma,veil,frost,abyss),(170,735,535,981,298)):
        t=time.time()
        rng=np.random.default_rng(seed)
        render=fn()
        # Local contrast and soft rolloff keep HUD and enemy markers legible.
        render*=1-rgb([.14,.15,.14],blob(X-.883,Y-.481,.39))
        render*=1-rgb([.22,.21,.18],lum(((X-.9)**2+(Y-.49)**2)*1.56-.39))
        render+=rng.normal(0,1.16,(H,W,1)).astype('f')
        render=np.minimum(render,201)+54*(1-np.exp(-np.maximum(0,render-201)/66))
        scene=Image.fromarray(render.clip(0,255).astype('uint8'))
        scenes.append(scene)
        print(fn.__name__,round(time.time()-t,2),flush=True)
    sheet=Image.new('RGB',(1536,1296),(2,6,12))
    for i,im in enumerate(scenes):
        sheet.paste(im.resize((768,432),Image.Resampling.LANCZOS),((i%2)*768 if i<4 else 384,(i//2)*432))
    sheet.save(root/'dev/sectors-preview.jpg',quality=92)
    if '--draft' not in sys.argv:
        quality=93
        while True:
            data=[]
            for i,im in enumerate(scenes):
                sink=io.BytesIO()
                im.save(sink,'WEBP',quality=quality,method=4)
                data.append('data:image/webp;base64,'+base64.b64encode(sink.getvalue()).decode())
            print('quality',quality,'sizes',[len(d) for d in data],flush=True)
            if sum(map(len,data))<3150000 or quality<=84:break
            quality-=3
        (root/'assets/sectors.js').write_text('const sectorImages='+json.dumps(data)+';\n',encoding='utf8')
if __name__=='__main__':build()
