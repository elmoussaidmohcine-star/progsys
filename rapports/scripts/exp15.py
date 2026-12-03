import numpy as np, sympy as sp, time
from math import log, ceil
t0=time.time()
def block(x,Jn):
    j=np.arange(1,Jn+1); return x**np.maximum.outer(j,j)-x**np.add.outer(j,j), x**j
_h={}
def h(m):      # niveau h(m) = log m * kappa_1(1/m), pour m entier >= 2
    if m not in _h:
        C,w=block(1.0/m,40); _h[m]=log(m)*np.linalg.eigvalsh(C)[-1]
    return _h[m]
def levels(p,Jn=40):
    C,w=block(1.0/p,Jn); ev,V=np.linalg.eigh(C)
    return [(log(p)*ev[i],log(p)*(w@V[:,i])**2) for i in range(Jn-1,-1,-1) if log(p)*ev[i]>1e-13]
# ---------- (a) exceptions sur l'operateur limite, p < 3000
Q=10**6
D=[];Cc=[];PR=[];JJ=[]
for p in sp.primerange(2,Q):
    if p<3000:
        for j,(d,c) in enumerate(levels(p,min(40,int(36.8/log(p))))): D.append(d);Cc.append(c);PR.append(p);JJ.append(j+1)
    else:
        x=1.0/p; D.append(log(p)*(x-x*x+x**3+x**5)); Cc.append(log(p)*x*x*(1+2*x)); PR.append(p); JJ.append(1)   # mode principal seul
D=np.array(D);Cc=np.array(Cc);PR=np.array(PR);JJ=np.array(JJ)
o=np.argsort(-D); D=D[o];Cc=Cc[o];PR=PR[o];JJ=JJ[o]; tau=1.0/Q
def root(k):
    gap=D[k-1]-D[k]; diff=D[k]-D
    f=lambda dl: (Cc/(diff+dl)).sum()+tau/(D[k]+dl)-1
    lo,hi=-36.0,-1e-12
    for _ in range(70):
        mid=0.5*(lo+hi)
        if f(gap*np.exp(mid))>0: lo=mid
        else: hi=mid
    return gap*np.exp(0.5*(lo+hi))
exc=[]
for k in np.nonzero((JJ==1)&(PR>=5)&(PR<3000))[0]:
    k=int(k); p=int(PR[k]); s=root(k)/(h(p-1)-h(p))
    if s>0.6: exc.append((p,round(float(s),3),"mode juste en dessous : p=%d j=%d"%(PR[k+1],JJ[k+1])))
print("(a) operateur limite, 5<=p<3000 : premiers ou le decalage depasse 0.6 :"); [print("    ",e) for e in exc]
print("    t=%.0fs"%(time.time()-t0))
# ---------- (b) reconstruction des premiers a partir du spectre de A_N (matrice sans aucun nombre premier)
def spectrum(N):
    pp=[]
    for p in sp.primerange(2,N+1):
        q=p
        while q<=N: pp.append((q,p)); q*=p
    pp.sort(); q=np.array([a for a,b in pp],dtype=np.int64); Pp=np.array([b for a,b in pp]); lamv=np.log(Pp.astype(float))
    l=np.outer(q,q); idx={}
    for i,pv in enumerate(Pp): idx.setdefault(int(pv),[]).append(i)
    for pv,ii in idx.items():
        ii=np.array(ii); l[np.ix_(ii,ii)]=np.maximum.outer(q[ii],q[ii])
    return np.sort(np.linalg.eigvalsh(np.sqrt(np.outer(lamv,lamv))*(N//l)/N))[::-1]
def hinv_ceil(lam):       # plus petit entier m>=4 avec h(m) < lam
    m=4
    while h(m)>=lam: m+=1
    return m
def sieve(ev,odd):
    found=[3,2]; ghosts=[]
    for p in found: ghosts+=[d for d,c in levels(p)[1:]]
    ghosts.sort(reverse=True); out=[]
    for lam in ev[2:]:
        m=hinv_ceil(lam)
        if odd and m%2==0: m+=1
        g=ghosts[0] if ghosts else 0
        if g>h(m) and g<lam: ghosts.pop(0); continue        # valeur propre d'une puissance p^j, j>=2
        out.append(m); ghosts+=[d for d,c in levels(m)[1:] if d>1e-6]; ghosts.sort(reverse=True)
        if len(out)>400: break
    return out
true=list(sp.primerange(5,5000))
for N in (2000,10000,60000):
    ev=spectrum(N)
    for odd in (False,True):
        out=sieve(ev,odd); n=0
        while n<len(out) and out[n]==true[n]: n+=1
        print("(b) N=%6d  %s : %3d premiers consecutifs corrects (5..%d) ; premiere erreur : lu %s, attendu %d   t=%.0fs"%(N,"arrondi impair " if odd else "arrondi simple ",n,true[n-1] if n else 0,out[n] if n<len(out) else "-",true[n],time.time()-t0))
ev=spectrum(60000); print("    debut de la suite lue (N=60000, arrondi impair) :",[3,2]+sieve(ev,True)[:30])
