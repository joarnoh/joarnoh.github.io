import numpy as np,cv2,sys
U=sys.argv[1];r=np.random.default_rng(3);n=512
def nm(h,k):
    dx=np.roll(h,-1,1)-np.roll(h,1,1);dy=np.roll(h,-1,0)-np.roll(h,1,0);N=np.dstack([-dx*k,dy*k,np.ones_like(h)]);N/=np.linalg.norm(N,axis=2)[...,None];return ((N*.5+.5)*255).astype(np.uint8)[...,::-1]
def sl(f,a):cv2.imwrite(f'{U}/{f}.webp',a,[cv2.IMWRITE_WEBP_QUALITY,88])
# leer: kleine onregelmatige cellen
p=r.random((900,2))*n;y,x=np.mgrid[0:n,0:n].astype(np.float32);d1=np.full((n,n),1e9,np.float32);d2=d1.copy()
for a,b in p:
    dx=np.abs(x-a);dx=np.minimum(dx,n-dx);dy=np.abs(y-b);dy=np.minimum(dy,n-dy);d=dx*dx+dy*dy;m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));d1=np.where(m,d,d1)
h=np.clip((np.sqrt(d2)-np.sqrt(d1))/5,0,1);h=cv2.GaussianBlur(h,(0,0),1.1,borderType=cv2.BORDER_WRAP if False else cv2.BORDER_REFLECT);sl('leer',nm(h,1.5))
# geweven stof
u=x/n*2*np.pi*32;v=y/n*2*np.pi*32;c=((x//16+y//16)%2);h=np.where(c>0,np.abs(np.sin(u)),np.abs(np.sin(v)));h=cv2.GaussianBlur(h.astype(np.float32),(0,0),.9);sl('stof',nm(h,1.8))
# gedraaid metaal: ringen rond het midden
R=np.hypot(x-n+.5,y-n+.5) if False else np.hypot(x-(n-1)/2,y-(n-1)/2);h1=r.random(1400);h1=np.convolve(h1,[.25,.5,.25],'same');hh=np.interp(R.ravel()*3,np.arange(1400),h1).reshape(n,n);sl('gedraaid',nm(hh.astype(np.float32),.16))
# fijne korrel voor geanodiseerd metaal
h=cv2.GaussianBlur(r.random((n,n)).astype(np.float32),(0,0),1.0);sl('korrel',nm(h,1.0))
# print: sporen
m=1024;im=np.full((m,m,3),(17,24,19),np.uint8)
for _ in range(150):
    a=r.integers(60,m-60,2);q=[tuple(a)]
    for k in range(r.integers(2,5)):
        g=r.integers(8)*np.pi/4;l=r.integers(40,170);a=a+(np.array([np.cos(g),np.sin(g)])*l).astype(int);q.append(tuple(a))
    w=int(r.choice([2,2,3,5]));cv2.polylines(im,[np.array(q)],False,(32,48,38),w,cv2.LINE_AA)
    for e in(q[0],q[-1]):e=tuple(map(int,e));cv2.circle(im,e,6,(70,130,165),-1,cv2.LINE_AA);cv2.circle(im,e,2,(12,14,12),-1,cv2.LINE_AA)
for i in range(24):cv2.circle(im,(300+i*18,790),4,(70,130,165),-1,cv2.LINE_AA)
sl('print',im)
