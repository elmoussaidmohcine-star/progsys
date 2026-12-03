import numpy as np, sympy as sp, mpmath as mp, time
from math import log, gcd
mp.mp.dps=30
t0=time.time()
def reduced(N):
    pp=[]
    for p in sp.primerange(2,N+1):
        q=p
        while q<=N: pp.append((q,p)); q*=p
    pp.sort(); q=np.array([a for a,b in pp],dtype=np.int64); Pp=np.array([b for a,b in pp]); lamv=np.log(Pp.astype(float))
    l=np.outer(q,q); idx={}
    for i,pv in enumerate(Pp): idx.setdefault(int(pv),[]).append(i)
    for pv,ii in idx.items():
        ii=np.array(ii); l[np.ix_(ii,ii)]=np.maximum.outer(q[ii],q[ii])     # ppcm sur un meme axe = max (diagonale comprise)
    return np.sqrt(np.outer(lamv,lamv))*(N//l)/N
# controle complet contre la vraie matrice
N=900
A=np.array([[log(gcd(i,j)) for j in range(1,N+1)] for i in range(1,N+1)])
evA=np.sort(np.linalg.eigvalsh(A))[::-1]/N; evR=np.sort(np.linalg.eigvalsh(reduced(N)))[::-1]
print("controle N=900 : ecart max entre vp de la matrice complete et de la matrice reduite : %.1e ; min vp reduite : %.2e"%(np.abs(evA[:len(evR)]-evR).max(),evR.min()))
def f(mu,x,terms=50):
    s=mp.mpf(0); a=mp.mpf(1)
    for n in range(terms):
        s+=a; a*= -mu*x**(n+2)/((1-x**(n+1))*(1-x**(n+2)))
    return s
def kappa(p,count):
    x=1.0/p; Jn=40
    C=np.array([[x**max(j,k)-x**(j+k) for k in range(1,Jn+1)] for j in range(1,Jn+1)])
    return list(np.sort(np.linalg.eigvalsh(C))[::-1][:count])
# toutes les valeurs propres de blocs d = log p * kappa_{p,j} au-dessus de 1e-3
d=[]
for p in sp.primerange(2,12000):
    if p<200:
        for j,k in enumerate(kappa(p,4)): d.append((log(p)*k,p,j+1))
    else:
        d.append((log(p)*(1/p-1/p**2+1/p**3),p,1))     # developpement, erreur relative < 1e-7
        d.append((log(p)*(1-1/p)/p**2,p,2))
d.sort(reverse=True); dv=np.array([a for a,b,c in d])
for N in (10000,40000):
    ev=np.sort(np.linalg.eigvalsh(reduced(N)))[::-1]
    print("N=%d : %d vp > 0 ; min = %.2e ; lambda_1/N = %.6f  (t=%.0fs)"%(N,len(ev),ev.min(),ev[0],time.time()-t0))
    print("   x    seuil      #vp(A_N)/N > seuil    pi(x)   blocs j>=2   N_D predit   ecart")
    for x in (10,30,100,200,300,500,1000,2000,5000):
        if x>N//4: continue
        p1=sp.prevprime(x+1); p2=sp.nextprime(x)
        t=0.5*(log(p1)*(1/p1-1/p1**2+1/p1**3)+log(p2)*(1/p2-1/p2**2+1/p2**3)) if p1>=200 else 0.5*(log(p1)*kappa(p1,1)[0]+log(p2)*kappa(p2,1)[0])
        cnt=int((ev>t).sum()); ND=int((dv>t).sum()); hi=sum(1 for a,b,c in d if a>t and c>=2)
        print("%5d  %.6f        %5d            %4d      %3d        %5d       %+d"%(x,t,cnt,sp.primepi(x),hi,ND,cnt-ND))
# entrelacement fin pour N=40000 : ecart relatif entre vp_k(A_N)/N et d_{k-1}
k=np.arange(2,400)
print("ecart relatif median |vp_k/N - d_{k-1}|/d_{k-1} pour k=2..400 (N=40000) : %.2e ; max : %.2e"%(np.median(np.abs(ev[k-1]-dv[k-2])/dv[k-2]),np.max(np.abs(ev[k-1]-dv[k-2])/dv[k-2])))
print("k*vp_k/N pour k=50,200,1000 :",[round(float(kk*ev[kk-1]),4) for kk in (50,200,1000)])
