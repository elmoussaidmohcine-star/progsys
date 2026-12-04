# Controle numerique du mecanisme de blocs de Li (arXiv 2609.29949, sections 2, 4, 6),
# transpose a la phase de tau_3 : phi(c) = 3 (x a b c)^(1/3).
#
# Un bloc : S = somme pour k < K de g(k) e(phi(B + k)), a et b fixes.
# Mecanisme : phi(B + K t) = somme alpha_j t^j ; q_j = arrondi entier de alpha_j (j <= 4) ;
#   V(t) = phi - somme q_j t^j reste borne si le coefficient 5 est petit (condition de courbure) ;
#   g e(V) est alors approche par un polynome h de petit degre ;
#   S = somme_r h_r * moment_r(K ; q_1 mod K, q_2 mod K^2, q_3 mod K^3, q_4 mod K^4).
# Les moments ne dependent ni de x, ni de a, b, B : c'est la table partagee.
# Ici les moments sont pris dans la base de Tchebychev (changement de base lineaire par rapport
# aux moments (k/K)^r de Li ; choisi pour la stabilite en double precision).
# Usage : python3 tau3_blocs.py     (quelques secondes)
import math
import random
from decimal import Decimal, getcontext

import numpy as np
from numpy.polynomial import chebyshev as cheb

getcontext().prec = 60
bilan = []
BINOM = [Decimal(1)]
for j in range(1, 9):
    BINOM.append(BINOM[-1] * (Decimal(1) / 3 - (j - 1)) / j)      # binomial(1/3, j)


def note(nom, ok, detail=""):
    bilan.append(ok)
    print(("OK      " if ok else "ERREUR  ") + nom + ("   " + detail if detail else ""))


def phase(x, a, b, c):
    """3 (x a b c)^(1/3) en precision 60 chiffres ; c peut etre decimal."""
    return 3 * (Decimal(x) * a * b * Decimal(c)) ** (Decimal(1) / 3)


def frac(d):
    return float(d - d.to_integral_value(rounding="ROUND_FLOOR"))


def poids(t, K, B):
    y = 1 + K * t / B
    return y ** (-2.0 / 3) * np.exp(-0.3 * y ** (2.0 / 3))


def moments(K, q, degre):
    """Moments de Tchebychev : somme_k T_r(2k/K - 1) e(somme q_j (k/K)^j), q_j reduits mod K^j."""
    R = len(q)
    qb = [q[j] % K ** (j + 1) for j in range(R)]
    num = [sum(qb[j] * k ** (j + 1) * K ** (R - j - 1) for j in range(R)) % K ** R for k in range(K)]
    e = np.exp(2j * math.pi * np.array([n / K ** R for n in num]))
    T = cheb.chebvander(2 * np.arange(K) / K - 1, degre)          # T[k, r]
    return T.T @ e, qb


def bloc(x, a, b, B, K, R=4, degre=24):
    """Renvoie (somme directe, somme par la table, q, |alpha_(R+1)|)."""
    direct = sum(poids(k / K, K, B) * np.exp(2j * math.pi * frac(phase(x, a, b, B + k))) for k in range(K))
    P = phase(x, a, b, B)
    alpha = [P * BINOM[j] * (Decimal(K) / B) ** j for j in range(R + 2)]
    q = [int(al.to_integral_value(rounding="ROUND_HALF_EVEN")) for al in alpha[:R + 1]]
    noeuds = (np.cos(math.pi * (np.arange(degre + 1) + 0.5) / (degre + 1)) + 1) / 2
    V = []
    for t in noeuds:
        td = Decimal(float(t))
        V.append(float(phase(x, a, b, B + K * td) - sum(q[j] * td ** j for j in range(R + 1))))
    f = poids(noeuds, K, B) * np.exp(2j * math.pi * np.array(V))
    h = cheb.chebfit(2 * noeuds - 1, f, degre)                    # g e(V) dans la base de Tchebychev
    mom, qb = moments(K, q[1:], degre)
    return direct, complex(np.dot(h, mom)), qb, abs(float(alpha[R + 1]))


x = 10 ** 18
random.seed(7)

print("--- un bloc admissible : x = 10^18, a = 300, b = 500, B = 20000, K = 200")
d, t, qb, a5 = bloc(x, 300, 500, 20000, 200)
print("        residus (q1 mod K, q2 mod K^2, q3 mod K^3, q4 mod K^4) = %s ; |alpha_5| = %.4f" % (qb, a5))
print("        somme directe %.9f%+.9fi ; par la table %.9f%+.9fi" % (d.real, d.imag, t.real, t.imag))
note("bloc admissible : somme directe = combinaison de moments de table", abs(d - t) < 1e-8 * 200,
     "ecart %.1e" % abs(d - t))

print("--- meme table pour un autre x et d'autres (a, b, B) : seule compte la cle (q mod K^j)")
pire = 0.0
for _ in range(6):
    xx = random.randrange(10 ** 17, 10 ** 19)
    a = random.randrange(200, 400)
    b = random.randrange(a, 900)
    B = random.randrange(40000, 60000)
    K = 256
    d, t, qb, a5 = bloc(xx, a, b, B, K)
    pire = max(pire, abs(d - t))
note("6 blocs aleatoires de longueur 256 (courbure respectee)", pire < 1e-8 * 256, "ecart max %.1e" % pire)

print("--- la condition de courbure est necessaire : bloc trop long pour le degre 4")
d, t, qb, a5 = bloc(x, 300, 500, 20000, 4000)
note("bloc K = 4000 (alpha_5 grand) : la reconstruction echoue", abs(d - t) > 1e-3, "|alpha_5| = %.0f, ecart %.2f"
     % (a5, abs(d - t)))
d, t, qb, a5 = bloc(x, 300, 500, 20000, 100, R=3)
d2, t2, _, a5b = bloc(x, 300, 500, 20000, 1000, R=3)
note("degre 3 : bon pour K = 100, faux pour K = 1000", abs(d - t) < 1e-6 and abs(d2 - t2) > 1e-3,
     "|alpha_4| = %.2f puis %.0f" % (a5, a5b))

print("--- restriction des coefficients 3 et 4 dans une couronne a b c ~ X (analogue de la section 6 de Li)")
X = 10 ** 10
K = 64
q3, q4 = set(), set()
borne3 = borne4 = 0.0
for _ in range(20000):
    # triplet a <= b <= B avec X <= a b B < 2X, tire au hasard
    a = int(math.exp(random.uniform(0, math.log(X) / 3)))
    bmax = int(math.sqrt(2 * X / a))
    if bmax < a:
        continue
    b = random.randrange(a, bmax + 1)
    lo, hi = max(b, -(-X // (a * b))), (2 * X - 1) // (a * b)
    if hi < lo or lo < 8 * K:
        continue
    B = random.randrange(lo, hi + 1)
    P = 3 * (float(x) * a * b * B) ** (1 / 3)
    a3 = P * float(BINOM[3]) * (K / B) ** 3
    a4 = P * float(BINOM[4]) * (K / B) ** 4
    q3.add(round(a3) % K ** 3)
    q4.add(round(a4) % K ** 4)
    borne3, borne4 = max(borne3, abs(a3)), max(borne4, abs(a4))
P0 = 3 * (float(x) * X) ** (1 / 3)
th3 = P0 * float(BINOM[3]) * K ** 3 / X
th4 = P0 * abs(float(BINOM[4])) * K ** 4 / X ** (4 / 3)
print("        x = 10^18, X = 10^10, K = 64 : K^3 = %d, K^4 = %d" % (K ** 3, K ** 4))
print("        |alpha_3| max observe %.1f (prevu <= %.1f) ; |alpha_4| max observe %.3f (prevu <= %.3f)"
      % (borne3, th3, borne4, th4))
print("        residus distincts : %d pour q3, %d pour q4" % (len(q3), len(q4)))
note("coefficient 3 : intervalle de longueur ~ x^(1/3) K^3 / X^(2/3), tres inferieur a K^3",
     borne3 <= th3 * 1.01 and len(q3) <= th3 + 2 and th3 < K ** 3 / 10)
note("coefficient 4 : intervalle de longueur ~ x^(1/3) K^4 / X, tres inferieur a K^4",
     borne4 <= th4 * 1.01 and len(q4) <= th4 + 2 and th4 < K ** 4 / 10)

print()
print("BILAN : %d controles, %d erreurs" % (len(bilan), bilan.count(False)))
