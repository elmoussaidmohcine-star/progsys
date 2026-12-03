import time, sympy as sp
from math import isqrt, log, gcd

def pi_fast(n, trace=None):
    if n<2: return 0
    r=isqrt(n)
    small=[i-1 for i in range(r+1)]; small[0]=0
    large=[0]*(r+1)
    for i in range(1,r+1): large[i]=n//i-1
    for p in range(2,r+1):
        if small[p]==small[p-1]: continue
        sp_=small[p-1]; p2=p*p
        for i in range(1,min(r,n//p2)+1):
            d=i*p
            large[i]-= (large[d] if d<=r else small[n//d]) - sp_
        for v in range(r,p2-1,-1):
            small[v]-=small[v//p]-sp_
        if trace is not None: trace(p,small,large,r,n)
    return large[1]

# ---------- (1) Lien algorithme 5 <-> methode rapide.
# Apres traitement du premier p_k, la table vaut  S(v) = C(A_k, v) - 1 + pi(min(v,p_k))
# ou C(A,v) = #{1<=m<=v : pgcd(m,A)=1} est la fonction centrale de l'algorithme 5 et A_k = p_1...p_k.
ok=[True]; primes_seen=[]
def check(p,small,large,r,n):
    primes_seen.append(p); A=1
    for q in primes_seen: A*=q
    for i in (1,2,3,5,r//2 or 1,r):
        v=n//i
        C=sum(1 for m in range(1,v+1) if gcd(m,A)==1)
        if large[i]!=C-1+sum(1 for q in primes_seen if q<=v): ok[0]=False
    for v in (r,r//2,r//3):
        if v>=1:
            C=sum(1 for m in range(1,v+1) if gcd(m,A)==1)
            if small[v]!=C-1+sum(1 for q in primes_seen if q<=v): ok[0]=False
pi_fast(3000,check)
print("(1) table de la methode rapide = C(A_k,v) - 1 + pi(min(v,p_k))  (fonction C de l'algorithme 5) :",ok[0])

# ---------- (2) F(k) = p_k : dichotomie sur pi_fast, sans aucune liste de premiers
def kth_prime(k):
    if k<6: return [2,3,5,7,11][k-1]
    L=log(k); LL=log(L)
    lo=int(k*(L+LL-1)); hi=int(k*(L+LL))+10      # encadrement classique (valable pour k>=6)
    calls=0
    while pi_fast(lo)>=k: lo=lo//2; calls+=1
    while pi_fast(hi)<k: hi*=2; calls+=1
    while hi-lo>1:
        mid=(lo+hi)//2; calls+=1
        if pi_fast(mid)>=k: hi=mid
        else: lo=mid
    return hi,calls
known={10**3:7919,10**4:104729,10**5:1299709,10**6:15485863,10**7:179424673,10**8:2038074743}
print("(2)      k          p_k calcule      attendu      appels   temps(s)")
for k,v in known.items():
    t=time.time(); p,calls=kth_prime(k); dt=time.time()-t
    print("   %10d   %12d   %12d    %3d    %6.1f  %s"%(k,p,v,calls,dt,"OK" if p==v else "ERREUR"))
ok15=[kth_prime(k)[0] if k>=6 else kth_prime(k) for k in range(1,16)]
print("    15 premiers :",ok15)
