import numpy as np, sympy as sp, time
from math import log
t0=time.time()
def block(x,Jn):
    j=np.arange(1,Jn+1); return x**np.maximum.outer(j,j)-x**np.add.outer(j,j), x**j
_h={}
def h(m):
    if m not in _h:
        if m<3000: C,w=block(1.0/m,40); _h[m]=log(m)*np.linalg.eigvalsh(C)[-1]
        else: x=1.0/m; _h[m]=log(m)*(x-x*x+x**3+x**5)
    return _h[m]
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
# niveaux fusionnes (premiers : j=1 ; puissances : j>=2), uniquement pour EVALUER la lecture
lev=[]
for p in sp.primerange(2,6000):
    if p<400:
        C,w=block(1.0/p,40); ev=np.sort(np.linalg.eigvalsh(C))[::-1]
        for j,e in enumerate(ev[:6]):
            if log(p)*e>1e-5: lev.append((log(p)*e,p,j+1))
    else: lev.append((h(p),p,1))
lev.sort(reverse=True)
def hinv(lam):      # reel y avec h(y)=lam, par interpolation entre entiers
    m=4
    while h(m)>=lam: m+=1
    return m-1+(h(m-1)-lam)/(h(m-1)-h(m))
for N in (10000,60000):
    ev=spectrum(N); ok=0; bad=[]; maxp=0
    for k,(d,p,j) in enumerate(lev):
        if k==0 or j!=1 or p<5: continue
        if k>=len(ev): break
        y=hinv(ev[k]); good=(p-1<y<=p)
        if not good: bad.append((p,round(y,2)))
        if len(bad)>=6: break
    print("N=%d : premiers p>=5 mal lus (p, valeur lue y ; correct si p-1<y<=p) :"%N,bad[:6],"  t=%.0fs"%(time.time()-t0))
ev=spectrum(60000)
print("lecture y=h^-1(vp) pour les 22 premieres valeurs propres apres les deux premieres (N=60000) :")
print("  ",[round(hinv(ev[k]),2) for k in range(2,24)])
print("   niveaux attendus (p,j) :",[(p,j) for d,p,j in lev[2:24]])
