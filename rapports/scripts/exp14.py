# Operateur limite B = u u^T + D.  Racines de l'equation seculaire  sum_j c_j/(lambda-d_j) = 1
# -> poids du vecteur propre sur un axe, facteur G_k, decalage en unites de p.
import numpy as np, time
from math import log
t0=time.time(); rng=np.random.default_rng(1)
Q=3*10**6
sv=np.ones(Q+1,dtype=bool); sv[:2]=False
for i in range(2,int(Q**.5)+1):
    if sv[i]: sv[i*i::i]=False
P=np.nonzero(sv)[0]
def block(x,Jn):
    j=np.arange(1,Jn+1); return x**np.maximum.outer(j,j)-x**np.add.outer(j,j), x**j
def topk(x):   # plus grande vp de C pour une base reelle x
    C,w=block(x,40); return np.linalg.eigvalsh(C)[-1]
D=[];Cc=[];PR=[];JJ=[]
for p in P[P<2000].tolist():
    x=1.0/p; Jn=min(40,int(36.8/log(p)))
    C,w=block(x,Jn); ev,V=np.linalg.eigh(C)
    for i in range(Jn-1,-1,-1):
        d=log(p)*ev[i]
        if d>1e-13: D.append(d); Cc.append(log(p)*(w@V[:,i])**2); PR.append(p); JJ.append(Jn-i)
big=P[P>=2000].astype(float); x=1/big
C3=np.empty((len(big),3,3)); 
for a in range(3):
    for b in range(3): C3[:,a,b]=x**(max(a,b)+1)-x**(a+b+2)
ev,V=np.linalg.eigh(C3); w3=np.stack([x,x**2,x**3],axis=1)
for i,jr in ((2,1),(1,2)):
    D+=list(np.log(big)*ev[:,i]); Cc+=list(np.log(big)*np.einsum('nj,nj->n',w3,V[:,:,i])**2); PR+=list(big.astype(int)); JJ+=[jr]*len(big)
D=np.array(D);Cc=np.array(Cc);PR=np.array(PR);JJ=np.array(JJ)
o=np.argsort(-D); D=D[o];Cc=Cc[o];PR=PR[o];JJ=JJ[o]; tau=1.0/Q
print("modes :",len(D)," ; somme des c_j + queue = %.6f (doit valoir -zeta'(2)/zeta(2)=0.569961)"%(Cc.sum()+tau)," t=%.0fs"%(time.time()-t0))
def root(k):
    gap=D[k-1]-D[k]; diff=D[k]-D
    f=lambda dl: (Cc/(diff+dl)).sum()+tau/(D[k]+dl)-1
    lo,hi=-36.0,-1e-12        # delta = gap*exp(s)
    for _ in range(70):
        mid=0.5*(lo+hi)
        if f(gap*np.exp(mid))>0: lo=mid
        else: hi=mid
    return gap*np.exp(0.5*(lo+hi))
def hint(m):
    if m<2000: return log(m)*topk(1.0/m)
    x=1.0/m; return log(m)*(x-x*x+x**3+x**5+x**7)
print("tranche de p      n   poids moyen  poids min   G moyen  1+loglog p   decalage moyen  decalage max  part(decalage<1)")
pos=np.nonzero(JJ==1)[0]
for lo_,hi_ in ((5,100),(100,1000),(1000,10**4),(10**4,10**5),(10**5,10**6)):
    cand=pos[(PR[pos]>=lo_)&(PR[pos]<hi_)]
    sel=cand if len(cand)<=120 else rng.choice(cand,120,replace=False)
    W=[];G=[];S=[]
    for k in sel:
        k=int(k); dl=root(k); lam=D[k]+dl; p=int(PR[k])
        wts=Cc/(lam-D)**2; tot=wts.sum()+tau/lam**2
        W.append(wts[PR==p].sum()/tot); G.append(Cc[k]/dl); S.append(dl/(hint(p-1)-hint(p)))
    W=np.array(W);G=np.array(G);S=np.array(S)
    mid=np.sqrt(lo_*hi_)
    print("[%7d,%7d) %4d    %.4f      %.4f    %6.3f    %6.3f        %.3f          %.3f        %.3f"%(lo_,hi_,len(sel),W.mean(),W.min(),G.mean(),1+log(log(mid)),S.mean(),S.max(),(S<1).mean()))
print("t=%.0fs"%(time.time()-t0))
# tous les premiers de 5 a 20000 : le decalage est-il toujours < 1 ?
cand=pos[(PR[pos]>=5)&(PR[pos]<20000)]
S=[];worst=(0,0)
for k in cand:
    k=int(k); dl=root(k); p=int(PR[k]); s=dl/(hint(p-1)-hint(p)); S.append(s)
    if s>worst[0]: worst=(s,p)
S=np.array(S)
print("tous les premiers 5<=p<20000 (%d) : decalage max = %.4f (p=%d) ; tous < 1 : %s ; t=%.0fs"%(len(S),worst[0],worst[1],bool((S<1).all()),time.time()-t0))
