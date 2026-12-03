from math import gcd, lcm, factorial, ceil
import sympy as sp
def parts(n,r,lo):
    def rec(n,r,lo):
        if r==1:
            if n>=lo: yield (n,)
            return
        for a in range(lo,n//r+1):
            for rest in rec(n-a,r-1,a): yield (a,)+rest
    return rec(n,r,lo)
def multinom(n,a):
    m=factorial(n)
    for x in a: m//=factorial(x)
    return m
# A. ppcm a parts >=1  ==  ppcm a parts >=0  des que n>=r ?
okA=True
for r in range(2,7):
    for n in range(r,38 if r<=4 else 30):
        l0=1; l1=1
        for a in parts(n,r,0): l0=lcm(l0,multinom(n,a))
        for a in parts(n,r,1): l1=lcm(l1,multinom(n,a))
        if l0!=l1: okA=False; print("A diff",r,n,l0,l1)
print("A. ppcm(parts>=1) = ppcm(parts>=0) pour n>=r :",okA)
# B/C. exposants cyclotomiques : exposant de Phi_d dans le q-multinomial = floor(n/d)-sum floor(a_i/d)
okB=okC=True; defects=[]
def s_p(n,p):
    s=0
    while n: s+=n%p; n//=p
    return s
for r in range(2,7):
    for n in range(r,38 if r<=4 else 30):
        P1=list(parts(n,r,1)); P0=list(parts(n,r,0))
        for d in range(2,n+r+2):
            mx=max(n//d-sum(x//d for x in a) for a in P0)
            A=(n+r-1)//d; B=n//d
            if mx!=min(A,r-1)-(A-B): okB=False; print("B",r,n,d,mx)
            mn=min(n//d-sum(x//d for x in a) for a in P1)
            sig=n//d+n%d
            f=0 if sig>=r else -((sig-r)//(d-1))
            if mn!=f: okC=False; print("C",r,n,d,mn,f)
        # defaut de commutation du pgcd avec q->1
        for p in (2,3,5,7):
            if p>n: continue
            s=s_p(n,p); V=0 if s>=r else -((s-r)//(p-1))
            W=0; q=p
            while q<=n+r:
                sig=n//q+n%q
                if sig<r: W+=-((sig-r)//(q-1))
                q*=p
            if V!=W: defects.append((r,n,p,V,W))
print("B. q-ppcm : exposant de Phi_d = min(A_d,r-1)-(A_d-B_d) :",okB)
print("C. q-pgcd (parts>=1) : exposant de Phi_d = ceil((r-sigma_d(n))^+/(d-1)) :",okC)
print("defauts pgcd entier vs q-pgcd en q=1 (r,n,p,V,W) : nombre =",len(defects))
print(defects[:40])
print("r=2 :",[x for x in defects if x[0]==2],"  r=3 :",[x for x in defects if x[0]==3][:20])
# D. verification en vraie arithmetique polynomiale (petits cas)
q=sp.Symbol('q')
def qint(m): return sp.cancel((q**m-1)/(q-1))
def qfact(m):
    v=sp.Integer(1)
    for k in range(1,m+1): v=sp.expand(v*qint(k))
    return v
def qmult(n,a):
    den=sp.Integer(1)
    for x in a: den=sp.expand(den*qfact(x))
    return sp.cancel(qfact(n)/den)
okD=True
for r in (2,3,4):
    for n in range(r,10 if r<4 else 8):
        L=sp.Integer(1); G=sp.Integer(0)
        for a in parts(n,r,0): L=sp.lcm(L,qmult(n,a))
        for a in parts(n,r,1): G=sp.gcd(G,qmult(n,a))
        FL=sp.Integer(1); FG=sp.Integer(1)
        for d in range(2,n+r+1):
            A=(n+r-1)//d; B=n//d
            FL*=sp.cyclotomic_poly(d,q)**(min(A,r-1)-(A-B))
            sig=n//d+n%d
            FG*=sp.cyclotomic_poly(d,q)**(0 if sig>=r else -((sig-r)//(d-1)))
        if sp.expand(L-sp.expand(FL))!=0 and sp.expand(L+sp.expand(FL))!=0: okD=False; print("D lcm",r,n)
        if sp.expand(G-sp.expand(FG))!=0 and sp.expand(G+sp.expand(FG))!=0: okD=False; print("D gcd",r,n)
        # specialisation q=1
        l1=1; g1=0
        for a in parts(n,r,0): l1=lcm(l1,multinom(n,a))
        for a in parts(n,r,1): g1=gcd(g1,multinom(n,a))
        if abs(FL.subs(q,1))!=l1: okD=False; print("D spec lcm",r,n)
print("D. verification polynomiale directe (sympy) + ppcm commute avec q->1 :",okD)
# E. valeurs Phi_d(1), Phi_d(-1)
def pp(n):
    f=sp.factorint(n); return list(f)[0] if len(f)==1 else 1
okE=all(sp.cyclotomic_poly(d,1)==pp(d) for d in range(2,400))
okE2=all(abs(sp.cyclotomic_poly(d,-1))==(pp(d//2) if d%2==0 and d>2 else 1) for d in range(3,400))
print("E. Phi_d(1)=e^Lambda(d) :",okE," ; |Phi_d(-1)|=e^Lambda(d/2) si d pair>2, 1 si d impair :",okE2)
