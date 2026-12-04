# Controle numerique de la formule de Voronoi lissee, pour tau (k = 2) et tau_3 (k = 3).
# But : verifier la longueur de la somme duale (x^(k-1) / H^k) et la taille de ce qui reste
# quand on ne garde que les premiers termes du developpement asymptotique du noyau.
#
# Lissage : gaussien dans la coordonnee racine k-ieme (ce n'est PAS le lissage a support compact
# de Li ; la gaussienne donne une coupure nette de la somme duale, ce qui suffit pour un controle).
#   S = E[ T_k((x^(1/k) + s g)^k) ],  g gaussienne reduite  =  somme de tau_k(n) v(n)
#   S = J + somme duale + reste
#   J : terme principal (residu en s = 1) moyenne, plus zeta(0)^k
#   terme dual dominant : x^((k-1)/2k) / (pi sqrt(k)) * somme tau_k(m) m^(-(k+1)/2k) cos(2 pi k (m x)^(1/k) + (k-3) pi/4)
#   moyenne de e(k m^(1/k) s g) = exp(-2 pi^2 k^2 s^2 m^(2/k)) : coupure a m ~ 1/s^k ~ x^(k-1)/H^k, H = k x^((k-1)/k) s
# Usage : python3 tau3_voronoi.py     (environ 10 secondes)
import math
import time
from decimal import Decimal, getcontext
from math import isqrt

import numpy as np

from modulo_tau3 import T3

getcontext().prec = 40
GAMMA = Decimal("0.5772156649015328606065120900824024310422")
GAMMA1 = Decimal("-0.0728158454836767248605863758749013191377")
bilan = []


def note(nom, ok, detail=""):
    bilan.append(ok)
    print(("OK      " if ok else "ERREUR  ") + nom + ("   " + detail if detail else ""))


def petits_premiers(n):
    c = np.ones(n + 1, dtype=bool)
    c[:2] = False
    for p in range(2, isqrt(n) + 1):
        if c[p]:
            c[p * p::p] = False
    return np.nonzero(c)[0]


def tau_k_segment(lo, hi, k):
    """tau_k(n) pour lo <= n < hi (k = 2 ou 3), par crible multiplicatif."""
    n = np.arange(lo, hi, dtype=np.int64)
    reste = n.copy()
    t = np.ones(hi - lo, dtype=np.float64)
    for p in petits_premiers(isqrt(hi) + 1):
        p = int(p)
        q, e = p, 1
        while q < hi:
            d = (-lo) % q
            reste[d::q] //= p
            # tau_k(p^e) / tau_k(p^(e-1)) = (e + k - 1) / e
            t[d::q] *= (e + k - 1) / e
            q *= p
            e += 1
    t[reste > 1] *= k
    return np.rint(t).astype(np.int64)


def D2(n):
    v = isqrt(n)
    return 2 * sum(n // i for i in range(1, v + 1)) - v * v


def terme_principal(x, s, k):
    """J = E[ residu(u) ] + zeta(0)^k, u = (x^(1/k) + s g)^k, en precision 40 chiffres."""
    a = Decimal(x) ** (Decimal(1) / Decimal(k))
    pas = Decimal("0.05")
    tot = Decimal(0)
    poids = Decimal(0)
    for i in range(-200, 201):
        g = pas * i
        w = (-(g * g) / 2).exp()
        u = (a + Decimal(s) * g) ** k
        L = u.ln()
        if k == 2:
            r = u * (L + 2 * GAMMA - 1)
        else:
            r = u * (L * L / 2 + (3 * GAMMA - 1) * L + 3 * GAMMA * GAMMA - 3 * GAMMA - 3 * GAMMA1 + 1)
        tot += w * r
        poids += w
    return tot / poids + (Decimal(1) / 4 if k == 2 else Decimal(-1) / 8)


def somme_lissee(x, s, k, lo, tk, exact_avant):
    """S = somme tau_k(n) v(n) exactement (entier avant la fenetre, flottant dans la fenetre)."""
    a = x ** (1.0 / k)
    W = int(9 * s * k * a ** (k - 1)) + 2
    n = np.arange(x - W, x + W + 1)
    z = (n ** (1.0 / k) - a) / s
    v = np.array([0.5 * math.erfc(t / math.sqrt(2.0)) for t in z])
    fen = float(np.dot(tk[x - W - lo: x + W + 1 - lo], v))
    return exact_avant(x - W - 1), fen


def dual(x, s, k, tk_m, m, mrac, coupe=None):
    """Terme dual dominant et les deux sommes du terme suivant (cos, sin)."""
    if coupe is not None:
        tk_m, m, mrac = tk_m[:coupe], m[:coupe], mrac[:coupe]
    a = x ** (1.0 / k)
    beta = k * s * mrac
    amort = np.exp(-2 * math.pi ** 2 * beta ** 2)
    ph = np.exp(2j * math.pi * (k * a * mrac))
    if k == 2:
        # u^(1/4) = (a + s g)^(1/2) ~ a^(1/2) (1 + s g / (2 a)) ; E[g e(beta g)] = 2 pi i beta exp(...)
        c = (1 - 1j) / (2 * math.pi) * math.sqrt(a)
        d1 = np.sum(tk_m * m ** -0.75 * amort * (ph * c * (1 + (s / (2 * a)) * 2j * math.pi * beta)).real)
        return d1, 0.0, 0.0
    d1 = np.sum(tk_m * mrac ** -2 * amort * (ph * (a + 2j * math.pi * s * beta)).real) / (math.pi * math.sqrt(3))
    z = np.sum(tk_m / m * amort * ph)
    return d1, z.real, z.imag


t0 = time.time()

# ---------------------------------------------------------------- k = 2
print("--- k = 2 : formule (3) de Li avec lissage gaussien, reste annonce < N^(-1/4) / 4")
s2 = 1.1e-3
mmax = int(20 / (8 * math.pi ** 2 * s2 ** 2))
m = np.arange(1, mmax + 1, dtype=np.float64)
t2 = tau_k_segment(1, mmax + 1, 2).astype(np.float64)
pire = 0.0
for N in (10 ** 10, 10 ** 10 + 12345, 2 * 10 ** 10 + 1, 3 * 10 ** 10 + 777, 4 * 10 ** 10):
    W = int(9 * s2 * 2 * math.sqrt(N)) + 2
    seg = tau_k_segment(N - W, N + W + 1, 2)
    av, fen = somme_lissee(N, s2, 2, N - W, seg, D2)
    J = terme_principal(N, s2, 2)
    d1, _, _ = dual(N, s2, 2, t2, m, np.sqrt(m))
    r = float(Decimal(av) - J) + fen - d1
    pire = max(pire, abs(r) * N ** 0.25)
print("        somme duale : %d termes ; fenetre : ecart-type %.0f entiers ; N^(1/3) = %.0f"
      % (mmax, 2 * 1e5 * s2, 1e10 ** (1 / 3)))
note("k=2 : |S - J - dual| < N^(-1/4)/4 pour 5 valeurs de N", pire < 0.25, "max |reste| N^(1/4) = %.3f" % pire)

# ---------------------------------------------------------------- k = 3
print("--- k = 3 : meme formule pour tau_3, x voisin de 10^7")
X0 = 10 ** 7
xs = [X0 + 7919 * i for i in range(24)]


def experience(s, xs, avec_details):
    mmax = int((20 / (18 * math.pi ** 2)) ** 1.5 / s ** 3)
    m = np.arange(1, mmax + 1, dtype=np.float64)
    mrac = np.cbrt(m)
    t3m = tau_k_segment(1, mmax + 1, 3).astype(np.float64)
    W = int(9 * s * 3 * (xs[-1] ** (2.0 / 3))) + 2
    lo = xs[0] - W - 5
    seg = tau_k_segment(lo, xs[-1] + W + 5, 3)
    lignes = []
    for x in xs:
        av, fen = somme_lissee(x, s, 3, lo, seg, T3)
        J = terme_principal(x, s, 3)
        delta = float(Decimal(av) - J) + fen          # = somme duale exacte (tous les termes)
        d1, c2, s2_ = dual(x, s, 3, t3m, m, mrac)
        partiels = [dual(x, s, 3, t3m, m, mrac, coupe=mmax // f)[0] for f in (64, 8)] if avec_details else []
        lignes.append((delta, d1, c2, s2_, partiels))
    return mmax, W, lignes


s3 = 2.4e-3
mmax, W, L = experience(s3, xs, True)
Hs = 3 * X0 ** (2.0 / 3) * s3
print("        s = %.1e : ecart-type de la fenetre H = %.0f entiers (fenetre totale +-%d), sqrt(x) = %d"
      % (s3, Hs, W, isqrt(X0)))
print("        somme duale coupee a m <= %d = %.2f x^2 / H^3" % (mmax, mmax * Hs ** 3 / X0 ** 2))
delta = np.array([l[0] for l in L])
d1 = np.array([l[1] for l in L])
c2 = np.array([l[2] for l in L])
sn2 = np.array([l[3] for l in L])
r1 = delta - d1
print("        taille du terme dual : ecart quadratique %.2f (x^(1/3) / (pi sqrt 3) = %.1f)"
      % (np.sqrt(np.mean(delta ** 2)), X0 ** (1 / 3) / (math.pi * math.sqrt(3))))
print("        reste apres le terme dominant : ecart quadratique %.3f" % np.sqrt(np.mean(r1 ** 2)))
note("k=3 : le terme dominant explique la somme duale a mieux que 10 %",
     np.sqrt(np.mean(r1 ** 2)) < 0.1 * np.sqrt(np.mean(delta ** 2)))

# convergence en fonction de la coupure
for idx, f in enumerate((64, 8)):
    e = np.sqrt(np.mean((np.array([l[4][idx] for l in L]) - d1) ** 2))
    print("        coupure a m <= mmax/%-2d : ecart quadratique avec la somme complete %.3f" % (f, e))
e64 = np.sqrt(np.mean((np.array([l[4][0] for l in L]) - d1) ** 2))
e8 = np.sqrt(np.mean((np.array([l[4][1] for l in L]) - d1) ** 2))
note("k=3 : la somme duale a besoin de ses termes jusqu'a ~ x^2/H^3 (coupure plus courte = erreur visible)",
     e64 > 1.0 and e64 > 10 * e8)

# terme suivant du developpement : forme attendue  somme tau_3(m)/m * (A cos + B sin)(6 pi (m x)^(1/3))
# A et B ajustes sur la moitie des x, controles sur l'autre moitie
M_fit = np.column_stack([c2[::2], sn2[::2]])
(A, B), *_ = np.linalg.lstsq(M_fit, r1[::2], rcond=None)
r2 = r1 - A * c2 - B * sn2
e_test = np.sqrt(np.mean(r2[1::2] ** 2))
print("        terme suivant ajuste : A = %.4f (cos), B = %.4f (sin)" % (A, B))
print("        reste sur les x non utilises pour l'ajustement : ecart quadratique %.1e (x^(-1/3) = %.4f)"
      % (e_test, X0 ** (-1 / 3)))
note("k=3 : deux termes du developpement laissent un reste < 0,005 (hors echantillon)", e_test < 0.005,
     "reste %.1e" % e_test)
B_th = -1 / (9 * math.sqrt(3) * math.pi ** 2)
note("k=3 : deuxieme terme en quadrature (A ~ 0) et B = -1/(9 sqrt(3) pi^2) a 2 % pres (valeur devinee)",
     abs(A) < 0.02 * abs(B) and abs(B / B_th - 1) < 0.02, "B / B_devine = %.4f" % (B / B_th))
print("        sans le deuxieme terme : reste observe max %.3f ; borne sure |B| somme tau_3(m)/m = %.1f"
      % (np.max(np.abs(r1)), abs(B) * float(np.sum(tau_k_segment(1, mmax + 1, 3) / np.arange(1.0, mmax + 1)))))

# loi d'echelle de la longueur duale : s double => longueur divisee par 8
mmax_b, W_b, Lb = experience(2 * s3, xs[:8], False)
rb = np.array([l[0] - l[1] - A * l[2] - B * l[3] for l in Lb])
print("        s double (H double) : %d termes duaux au lieu de %d, reste max %.1e"
      % (mmax_b, mmax, np.max(np.abs(rb))))
note("k=3 : avec H double, 8 fois moins de termes duaux suffisent (longueur x^2/H^3)",
     abs(mmax / mmax_b - 8) < 0.1 and np.max(np.abs(rb)) < 0.005)

print()
print("BILAN : %d controles, %d erreurs, %.0f s" % (len(bilan), bilan.count(False), time.time() - t0))
