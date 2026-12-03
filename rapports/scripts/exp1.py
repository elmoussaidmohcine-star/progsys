# Verification des theoremes sur pgcd / ppcm des coefficients multinomiaux
from math import gcd, factorial, lcm
from itertools import combinations_with_replacement
import sys
def primes_upto(n):
    return [p for p in range(2,n+1) if all(p%d for d in range(2,int(p**.5)+1))]
def s_p(n,p):
    s=0
    while n: s+=n%p; n//=p
    return s
def parts(n,r,minpart):
    # partitions non ordonnees de n en r parts >= minpart
    def rec(n,r,lo):
        if r==1:
            if n>=lo: yield (n,)
            return
        for a in range(lo,n//r+1):
            for rest in rec(n-a,r-1,a): yield (a,)+rest
    return rec(n,r,minpart)
def multinom(n,a):
    m=factorial(n)
    for x in a: m//=factorial(x)
    return m
def L(n):
    r=1
    for k in range(1,n+1): r=lcm(r,k)
    return r
okG=okJ=True; nG=nJ=0
for r in range(2,7):
    for n in range(r,46 if r<=4 else 34):
        # pgcd, parts >= 1
        g=0
        for a in parts(n,r,1): g=gcd(g,multinom(n,a))
        f=1
        for p in primes_upto(n):
            s=s_p(n,p)
            if s<r: f*=p**(-((s-r)//(p-1)))   # ceil((r-s)/(p-1))
        nG+=1
        if g!=f: okG=False; print("G mismatch",r,n,g,f)
    for n in range(1,46 if r<=4 else 34):
        # ppcm, parts >= 0
        l=1
        for a in parts(n,r,0): l=lcm(l,multinom(n,a))
        num=1
        for i in range(1,r): num*=L((n+r-1)//i)
        den=1
        for k in range(1,r): den*=n+k
        nJ+=1
        if num%den or num//den!=l: okJ=False; print("J mismatch",r,n,l,num,den)
print("pgcd multinomial formule OK:",okG,nG,"cas ; ppcm multinomial formule OK:",okJ,nJ,"cas")
