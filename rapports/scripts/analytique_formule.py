# Formule explicite de Riemann - von Mangoldt, tronquee a N zeros.  (recherche-analytique.md, sections 2 et 6)
#
#   Pi(x) = somme_{k>=1} pi(x^(1/k)) / k                       (fonction de Riemann, exacte par crible)
#   Pi_N(x) = li(x) - 2 Re somme_{n<=N} Ei(rho_n ln x) - ln 2 + int_x^inf dt / (t (t^2-1) ln t)
#   rho_n = 1/2 + i gamma_n.   N -> infini : Pi_N(x) -> Pi(x)  (von Mangoldt 1895), x non puissance de premier.
#
# On mesure l'erreur Pi_N(x) - Pi(x), c'est-a-dire l'erreur sur pi(x) quand les termes pi(x^(1/k)),
# k >= 2, sont connus exactement (ils ne coutent rien).  Prediction (phases independantes) :
#   ecart-type = (sqrt(x) / ln x) * sqrt(2 * somme_{n>N} 1/(1/4 + gamma_n^2))
#
# Usage : python3 analytique_formule.py        (environ 3 s)
import math
import numpy as np
from analytique_zeros import ZEROS

G = np.array(ZEROS)
EULER = 0.5772156649015329
ok = True


def controle(cond, texte):
    global ok
    ok &= bool(cond)
    print(("OK     " if cond else "ERREUR ") + texte)


def li(x):
    """li(x) = gamma + ln ln x + somme L^k / (k k!), L = ln x."""
    L = math.log(x)
    s, t, k = EULER + math.log(L), 1.0, 1
    while True:
        t *= L / k
        s += t / k
        if k > L and t / k < 1e-17 * s:
            return s
        k += 1


def somme_zeros(x, nmax):
    """Tableau c[n] = 2 Re Ei(rho_n ln x), n < nmax, par la serie asymptotique e^z/z * somme k!/z^k.
    |z| >= 14.13 * ln(1000) = 97 : l'erreur de la serie est inferieure a 1e-30 en valeur relative."""
    L = math.log(x)
    z = (0.5 + 1j * G[:nmax]) * L
    s = np.ones_like(z)
    t = np.ones_like(z)
    for k in range(1, 25):
        t = t * k / z
        s = s + t
    return 2.0 * (np.exp(z) / z * s).real


def queue(x):
    """int_x^inf dt / (t (t^2 - 1) ln t), inferieur a 1e-7 pour x >= 1000."""
    L = math.log(x)
    return sum(math.exp(-2 * j * L) / (2 * j * L) * (1 - 1 / (2 * j * L)) for j in range(1, 4))


# ---------------------------------------------------------------- crible
LIM = 10 ** 8
cr = np.ones(LIM + 1, dtype=np.uint8)
cr[:2] = 0
for p in range(2, int(LIM ** 0.5) + 1):
    if cr[p]:
        cr[p * p::p] = 0
cum = np.cumsum(cr, dtype=np.int64)          # cum[n] = pi(n)
del cr


def racine(x, k):
    r = int(round(x ** (1.0 / k)))
    while r ** k > x:
        r -= 1
    while (r + 1) ** k <= x:
        r += 1
    return r


def Pi_exact(x):
    """x entier ou demi-entier."""
    n = int(math.floor(x))
    s, k = float(cum[n]), 2
    while 2 ** k <= n:
        s += float(cum[racine(n, k)]) / k
        k += 1
    return s


PUBLIE = {3: 168, 4: 1229, 5: 9592, 6: 78498, 7: 664579, 8: 5761455}
controle(all(cum[10 ** k] == v for k, v in PUBLIE.items()), "crible : pi(10^k), k = 3..8, conforme aux valeurs connues")

# ---------------------------------------------------------------- controle de la serie de Ei
# Valeurs de reference de 2 Re Ei(rho_n ln x) calculees une fois par mpmath.ei (30 chiffres).
REF = ((10 ** 8, 0, 26.28304892210216), (1000, 0, -0.17580345062847804), (10 ** 8, 1999, 0.3809055582205516))
controle(all(abs(somme_zeros(x, 2000)[n] - v) < 1e-10 * max(1, abs(v)) for x, n, v in REF),
         "serie asymptotique de Ei conforme a mpmath sur 3 valeurs de reference")

# ---------------------------------------------------------------- controles sur les zeros
T = G[-1]
# Somme sur tous les zeros de 1/(rho(1-rho)) = 2 + gamma - ln(4 pi) (connu) ; sous RH, moitie par zero gamma > 0.
S_TOTAL = 1 + EULER / 2 - math.log(4 * math.pi) / 2
part = float(np.sum(1.0 / (0.25 + G ** 2)))
reste = (math.log(T / (2 * math.pi)) + 1) / (2 * math.pi * T)      # int_T^inf ln(t/2pi)/(2 pi t^2) dt
controle(abs(part + reste - S_TOTAL) < 3e-6,
         "somme 1/(1/4+gamma^2) : %d zeros + queue = %.7f, valeur exacte %.7f" % (len(G), part + reste, S_TOTAL))


def sigma2(nz):
    """somme_{n > nz} 1/(1/4 + gamma_n^2)"""
    return S_TOTAL - float(np.sum(1.0 / (0.25 + G[:nz] ** 2)))


# ---------------------------------------------------------------- table 1 : x = 10^k
NS = (0, 10, 50, 100, 200, 2000)
print()
print("Table 1.  Erreur Pi_N(x) - Pi(x) en x = 10^k  (= erreur sur pi(x), termes k >= 2 exacts)")
print("   x     pi(x)     " + "".join("N=%-9d" % n for n in NS))
err1 = {}
for k in range(3, 9):
    x = 10 ** k
    c = somme_zeros(x, len(G))
    base = li(x) - math.log(2) + queue(x) - Pi_exact(x)
    ligne = "10^%d %9d  " % (k, cum[x])
    for n in NS:
        e = base - float(np.sum(c[:n]))
        err1[k, n] = e
        ligne += "%+10.2f " % e
    print(ligne)
print("  prediction (ecart-type), meme disposition :")
for k in range(3, 9):
    x = 10 ** k
    print("10^%d            " % k + "".join("%10.2f " % (math.sqrt(x) / math.log(x) * math.sqrt(2 * sigma2(n))) for n in NS))

controle(abs(err1[3, 2000]) < 0.2 and round(li(1000) - math.log(2) + queue(1000) - float(np.sum(somme_zeros(1000, 2000)))
                                           - (Pi_exact(1000) - 168)) == 168,
         "x = 1000, 2000 zeros : l'arrondi donne pi(1000) = 168 (erreur %+.3f)" % err1[3, 2000])
controle(abs(err1[8, 2000]) > 0.5, "x = 10^8, 2000 zeros : l'arrondi ne donne PAS pi(x) (erreur %+.1f)" % err1[8, 2000])

# ---------------------------------------------------------------- table 2 : moyenne quadratique
print()
print("Table 2.  Moyenne quadratique de l'erreur sur 400 valeurs x = n + 1/2, n au hasard dans [X/2, X]")
print("          (observe / predit)")
print("   X     " + "".join("       N=%-10d" % n for n in NS))
rng = np.random.default_rng(1)
rapports = []
for k in range(3, 9):
    X = 10 ** k
    acc = {n: 0.0 for n in NS}
    M = 400
    for n0 in rng.integers(X // 2, X, size=M):
        x = n0 + 0.5
        c = somme_zeros(x, len(G))
        base = li(x) - math.log(2) + queue(x) - Pi_exact(x)
        for n in NS:
            acc[n] += (base - float(np.sum(c[:n]))) ** 2
    ligne = "10^%d  " % k
    for n in NS:
        obs = math.sqrt(acc[n] / M)
        pred = math.sqrt(0.75 * X) / math.log(0.75 * X) * math.sqrt(2 * sigma2(n))
        ligne += "%8.2f /%8.2f  " % (obs, pred)
        # la prediction suppose x/T grand devant 1 (fenetre contenant beaucoup de premiers)
        if X / (G[n - 1] if n else 1.0) >= 100:
            rapports.append((k, n, obs / pred))
    print(ligne)
pire = max(rapports, key=lambda r: abs(math.log(r[2])))
controle(all(0.6 < r[2] < 1.6 for r in rapports),
         "observe / predit entre 0,6 et 1,6 sur les %d cases ou x/T >= 100 (pire : X=10^%d, N=%d, %.2f)"
         % (len(rapports), pire[0], pire[1], pire[2]))

# ---------------------------------------------------------------- table 3 : hauteur necessaire
print()
print("Table 3.  Hauteur T a atteindre pour une erreur d'ecart-type 1/4 par troncature brutale")
print("          (prediction : (sqrt(x)/ln x) * sqrt((ln(T/2pi)+1)/(pi T)) = 1/4), et nombre de zeros N(T)")
print("    x         T          N(T)     x/T")
for k in (3, 6, 8, 12, 16, 20, 24):
    x = 10.0 ** k
    a = x / math.log(x) ** 2
    t = 100.0
    for _ in range(200):
        t = 16 * a * (math.log(t / (2 * math.pi)) + 1) / math.pi
    nt = t / (2 * math.pi) * (math.log(t / (2 * math.pi)) - 1)
    print("10^%-3d  %10.3g  %10.3g  %7.1f" % (k, t, nt, x / t))
print("  -> T de l'ordre de x / ln x : la formule brute coute plus cher qu'un crible.")

print()
print("BILAN :", "OK" if ok else "ERREUR")
