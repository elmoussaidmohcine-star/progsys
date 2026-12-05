# Trouver un premier > x par la parite de pi : experience (rapports/recherche-rh-premier.md).
# Tout est calcule par crible ; la "parite de pi(y)" est lue dans une table (elle remplace ./parite).
#   1  crible jusqu'a 10^8, bloc [10^9, 10^9 + 6.10^7] : controles
#   2  strategie A : points 2x, 3x/2, 5x/4, 7x/4, ... (decoupage dyadique de ]x, 2x], en largeur)
#   3  strategie B : points x + j*D, D = ceil(sqrt x) (cellules consecutives)
#   4  strategie C : decoupage dyadique de la fenetre de Riemann ]x, x + (22/25) sqrt(x) ln x]
#      Pour chacune : g(x) = rang du premier point dont la parite differe de celle de pi(x).
#      Modele aleatoire : P(g = k) = 2^-k, moyenne 2, maximum sur n essais ~ log2 n.
#   5  chaine complete : cellule impaire, puis dichotomie ; le resultat est premier
#   6  theoreme 3 : deg ppcm_{q<=Q}(t^q - 1) sur F_2 = somme_{d<=Q} phi(d) ; optimalite ; essai sur de vrais intervalles
#   7  proposition 5 : ensemble S a distance <= 1 des premiers, toutes cellules paires
#   8  proposition 2 : part des cellules de longueur ~ c ln x qui contiennent exactement un premier
# Les lignes 2 a 4 et 8 soutiennent la conjecture C par l'experience ; elles ne prouvent rien.
# Usage : python3 rh_recherche_premier.py
import math
import numpy as np

ok = True


def ligne(bon, texte):
    global ok
    ok &= bool(bon)
    print(("OK     " if bon else "ERREUR ") + texte)


# ---------------------------------------------------------------- 1. cribles
N = 10 ** 8


def crible_impairs(n):
    """c[i] = 1 si 2i+1 est premier, pour 2i+1 <= n."""
    c = np.ones((n + 1) // 2, dtype=np.uint8)
    c[0] = 0
    for i in range(1, (math.isqrt(n) + 1) // 2):
        if c[i]:
            p = 2 * i + 1
            c[(p * p) // 2::p] = 0
    return c


C = crible_impairs(N)
PAR = np.bitwise_xor.accumulate(C)          # parite du nombre de premiers impairs <= 2i+1
PAR ^= 1                                    # on ajoute le premier 2 : PAR[i] = pi(2i+1) mod 2


def par(y):
    """pi(y) mod 2 pour un tableau d'entiers 3 <= y <= N."""
    return PAR[(np.asarray(y, dtype=np.int64) - 1) // 2]


ligne(int(C.sum()) + 1 == 5761455, "crible : pi(10^8) = 5761455")
ligne(int(C[:5 * 10 ** 6].sum()) + 1 == 664579, "crible : pi(10^7) = 664579")
ligne(int(par([10 ** 7])[0]) == 664579 % 2 and int(par([10 ** 8])[0]) == 5761455 % 2, "table de parite coherente")

B0, BL = 10 ** 9, 6 * 10 ** 7                # bloc [B0, B0 + BL[ ; indices : n = B0 + 1 + 2i (impairs)
petits = [2 * i + 1 for i in np.nonzero(C[:(math.isqrt(B0 + BL) + 2) // 2])[0]]
CB = np.ones(BL // 2, dtype=np.uint8)
for p in petits:
    premier_multiple = ((B0 + p) // p) * p
    if premier_multiple % 2 == 0:
        premier_multiple += p
    CB[(premier_multiple - B0 - 1) // 2::p] = 0
PARB = np.bitwise_xor.accumulate(CB)         # parite de pi(n) - pi(10^9), n = B0 + 1 + 2i


def parb(y):
    return PARB[(np.asarray(y, dtype=np.int64) - B0 - 1) // 2]


def est_premier(n):                          # Miller-Rabin deterministe pour n < 3,3.10^24
    if n < 2:
        return False
    for p in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        if n % p == 0:
            return n == p
    d, s = n - 1, 0
    while d % 2 == 0:
        d, s = d // 2, s + 1
    for a in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        y = pow(a, d, n)
        if y in (1, n - 1):
            continue
        for _ in range(s - 1):
            y = y * y % n
            if y == n - 1:
                break
        else:
            return False
    return True


ligne(int(np.nonzero(CB)[0][0]) * 2 + B0 + 1 == 1000000007, "bloc 10^9 : premier suivant 10^9 = 1000000007")
ech = range(0, BL // 2, 29989)
ligne(all(bool(CB[i]) == est_premier(B0 + 1 + 2 * i) for i in ech),
      "bloc 10^9 : %d entiers compares a Miller-Rabin" % len(ech))


# ---------------------------------------------------------------- 2-4. strategies
def points_dyadiques(kmax):
    """fractions (num, den) dans l'ordre : 1, 1/2, 1/4, 3/4, 1/8, 3/8, ..."""
    f = [(1, 1)]
    for k in range(1, kmax + 1):
        f += [(j, 2 ** k) for j in range(1, 2 ** k, 2)]
    return f


FR = points_dyadiques(7)                     # 128 points : largement assez


def rang(x, point, lire, imax):
    """g(x) = plus petit i >= 1 tel que parite(point(x, i)) != parite(x) ; 0 si aucun i <= imax."""
    g = np.zeros(len(x), dtype=np.int64)
    p0 = lire(x)
    vivants = np.arange(len(x))
    for i in range(1, imax + 1):
        if len(vivants) == 0:
            break
        xv = x[vivants]
        diff = lire(point(xv, i)) != p0[vivants]
        g[vivants[diff]] = i
        vivants = vivants[~diff]
    return g


def bilan(nom, g, borne_points):
    n = len(g)
    echecs = int((g == 0).sum())
    gg = g[g > 0]
    moy = gg.mean()
    gmax = int(gg.max())
    print("       %s : n = %d, moyenne = %.4f, maximum = %d (log2 n = %.1f)" % (nom, n, moy, gmax, math.log2(n)))
    print("         k    observe   modele n/2^k")
    chi2 = 0.0
    for k in range(1, 13):
        obs = int((gg == k).sum())
        att = n / 2 ** k
        if k <= 8:
            chi2 += (obs - att) ** 2 / att
        print("        %2d   %8d   %10.1f" % (k, obs, att))
    obs = int((gg > 12).sum())
    print("       >12   %8d   %10.1f" % (obs, n / 2 ** 12))
    ligne(echecs == 0, "%s : un point de parite differente trouve pour chaque x (au plus %d points)" % (nom, borne_points))
    ligne(abs(moy - 2) < 0.05, "%s : moyenne %.4f, a moins de 0,05 du modele (2)" % (nom, moy))
    ligne(gmax <= 2 * math.log2(n), "%s : maximum %d <= 2 log2 n = %.1f" % (nom, gmax, 2 * math.log2(n)))
    # chi2 a 8 classes : indicatif seulement (les x voisins ne sont pas independants)
    print("       %s : chi2 sur k = 1..8 : %.1f (indicatif ; 7 degres de liberte, seuil 1 %% : 18,5)" % (nom, chi2))
    return moy, gmax


# A : ]x, 2x], x <= 5.10^7
xA = 10 ** 6 + 211 * np.arange(232000, dtype=np.int64)
ligne(int(2 * xA.max()) <= N, "A : 232000 valeurs de x entre 10^6 et %d" % xA.max())
gA = rang(xA, lambda x, i: x + (x * FR[i - 1][0]) // FR[i - 1][1], par, len(FR))
mA = bilan("A (dyadique sur ]x, 2x])", gA, len(FR))

# B : cellules de longueur ceil(sqrt x)
def pas(x):
    return np.sqrt(x.astype(np.float64)).astype(np.int64) + 1


xB1 = 10 ** 6 + 401 * np.arange(244000, dtype=np.int64)
gB1 = rang(xB1, lambda x, i: x + i * pas(x), par, 64)
mB1 = bilan("B (cellules sqrt x, x < 10^8)", gB1, 64)
xB2 = B0 + 1 + 233 * np.arange(240000, dtype=np.int64)
gB2 = rang(xB2, lambda x, i: x + i * pas(x), parb, 64)
mB2 = bilan("B (cellules sqrt x, x ~ 10^9)", gB2, 64)


# C : fenetre de Riemann
def fenetre(x):
    xf = x.astype(np.float64)
    return np.ceil(0.88 * np.sqrt(xf) * np.log(xf)).astype(np.int64)


gC1 = rang(xB1, lambda x, i: x + (fenetre(x) * FR[i - 1][0]) // FR[i - 1][1], par, len(FR))
mC1 = bilan("C (fenetre de Riemann, x < 10^8)", gC1, len(FR))
gC2 = rang(xB2, lambda x, i: x + (fenetre(x) * FR[i - 1][0]) // FR[i - 1][1], parb, len(FR))
mC2 = bilan("C (fenetre de Riemann, x ~ 10^9)", gC2, len(FR))

# ---------------------------------------------------------------- 5. chaine complete
def trouver(x, lire, premier_table):
    """strategie B puis dichotomie ; rend (premier, nombre de lectures de parite)."""
    d = math.isqrt(x) + 1
    p0 = int(lire([x])[0])
    lectures, a = 1, x
    while True:
        b = a + d
        lectures += 1
        if int(lire([b])[0]) != p0:
            break
        a = b
    while b - a > 1:                         # ]a, b] contient un nombre impair de premiers
        m = (a + b) // 2
        lectures += 1
        if int(lire([m])[0]) != p0:
            b = m
        else:
            a = m
    return b, lectures


res = [trouver(int(x), parb, None) for x in xB2[::240]]
ligne(all(est_premier(p) for p, _ in res), "chaine complete : 1000 valeurs de x ~ 10^9, la sortie est toujours un premier")
ligne(all(p > int(x) for (p, _), x in zip(res, xB2[::240])), "chaine complete : la sortie est > x")
nl = [l for _, l in res]
print("       lectures de parite par x : moyenne %.1f, maximum %d (log2 sqrt(x) = 15)" % (sum(nl) / len(nl), max(nl)))
ligne(max(nl) <= 16 + 2 + 2 * 10, "chaine complete : au plus 38 lectures de parite")


# ---------------------------------------------------------------- 6. theoreme 3
def deg(a):
    return a.bit_length() - 1


def pmod(a, b):
    db = deg(b)
    while a and deg(a) >= db:
        a ^= b << (deg(a) - db)
    return a


def pdiv(a, b):
    db, q = deg(b), 0
    while a and deg(a) >= db:
        s = deg(a) - db
        q |= 1 << s
        a ^= b << s
    return q, a


def pgcd(a, b):
    while b:
        a, b = b, pmod(a, b)
    return a


def pmul(a, b):
    r = 0
    while b:
        if b & 1:
            r ^= a
        a <<= 1
        b >>= 1
    return r


def phi(n):
    r, m, p = n, n, 2
    while p * p <= m:
        if m % p == 0:
            while m % p == 0:
                m //= p
            r -= r // p
        p += 1
    if m > 1:
        r -= r // m
    return r


QMAX = 60
G, bon_deg, bon_impair, sphi, sphi_imp, Gi = 1, True, True, 0, 0, 1
Gs = {}
for q in range(1, QMAX + 1):
    f = (1 << q) | 1                          # t^q + 1 = t^q - 1 sur F_2
    quo, reste = pdiv(pmul(G, f), pgcd(G, f))
    G = quo
    sphi += phi(q)
    bon_deg &= (reste == 0 and deg(G) == sphi)
    if q % 2:
        Gi = pdiv(pmul(Gi, f), pgcd(Gi, f))[0]
        sphi_imp += phi(q)
        bon_impair &= (deg(Gi) == sphi_imp)
    Gs[q] = G
ligne(bon_deg, "theoreme 3 : deg ppcm_{q<=Q}(t^q - 1) = somme_{d<=Q} phi(d), pour Q = 1..%d (Q = %d : %d)" % (QMAX, QMAX, sphi))
ligne(bon_impair, "theoreme 3 : q impairs seuls : degre = somme des phi(d), d impair (Q = %d : %d)" % (QMAX, sphi_imp))
ligne(abs(sphi / QMAX ** 2 - 3 / math.pi ** 2) < 0.01, "somme_{d<=60} phi(d) / 60^2 = %.4f, proche de 3/pi^2 = %.4f" % (sphi / QMAX ** 2, 3 / math.pi ** 2))


def classes_toutes_paires(expos, Q):
    for q in range(1, Q + 1):
        c = [0] * q
        for e in expos:
            c[e % q] ^= 1
        if any(c):
            return False
    return True


bon = True
for Q in (5, 12, 30, 60):
    expos = [i for i in range(deg(Gs[Q]) + 1) if (Gs[Q] >> i) & 1]
    bon &= classes_toutes_paires(expos, Q) and len(expos) > 0
ligne(bon, "optimalite : les exposants du ppcm forment un ensemble non vide, de diametre somme phi, a classes toutes paires")


def plus_petit_q(prem, a, Q):
    for q in range(1, Q + 1):
        c = [0] * q
        for p in prem:
            c[(p - a) % q] ^= 1
        if any(c):
            return q
    return 0


bon, qmaxobs, histo = True, 0, {}
for k in range(3000):
    a = 10 ** 7 + 30011 * k
    L = 200 + (k % 10) * 200
    prem = [2 * i + 1 for i in np.nonzero(C[a // 2:(a + L) // 2 + 1])[0] + a // 2 if a < 2 * i + 1 <= a + L]
    if not prem:
        continue
    Q = 1
    while sum(phi(d) for d in range(1, Q + 1)) < L:
        Q += 1
    q = plus_petit_q(prem, a, Q)
    bon &= (q >= 1)
    qmaxobs = max(qmaxobs, q)
    histo[q] = histo.get(q, 0) + 1
ligne(bon, "theoreme 3 sur 3000 intervalles reels (L = 200..2000) : un couple (q, r) impair existe avec somme phi >= L")
print("       plus petit q a classe impaire : " + ", ".join("q=%d : %d" % (q, histo[q]) for q in sorted(histo)) + " ; maximum %d" % qmaxobs)

# ---------------------------------------------------------------- 7. proposition 5
x0, D, J = 5 * 10 ** 7, 7072, 500
S = C.copy()
ajout = False
modifs = 0
for j in range(J):
    lo, hi = x0 + j * D, x0 + (j + 1) * D      # cellule ]lo, hi]
    seg = S[lo // 2 + (lo % 2):(hi - 1) // 2 + 1]  # impairs de ]lo, hi]
    if int(seg.sum()) % 2:
        if ajout:
            i = int(np.nonzero(seg == 0)[0][0])
            seg[i] = 1
        else:
            i = int(np.nonzero(seg)[0][0])
            seg[i] = 0
        ajout = not ajout
        modifs += 1
lo, hi = x0 // 2, (x0 + J * D) // 2 + 1
ecart = np.cumsum(S[lo:hi].astype(np.int64) - C[lo:hi].astype(np.int64))
pair = all(int(S[(x0 + j * D) // 2 + ((x0 + j * D) % 2):(x0 + (j + 1) * D - 1) // 2 + 1].sum()) % 2 == 0 for j in range(J))
ligne(pair and int(ecart.min()) >= -1 and int(ecart.max()) <= 0,
      "proposition 5 : %d modifications sur %d cellules ; |pi_S - pi| <= 1 partout ; toutes les cellules de S paires" % (modifs, J))

# ---------------------------------------------------------------- 8. proposition 2 (illustration)
print("       cellules courtes pres de 10^9 (ln x = 20,7) : part des cellules a exactement un premier, et a nombre impair")
print("         longueur   moyenne/cellule   exactement 1   impair   modele de Poisson (impair)")
bon = True
for D in (4, 10, 20, 40, 80, 200, 1000):
    nb = (BL // D) - 1
    idx = np.arange(nb + 1, dtype=np.int64) * D          # bornes B0 + idx (paires) ; cellule ]B0+jD, B0+(j+1)D]
    cum = np.concatenate(([0], np.cumsum(CB, dtype=np.int64)))
    cnt = np.diff(cum[idx // 2])
    lam = cnt.mean()
    un, imp = (cnt == 1).mean(), (cnt % 2 == 1).mean()
    mod = (1 - math.exp(-2 * lam)) / 2
    print("         %6d   %15.3f   %12.4f   %6.4f   %6.4f" % (D, lam, un, imp, mod))
    bon &= imp > 0
ligne(bon, "des cellules impaires existent a toutes les echelles essayees (constat, pas une garantie)")

print()
print("BILAN : " + ("OK" if ok else "ERREUR"))
