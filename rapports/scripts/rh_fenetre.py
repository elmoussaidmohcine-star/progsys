# Loi du terme de fenetre D(x) pour x grand, sans aucun zero de zeta (recherche-rh-courbe.md).
#
# Rappel (recherche-analytique.md, section 5). Noyau gaussien en echelle logarithmique, largeur lambda :
#   Phi(t/x) = (1/2) erfc( ln(t/x) / (lambda sqrt 2) ),      W = lambda x
#   D(x)     = somme_p (Phi(p/x) - [p <= x])  -  integrale (Phi(t/x) - [t <= x]) dt / ln t
# Les zeros jusqu'a la hauteur T = c / lambda (c = 6,5) donnent le compte lisse ; sans la correction exacte de
# la fenetre, l'erreur sur pi(x) est D(x).  D(x) ne depend que des premiers a quelques W de x : un crible
# segmente de cette zone suffit (rapports/c/fenetre.c), et l'on peut mesurer sa loi a 10^18.
#
# Trois versions de la taille de D(x) :
#   (a) garantie pour tout x      : Schoenfeld sous RH, Brun-Titchmarsh sur la fenetre
#   (b) garantie pour presque tout x : moyenne quadratique a la Selberg sous RH (borne explicite derivee dans le rapport)
#   (c) typique                   : modele des zeros (phases independantes = Goldston-Montgomery), loi gaussienne conjecturee
#
# Usage :
#   python3 rh_fenetre.py                      version reduite, moins de 2 minutes : plages de 2 * 10^10 entiers
#   python3 rh_fenetre.py complet [dossier]    version complete, environ 1 h 15 sur 4 coeurs : plages de 10^12 (a 10^12)
#                                              et 2 * 10^12 (a 10^14, 10^16, 10^18).  Les comptes par cellule sont
#                                              gardes dans le dossier (defaut : repertoire temporaire) et relus s'ils
#                                              existent deja : une seconde execution ne prend que quelques minutes.
# Le programme C est compile au besoin :  gcc -O2 -Wall -Wextra -fopenmp -o fenetre fenetre.c -lm
import math
import os
import subprocess
import sys
import tempfile
import time

import numpy as np

from analytique_zeros import ZEROS

ICI = os.path.dirname(os.path.abspath(__file__))
CDIR = os.path.join(ICI, "..", "c")
FEN = os.path.join(CDIR, "fenetre")
LMO = os.path.join(CDIR, "lmo")
G = np.array(ZEROS)
TMAX = float(G[-1])
C0 = 6.5                     # lambda = C0 / T : troncature des zeros a la hauteur T sans erreur visible
ok = True
t_debut = time.time()


def controle(cond, texte):
    global ok
    ok &= bool(cond)
    print(("OK     " if cond else "ERREUR ") + texte)
    sys.stdout.flush()


# ---------------------------------------------------------------- crible
def compiler():
    src = os.path.join(CDIR, "fenetre.c")
    if not os.path.exists(FEN) or os.path.getmtime(FEN) < os.path.getmtime(src):
        subprocess.run(["gcc", "-O2", "-Wall", "-Wextra", "-fopenmp", "-o", FEN, src, "-lm"], check=True)


def comptes(A, cell, n, dossier):
    """nombre de premiers dans chaque cellule [A + i cell, A + (i+1) cell), i < n (relu dans dossier s'il y est)"""
    nom = os.path.join(dossier, "comptes_%d_%d_%d.txt" % (A, cell, n))
    if not os.path.exists(nom):
        with open(nom + ".tmp", "w") as f:
            subprocess.run([FEN, str(A), str(cell), str(n)], stdout=f, stderr=subprocess.DEVNULL, check=True)
        os.replace(nom + ".tmp", nom)
    c = np.loadtxt(nom, dtype=np.int64)
    assert len(c) == n
    return c


def pi_lmo(x):
    out = subprocess.run([LMO, "pi", str(x)], capture_output=True, text=True, check=True).stdout
    return int([l for l in out.split("\n") if l.strip().isdigit()][0])


XG3 = np.array([-math.sqrt(0.6), 0.0, math.sqrt(0.6)])
WG3 = np.array([5 / 9, 8 / 9, 5 / 9])


def attendu(A, cell, n):
    """integrale de dt / ln t sur chaque cellule (Gauss a 3 points ; cell / A < 10^-3)"""
    m = A + (np.arange(n) + 0.5) * cell
    e = np.zeros(n)
    for xg, wg in zip(XG3, WG3):
        e += wg / np.log(m + xg * cell / 2)
    return e * cell / 2


# ---------------------------------------------------------------- noyau
VT = np.linspace(-7, 7, 280001)
PT = 0.5 * np.frompyfunc(math.erfc, 1, 1)(VT / math.sqrt(2)).astype(float)


def Phi(v):
    """(1/2) erfc(v / sqrt 2), par table (erreur < 10^-9)"""
    return np.interp(v, VT, PT)


def mesure(A, cell, f, lam, esp=1.0, V=5.0, fin=32, agg=None, bs=None, rendre_bs=False):
    """D(x_j) pour des x_j espaces de esp * lam * x, a partir des ecarts f = comptes - attendu.
    Les cellules sont regroupees pour qu'il y en ait environ `fin` (au moins) par largeur W = lam x.
    Rend (x_j, D_j).  agg, bs : regroupement et points imposes (controle de la discretisation)."""
    n = len(f)
    if agg is None:
        agg = max(1, int(lam * A / (fin * cell)))
    ac = agg * cell
    ns = n // agg
    F = f[:ns * agg].reshape(ns, agg).sum(axis=1)
    xfin = A + ns * ac
    h = int(math.ceil(V * lam * xfin / ac)) + 1
    if bs is None:
        b, bs = h, []
        while b <= ns - h:
            bs.append(b)
            b += max(1, int(round(esp * lam * (A + b * ac) / ac)))
    bs = np.array([b for b in bs if h <= b <= ns - h], dtype=np.int64)
    if len(bs) == 0:
        return (np.zeros(0), np.zeros(0), bs) if rendre_bs else (np.zeros(0), np.zeros(0))
    K = np.arange(-h, h)
    toff = (K + 0.5) * ac
    saut = (K < 0).astype(float)
    xs = A + bs.astype(float) * ac
    D = np.zeros(len(bs))
    for i0 in range(0, len(bs), 1000):
        bb = bs[i0:i0 + 1000]
        xx = xs[i0:i0 + 1000]
        u = np.log1p(toff[None, :] / xx[:, None]) / lam
        D[i0:i0 + 1000] = np.sum(F[bb[:, None] + K[None, :]] * (Phi(u) - saut[None, :]), axis=1)
    return (xs, D, bs) if rendre_bs else (xs, D)


# ---------------------------------------------------------------- (c) modele des zeros
def somme_zeros(lam):
    """s(lam) = somme_{gamma>0} |1 - exp(lam^2 rho^2/2)|^2 / |rho|^2 ; alors Var D = (2x / ln^2 x) s(lam)   [heuristique]"""
    rho = 0.5 + 1j * G
    s = float(np.sum(np.abs(1 - np.exp(lam * lam * rho * rho / 2)) ** 2 / np.abs(rho) ** 2))
    t = np.exp(np.linspace(math.log(TMAX), math.log(max(40 / lam, 2 * TMAX)), 20001))
    fct = (1 - np.exp(-lam * lam * t * t / 2)) ** 2 * np.log(t / (2 * math.pi)) / (2 * math.pi * t)
    s += float(np.sum((fct[1:] + fct[:-1]) / 2 * np.diff(np.log(t))))
    tf = t[-1]
    s += (math.log(tf / (2 * math.pi)) + 1) / (2 * math.pi * tf)
    return s


def sigma_c(x, lam):
    return math.sqrt(2 * x * somme_zeros(lam)) / math.log(x)


# ---------------------------------------------------------------- (b) borne de Selberg explicite
def reste_N(u):
    """|N(u) - (u/2pi) ln(u/2pi e) - 7/8| <= 0,112 ln u + 0,278 ln ln u + 3,385 + 0,2/u pour u >= e
    (Trudgian 2014 ; constantes lues dans un tableau de Hasanalizade-Shen-Wong 2021, article original non relu)"""
    return 0.112 * np.log(u) + 0.278 * np.log(np.log(u)) + 3.385 + 0.2 / u


def borne_b(X, lam):
    """Borne B telle que, sous RH,  (1/X) int_X^2X D(x)^2 dx <= B^2 (1 + petit)   [derivee dans le rapport, section 4]
        int_X^2X D_psi^2 dx <= X^2 C(s) s sqrt(2pi) * 2 somme_{gamma>0} |a_gamma|^2 N_s(gamma)
        C(s) = exp((l + 2 s^2)^2 / (2 s^2)), l = ln 2 / 2 ;  N_s(t) = somme_gamma' exp(-s^2 (t - gamma')^2 / 2)
        N_s(t) <= ln(t / 2pi) / (s sqrt(2pi)) + 2 reste_N(t + 8/s)
    On minimise sur s.  D = D_psi / ln x a un facteur 1 + O(lambda / ln x) pres."""
    ell = math.log(2) / 2
    rho = 0.5 + 1j * G
    a2 = np.abs(1 - np.exp(lam * lam * rho * rho / 2)) ** 2 / np.abs(rho) ** 2
    t = np.exp(np.linspace(math.log(TMAX), math.log(max(1e6 / lam, 2 * TMAX)), 40001))
    dens = (1 - np.exp(-lam * lam * t * t / 2)) ** 2 * np.log(t / (2 * math.pi)) / (2 * math.pi * t)
    best = None
    for s in np.linspace(0.2, 1.0, 33):
        def Ns(tt):
            return np.maximum(np.log(tt / (2 * math.pi)), 0) / (s * math.sqrt(2 * math.pi)) + 2 * reste_N(tt + 8 / s)
        tot = float(np.sum(a2 * Ns(G)))
        fct = dens * Ns(t)
        tot += float(np.sum((fct[1:] + fct[:-1]) / 2 * np.diff(np.log(t))))
        val = math.exp((ell + 2 * s * s) ** 2 / (2 * s * s)) * s * math.sqrt(2 * math.pi) * 2 * tot
        if best is None or val < best:
            best = val
    return math.sqrt(X * best) / math.log(X)


# ---------------------------------------------------------------- (a) garanti
def schoenfeld(x):
    """sous RH : |pi(x) - li(x)| < sqrt(x) ln x / (8 pi), x >= 2657  (Schoenfeld 1976)"""
    return math.sqrt(x) * math.log(x) / (8 * math.pi)


def brun_titchmarsh(x, lam):
    """nombre de premiers dans la fenetre totale W' = 2 * 8,5 * lam * x : au plus 2 W' / ln W'  (Montgomery-Vaughan)"""
    Wp = 17 * lam * x
    return 2 * Wp / math.log(Wp)


def max_gauss(N):
    """m tel que 2 N (1 - Phi(m)) = 1 : maximum attendu de |z| sur N tirages gaussiens"""
    lo, hi = 0.0, 10.0
    for _ in range(60):
        mi = (lo + hi) / 2
        if N * math.erfc(mi / math.sqrt(2)) > 1:
            lo = mi
        else:
            hi = mi
    return lo


# ================================================================ programme
complet = len(sys.argv) > 1 and sys.argv[1] == "complet"
if complet:
    dossier = sys.argv[2] if len(sys.argv) > 2 else tempfile.mkdtemp(prefix="rh_fenetre_")
    os.makedirs(dossier, exist_ok=True)
    THETAS = [("1/4", 0.25), ("1/3", 1 / 3), ("3/7", 3 / 7), ("0,45", 0.45)]
    PLAGES = [(10 ** 12, 200000, 5000000), (10 ** 14, 2000000, 1000000),
              (10 ** 16, 20000000, 100000), (10 ** 18, 250000000, 8000)]
    NMIN = 20
else:
    dossier = tempfile.mkdtemp(prefix="rh_fenetre_")
    THETAS = [("1/3", 1 / 3), ("3/7", 3 / 7), ("0,45", 0.45), ("0,50", 0.5), ("0,55", 0.55)]
    PLAGES = [(10 ** 12, 200000, 100000), (10 ** 14, 1000000, 20000),
              (10 ** 16, 2000000, 10000), (10 ** 18, 4000000, 4000)]
    NMIN = 40

print("Terme de fenetre D(x) a grand x.  Version %s." % ("complete" if complet else "reduite"))
compiler()
r = subprocess.run([FEN, "test"], capture_output=True, text=True)
controle(r.returncode == 0 and "BILAN : OK" in r.stdout, "fenetre test : crible segmente conforme (2 controles internes)")

# ---------------------------------------------------------------- A : constantes
print()
print("A.  Constantes des modeles")
v = np.linspace(1e-6, 60, 2000001)
w = (1 - np.exp(-v * v / 2)) ** 2 / (v * v)
I0 = float(np.sum((w[1:] + w[:-1]) / 2 * np.diff(v))) + 1 / 60
I1 = float(np.sum(((w * np.log(v))[1:] + (w * np.log(v))[:-1]) / 2 * np.diff(v))) + (math.log(60) + 1) / 60
KAP = I1 / I0
controle(abs(I0 - math.sqrt(math.pi) * (math.sqrt(2) - 1)) < 1e-5,
         "int (1 - exp(-v^2/2))^2 / v^2 dv = sqrt(pi) (sqrt2 - 1) = %.5f" % I0)
pire = 0.0
for lam in (1e-3, 1e-5, 1e-7, 1e-9):
    asym = lam * I0 / (2 * math.pi) * (math.log(1 / (2 * math.pi * lam)) + KAP)
    pire = max(pire, abs(somme_zeros(lam) / asym - 1))
controle(pire < 0.02, "modele des zeros : Var D = 0,2337 W (ln(1/(2 pi lambda)) %+.3f) / ln^2 x, a %.1f %% pres pour lambda <= 10^-3"
         % (KAP, 100 * pire))
controle(abs(2 * float(np.sum(1 / (0.25 + G * G))) + 2 * (math.log(TMAX / (2 * math.pi)) + 1) / (2 * math.pi * TMAX) - 0.04619) < 2e-4,
         "somme sur tous les zeros de 1/|rho|^2 = 2 + gamma - ln(4 pi) = 0,0462 : sans aucun zero, ecart-type 0,215 sqrt(x) / ln x")

pire = 0.0
for s_ in (0.25, 0.35, 0.5, 1.0):
    reel = np.array([float(np.sum(np.exp(-s_ * s_ * (g - G) ** 2 / 2))) for g in G[50:1900]])
    maj = np.log(G[50:1900] / (2 * math.pi)) / (s_ * math.sqrt(2 * math.pi)) + 2 * reste_N(G[50:1900] + 8 / s_)
    pire = max(pire, float(np.max(reel / maj)))
controle(pire < 1, "borne (b) : nombre pondere de zeros voisins N_s(gamma) sous sa majoration pour les zeros 51 a 1900 (rapport au plus %.2f)" % pire)

# ---------------------------------------------------------------- B : mesures
print()
print("B.  Loi mesuree de D(x).  lambda = c / T, T = x^theta, W = lambda x.  Echantillons espaces de W.")
print("    sigma (c) = modele des zeros ; z = D / sigma (c) ; 'max att.' = maximum attendu de |z| pour N tirages gaussiens ;")
print("    borne (b) = moyenne quadratique garantie sous RH (Selberg, constante explicite).")
print("    x     theta   c     W        N     moyenne   ecart-type  sigma (c)  obs/(c)  asym.  aplat.  max|D|   max|z|  max att.  >2s %   >3s %   corr.  (b)/obs")
resultats = {}
for A, cell, n in PLAGES:
    t0 = time.time()
    cnt = comptes(A, cell, n, dossier)
    S = cell * n
    k = round(math.log10(A))
    if k <= 12 or complet:
        d = pi_lmo(A + S) - pi_lmo(A)
        controle(int(cnt.sum()) == d, "crible de [10^%d, 10^%d + %.1e) : %d premiers = pi(fin) - pi(debut) par lmo  (%.0f s)"
                 % (k, k, S, d, time.time() - t0))
    else:
        dens = cnt.sum() / S * math.log(A)
        controle(abs(dens - 1) < 0.05, "crible de [10^%d, 10^%d + %.1e) : %d premiers, densite * ln x = %.4f  (%.0f s)"
                 % (k, k, S, int(cnt.sum()), dens, time.time() - t0))
    f = cnt - attendu(A, cell, n)
    for nom, th in THETAS:
        for c in (1.0, C0):
            lam = c / A ** th
            if lam * A < 8 * cell:
                continue
            xs, D = mesure(A, cell, f, lam)
            if len(D) < NMIN:
                continue
            s_lam = somme_zeros(lam)
            sig = np.sqrt(2 * xs * s_lam) / np.log(xs)
            z = D / sig
            N = len(D)
            zc = z - z.mean()
            sd = float(z.std())
            asy = float(np.mean(zc ** 3)) / sd ** 3
            apl = float(np.mean(zc ** 4)) / sd ** 4 - 3
            cor = float(np.mean(zc[1:] * zc[:-1])) / sd ** 2
            xm = float(xs.mean())
            bb = borne_b(A, lam) * math.sqrt(xm / A)
            res = dict(N=N, moy=float(D.mean()), et=float(D.std()), sig=float(sig.mean()), rap=sd, asy=asy, apl=apl,
                       maxD=float(np.abs(D).max()), maxz=float(np.abs(z).max()) / sd, matt=max_gauss(N),
                       p2=100 * float(np.mean(np.abs(zc) > 2 * sd)), p3=100 * float(np.mean(np.abs(zc) > 3 * sd)),
                       cor=cor, b=bb / float(np.sqrt(np.mean(D ** 2))), W=lam * xm)
            res["p1"] = float(np.mean(np.abs(D) < 1))
            resultats[k, nom, c] = res
            print("   10^%-2d  %-5s  %3.1f  %8.2e %6d  %+8.1f  %10.1f  %9.1f   %5.2f   %+5.2f  %+5.2f  %8.1f  %5.2f    %4.2f    %5.2f   %5.2f   %+5.2f  %6.1f"
                  % (k, nom, c, res["W"], N, res["moy"], res["et"], res["sig"], sd, asy, apl, res["maxD"], res["maxz"],
                     res["matt"], res["p2"], res["p3"], cor, res["b"]))
            sys.stdout.flush()
    # controle de la discretisation : memes points x_j, cellules quatre fois plus fines que dans la mesure (32 par W)
    cas = [(nom, th, c) for nom, th in THETAS for c in (1.0, C0)
           if (k, nom, c) in resultats and c / A ** th * A >= 128 * cell]
    if cas:
        nom, th, c = cas[-1]
        lam = c / A ** th
        a2 = max(1, int(lam * A / (128 * cell)))
        x1, D1, b1 = mesure(A, cell, f, lam, agg=4 * a2, rendre_bs=True)
        x2, D2 = mesure(A, cell, f, lam, agg=a2, bs=4 * b1)
        m = min(len(D1), len(D2))
        ec = float(np.sqrt(np.mean((D1[:m] - D2[:m]) ** 2))) / float(D2.std())
        controle(m >= 10 and ec < 0.04 and abs(D1[:m].std() / D2[:m].std() - 1) < 0.01,
                 "10^%d, theta = %s, c = %.1f : memes x, cellules 4 fois plus fines : D change de %.3f ecart-type (moyenne quadratique), l'ecart-type de %.2f %%"
                 % (k, nom, c, ec, 100 * abs(D1[:m].std() / D2[:m].std() - 1)))

gros = [r for r in resultats.values() if r["N"] >= 100]
tous = list(resultats.values())
controle(len(gros) > 0 and all(0.75 < r["rap"] < 1.3 for r in gros),
         "(c) modele des zeros : ecart-type observe / predit entre %.2f et %.2f sur les %d cases de 100 echantillons ou plus"
         % (min(r["rap"] for r in gros), max(r["rap"] for r in gros), len(gros)))
controle(all(r["b"] > 1 for r in tous),
         "(b) borne de Selberg explicite toujours au-dessus de l'observe : facteur %.0f a %.0f" % (min(r["b"] for r in tous), max(r["b"] for r in tous)))
controle(all(abs(r["moy"]) < 5 * r["et"] / math.sqrt(r["N"] * max(0.05, 1 - 2 * abs(r["cor"]))) + 0.02 * r["et"] for r in gros),
         "moyenne de D compatible avec 0 sur ces cases")
controle(all(r["maxz"] < r["matt"] + 1.5 for r in tous),
         "aucune valeur extreme : max |z| au plus %.2f, soit le maximum gaussien attendu + %.2f"
         % (max(r["maxz"] for r in tous), max(r["maxz"] - r["matt"] for r in tous)))
controle(all(abs(r["apl"]) < 6 * math.sqrt(24 / r["N"]) + 0.1 for r in gros),
         "aplatissement compatible avec une loi gaussienne sur ces cases (|exces| < 6 erreurs-types + 0,1)")

# proportion des x ou |D(x)| < 1 (seuls x ou zeros + parite donneraient pi(x) exact) : densite gaussienne en 0
print()
print("    Proportion des x avec |D(x)| < 1 :   observee   attendue 2 / (sigma sqrt(2 pi))")
bons = []
for (k, nom, c), r in sorted(resultats.items()):
    att = 2 / (r["et"] * math.sqrt(2 * math.pi))
    if r["N"] * att >= 15:
        bons.append(r["p1"] / att)
        print("      10^%d, theta = %-4s, c = %.1f, N = %6d :   %.5f    %.5f" % (k, nom, c, r["N"], r["p1"], att))
controle(len(bons) > 0 and all(0.5 < b < 1.6 for b in bons),
         "|D(x)| < 1 pour une proportion 0,8 / sigma des x (rapport observe / attendu entre %.2f et %.2f) : rare, et non reconnaissable"
         % (min(bons), max(bons)))

# ---------------------------------------------------------------- C : table de synthese
def b_publie(x, lam):
    """Consequence de Cully-Hugill et Dudek 2024 (sous RH, x >= 10^8, delta <= 10^-8) :
       int_1^x |theta(y + delta y) - theta(y) - delta y|^2 dy < 202 delta x^2 ln^2 x.
    Par l'inegalite de Minkowski sur le noyau gaussien : moyenne quadratique de D sur [x, 2x] <= 23,4 sqrt(lambda x).
    Rend None si la fenetre (5 lambda) sort du domaine delta <= 10^-8 de l'enonce publie."""
    if 5 * lam > 1e-8:
        return None
    m12 = 2 ** 0.25 * math.gamma(0.75) / math.sqrt(math.pi)        # E |v|^(1/2), v gaussien reduit
    return math.sqrt(202 * m12 ** 2 * 4 * lam * x)


controle(abs(math.sqrt(202 * (2 ** 0.25 * math.gamma(0.75) / math.sqrt(math.pi)) ** 2 * 4) - 23.4) < 0.1,
         "constante de la version publiee de (b) : sqrt(202 * 0,676 * 4) = 23,4")
print()
print("C.  Nombre de valeurs de pi(x) encore possibles apres T operations, en bits (log2).  lambda = 6,5 / T.")
print("    (a)  tout x, sous RH : min(Schoenfeld, Brun-Titchmarsh sur la fenetre).")
print("    (b)  99 % des x de [x, 2x], sous RH : 2 * 10 * (borne en moyenne quadratique).  'publie' : constante 202 de")
print("         Cully-Hugill et Dudek ; 'ici' : constante derivee dans le rapport (non relue).  Plafonne par (a) et par T = 1.")
print("    (c)  typique, NON garanti : 12 sigma du modele des zeros (regle des 6 ecarts-types).")
print("    Avec le bit de parite : un bit de moins dans chaque colonne.")
print("     x      T          (a)    BT seul  (b) publie  (b) ici   (c)    sigma (c)   valeurs (c)")
synth = {}
for k in (16, 20, 24):
    x = 10.0 ** k
    sch = math.log2(2 * schoenfeld(x))
    s0 = math.sqrt(0.0462 * x) / math.log(x)
    b0 = min(sch, math.log2(20 * s0))
    synth[k, "1"] = (sch, None, b0, math.log2(12 * s0), s0)
    print("   10^%d  %-9s %5.1f      -        -       %5.1f   %5.1f   %9.2e   %9.2e" % (k, "1 (li)", sch, b0, math.log2(12 * s0), s0, 12 * s0))
    for nom, th in (("x^(1/4)", 0.25), ("x^(1/3)", 1 / 3), ("x^(3/7)", 3 / 7), ("x^0,45", 0.45)):
        lam = C0 / x ** th
        bt = math.log2(brun_titchmarsh(x, lam))
        a = min(sch, bt)
        b = min(a, b0, math.log2(20 * borne_b(x, lam)))
        bp_ = b_publie(x, lam)
        sg = sigma_c(x, lam)
        cc = math.log2(12 * sg)
        synth[k, nom] = (a, bt, b, cc, sg)
        print("   10^%d  %-9s %5.1f   %5.1f    %6s     %5.1f   %5.1f   %9.2e   %9.2e"
              % (k, nom, a, bt, "hors" if bp_ is None else "%.1f" % min(a, b0, math.log2(20 * bp_)), b, cc, sg, 12 * sg))
controle(all(v[1] is None or v[1] > v[0] for v in synth.values()),
         "(a) : pour T <= x^0,45 la borne de Brun-Titchmarsh est moins bonne que Schoenfeld : la courbe garantie est plate")
controle(all(synth[k, "x^(3/7)"][2] < synth[k, "1"][0] - 5 for k in (16, 20, 24)),
         "(b) : a T = x^(3/7), la garantie pour 99 % des x (constante derivee ici) gagne plus de 5 bits sur la garantie pour tout x")
controle(all(abs((synth[k, "x^(3/7)"][3] - 2 / 7 * k * math.log2(10))) < 4 for k in (16, 20, 24)),
         "(c) : a T = x^(3/7), environ (2/7) log2 x bits restants, a 4 bits pres")
# exposants : pente de log2 sigma entre 10^20 et 10^24
for nom, th in (("x^(1/4)", 0.25), ("x^(1/3)", 1 / 3), ("x^(3/7)", 3 / 7)):
    pente = (math.log2(synth[24, nom][4]) - math.log2(synth[20, nom][4])) / (4 * math.log2(10))
    controle(abs(pente - (1 - th) / 2) < 0.02, "(c) : exposant du modele entre 10^20 et 10^24 a T = %s : %.3f, attendu (1 - theta)/2 = %.3f"
             % (nom, pente, (1 - th) / 2))

print()
print("duree : %.0f s" % (time.time() - t_debut))
print("BILAN :", "OK" if ok else "ERREUR")
