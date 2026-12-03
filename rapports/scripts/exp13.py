# Serie entiere en x=1/p du niveau kappa_1(x) (plus grande valeur propre de C_p) : cherche une forme reconnaissable
M=60
def mul(a,b):
    c=[0]*(M+1)
    for i,ai in enumerate(a):
        if ai:
            for j,bj in enumerate(b):
                if i+j>M: break
                c[i+j]+=ai*bj
    return c
def inv(a):   # inverse d'une serie a coefficient constant 1 (coefficients entiers)
    b=[0]*(M+1); b[0]=1
    for n in range(1,M+1):
        b[n]=-sum(a[k]*b[n-k] for k in range(1,n+1))
    return b
def one_minus(k):
    a=[0]*(M+1); a[0]=1
    if k<=M: a[k]=-1
    return a
def shift(a,s): return ([0]*s+a)[:M+1]
# denominateurs D_n = (x;x)_n (x^2;x)_n
D=[[1]+[0]*M]
for n in range(1,12):
    D.append(mul(mul(D[-1],one_minus(n)),one_minus(n+1)))
Dinv=[inv(d) for d in D]
# F = sum_n (-m)^n x^{n(n-1)/2} / D_n = 0   avec m = mu x^2 ;  point fixe : m = D_1 * (1 + sum_{n>=2} (-1)^n m^n x^{n(n-1)/2}/D_n)
m=D[1][:]
for it in range(M+5):
    s=[1]+[0]*M; mp_=m[:]
    for n in range(2,12):
        mp_=mul(mp_,m)
        e=n*(n-1)//2
        if e>M: break
        t=shift(mul(mp_,Dinv[n]),e)
        s=[a+((-1)**n)*b for a,b in zip(s,t)]
    m=mul(D[1],s)
# kappa_1 = x(1-x)/m
num=[0,1,-1]+[0]*(M-2)
kap=mul(num,inv(m))
print("m(x)=mu_1 x^2 :",m[:40])
print("kappa_1(x)    :",kap[:45])
print("1/kappa_1 * x :",inv([kap[i+1] for i in range(M)]+[0])[:40])
# verification numerique en x=1/7
x=1/7; print("serie en 1/7 :",sum(c*x**i for i,c in enumerate(kap)),"  (valeur exacte 0.1254249644)")
# kappa_1(x)/x * (1-x^2)/(1-x) ?  et autres normalisations
k1=[kap[i+1] for i in range(M)]+[0]
print("kappa_1/x              :",k1[:40])
print("kappa_1/x * (1+x)      :",mul(k1,[1,1]+[0]*(M-1))[:40])
print("kappa_1/(x(1-x))       :",mul(k1,inv(one_minus(1)))[:40])
print("kappa_1 (1+x)/(x(1-x)) :",mul(mul(k1,inv(one_minus(1))),[1,1]+[0]*(M-1))[:40])
