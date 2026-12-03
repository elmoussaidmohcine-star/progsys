import numpy as np, mpmath as mp, sympy as sp, time
from math import log, gcd
mp.mp.dps=40
# ---------- 1. Cov_p : C_{jk} = x^max(j,k) - x^(j+k), x=1/p.  Conjecture : vp = (1-x)/z^2, z^2 = mu*x,
#            mu zeros de f(mu)=sum_n (-mu)^n x^{n(n+3)/2} / ((x;x)_n (x^2;x)_n)   (q-Bessel de Hahn-Exton d'ordre 1, base x)
def f(mu,x,terms=60):
    s=mp.mpf(0); a=mp.mpf(1)   # a = x^{n(n+3)/2}/((x;x)_n (x^2;x)_n) * (-mu)^n
    for n in range(terms):
        s+=a
        a*= -mu*x**(n+2)/((1-x**(n+1))*(1-x**(n+2)))
    return s
def zeros(x,count):
    out=[]; lo=mp.mpf('0.01'); step=mp.mpf('1.05'); flo=f(lo,x)
    while len(out)<count:
        hi=lo*step; fhi=f(hi,x)
        if flo*fhi<0: out.append(mp.findroot(lambda m:f(m,x),(lo,hi),solver='bisect',tol=1e-30,maxsteps=200))
        lo,flo=hi,fhi
    return out
print("1. valeurs propres de Cov_p  vs  (p-1)/mu_i  (zeros de la q-serie)")
for p in (2,3,5,7):
    x=mp.mpf(1)/p; Jn=45
    C=mp.matrix(Jn,Jn)
    for j in range(1,Jn+1):
        for k in range(1,Jn+1): C[j-1,k-1]=x**max(j,k)-x**(j+k)
    ev=sorted([mp.re(e) for e in mp.eigsy(C,eigvals_only=True)],reverse=True)[:5]
    z=zeros(x,5); pred=[(p-1)/m for m in z]
    print("  p=%d  matrice :"%p,[mp.nstr(e,10) for e in ev])
    print("       q-serie :",[mp.nstr(e,10) for e in pred],"  ecart rel max = %s"%mp.nstr(max(abs(a-b)/a for a,b in zip(ev,pred)),3))
# inverse tridiagonal : (p-1)*C^{-1} a diag (p+1)p^j et hors-diag -p^{j+1}
p=3; Jn=8; x=mp.mpf(1)/p
C=mp.matrix(Jn,Jn)
for j in range(1,Jn+1):
    for k in range(1,Jn+1): C[j-1,k-1]=x**max(j,k)-x**(j+k)
Ti=(p-1)*C**-1
print("   (p-1)C^-1 pour p=3, coin 4x4 :",[[int(mp.nint(Ti[i,j])) for j in range(4)] for i in range(4)])
# ---------- 2. spectre de A_N/N  vs  operateur limite B = u u^T + somme directe log p * Cov_p
def primepowers(Q):
    out=[]
    for p in sp.primerange(2,Q+1):
        q=p
        while q<=Q: out.append((q,p)); q*=p
    return sorted(out)
def Blim(Q):
    pp=primepowers(Q); n=len(pp)
    q=np.array([a for a,b in pp],dtype=float); P=np.array([b for a,b in pp]); lam=np.log(P.astype(float))
    u=np.sqrt(lam)/q
    B=np.outer(u,u)
    for i in range(n):
        same=np.nonzero(P==P[i])[0]
        B[i,same]=lam[i]/np.maximum(q[i],q[same])
    return B
def BN(N):
    pp=primepowers(N); n=len(pp)
    q=np.array([a for a,b in pp],dtype=np.int64); P=np.array([b for a,b in pp]); lam=np.log(P.astype(float))
    l=np.outer(q,q).astype(np.int64)
    for i in range(n):
        same=np.nonzero(P==P[i])[0]
        l[i,same]=np.maximum(q[i],q[same])
    return np.sqrt(np.outer(lam,lam))*(N//l)/N
t0=time.time()
evB=np.sort(np.linalg.eigvalsh(Blim(6000)))[::-1]
print("2. operateur limite (puissances de premiers <=6000) : 10 premieres vp :",np.round(evB[:10],5))
for N in (300,3000,20000):
    ev=np.sort(np.linalg.eigvalsh(BN(N)))[::-1]
    print("   A_N/N, N=%5d : 10 premieres vp :"%N,np.round(ev[:10],5))
# verification directe sur la vraie matrice N x N pour N=300
N=300
A=np.array([[log(gcd(i,j)) for j in range(1,N+1)] for i in range(1,N+1)])
print("   matrice (log pgcd) directe N=300 :",np.round(np.sort(np.linalg.eigvalsh(A))[::-1][:6]/N,5))
# ---------- 3. entrelacement avec les valeurs propres des blocs  log p * Cov_p
d=[]
for p in sp.primerange(2,6001):
    x=1.0/p; Jn=max(1,int(log(6000)/log(p)))
    C=np.array([[x**max(j,k)-x**(j+k) for k in range(1,Jn+1)] for j in range(1,Jn+1)])
    d+=list(log(p)*np.linalg.eigvalsh(C))
d=np.sort(np.array(d))[::-1]
print("3. vp des blocs (triees) :",np.round(d[:9],5))
inter=all(evB[k]>=d[k]-1e-12 and d[k]>=evB[k+1]-1e-12 for k in range(len(d)-1))
print("   entrelacement  lambda_k(B) >= d_k >= lambda_{k+1}(B) :",inter)
# ---------- 4. moments : somme des carres = zeta''(2)/zeta(2) ; quotient de Rayleigh = -zeta'(2)/zeta(2)
z2=mp.zeta(2); print("4. sum vp^2 (tronque) = %.5f ; zeta''(2)/zeta(2) = %s ; -zeta'(2)/zeta(2) = %s"%((evB**2).sum(),mp.nstr(mp.zeta(2,derivative=2)/z2,8),mp.nstr(-mp.zeta(2,derivative=1)/z2,8)))
print("t=%.0fs"%(time.time()-t0))
