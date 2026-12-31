import numpy as np, json, io, base64
from multiprocessing import Pool
from PIL import Image
from scipy.interpolate import CubicSpline
A=lambda *a:np.array(a,float)
R=lambda d:np.radians(d)
class S:
    def __init__(s): s.p=[]
    def cap(s,a,b,ra,rb,c,k=.02,f=None): s.p.append(('c',A(*a),A(*b),ra,rb,c,k,f)); return s
    def ell(s,c,r,col,k=.02,f=None): s.p.append(('e',A(*c),A(*r),0,0,col,k,f)); return s
    def box(s,c,h,r,col,k=.01,f=None,rot=None): s.p.append(('b',A(*c),A(*h),r,rot,col,k,f)); return s
    def ev(s,P,col=False):
        d=np.full(P.shape[0],9.);best=np.full(P.shape[0],9.);ix=np.zeros(P.shape[0],int)
        for i,(t,a,b,ra,rb,c,k,f) in enumerate(s.p):
            if t=='c':
                ab=b-a;h=np.clip((P-a)@ab/max(ab@ab,1e-9),0,1);q=np.linalg.norm(P-a-h[:,None]*ab,axis=1)-(ra+(rb-ra)*h)
            elif t=='e':
                k0=np.linalg.norm((P-a)/b,axis=1);k1=np.linalg.norm((P-a)/(b*b),axis=1);q=k0*(k0-1)/np.maximum(k1,1e-6)
            else:
                X=P-a
                if rb is not None: X=X@rb
                w=np.abs(X)-b+ra;q=np.linalg.norm(np.maximum(w,0),axis=1)+np.minimum(w.max(1),0)-ra
            if col: m=q<best;ix[m]=i;best=np.where(m,q,best)
            h=np.clip(.5+.5*(d-q)/k,0,1);d=d*(1-h)+q*h-k*h*(1-h)
        return (d,ix) if col else d
def rot(ax,deg):
    c,s=np.cos(R(deg)),np.sin(R(deg));return {'x':A([1,0,0],[0,c,-s],[0,s,c]),'y':A([c,0,s],[0,1,0],[-s,0,c]),'z':A([c,-s,0],[s,c,0],[0,0,1])}[ax]
def render(s,W,H,ppm,cy,el=14,key=(.55,.75,-.6),rim=(-.5,.55,.8),n=4,cx=0,pal=40,line=True,rimc=(1.5,.85,.45)):
    w,h=W*n,H*n;X,Y=np.meshgrid((np.arange(w)+.5)/n/ppm-W/ppm/2+cx,H/ppm/2-(np.arange(h)+.5)/n/ppm+cy)
    e=R(el);D=A(0,-np.sin(e),np.cos(e));U=A(0,np.cos(e),np.sin(e))
    P=np.stack([X.ravel(),0*X.ravel(),0*X.ravel()],1)+Y.ravel()[:,None]*U-3*D
    N=len(P);hit=np.zeros(N,bool);act=np.arange(N);t=np.zeros(N)
    for _ in range(70):
        if not len(act):break
        d=s.ev(P[act]+t[act,None]*D);t[act]+=d*.85
        hh=d<.0015;hit[act[hh]]=1;act=act[~hh&(t[act]<6)]
    I=np.where(hit)[0];Q=P[I]+t[I,None]*D
    _,ix=s.ev(Q,True);g=.002
    nn=np.stack([s.ev(Q+g*v)-s.ev(Q-g*v) for v in np.eye(3)],1);nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-9
    C=np.zeros((len(I),3));wr=np.zeros(len(I));em=np.zeros(len(I))
    for i,p in enumerate(s.p):
        m=ix==i
        if not m.any():continue
        c=np.tile(A(*p[5][:3])/255,(m.sum(),1))
        if p[7]:c=p[7](Q[m],c)
        C[m]=c;wr[m]=p[5][3] if len(p[5])>3 else 0;em[m]=p[5][4] if len(p[5])>4 else 0
    q=Q*38;nn+=wr[:,None]*np.stack([np.sin(q[:,1]*1.3+2*np.sin(q[:,0]*.7)+q[:,2]),np.sin(q[:,0]*.9+q[:,1]*1.7+1.5*np.sin(q[:,2]*.8)),np.sin(q[:,1]*1.1-q[:,0]*.8)],1);nn/=np.linalg.norm(nn,axis=1)[:,None]
    K=A(*key);K/=np.linalg.norm(K);M=A(*rim);M/=np.linalg.norm(M)
    sh=np.ones(len(I));tt=np.full(len(I),.03)
    for _ in range(14): d=s.ev(Q+nn*.01+K*tt[:,None]);sh=np.minimum(sh,np.clip(9*d/tt,0,1));tt+=np.clip(d,.015,.08)
    ao=np.clip(s.ev(Q+nn*.07)/.07,.25,1)
    L=np.clip(nn@K,0,1)*sh;fr=np.clip(1-np.abs(nn@D),0,1)**1.6*np.clip(nn@M+.25,0,1)
    B=C**2.0*((.36+.2*nn[:,1:2])*A(.85,.85,1.15)*ao[:,None]+L[:,None]*A(1.15,1.0,.82)*1.0)+fr[:,None]*A(*rimc)*(.25+C)*.75
    B=B*(1-em[:,None])+C**2*em[:,None]*1.1
    B=np.clip(B,0,1.2)**.5
    im=np.zeros((N,4));im[I,:3]=np.clip(B,0,1);im[I,3]=1;im=im.reshape(H,n,W,n,4).transpose(0,2,1,3,4).reshape(H,W,n*n,4)
    a=im[...,3].mean(2);rgb=im[...,:3].sum(2)/np.maximum(im[...,3].sum(2),1)[...,None]
    o=np.zeros((H,W,4));on=a>=.45;o[on,:3]=rgb[on];o[on,3]=1
    if line:
        p=np.pad(on,1);nb=(p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:])&~on;o[nb]=[.09,.05,.12,1]
    return (o*255).astype(np.uint8)
# ---------- mens
hip=CubicSpline([0,.15,.35,.5,.7,.85,1],[34,20,-14,-6,36,50,34],bc_type='periodic')
kn=CubicSpline([0,.15,.35,.5,.65,.8,.92,1],[16,40,14,68,108,72,22,16],bc_type='periodic')
ft=CubicSpline([0,.15,.35,.5,.7,.85,1],[5,0,-50,-75,-35,0,5],bc_type='periodic')
SK=(222,164,128,0)
NOOR=dict(jk=(226,150,38,.16),pt=(52,58,92,.14),sh=(235,232,226,.03),sole=(200,60,60,0),hair=(98,44,26,.1),bag=(24,122,124,.05),hood=(236,170,60,.12))
VOS=dict(jk=(46,42,56,.16),pt=(74,38,50,.14),sh=(226,96,30,.03),sole=(240,235,220,0),hair=(222,88,22,.12),bag=(120,30,40,.05),hood=(230,100,28,.12))
def hairf(P,c): return c*(1+.32*np.sin(P[:,0]*150+3*np.sin(P[:,1]*20)))[:,None]
def bagf(P,c):
    y=P[:,1]-bagf.y;c=c.copy();c[(y>-.075)&(y<-.045)]=[.93,.95,.86];c[(y>.09)&(y<.1)]*=.55;c[np.abs(np.abs(P[:,0]-bagf.x)-.075)<.009]*=.6;return c
def person(C,ph=0,mode='run',cape=0,boots=0):
    s=S();C=dict(C)
    if boots:C.update(sh=(196,34,62,.02),sole=(250,206,80,0))
    leg=[];lean=11;arms=None;yaw=0
    if mode=='run':
        for f in(0,.5):p=(ph+f)%1;leg.append((float(hip(p)),float(kn(p)),float(ft(p))))
        yaw=9*np.cos(2*np.pi*(ph-.85));a=np.cos(2*np.pi*(ph-.85))
        arms=[(-12-46*a,82-18*a),(-12+46*a,82+18*a)]
    elif mode=='jump':
        leg=[[(62,74,-10),(-12,58,-60)],[(74,88,-5),(8,92,-70)],[(44,30,10),(-4,46,-40)]][ph];arms=[[(-40,60),(70,60)],[(-60,30),(80,30)],[(-70,20),(30,40)]][ph];lean=[14,16,8][ph]
    elif mode=='slide': leg=[(84,8,70),(100,100,20)];lean=-42;arms=[(-58,8),(70,40)]
    elif mode=='board': leg=[(46,74,0),(30,62,0)];arms=[(-30,30),(48,34)];lean=20
    elif mode=='hang': leg=[(22,52,-30),(-8,40,-50)];arms=[(166,6),(166,6)];lean=4
    pel=A(0,0,0);l1,l2=.42,.42;feet=[]
    def dirv(a):return A(0,-np.cos(R(a)),np.sin(R(a)))
    for i,(h,k,f) in enumerate(leg):
        sx=-.095 if i==0 else .095;hp=pel+A(sx,0,0)+A(0,0,(.03 if i else -.03)*np.sin(R(yaw)));kk=hp+dirv(h)*l1;an=kk+dirv(h-k)*l2;an[0]*=.75
        if mode=='board':kk[0]*=1.5;an[0]=(-.17 if i==0 else .17)
        toe=an+A(0,np.sin(R(f)),np.cos(R(f)))*.17-A(0,.035,0)*np.cos(R(f));heel=an-A(0,np.sin(R(f)),np.cos(R(f)))*.05-A(0,.045,0)*max(np.cos(R(f)),.2);
        if mode=='slide':
            sx2=-.5 if i==0 else -.16;kk[0]+=sx2*.55;an[0]+=sx2;toe[0]+=sx2;heel[0]+=sx2
        feet.append((hp,kk,an,toe,heel))
    low=min(min(f[3][1],f[4][1]) for f in feet)-.04
    if mode=='slide':low=-.3
    if mode=='jump':low=-.86
    if mode=='board':low-=.15
    if mode=='hang':low=-.9
    if mode=='run':
        q=ph%.5
        if q>.35: low-=.10*np.sin(np.pi*(q-.35)/.15)
    o=A(0,-low,0)
    for hp,kk,an,toe,heel in feet:
        hp,kk,an,toe,heel=[v+o for v in(hp,kk,an,toe,heel)]
        s.cap(hp,kk,.092,.062,C['pt'],.03);cal=kk*.68+an*.32+A(0,0,-.018)
        s.cap(kk,an,.06,.04,C['pt'],.03);s.ell(cal,(.056,.09,.056),C['pt'],.04)
        s.cap(an+(kk-an)*.04,an+(kk-an)*(.42 if boots else .1),.047,.058 if boots else .045,C['sh'] if boots else SK,.01)
        s.cap(heel,toe,.048,.04,C['sh'],.02);s.cap(heel-A(0,.026,0),toe-A(0,.022,0),.036,.032,C['sole'],.006)
    pe=pel+o;up=A(0,np.cos(R(lean)),np.sin(R(lean)));bk=A(0,np.sin(R(lean)),-np.cos(R(lean)))
    ch=pe+up*.36;nk=pe+up*.52
    s.ell(pe+A(0,.01,0),(.145,.11,.115),C['pt'],.04)
    s.cap(pe+up*.08,pe+up*.2,.118,.115,C['jk'],.05);s.ell(ch,(.162,.17,.112),C['jk'],.06)
    r=A(np.cos(R(yaw)),0,np.sin(R(yaw)))
    for i,(sa,ea) in enumerate(arms):
        sg=-1 if i==0 else 1;sh=nk-up*.055+r*sg*.165
        el=sh+dirv(sa)*.27+r*sg*.05;ha=el+dirv(sa+ea)*.24-r*sg*.03
        if mode not in('run','hang'):el+=r*sg*.1+A(0,.03,0);ha+=r*sg*.2
        s.cap(sh,el,.064,.05,C['jk'],.04);s.cap(el,ha,.05,.038,C['jk'],.03);s.cap(ha,ha+(ha-el)*.12,.036,.03,SK,.012);s.ell(ha+(ha-el)*.3,(.036,.043,.036),SK,.012)
    hl=lean*.35;hu=A(0,np.cos(R(hl)),np.sin(R(hl)));hd=nk+hu*.185+A(0,0,.02)
    s.cap(nk,nk+hu*.1,.05,.048,SK,.02);s.ell(hd,(.082,.11,.098),SK,.02)
    s.ell(nk+bk*.055+up*.02,(.1,.05,.05),C['hood'],.03)
    hc=hd+A(0,.018,-.016);s.ell(hc,(.096,.115,.108),C['hair'],.02,hairf)
    for sg in(-1,1):s.ell(hd+A(sg*.088,-.012,.012),(.013,.026,.018),SK,.008)
    sw=np.sin(2*np.pi*ph*1) if mode=='run' else 0;lift=[.02+.05*np.cos(4*np.pi*ph) if mode=='run' else 0,.0][0]
    if mode=='jump':lift=[-.05,.04,.16][ph]
    pt=hc+A(0,.045,-.1);s.ell(pt,(.026,.026,.026),C['hood'],.005);v=A(sw*.35,-.35+lift*3,-1.);
    for j in range(5):
        v=v/np.linalg.norm(v);q2=pt+v*.075;w=[.036,.047,.044,.034,.02,.006];s.cap(pt,q2,w[j],w[j+1],C['hair'],.025,hairf);pt=q2;v=v+A(sw*.25,-.55+lift*4,.1)
    bg=pe+up*.31+bk*.165;bagf.y,bagf.x=bg[1],bg[0]
    s.box(bg,(.125,.16,.062),.045,C['bag'],.01,lambda P,c,y=bg[1],x=bg[0]:(setattr(bagf,'y',y),setattr(bagf,'x',x),bagf(P,c))[2],rot('x',lean))
    if cape:
        cc=(150,34,84,.12);n=6;pv=nk+bk*.07
        fl={'run':.62+.16*np.sin(4*np.pi*ph),'jump':[.25,.9,1.5][ph] if mode=='jump' else 0,'slide':.5,'board':.8,'hang':.7}[mode]
        for j in range(n):
            t=(j+1)/n;v=A(.04*np.sin(6*t+2*np.pi*ph),-1+fl*.8+.25*np.sin(5*t-4*np.pi*ph),-.5-fl);v/=np.linalg.norm(v);q2=pv+v*.095
            if q2[1]<.06:q2[1]=.06
            for sg in(-1,-.67,-.33,0,.33,.67,1):
                w0,w1=.1+.025*j,.1+.025*(j+1);z=.02*np.sin(sg*6+j*.8+2*np.pi*ph);s.cap(pv+A(sg*w0,0,z),q2+A(sg*w1,0,z),.04,.04,cc,.05)
            pv=q2
    return s,bg
EL=16
def bodyjob(a):
    who,ph,mode,cape,boots=a;s,bg=person(who,ph,mode,cape,boots);im=render(s,72,84,42,.93,EL)
    e=R(EL);return im,[round(36+bg[0]*42,1),round(42-((bg[1]*np.cos(e)+bg[2]*np.sin(e))-.93)*42,1)]
# ---------- dieren en dingen
def tabby(P,c):return c*(1-.38*(np.sin(P[:,1]*62+5*np.abs(P[:,0])*12)>.45))[:,None]
def cat():
    g=(150,140,136,.12);w=(236,228,218,.08);s=S()
    s.ell((0,.2,.06),(.2,.2,.2),g,.05,tabby).ell((0,.2,-.07),(.13,.16,.1),w,.04).ell((-.13,.09,0),(.1,.1,.15),g,.04,tabby).ell((.13,.09,0),(.1,.1,.15),g,.04,tabby)
    for x in(-.06,.06):s.cap((x,.2,-.13),(x,.04,-.17),.045,.045,w,.03)
    s.cap((.2,.05,.05),(.27,.05,-.12),.045,.04,g,.03,tabby).cap((.27,.05,-.12),(.1,.045,-.25),.04,.03,g,.03,tabby)
    H=A(0,.45,-.06);s.ell(H,(.145,.12,.115),g,.04,tabby)
    for x in(-1,1):
        s.cap(H+A(x*.085,.07,0),H+A(x*.115,.17,0),.045,.008,g,.02).cap(H+A(x*.088,.075,-.03),H+A(x*.112,.14,-.018),.024,.004,(214,140,140,0),.005)
        s.ell(H+A(x*.06,.018,-.098),(.033,.026,.02),(236,206,40,0,.7),.004,lambda P,c,X=x*.06:np.where((np.abs(P[:,0]-X)<.009)[:,None],.05,c))
        s.cap(H+A(x*.02,.04,-.118),H+A(x*.1,.062,-.092),.016,.014,(96,86,84),.01)
        s.ell(H+A(x*.03,-.045,-.11),(.042,.032,.03),w,.015)
    s.ell(H+A(0,-.018,-.135),(.014,.01,.01),(190,96,96),.004);return s
def pig(f):
    b=(112,118,138,.05);s=S();y=.17
    def nf(P,c):
        c=c.copy();t=np.clip((P[:,0]-.06)*9,0,1)[:,None];return c*(1-t)+t*np.where((np.sin(P[:,1]*90)>0)[:,None],A(.2,.5,.42),A(.45,.3,.52))
    s.ell((0,y,0),(.13,.075,.07),b,.03,nf).cap((.08,y+.03,0),(.125,y+.12,0),.045,.032,b,.03,nf).ell((.135,y+.135,0),(.036,.034,.032),(84,92,116),.01).cap((.165,y+.13,0),(.195,y+.118,0),.012,.004,(220,190,170),.004).ell((.145,y+.142,-.028),(.009,.009,.008),(240,110,30,0,.8),.002)
    s.cap((-.1,y,0),(-.22,y-.02,0),.04,.022,(70,74,92),.02)
    if f==0:
        s.ell((-.02,y+.01,-.045),(.115,.055,.035),(150,156,172,.05),.02,lambda P,c:c*np.where(np.abs(np.sin(P[:,0]*34))<.35,.45,1)[:,None])
        for x in(-.01,.035):s.cap((x,y-.06,0),(x,.02,0),.009,.008,(214,90,80),.004).cap((x,.015,0),(x+.03,.01,0),.008,.006,(214,90,80),.004)
    else:
        q=1 if f==1 else -.55
        for z in(-1,1):s.cap((.03,y+.04,z*.04),(-.03,y+.04+q*.13,z*.13),.045,.04,(150,156,172,.05),.03).cap((-.03,y+.04+q*.13,z*.13),(-.12,y+.04+q*.27,z*.2),.04,.012,(92,96,116),.03)
    return s
def puppy():
    g=(222,170,96,.1);d=(168,108,54,.1);s=S();H=A(0,.14,0)
    s.ell(H,(.115,.11,.1),g,.03).ell(H+A(0,-.03,-.09),(.055,.045,.06),(244,216,170),.03).ell(H+A(0,-.008,-.15),(.02,.015,.014),(30,22,26),.004).ell(H+A(0,-.075,-.125),(.022,.03,.012),(232,100,110),.006)
    for x in(-1,1):
        s.cap(H+A(x*.095,.06,0),H+A(x*.15,-.07,-.02),.036,.045,d,.02).ell(H+A(x*.045,.025,-.092),(.017,.02,.014),(28,20,24),.003).ell(H+A(x*.041,.033,-.105),(.006,.006,.005),(255,255,255,0,1),.001).ell(A(x*.07,.02,-.07),(.036,.03,.035),(244,216,170),.01)
    return s
def cake():
    s=S().box((0,.1,0),(.15,.1,.1),.015,(244,160,184));s.box((0,.1,-.002),(.022,.104,.104),.004,(250,246,240),.002).box((0,.205,0),(.155,.012,.104),.006,(248,190,206),.003)
    for x in(-1,1):s.ell((x*.05,.235,-.03),(.05,.024,.025),(216,40,84),.01)
    return s.ell((0,.232,-.04),(.018,.018,.018),(180,24,66),.004)
def balloons():
    s=S()
    for x,y,z,c in((-.14,.78,0,(228,56,72)),(.15,.86,.05,(58,140,220)),(.01,1.04,-.03,(248,196,50))):
        s.ell((x,y,z),(.125,.15,.125),c,.004).cap((x,y-.15,z),(x,y-.17,z),.012,.02,c,.004).cap((x,y-.17,z),(0,.0,0),.006,.006,(240,236,230),.002).ell((x-.045,y+.06,z-.105),(.022,.034,.02),(255,250,245,0,.8),.004)
    return s
def roll():
    f=lambda P,c:c*(1-.42*(np.sin(P[:,1]*115+P[:,0]*14)>.35))[:,None]
    w=(226,178,112,.06);return S().cap((0,.09,0),(0,.29,0),.125,.125,(236,54,128,.03),.004,f).cap((0,.03,0),(0,.05,0),.0,.0,w).box((0,.045,0),(.16,.035,.16),.03,w,.004).box((0,.335,0),(.16,.035,.16),.03,w,.004).cap((.1,.2,-.1),(.21,.08,-.08),.014,.012,(250,110,170,0),.004)
def cookie():
    s=S().ell((0,.2,0),(.18,.18,.06),(206,144,78,.12),.01)
    for x,y in((-.07,.26),(.05,.28),(.09,.17),(-.02,.18),(-.1,.14),(.03,.08)):s.ell((x,y,-.045),(.03,.026,.026),(72,38,28),.004)
    return s
def bolt():
    c=(255,214,50,0,.35);return S().box((.03,.3,0),(.055,.13,.05),.01,c,.01,None,rot('z',-28)).box((-.045,.12,0),(.045,.14,.05),.01,c,.01,None,rot('z',-28)).box((0,.21,0),(.12,.035,.05),.01,c,.01)
def heart():
    c=(226,40,70);s=S()
    for x in(-1,1):s.cap((x*.075,.26,0),(0,.1,0),.092,.035,c,.03)
    return s.ell((-.09,.29,-.08),(.022,.03,.015),(255,220,225,0,.9),.004)
def mag():
    s=S();c=(214,40,58,.03);w=(236,236,240)
    P=[(np.cos(t)*.13,.17-np.sin(t)*.13,0) for t in np.linspace(0,np.pi,9)]
    for a,b in zip(P,P[1:]):s.cap(a,b,.055,.055,c,.02)
    for x in(-.13,.13):s.cap((x,.17,0),(x,.27,0),.055,.055,c,.01).box((x,.33,0),(.055,.05,.055),.015,w,.002)
    return s
def star():
    s=S();c=(255,204,40,0,.3)
    for k in range(5):
        a=np.pi/2+k*2*np.pi/5;s.cap((0,.21,0),(np.cos(a)*.17,.21+np.sin(a)*.17,0),.085,.02,c,.05)
    return s.ell((-.04,.26,-.075),(.02,.028,.012),(255,252,230,0,.9),.004)
def drone():
    g=(70,78,96,.03);s=S().box((0,.2,0),(.15,.065,.16),.05,(236,232,222),.02).box((0,.2,-.15),(.09,.03,.02),.01,(226,96,30),.004)
    for x in(-1,1):
        for z in(-1,1):s.cap((x*.1,.22,z*.08),(x*.36,.27,z*.2),.02,.018,g,.02).cap((x*.36,.25,z*.2),(x*.36,.31,z*.2),.026,.022,g,.01).ell((x*.36,.325,z*.2),(.15,.008,.15),(168,190,210),.002)
    s.cap((-.13,.02,0),(.13,.02,0),.018,.018,(226,96,30),.004)
    for x in(-.12,.12):s.cap((x,.02,0),(x,.16,0),.013,.013,g,.004)
    return s.ell((.06,.2,-.165),(.014,.014,.01),(120,255,140,0,1),.002)
def board():
    s=S().box((0,.1,0),(.3,.018,.11),.016,(226,64,110,.03),.004,lambda P,c:np.where((np.abs(np.abs(P[:,0])-.12)<.03)[:,None],A(1,.8,.25),c))
    for x in(-1,1):
        s.cap((x*.27,.105,0),(x*.35,.15,0),.03,.022,(226,64,110),.02)
        for z in(-1,1):s.cap((x*.2,.04,z*.06),(x*.2,.04,z*.1),.04,.04,(244,240,226),.004)
    return s
OBJ=dict(mag=(mag,24,24,52,.2,0),star=(star,24,24,52,.21,0),drone=(drone,50,26,48,.18,14),board=(board,34,14,46,.09,10),cat=(cat,44,44,64,.3,0),pig0=(lambda:pig(0),30,26,60,.17,0),pig1=(lambda:pig(1),34,38,60,.22,0),pig2=(lambda:pig(2),34,38,60,.13,0),puppy=(puppy,24,20,56,.13,4),cake=(cake,24,20,56,.12,12),ball=(balloons,34,72,52,.6,4),roll=(roll,24,24,50,.19,14),cookie=(cookie,22,22,50,.2,4),bolt=(bolt,24,28,56,.2,0),heart=(heart,20,18,56,.2,0))
def objjob(k):f,W,H,p,cy,e=OBJ[k];return render(f(),W,H,p,cy,e)
def png(a,pal):
    im=Image.fromarray(a);al=im.getchannel('A').point(lambda v:255 if v>127 else 0);q=im.convert('RGB').quantize(pal,method=Image.Quantize.MEDIANCUT,dither=0).convert('RGB');q.putalpha(al);q=q.quantize(pal+1,method=Image.Quantize.FASTOCTREE,dither=0) if 0 else q
    b=io.BytesIO();q.save(b,'PNG',optimize=True);return q,'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
if __name__=='__main__':
    out={};NR=12
    fr=[(i/NR,'run') for i in range(NR)]+[(i,'jump') for i in range(3)]+[(0,'slide'),(0,'board'),(0,'hang')]
    jobs=[(NOOR,p,m,c,b) for c in(0,1) for b in(0,1) for p,m in fr]+[(VOS,p,m,0,0) for p,m in fr]
    with Pool() as P:
        r=P.map(bodyjob,jobs);o=P.map(objjob,list(OBJ))
    n=len(fr);names=['n00','n01','n10','n11','vos'];ims=[]
    for i,k in enumerate(names):
        im,out[k]=png(np.concatenate([x[0] for x in r[i*n:i*n+n]],1),44);ims.append(im)
    out['anchor']=[x[1] for x in r[:n]]
    for k,a in zip(OBJ,o):im,out[k]=png(a,28);im.save(f's_{k}.png')
    json.dump(out,open('spr.json','w'));print(len(json.dumps(out)))
    W=72*n;sh=Image.new('RGB',(W,84*5+80),(120,110,140))
    for i,im in enumerate(ims):sh.paste(im,(0,84*i),im)
    x=0
    for k in OBJ:im=Image.open(f's_{k}.png');sh.paste(im,(x,84*5+2),im);x+=im.width+6
    sh.resize((W*2,sh.height*2),0).crop((0,0,W*2,sh.height*2)).save('sheet.png')
