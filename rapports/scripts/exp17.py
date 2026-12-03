import numpy as np, sympy as sp
from math import gcd, log, isqrt
from fractions import Fraction
from functools import lru_cache

# ---------- (A) Algorithme 1 EST la diagonale de ma matrice spectrale
# A_N = (log gcd(i,j)) = D^T diag(Lambda(1..N)) D. Les Lambda(n) = log Q(n) ou Q(n)=ppcm(1..n)/ppcm(1..n-1).
from math import lcm
L=1; okQ=True
for n in range(2,400):
    newL=lcm(L,n); Q=newL//L; L=newL
    f=sp.factorint(n); lam=log(list(f)[0]) if len(f)==1 else 0.0
    if abs(log(Q)-lam)>1e-12 and not (Q==1 and lam==0): okQ=False
print("(A) Q(n)=ppcm(1..n)/ppcm(1..n-1) = e^Lambda(n) = diagonale de ma factorisation D^T diag(Lambda) D :",okQ)

# ---------- (B) Algorithme 3 (document) : verification exacte de pi(x) par comptage de factorisations ordonnees
@lru_cache(maxsize=None)
def T(j,x):
    if j==0: return 1 if x>=1 else 0
    if x<(1<<j): return 0
    lim=x//(1<<(j-1))
    return sum(T(j-1,x//a) for a in range(2,lim+1))
def iroot(x,k):
    r=int(round(x**(1/k)));
    while r**k>x: r-=1
    while (r+1)**k<=x: r+=1
    return r
@lru_cache(maxsize=None)
def Pi_doc(x):
    if x<2: return 0
    b=x.bit_length()-1
    J=sum(Fraction((-1)**(j+1)*T(j,x),j) for j in range(1,b+1))
    res=J-sum(Fraction(Pi_doc(iroot(x,a)),a) for a in range(2,b+1))
    assert res.denominator==1
    return res.numerator
ok3=all(Pi_doc(x)==int(sp.primepi(x)) for x in range(2,201))
print("(B) Algorithme 3 : pi(x) exact par T(j,x) pour x=2..200 :",ok3,"  ex. pi(200)=",Pi_doc(200))

# ---------- (C) Le lien : J(x)=sum_{p^a<=x} 1/a est la fonction de Riemann tronquee, coeur de log zeta
#     et c'est AUSSI ce que comptent mes puissances de premiers (axes de E)
def J(x):
    b=x.bit_length()-1
    return sum(Fraction((-1)**(j+1)*T(j,x),j) for j in range(1,b+1))
def J_direct(x):
    s=Fraction(0)
    for p in sp.primerange(2,x+1):
        q=p;a=1
        while q<=x: s+=Fraction(1,a); a+=1; q*=p
    return s
okJ=all(J(x)==J_direct(x) for x in (10,50,100,200))
print("(C) J(x) (sans premiers) == somme_{p^a<=x} 1/a (avec premiers) :",okJ," ; J(200)=",float(J(200)))
