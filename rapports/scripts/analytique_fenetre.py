# Methode analytique de Lagarias-Odlyzko en miniature, et hybride avec une information modulaire.
# (recherche-analytique.md, sections 3, 4, 5, 6)
#
# Noyau gaussien en echelle logarithmique (Galway, Buthe) :
#   Phi(t/x) = (1/2) erfc( ln(t/x) / (lambda sqrt 2) )          transition de largeur W = lambda x autour de x
#   Pi*(x)  = somme_{p^k} (1/k) Phi(p^k/x)                       compte lisse
#           = M(x) - 2 Re somme_{gamma>0} Z(rho) - ln 2 + (negligeable)
#   M(x)    = li(x) + int (Phi(t/x) - [t<=x]) dt / ln t
#   Z(rho)  = int_0^inf x^(rho-s) exp(lambda^2 (rho-s)^2 / 2) / (rho-s) ds,   |Z(rho)| ~ sqrt(x) exp(-lambda^2 gamma^2/2) / (gamma ln x)
#   pi(x)   = Pi*(x) - somme_{p^k dans la fenetre} (1/k) (Phi(p^k/x) - [p^k<=x]) - somme_{k>=2} pi(x^(1/k))/k
#
# Partie A : pi(x) exact avec 2000 zeros (T = 2515) et une fenetre, x = 10^5 ... 10^8.
# Partie B : dualite fenetre / hauteur : on resserre la fenetre a T fixe, l'erreur explose.
# Partie C : sans la fenetre : fluctuation D(x) du terme de fenetre, contre sqrt(W) (Cramer) et contre le modele des zeros.
# Partie D : nombre de bits de pi(x) mod m necessaires pour se passer de la fenetre.
#
# Usage : python3 analytique_fenetre.py        (environ 6 s)
import math
import numpy as np
from analytique_zeros import ZEROS

G = np.array(ZEROS)
TMAX = float(G[-1])
EULER = 0.5772156649015329
ok = True
erfc = np.frompyfunc(math.erfc, 1, 1)


def controle(cond, texte):
    global ok
    ok &= bool(cond)
    print(("OK     " if cond else "ERREUR ") + texte)


def li(x):
    L = math.log(x)
    s, t, k = EULER + math.log(L), 1.0, 1
    while True:
        t *= L / k
        s += t / k
        if k > L and t / k < 1e-17 * s:
            return s
        k += 1


def Phi(u, lam):
    """(1/2) erfc(u / (lam sqrt 2)), u tableau"""
    return 0.5 * erfc(np.asarray(u, dtype=float) / (lam * math.sqrt(2))).astype(float)


XG, WG = np.polynomial.legendre.leggauss(80)
LARG = 8.5                                   # la fenetre est coupee a |ln(t/x)| <= LARG * lambda  (erfc < 2e-17)


def biais(x, lam):
    """int (Phi(t/x) - [t<=x]) dt / ln t : partie reguliere du terme de fenetre (quadrature de Gauss, deux moities)."""
    L = math.log(x)
    h = LARG * lam
    u = (XG + 1) * h / 2                      # u dans (0, h)
    w = WG * h / 2
    plus = np.sum(w * Phi(u, lam) * x * np.exp(u) / (L + u))
    moins = np.sum(w * (Phi(-u, lam) - 1.0) * x * np.exp(-u) / (L - u))
    return float(plus + moins)


def somme_zeros_lisse(x, lam, nmax=None):
    """2 Re somme Z(rho).  Z = x^rho e^(lam^2 rho^2/2) * [ somme_k k!/(w rho)^(k+1) + (lam^2/2) somme_k (k+2)!/(w^(k+3) rho^(k+1)) ],
    w = ln x + lam^2 rho.  Second crochet : premier ordre en lam^2 ; l'ordre suivant est inferieur a 1e-12 en relatif."""
    L = math.log(x)
    g = G if nmax is None else G[:nmax]
    rho = 0.5 + 1j * g
    w = L + lam * lam * rho
    q = 1.0 / (w * rho)
    s1 = np.zeros_like(rho)
    s2 = np.zeros_like(rho)
    t1 = q.copy()                            # k!/(w rho)^(k+1)
    t2 = 2.0 / (w ** 3 * rho)                # (k+2)!/(w^(k+3) rho^(k+1))
    for k in range(0, 22):
        s1 += t1
        s2 += t2
        t1 = t1 * (k + 1) * q
        t2 = t2 * (k + 3) * q
    z = np.exp(rho * L + lam * lam * rho * rho / 2) * (s1 + lam * lam / 2 * s2)
    return 2.0 * float(np.sum(z.real))


def queue(x):
    L = math.log(x)
    return sum(math.exp(-2 * j * L) / (2 * j * L) * (1 - 1 / (2 * j * L)) for j in range(1, 4))


# ---------------------------------------------------------------- crible
LIM = 125 * 10 ** 6
cr = np.ones(LIM + 1, dtype=np.uint8)
cr[:2] = 0
for p in range(2, int(LIM ** 0.5) + 1):
    if cr[p]:
        cr[p * p::p] = 0
cum = np.cumsum(cr, dtype=np.int64)
controle(cum[10 ** 8] == 5761455 and cum[10 ** 6] == 78498, "crible jusqu'a 1,25 * 10^8")


def racine(x, k):
    r = int(round(x ** (1.0 / k)))
    while r ** k > x:
        r -= 1
    while (r + 1) ** k <= x:
        r += 1
    return r


def fenetre_exacte(x, lam):
    """somme_{p^k} (1/k) (Phi(p^k/x) - [p^k <= x]) sur la fenetre, et nombre d'entiers examines."""
    a = int(x * math.exp(-LARG * lam))
    b = min(LIM, int(x * math.exp(LARG * lam)) + 1)
    tot, k = 0.0, 1
    while 2 ** k <= b:
        lo, hi = (a, b) if k == 1 else (racine(a, k), racine(b, k))
        p = np.nonzero(cr[lo:hi + 1])[0] + lo
        if len(p):
            n = p.astype(np.float64) ** k
            n = n[(n >= a) & (n <= b)]
            tot += float(np.sum(Phi(np.log(n / x), lam) - (n <= x))) / k
        k += 1
    return tot, b - a


def pi_analytique(x, lam, nmax=None, avec_fenetre=True):
    n = int(x)
    petits, k = 0.0, 2
    while 2 ** k <= n:
        petits += float(cum[racine(n, k)]) / k
        k += 1
    lisse = li(x) + biais(x, lam) - somme_zeros_lisse(x, lam, nmax) - math.log(2) + queue(x)
    f, taille = fenetre_exacte(x, lam) if avec_fenetre else (biais(x, lam), 0)
    return lisse - f - petits, taille


# ---------------------------------------------------------------- A : pi(x) exact
C0 = 6.5
LAM0 = C0 / TMAX
print()
print("A.  pi(x) par 2000 zeros (T = %.0f) + fenetre exacte.  lambda = %.1f / T = %.5f" % (TMAX, C0, LAM0))
print("     x          pi(x)      zeros+fenetre - pi(x)   entiers de la fenetre   zeros seuls - pi(x)")
pire = 0.0
rng = np.random.default_rng(2)
liste = [10 ** 5, 10 ** 6, 10 ** 7, 10 ** 8] + [int(v) for v in rng.integers(10 ** 6, 10 ** 8, size=6)]
for x in liste:
    v, taille = pi_analytique(x, LAM0)
    v0, _ = pi_analytique(x, LAM0, avec_fenetre=False)
    e = v - int(cum[x])
    pire = max(pire, abs(e))
    print("%10d  %9d      %+12.2e          %9d              %+9.2f" % (x, cum[x], e, taille, v0 - int(cum[x])))
controle(pire < 1e-3, "pi(x) retrouve exactement sur %d valeurs (pire ecart avant arrondi : %.1e)" % (len(liste), pire))

# ---------------------------------------------------------------- B : dualite
def ecart_troncature(x, lam, T):
    """Ecart-type predit de la somme des zeros gamma > T omis (phases independantes) :
    Var = (2x/ln^2 x) int_T^inf exp(-lam^2 t^2) ln(t/2pi) / (2 pi t^2) dt"""
    t = np.linspace(T, T + 12 / lam, 200001)
    f = np.exp(-lam * lam * t * t) * np.log(t / (2 * math.pi)) / (2 * math.pi * t * t)
    return math.sqrt(2 * x / math.log(x) ** 2 * float(np.sum((f[1:] + f[:-1]) / 2) * (t[1] - t[0])))


print()
print("B.  T = %.0f fixe, on resserre la fenetre (lambda = c / T).  Erreur = zeros+fenetre - pi(x)," % TMAX)
print("    moyenne quadratique sur 40 valeurs de x dans [5*10^7, 10^8].  Prediction : phases independantes.")
print("      c     lambda*x    entiers de la fenetre   erreur observee   prediction   arrondis faux")
xsB = [int(v) for v in rng.integers(5 * 10 ** 7, 10 ** 8, size=40)]
res = {}
for c in (1.0, 2.0, 3.0, 4.0, 5.0, 6.5):
    lam = c / TMAX
    es = []
    for x in xsB:
        v, taille = pi_analytique(x, lam)
        es.append(v - int(cum[x]))
    es = np.array(es)
    obs = float(np.sqrt(np.mean(es ** 2)))
    pred = ecart_troncature(7.5e7, lam, TMAX)
    faux = int(np.sum(np.abs(es) >= 0.5))
    res[c] = (obs, pred, faux)
    print("    %4.1f   %9.0f      %9d            %9.2e      %9.1e       %2d / 40"
          % (c, lam * 7.5e7, 2 * LARG * lam * 7.5e7, obs, pred, faux))
controle(res[1.0][2] > 20 and res[3.0][2] == 0 and res[6.5][0] < 1e-3,
         "c = 1 : arrondi faux le plus souvent ; c >= 3 : toujours juste.  Il faut lambda * T >= 3, donc W * T >= 3 x")
controle(all(0.5 < res[c][0] / res[c][1] < 2 for c in (1.0, 2.0, 3.0, 4.0, 5.0)),
         "erreur de troncature observee / predite entre 0,5 et 2 pour c = 1 a 5")

# ---------------------------------------------------------------- C : sans fenetre
# D(x) = somme_p (Phi(p/x) - [p<=x]) - biais.  Par sommation d'Abel, somme_p (Phi(p/x) - [p<=x]) est la moyenne
# gaussienne de pi(x e^u) - pi(x) ; on la calcule sur une grille fine en u (escalier de 20001 marches).
NGR = 20001
VGR = np.linspace(-LARG, LARG, NGR)
PAS = VGR[1] - VGR[0]
POIDS = (0.5 * erfc((VGR - PAS / 2) / math.sqrt(2)) - 0.5 * erfc((VGR + PAS / 2) / math.sqrt(2))).astype(float)

# constantes : Cramer : Var = 2 c1 * lam x / ln x, c1 = int_0^inf (erfc(v/sqrt2)/2)^2 dv
vv = np.linspace(0, 12, 240001)
c1 = float(np.sum((0.5 * erfc(vv / math.sqrt(2)).astype(float)) ** 2) * (vv[1] - vv[0])) - 0.125 * (vv[1] - vv[0])
controle(abs(2 * c1 - (math.sqrt(2) - 1) / math.sqrt(math.pi)) < 1e-6, "constante de Cramer 2 c1 = (sqrt2 - 1)/sqrt(pi) = %.5f" % (2 * c1))


def var_zeros(x, lam):
    """Modele des zeros (phases independantes) : Var D = (2x/ln^2 x) somme_{gamma>0} |1 - exp(lam^2 rho^2/2)|^2 / |rho|^2.
    Zeros connus jusqu'a T, puis integrale avec la densite ln(t/2pi)/2pi."""
    L = math.log(x)
    rho = 0.5 + 1j * G
    s = float(np.sum(np.abs(1 - np.exp(lam * lam * rho * rho / 2)) ** 2 / np.abs(rho) ** 2))
    t = np.exp(np.linspace(math.log(TMAX), math.log(max(40 / lam, 2 * TMAX)), 20001))
    f = (1 - np.exp(-lam * lam * t * t / 2)) ** 2 * np.log(t / (2 * math.pi)) / (2 * math.pi * t)   # dt = t dln t
    s += float(np.sum((f[1:] + f[:-1]) / 2 * np.diff(np.log(t))))
    tf = t[-1]
    s += (math.log(tf / (2 * math.pi)) + 1) / (2 * math.pi * tf)
    return 2 * x / L ** 2 * s


print()
print("C.  Sans la fenetre : ecart-type de D(x) sur 300 valeurs de x dans [X/2, X], en nombre de premiers.")
print("    Cramer : sqrt(0,234 lambda x / ln x).   Zeros : phases independantes (equivaut a Goldston-Montgomery).")
print("     X      lambda    W=lambda*X   observe    Cramer    zeros    obs/Cramer  obs/zeros   ln(1/lambda)/ln X")
rapp_c, rapp_z = [], []
for X in (10 ** 6, 10 ** 7, 10 ** 8):
    for lam in (1e-4, 1e-3, 1e-2):
        if lam * X < 300:
            continue
        xs = rng.integers(X // 2, X, size=300)
        ds = []
        for x in xs:
            idx = np.floor(x * np.exp(VGR * lam)).astype(np.int64)
            d = float(np.sum(POIDS * (cum[idx] - cum[x]))) - biais(float(x), lam)
            ds.append(d)
        ds = np.array(ds)
        obs = float(np.sqrt(np.mean(ds ** 2)))
        xm = 0.75 * X
        cra = math.sqrt(2 * c1 * lam * xm / math.log(xm))
        zer = math.sqrt(var_zeros(xm, lam))
        rapp_c.append(obs / cra)
        rapp_z.append(obs / zer)
        print("   10^%d   %6.0e   %9.0f   %8.2f  %8.2f  %8.2f     %5.2f      %5.2f        %5.2f"
              % (round(math.log10(X)), lam, lam * X, obs, cra, zer, obs / cra, obs / zer, -math.log(lam) / math.log(xm)))
controle(all(0.75 < r < 1.3 for r in rapp_z), "modele des zeros : observe / predit entre %.2f et %.2f" % (min(rapp_z), max(rapp_z)))
controle(all(r < 0.95 for r in rapp_c), "Cramer surestime toujours : observe / Cramer entre %.2f et %.2f" % (min(rapp_c), max(rapp_c)))

# controle croise : D(x) calcule par les zeros = D(x) calcule par le crible (meme x, deux voies independantes)
x = 10 ** 8
dz = pi_analytique(x, LAM0, avec_fenetre=False)[0] - int(cum[x])
idx = np.floor(x * np.exp(VGR * LAM0)).astype(np.int64)
dc = float(np.sum(POIDS * (cum[idx] - cum[x]))) - biais(float(x), LAM0)
controle(abs(dz - dc) < 0.5, "x = 10^8 : erreur sans fenetre par les zeros %+.2f, fluctuation des premiers par le crible %+.2f" % (dz, dc))

# ---------------------------------------------------------------- D : bits necessaires
print()
print("D.  Bits de pi(x) mod m necessaires pour se passer de la fenetre, a cout T zeros (lambda = 6,5 / T).")
print("    Heuristique : m > 2 * 6 ecarts-types de D (modele des zeros).  Rigoureux : m > 2 W' / ln W' (Brun-Titchmarsh),")
print("    W' = 2 * 8,5 * lambda * x = largeur totale de la fenetre.  'tous' = bits inconnus sous RH (Schoenfeld).")
print("     x     cout T      bits (heuristique)   bits (rigoureux)   tous (RH)   (1/4) log2 x")
lignes = {}
for k in (12, 16, 20, 24, 30):
    x = 10.0 ** k
    L = math.log(x)
    tous = math.log2(2 * math.sqrt(x) * L / (8 * math.pi) + 1)
    for nom, T in (("x^0.50", x ** 0.5), ("x^0.45", x ** 0.45), ("x^0.40", x ** 0.4), ("x^(1/3)", x ** (1 / 3))):
        lam = C0 / T
        sig = math.sqrt(var_zeros(x, lam))
        heur = math.log2(12 * sig)
        Wp = 2 * LARG * lam * x
        rig = math.log2(2 * Wp / math.log(Wp))
        lignes[k, nom] = (heur, rig, tous)
        print("   10^%-3d %-8s        %5.1f               %5.1f            %5.1f        %5.1f"
              % (k, nom, heur, rig, tous, k * math.log2(10) / 4))
controle(all(abs(lignes[k, "x^0.50"][0] - k * math.log2(10) / 4) < 3 for k in (12, 16, 20, 24, 30)),
         "egalite avec sqrt(x) : (1/4) log2 x bits, a 3 bits pres (heuristique)")
controle(all(abs(lignes[k, "x^0.40"][0] - lignes[k, "x^0.50"][0] - 0.05 * k * math.log2(10)) < 0.5 for k in (12, 16, 20, 24, 30)),
         "gagner un facteur G sur le cout demande (1/2) log2 G bits de plus")
controle(all(v[1] > v[2] for v in lignes.values()),
         "version rigoureuse : il faudrait plus de bits qu'il n'y en a d'inconnus sous RH : aucun gain prouvable")

# Sens inverse : cout T necessaire quand on connait pi(x) mod m, a x = 10^20.
print()
print("    x = 10^20 : hauteur T necessaire en fonction du module m (meme regle des 6 ecarts-types)")
print("      m        T        T / sqrt(x)")
x = 1e20
Tm = {}
for bits in (1, 4, 8, 12, 16, 17, 20, 24, 28, 32):
    m = 2.0 ** bits
    lo, hi = math.log(1e-21), math.log(0.5)            # dichotomie sur ln(lambda) : 12 sigma(lambda) = m
    for _ in range(80):
        mi = (lo + hi) / 2
        if 12 * math.sqrt(var_zeros(x, math.exp(mi))) < m:
            lo = mi
        else:
            hi = mi
    T = C0 / math.exp(lo)
    Tm[bits] = T
    print("    2^%-2d   %9.2e   %9.2e%s" % (bits, T, T / math.sqrt(x), "   (fenetre de moins d'un premier : modele sans objet)" if bits == 1 else ""))
controle(Tm[1] > 1e17 and Tm[16] > 1e10 > Tm[20],
         "un bit (m = 2) : T de l'ordre de x, pire qu'un crible ; le gain sur sqrt(x) commence vers 17 bits")
controle(abs(math.log2(Tm[20] / Tm[24]) - 8) < 0.8, "4 bits de plus divisent T par 2^8 environ : T proportionnel a x / m^2")

# Sens inverse, deuxieme lecture : un calcul analytique complet (avec fenetre) qui connait la parite peut tolerer
# une erreur totale < 1 au lieu de < 1/2.  Effet sur c = lambda T (erreur de troncature en exp(-c^2/2)/c^2).
def c_pour(eps, x):
    A = math.sqrt(x) / math.log(x) * math.log(math.sqrt(x) / (2 * math.pi)) / math.pi
    c = 5.0
    for _ in range(100):
        c = math.sqrt(2 * math.log(A / (eps * c * c)))
    return c


print()
print("    Calcul analytique complet : produit c = lambda*T pour une erreur de troncature eps, et gain si eps double")
for k in (20, 24, 28):
    ca, cb = c_pour(0.1, 10.0 ** k), c_pour(0.2, 10.0 ** k)
    print("    x = 10^%d : c(0,1) = %.3f, c(0,2) = %.3f, gain sur T ou sur W : %.1f %%" % (k, ca, cb, 100 * (1 - cb / ca)))
ca, cb = c_pour(0.1, 1e24), c_pour(0.2, 1e24)
controle(0.005 < 1 - cb / ca < 0.03, "connaitre la parite fait gagner entre 0,5 %% et 3 %% sur un calcul analytique complet (%.1f %% a 10^24)" % (100 * (1 - cb / ca)))

print()
print("BILAN :", "OK" if ok else "ERREUR")
