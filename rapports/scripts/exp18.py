# Comptage exact de pi(x) par regroupement des quotients floor(x/a) (l'« optimisation envisagee » de l'algorithme 3),
# pousse jusqu'a la programmation dynamique sur les O(sqrt x) valeurs distinctes de floor(x/i).
# Aucune liste de premiers en entree : les premiers sont DECOUVERTS au vol par small[p] != small[p-1].
import time, sympy as sp
from math import isqrt, log

def pi_fast(n):
    if n<2: return 0
    r=isqrt(n)
    small=[i-1 for i in range(r+1)]          # small[v] = #{2..v} non encore cribles, pour v<=r
    small[0]=0
    large=[0]*(r+1)                           # large[i] = meme chose pour v = n//i
    for i in range(1,r+1): large[i]=n//i-1
    for p in range(2,r+1):
        if small[p]==small[p-1]: continue      # p n'est pas premier
        sp_=small[p-1]; p2=p*p
        imax=min(r,n//p2)
        for i in range(1,imax+1):
            d=i*p
            large[i]-= (large[d] if d<=r else small[n//d]) - sp_
        for v in range(r,p2-1,-1):
            small[v]-=small[v//p]-sp_
    return large[1]

# verification exhaustive contre un crible
N=200000
sv=bytearray([1])*(N+1); sv[0]=sv[1]=0
for i in range(2,isqrt(N)+1):
    if sv[i]: sv[i*i::i]=bytearray(len(sv[i*i::i]))
cum=[0]*(N+1); c=0
for i in range(N+1):
    c+=sv[i]; cum[i]=c
ok=all(pi_fast(x)==cum[x] for x in list(range(0,3000))+list(range(3000,N+1,97)))
print("verification pi_fast contre crible (0..3000 exhaustif, puis pas de 97 jusqu'a 200000) :",ok)

# valeurs connues de pi(10^k)
known={6:78498,7:664579,8:5761455,9:50847534,10:455052511}
print("  k   pi(10^k) calcule   attendu      temps(s)")
times=[]
for k in (6,7,8,9,10):
    t=time.time(); v=pi_fast(10**k); dt=time.time()-t; times.append((10**k,dt))
    print(" %2d   %12d   %12d   %7.2f  %s"%(k,v,known[k],dt,"OK" if v==known[k] else "ERREUR"))

# exposant empirique : temps ~ x^alpha
import math
xs=[math.log(a) for a,b in times[1:]]; ys=[math.log(b) for a,b in times[1:]]
n=len(xs); mx=sum(xs)/n; my=sum(ys)/n
alpha=sum((x-mx)*(y-my) for x,y in zip(xs,ys))/sum((x-mx)**2 for x in xs)
print("exposant empirique du temps (ajustement sur 10^7..10^10) : alpha = %.3f   (theorie : 0.75 ; crible : 1.0)"%alpha)
