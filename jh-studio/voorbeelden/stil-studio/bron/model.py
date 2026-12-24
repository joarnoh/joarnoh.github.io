# Koptelefoon "Stil Studio": eigen ontwerp, elk onderdeel een eigen 3D-object. Eenheid cm, X = links/rechts, Z = omhoog.
import bpy,numpy as np,math,sys,os
from math import pi,cos,sin
UIT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;rng=np.random.default_rng(4)
MAT={}
KL=dict(schil=(.030,.030,.031),alu=(.62,.62,.61),plaat=(.50,.50,.49),chroom=(.80,.80,.79),leer=(.022,.021,.020),stof=(.035,.034,.033),doek=(.05,.05,.05),kunst=(.018,.018,.018),rubber=(.012,.012,.012),membraan=(.42,.40,.37),koper=(.72,.33,.17),goud=(.83,.58,.24),print=(.012,.020,.016),chip=(.010,.010,.011),accu=(.30,.30,.30),tape=(.62,.32,.05),wit=(.75,.74,.71),band=(.030,.030,.031))
def mat(n):
    if n not in MAT:
        m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*KL[n],1);MAT[n]=m
    return MAT[n]
class Mesh:
    """verzamelt losse stukken met elk een materiaal tot één onderdeel"""
    def __init__(s):s.v=[];s.f=[];s.u=[];s.m=[];s.mats=[];s.n=0
    def add(s,v,f,uv,m):
        v=np.asarray(v,float)
        if m not in s.mats:s.mats.append(m)
        k=s.mats.index(m);s.v.append(v);s.f+= [tuple(int(i)+s.n for i in q) for q in f];s.u+=[[tuple(c) for c in q] for q in uv];s.m+=[k]*len(f);s.n+=len(v);return s
    def naar(s,naam,fn=None,hoek=34):
        V=np.concatenate(s.v);V=fn(V) if fn else V
        me=bpy.data.meshes.new(naam);me.from_pydata(V.tolist(),[],s.f);uv=me.uv_layers.new(name='UVMap')
        uv.data.foreach_set('uv',[x for q in s.u for c in q for x in c]);me.polygons.foreach_set('material_index',s.m)
        for m in s.mats:me.materials.append(mat(m))
        me.validate(clean_customdata=False);me.update()
        import bmesh;b=bmesh.new();b.from_mesh(me);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me);b.free()
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.set_sharp_from_angle(angle=math.radians(hoek))
        o=bpy.data.objects.new(naam,me);sc.collection.objects.link(o);return o
def rooster(P,su,sv,u=1,v=1,dichtu=False,dichtv=False):
    """P: (nu,nv,3) punten -> vlakken met uv"""
    a,b,_=P.shape;F=[];U=[]
    for i in range(a if dichtu else a-1):
        for j in range(b if dichtv else b-1):
            i2=(i+1)%a;j2=(j+1)%b;F.append((i*b+j,i2*b+j,i2*b+j2,i*b+j2));na=a if dichtu else a-1;nb=b if dichtv else b-1
            U.append([(i/na*u,j/nb*v),((i+1)/na*u,j/nb*v),((i+1)/na*u,(j+1)/nb*v),(i/na*u,(j+1)/nb*v)])
    return P.reshape(-1,3),F,U
HW,HH,EX=3.85,4.6,2.45   # omtrek van de oorschelp: half breed (y), half hoog (z), hoekigheid
def omtrek(t,d=0.,hw=HW,hh=HH,e=EX):
    c,s=np.cos(t),np.sin(t);return (hw-d)*np.sign(c)*np.abs(c)**(2/e),(hh-d)*np.sign(s)*np.abs(s)**(2/e)
def ovaal(M,prof,m,n=128,dicht=False,uv=(18,2),ruis=None,rond=None,vlak=False):
    """profiel [(a,d)] rond de omtrek; a = langs de as naar buiten, d = afstand van de rand naar binnen. rond=straal: cirkel in plaats van ovaal (d = straal)"""
    t=np.linspace(0,2*pi,n,endpoint=False);P=np.zeros((n,len(prof),3))
    for j,(a,d) in enumerate(prof):
        if rond:y,z=d*np.cos(t),d*np.sin(t)
        else:y,z=omtrek(t,min(d,HW-.0005))
        P[:,j]=np.stack([np.full(n,a),y,z],1)
    if ruis is not None:P=ruis(P,t)
    v,f,u=rooster(P,1,1,*uv,dichtu=True,dichtv=dicht)
    if vlak:u=[[(v[i][1]/9.4+.5,v[i][2]/9.4+.5) for i in q] for q in f]
    return M.add(v,f,u,m)
def boogje(ca,cd,r,a0,a1,k=8):return [(ca+r*sin(pi/180*(a0+(a1-a0)*i/k)),cd+r*cos(pi/180*(a0+(a1-a0)*i/k))) for i in range(k+1)]
def veeg(M,pad,tan_b,w,h,m,e=3.2,n=20,uv=(20,2),dop=True):
    """doorsnede (superellips) langs een pad. tan_b: breedterichting per punt"""
    pad=np.asarray(pad,float);L=len(pad);T=np.gradient(pad,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];B=np.broadcast_to(np.asarray(tan_b,float),pad.shape).copy();B-=T*(B*T).sum(1)[:,None];B/=np.linalg.norm(B,axis=1)[:,None];N=np.cross(T,B)
    a=np.linspace(0,2*pi,n,endpoint=False);x=np.sign(np.cos(a))*np.abs(np.cos(a))**(2/e)/2;y=np.sign(np.sin(a))*np.abs(np.sin(a))**(2/e)/2;P=np.zeros((L,n,3))
    for i in range(L):
        q=i/(L-1);ww=w(q) if callable(w) else w;hh=h(q) if callable(h) else h;P[i]=pad[i]+np.outer(x*ww,B[i])+np.outer(y*hh,N[i])
    v,f,u=rooster(P,1,1,*uv,dichtv=True)
    if dop:
        f=f+[tuple(range(n)),tuple(range((L-1)*n,L*n))[::-1]];u=u+[[(0,0)]*n,[(0,0)]*n]
    return M.add(v,f,u,m)
def cil(M,p,as_,r,l,m,n=28,af=.04,uv=(4,1)):
    """cilinder met afgeronde randen, midden p, as as_"""
    as_=np.asarray(as_,float)/np.linalg.norm(as_);h=np.array([0,0,1.]) if abs(as_[2])<.9 else np.array([1.,0,0]);e1=np.cross(as_,h);e1/=np.linalg.norm(e1);e2=np.cross(as_,e1);t=np.linspace(0,2*pi,n,endpoint=False)
    pr=[(-l/2,0),(-l/2,r-af),(-l/2+af*.3,r-af*.3),(-l/2+af,r),(l/2-af,r),(l/2-af*.3,r-af*.3),(l/2,r-af),(l/2,0)];P=np.zeros((n,len(pr),3))
    for j,(a,q) in enumerate(pr):q=max(q,1e-4);P[:,j]=np.asarray(p)+a*as_+q*(np.cos(t)[:,None]*e1+np.sin(t)[:,None]*e2)
    v,f,u=rooster(P,1,1,*uv,dichtu=True);return M.add(v,f,u,m)
def blok(M,p,s,m,r=.03,e=6):
    """blokje met afgeronde randen: X is de dikte"""
    n=24;t=np.linspace(0,2*pi,n,endpoint=False);c,q=np.cos(t),np.sin(t);y=np.sign(c)*np.abs(c)**(2/e);z=np.sign(q)*np.abs(q)**(2/e);r=min(r,s[0]*.4,s[1]*.2,s[2]*.2)
    pr=[(-.5,None),(-.5,r),(-.5+r/s[0],0),(.5-r/s[0],0),(.5,r),(.5,None)];P=np.zeros((n,len(pr),3))
    for j,(a,d) in enumerate(pr):
        k=(1e-4,1e-4) if d is None else (s[1]/2-d,s[2]/2-d);P[:,j]=np.stack([np.full(n,p[0]+a*s[0]),p[1]+y*k[0],p[2]+z*k[1]],1)
    v,f,u=rooster(P,1,1,1,1,dichtu=True);return M.add(v,f,u,m)
def buis(M,pts,r,m,n=10,k=40):
    pts=np.asarray(pts,float);t=np.linspace(0,1,len(pts));q=np.linspace(0,1,k);
    # Catmull-Rom
    P=[]
    for s in q:
        i=min(int(s*(len(pts)-1)),len(pts)-2);u=s*(len(pts)-1)-i;a,b,c,d=pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
        P.append(.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    P=np.array(P);T=np.gradient(P,axis=0);h=np.array([.31,.77,.55]);return veeg(M,P,np.cross(T,h),2*r,2*r,m,e=2,n=n,uv=(12,1))
def schroef(M,p,as_,kop=.15,l=.6,m='chroom'):
    as_=np.asarray(as_,float)/np.linalg.norm(as_);p=np.asarray(p,float);cil(M,p,as_,kop,.11,m,24,.03);cil(M,p+as_*.052,as_,kop*.52,.02,'chip',6,.002);cil(M,p-as_*(l/2+.05),as_,kop*.42,l,m,14,.01)
    for i in range(int(l/.075)):cil(M,p-as_*(.12+i*.075),as_,kop*.56,.03,m,14,.012)
    return M
# ---------- de oorschelp, in eigen assen (x = naar buiten) ----------
CX,CZ=7.75,-3.7
def zij(s):
    def f(V):
        V=V.copy();k=.045;x,z=V[:,0].copy(),V[:,2].copy();V[:,0]=x*cos(k)-z*sin(k)*-1*-1;V[:,2]=x*sin(k)+z*cos(k);V[:,0]+=CX;V[:,2]+=CZ;V[:,0]*=s;return V
    return f
def oor(s,N):
    F=zij(s);O=lambda M,n,h=34:M.naar(n+'_'+N,F,h)
    # 1 oorkussen
    M=Mesh();e=2.35;k=np.linspace(0,2*pi,34,endpoint=False);pr=[(-1.16+1.16*np.sign(sin(q))*abs(sin(q))**(2/e),.96+.92*np.sign(cos(q))*abs(cos(q))**(2/e)) for q in k]
    def rimpel(P,t):
        g=np.zeros(P.shape[:2])
        for i in range(9):
            w=rng.integers(5,26);f=rng.uniform(0,6.3);c=rng.uniform(3.3,5.6);g+=np.sin(t*w+f)[:,None]*np.exp(-((k-c)**2)/.10)[None]*rng.uniform(.004,.013)
        P[...,0]+=g;return P
    ovaal(M,pr,'leer',160,True,(16,4),rimpel);ovaal(M,[(-.02,.1),(.10,.1),(.10,1.78),(-.02,1.78)],'kunst',96,True);ovaal(M,boogje(-.10,.035,.035,0,360,8)[:-1],'chip',160,True);O(M,'oorkussen',60)
    # doek voor de luidspreker
    M=Mesh();ovaal(M,[(-.16,1.62),(-.10,1.60),(-.04,1.66),(-.06,1.85),(-.20,2.5),(-.26,3.2),(-.27,HW)],'doek',96,uv=(1,1),vlak=True);ovaal(M,[(-.19,1.58),(-.02,1.58),(-.02,1.74),(-.19,1.74)],'kunst',96,True);O(M,'doek')
    # 2 klankplaat
    M=Mesh();n=128;t=np.linspace(0,2*pi,n,endpoint=False);P=np.zeros((n,8,3))
    for j,(a,mix,d) in enumerate([(.16,0,.34),(.44,0,.34),(.44,.5,.34),(.44,1,2.13),(.62,1,2.08),(.62,1,1.98),(.16,1,1.98),(.16,.5,.34)]):
        y,z=omtrek(t,.34);R=d if mix==1 else 2.13;y2,z2=R*np.cos(t),R*np.sin(t);q=mix;P[:,j]=np.stack([np.full(n,a),y*(1-q)+y2*q,z*(1-q)+z2*q],1)
    v,f,u=rooster(P,1,1,8,2,dichtu=True,dichtv=True);M.add(v,f,u,'kunst')
    for i in range(10):
        h=i/10*2*pi+.31;r0=2.32;y0,z0=omtrek(np.array([h]),.62);p0=np.array([.47,r0*cos(h),r0*sin(h)]);p1=np.array([.47,y0[0],z0[0]]);veeg(M,np.linspace(p0,p1,3),(1,0,0),.16,.07,'kunst',4,8)
    for z in(-3.35,3.35):
        for y in(-.55,0,.55):cil(M,(.45,y,z),(1,0,0),.13,.03,'chip',16,.01)
    O(M,'klankplaat')
    # 3 luidspreker
    M=Mesh();C=lambda pr,m,n=96,d=False,uv=(1,1),ruis=None:ovaal(M,pr,m,n,d,uv,ruis,rond=True)
    C([(.50,1.96),(.50,1.70),(.58,1.68),(.70,1.72),(.72,1.93),(.66,1.96)],'alu',128,True)
    C(boogje(.50,1.53,.17,-90,90,10)[::-1],'rubber',96)
    def rib(P,t):
        r=np.hypot(P[...,1],P[...,2]);P[...,0]+=.022*np.sin(t*30)[:,None]*np.clip((r-.62)/.3,0,1)*np.clip((1.40-r)/.2,0,1);return P
    C([(.50,1.37),(.55,1.25),(.63,1.05),(.72,.85),(.80,.68),(.82,.62)],'membraan',240,ruis=rib);C([(.82,.62),(.78,.63),(.74,.60),(.70,.56)],'koper');C([(.70,.56),(.62,.42),(.565,.22),(.55,.001)],'membraan')
    C([(.86,.60),(1.10,.60),(1.10,.66),(.86,.66)],'koper',96,True)
    for i in range(7):C(boogje(.88+i*.034,.665,.017,0,360,6)[:-1],'koper',72,True)
    for i in range(6):
        h=i/6*2*pi;p=lambda r,a:np.array([a,r*cos(h),r*sin(h)]);veeg(M,[p(1.80,.72),p(1.62,.86),p(1.40,1.02),p(1.22,1.10)],(0,-sin(h),cos(h)),.34,.07,'alu',4,10)
    C([(1.04,1.30),(1.16,1.30),(1.16,.70),(1.04,.70)],'alu',96,True);C([(1.16,1.12),(1.19,1.15),(1.46,1.15),(1.52,1.09),(1.52,.36),(1.50,.32),(1.44,.30),(1.44,.001)],'chroom',96);C([(1.525,.98),(1.525,.93)],'chip')
    for y in(-.18,.18):blok(M,(.90,y*1.4,-1.86),(.05,.22,.34),'goud')
    O(M,'luidspreker')
    # 4 printplaat
    M=Mesh();a=1.72;ovaal(M,[(a,HW),(a,1.0),(a+.015,.985),(a+.075,.985),(a+.09,1.0),(a+.09,HW)],'print',128,vlak=True)
    ovaal(M,[(a+.012,.982),(a+.078,.982)],'goud',128)
    b=a+.09
    L=[(0,.2,1.05,1.05,.13,'chip'),(-1.35,.9,.62,.85,.10,'chip'),(1.35,1.0,.70,.60,.11,'chip'),(.1,-1.35,.95,.55,.10,'chip'),(1.5,-.45,.42,.42,.09,'chroom'),(-1.45,-.55,.36,.62,.12,'chroom'),(0,2.75,1.5,.34,.20,'wit'),(-.2,-2.75,1.0,.32,.20,'wit')] if s<0 else [(0,2.2,1.5,.62,.12,'chip'),(-1.6,1.75,.5,.5,.1,'chip'),(1.6,1.75,.5,.5,.1,'chroom'),(0,-2.75,1.1,.34,.20,'wit'),(1.75,-1.9,.4,.55,.12,'chip')]
    bez=[]
    for y,z,w,h,d,m in L:
        blok(M,(b+d/2,y,z),(d,w,h),m,.02,14 if m!='chroom' else 7);bez.append((y,z,w,h))
        if m=='chip':
            for q in range(int(w/.13)):
                for g in(-1,1):blok(M,(b+.012,y-w/2+.08+q*.13,z+g*(h/2+.035)),(.02,.06,.09),'goud',.004)
        if m=='wit':
            for q in range(int(w/.14)-1):blok(M,(b+d+.004,y-w/2+.15+q*.14,z),(.012,.05,h*.6),'goud',.003)
    i=0
    while i<46:
        y,z=rng.uniform(-2.6,2.6),rng.uniform(-3.2,3.2);w,h=[(.12,.07),(.07,.12),(.18,.10),(.10,.18)][rng.integers(4)]
        if abs(y/2.65)**2.4+abs(z/3.4)**2.4>.9 or any(abs(y-q[0])<(w+q[2])/2+.10 and abs(z-q[1])<(h+q[3])/2+.12 for q in bez) or (s>0 and abs(y)<1.75 and -1.7<z<1.5):continue
        bez.append((y,z,w,h));blok(M,(b+.035,y,z),(.07,w,h),['tape','chip','wit','chip'][rng.integers(4)],.008);
        for g in(-1,1):blok(M,(b+.02,y+(g*w*.42 if w>h else 0),z+(0 if w>h else g*h*.42)),(.048,w*.22 if w>h else w*1.04,h*1.04 if w>h else h*.22),'chroom',.004)
        i+=1
    for y,z in((-1.9,2.15),(1.9,2.15),(-1.9,-2.15),(1.9,-2.15)):cil(M,(a+.046,y,z),(1,0,0),.17,.10,'goud',24,.01);cil(M,(a+.046,y,z),(1,0,0),.10,.106,'chip',20,.004)
    O(M,'printplaat')
    if s>0: # 5 accu, rechts
        M=Mesh();blok(M,(2.10,0,-.1),(.42,3.3,2.75),'accu',.10,9);blok(M,(2.10,0,1.30),(.30,3.0,.16),'tape',.03,8);blok(M,(2.318,0,-.1),(.012,2.3,1.5),'wit',.004,20);blok(M,(2.327,-.55,.32),(.008,.8,.10),'chip',.002,9);blok(M,(2.327,-.35,.05),(.008,1.2,.06),'chip',.002,9);blok(M,(2.327,-.5,-.15),(.008,.9,.06),'chip',.002,9);blok(M,(2.327,.75,-.45),(.008,.42,.42),'chip',.002,30)
        for y,m in((-.35,'koper'),(-.15,'rubber'),(.05,'wit')):buis(M,[(2.10,y,1.36),(2.12,y*1.1,1.7),(2.02,y*.8,2.1),(1.93,y*.6-.1,2.45)],.045,m)
        O(M,'accu')
    else: # 5 laadspoel, links
        M=Mesh();ovaal(M,[(2.02,HW),(2.02,1.35),(2.06,1.33),(2.08,1.35),(2.08,HW)],'kunst',96)
        for i in range(15):ovaal(M,boogje(2.115,1.52+i*.085,.036,0,360,8)[:-1],'koper',112,True,(30,1))
        buis(M,[(2.13,-1.7,-2.9),(2.17,-1.0,-3.05),(2.06,-.6,-3.0),(1.95,-.4,-2.85)],.045,'koper');cil(M,(2.10,0,0),(1,0,0),.55,.05,'chip',40,.01);O(M,'laadspoel')
    # 6 bedrading
    M=Mesh()
    for i,(y,m) in enumerate(((-.27,'koper'),(.27,'rubber'),(-.05,'wit'))):
        buis(M,[(.98,y,-1.95),(1.25,y*1.6,-2.45),(1.55,y*2.2+.1,-2.95),(1.66,y*1.6,-3.15)],.05,m,10,36);cil(M,(.98,y,-1.92),(0,0,1),.075,.18,'goud',14,.02)
    blok(M,(1.62,0,-3.12),(.16,.85,.30),'wit',.02,12);buis(M,[(1.62,.35,-2.98),(1.72,2.0,-2.2),(1.66,2.72,.2),(1.60,2.0,2.7),(1.5,.6,3.75),(1.45,.1,4.0)],.055,'rubber',10,60);O(M,'bedrading')
    # 7 behuizing
    M=Mesh();pr=[(.10,.16),(.10,.03),(.13,0),(1.35,0)]+[(1.35+1.02*sin(q),.92*(1-cos(q))) for q in np.linspace(.12,pi/2-.02,14)]+[(2.40,1.04),(2.37,1.08),(2.28,1.09),(2.28,HW)]
    ovaal(M,pr,'schil',176,uv=(14,6));ovaal(M,[(.10,.16),(1.35,.17)]+[(1.35+.80*sin(q),.17+.90*(1-cos(q))) for q in np.linspace(.2,pi/2,8)]+[(2.15,HW)],'kunst',96)
    ovaal(M,boogje(.42,-.004,.022,0,360,8)[:-1],'chroom',176,True)
    blok(M,(.98,0,-HH+.0),(.36,1.0,.10),'chip',.04,8);blok(M,(.98,0,-HH-.03),(.10,.70,.06),'chroom',.01,8)
    for y in(-1.25,-1.05,-.85):cil(M,(.98,y,-HH+.035),(0,0,1),.055,.05,'chip',14,.01)
    cil(M,(.98,1.15,-HH+.03),(0,0,1),.07,.05,'wit',18,.015)
    for z in(-.55,.55):blok(M,(1.0,(HW+.03),z*1.0-.2),(.42,.12,.92),'schil',.04,5)
    O(M,'behuizing')
    # deksel
    M=Mesh();pr=[(2.30,HW),(2.30,1.14),(2.44,1.14),(2.485,1.20),(2.49,1.22),(2.47,1.6),(2.455,2.4),(2.45,HW)];ovaal(M,pr[:3],'plaat',160,vlak=True);ovaal(M,pr[2:5],'chroom',160);ovaal(M,pr[4:],'plaat',160,vlak=True);ovaal(M,[(2.4545,2.9),(2.4555,2.86),(2.4535,2.82)],'chroom',96);O(M,'deksel')
    # 8 beugel met draaipunten
    M=Mesh();t=np.linspace(-.02,pi+.02,90);y,z=omtrek(t,-.40);pad=np.stack([np.full(90,.80),y,z],1);veeg(M,pad,(1,0,0),lambda q:.72+.42*sin(q*pi),.27,'alu',3.4,24,(26,2))
    for g in(-1,1):cil(M,(.80,g*(HW+.30),0),(0,1,0),.46,.36,'alu',44,.05);cil(M,(.80,g*(HW+.50),0),(0,1,0),.33,.06,'chroom',40,.02);cil(M,(.80,g*(HW+.02),0),(0,1,0),.20,.5,'chroom',28,.03)
    O(M,'beugel')
    # 9 scharnier
    M=Mesh();cil(M,(.80,0,HH+.86),(0,1,0),.43,1.28,'chroom',48,.05)
    for y in(-.42,0,.42):cil(M,(.80,y,HH+.86),(0,1,0),.445,.34,'schil',48,.03)
    blok(M,(.80,0,HH+.55),(.5,.9,.42),'alu',.08,5);blok(M,(.80,0,HH+1.22),(.36,.95,.5),'alu',.08,5);O(M,'scharnier')
    # 14 schroeven
    for i,h in enumerate((.62,pi-.62,pi+.62,-.62)):
        y,z=omtrek(np.array([h]),.72);O(schroef(Mesh(),(.10,y[0],z[0]),(-1,0,0)),f'schroef{i+1}')
    for i,g in enumerate((-1,1)):O(schroef(Mesh(),(.80,g*(HW+.58),0),(0,g,0),.17,.7),f'schroef{i+5}')
for s,N in((-1,'L'),(1,'R')):oor(s,N)
# ---------- hoofdband ----------
def boog(a0,a1,k,off=0.):
    a=np.linspace(a0,a1,k);e=2.22;c,s=np.cos(a),np.sin(a);x=(8.62-off)*np.sign(c)*np.abs(c)**(2/e);z=1.0+(9.6-off)*np.abs(s)**(2/e);return np.stack([x,np.zeros(k),z],1)
G=pi/180;tp=lambda q:1-abs(2*q-1)**2.6
M=Mesh();veeg(M,boog(24*G,156*G,140),(0,1,0),lambda q:1.55+1.75*tp(q),lambda q:.36+.06*tp(q),'band',3.0,28,(30,3))
for g,q in((1,24),(-1,156)):
    p=boog(q*G-.02,q*G+.02,3);veeg(M,p,(0,1,0),1.63,.47,'chroom',3.0,28)
M.naar('hoofdband')
M=Mesh();veeg(M,boog(20*G,160*G,120,.30),(0,1,0),lambda q:.95+1.35*tp(q),.075,'alu',6,16,(40,2))
for q in np.linspace(32,148,15):
    p=boog(q*G,q*G+.001,2,.255)[0];d=boog(q*G,q*G+.01,2,.255);t=d[1]-d[0];n=np.array([-t[2],0,t[0]]);cil(M,p,n/np.linalg.norm(n),.17,.03,'chip',24,.008)
M.naar('binnenframe')
M=Mesh();veeg(M,boog(36*G,144*G,220,.66),(0,1,0),lambda q:1.25+1.85*tp(q),lambda q:.30+(.50+.07*abs(sin(q*pi*11)))*tp(q)**.7,'stof',2.5,28,(34,5));M.naar('hoofdkussen',hoek=60)
for s,N in((1,'R'),(-1,'L')):
    M=Mesh();p=boog(1*G,30*G,40,.0);p=p[p[:,2]>2.05];top=p[0];st=np.array([[zij(1)(np.array([[.80,0,HH+1.35]]))[0][0],0,zij(1)(np.array([[.80,0,HH+1.35]]))[0][2]]]);p=np.concatenate([st+(p[:1]-st)*k for k in(0,.5)]+[p]);veeg(M,p,(0,1,0),.92,.17,'chroom',5,16,(10,1))
    for q in np.linspace(.18,.78,9):
        i=int(q*(len(p)-1));d=p[i+1]-p[i-1];n=np.array([d[2],0,-d[0]]);n/=np.linalg.norm(n);cil(M,p[i]+n*.082,n,.05,.02,'chip',12,.004)
    M.naar('schuif_'+N,(lambda V,s=s:V*np.array([s,1,1])))
# ---------- eigen schaduw per onderdeel (hoekjes donkerder) ----------
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=24;w=bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=1.6
obs=[o for o in sc.objects if o.type=='MESH'];tri=0
for o in obs:o.hide_render=True
for o in obs:
    o.hide_render=False;ca=o.data.color_attributes.new('Color','BYTE_COLOR','CORNER');o.data.color_attributes.active_color=ca;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.bake(type='AO',target='VERTEX_COLORS');o.hide_render=True
    # per punt middelen, en niet donkerder dan nodig
    n=len(o.data.loops);c=np.zeros(n*4,np.float32);ca.data.foreach_get('color',c);c=c.reshape(-1,4);vi=np.zeros(n,np.int32);o.data.loops.foreach_get('vertex_index',vi);mv=np.zeros(len(o.data.vertices));ct=np.zeros_like(mv);np.add.at(mv,vi,c[:,0]);np.add.at(ct,vi,1);g=(mv/np.maximum(ct,1))[vi];g=.34+.66*np.clip(g,0,1)**.9
    c[:,:3]=g[:,None];ca.data.foreach_set('color',c.reshape(-1));o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles)
    m=o.location
for o in obs:o.hide_render=False
print('onderdelen',len(obs),'driehoeken',tri)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(UIT,'model','koptelefoon.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(UIT,'model','koptelefoon.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_yup=True,export_animations=False,export_materials='EXPORT')
