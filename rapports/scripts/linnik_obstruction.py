# Degre minimal d'une identite exacte pour les premiers (rapports/recherche-unification.md, section 6).
# Enonce. Soit A un ensemble fini de "degres" a (entiers, negatifs permis : a = -1 est mu).
# Sur les n sans facteur carre, toute fonction tau_a * h (h portee par les entiers puissants)
# vaut h(1) * a^omega(n). Alors 1_premier, restreinte aux n sans facteur carre <= x, est
# combinaison lineaire de {delta, a^omega : a dans A} si et seulement si
#       |A prive de 0|  >=  J(x) = max omega(n), n <= x.
# Le script le controle sur les vraies fonctions (pas seulement sur le systeme en omega) :
#   O1  seuils exacts : representable pour x = primorielle - 1, plus pour x = primorielle
#   O2  quand c'est possible avec A = {1..J}, les coefficients sont ceux de Lagrange (-1)^(a+1) C(J,a)/a
#   O3  meme chose avec des caracteres : famille {chi1 * chi2}, chi reels modulo 12, n premiers a 6
#   O4  avec dilatations fixes n -> n/m (m dans {1, 2, 3, 4, 6}) : toujours pas
# Usage : python3 linnik_obstruction.py
from fractions import Fraction as Fr
from math import comb, gcd

ok = True


def ligne(bon, texte):
    global ok
    ok &= bool(bon)
    print(("OK     " if bon else "ERREUR ") + texte)


N = 30030
ppf = list(range(N + 1))
for i in range(2, int(N ** 0.5) + 1):
    if ppf[i] == i:
        for j in range(i * i, N + 1, i):
            if ppf[j] == j:
                ppf[j] = i


def facteurs(n):
    out = []
    while n > 1:
        p, e = ppf[n], 0
        while n % p == 0:
            n //= p
            e += 1
        out.append((p, e))
    return out


FACT = [None, []] + [facteurs(n) for n in range(2, N + 1)]
SQF = [n for n in range(1, N + 1) if all(e == 1 for _, e in FACT[n])]


def resoudre(lignes):
    """Systeme lineaire exact. lignes = liste de (coefficients..., second membre). Renvoie une solution ou None."""
    M = [[Fr(v) for v in r] for r in set(lignes)]
    nv = len(M[0]) - 1
    piv, rang = [], 0
    for c in range(nv):
        i0 = next((i for i in range(rang, len(M)) if M[i][c] != 0), None)
        if i0 is None:
            continue
        M[rang], M[i0] = M[i0], M[rang]
        inv = 1 / M[rang][c]
        M[rang] = [v * inv for v in M[rang]]
        for i in range(len(M)):
            if i != rang and M[i][c] != 0:
                f = M[i][c]
                M[i] = [a - f * b for a, b in zip(M[i], M[rang])]
        piv.append(c)
        rang += 1
    if any(M[i][nv] != 0 for i in range(rang, len(M))):
        return None
    sol = [Fr(0)] * nv
    for i, c in enumerate(piv):
        sol[c] = M[i][nv]
    return sol


def representable(A, x):
    """1_premier sur les sans-carre <= x est-elle dans l'espace de delta et des a^omega, a dans A ?"""
    L = []
    for n in SQF:
        if n > x:
            break
        w = len(FACT[n])
        L.append(tuple([1 if n == 1 else 0] + [a ** w for a in A] + [1 if w == 1 else 0]))
    return resoudre(L)


# --- O1 : seuils
cas = [((1, 2), 30), ((1, 2, 3), 210), ((-1, 1, 2), 210), ((-1, 1, 2, 3), 2310), ((-2, -1, 1, 2), 2310),
       ((1, 2, 3, 4, 5), 30030), ((-1, 1, 2, 3, 4), 30030)]
for A, seuil in cas:
    avant = representable(A, seuil - 1)
    apres = representable(A, seuil)
    ligne(avant is not None and apres is None,
          "O1 degres %-18s : representable pour x = %5d, impossible pour x = %5d (%d facteurs premiers)"
          % (A, seuil - 1, seuil, len(FACT[seuil])))

# --- O2 : coefficients de Lagrange
for J in (2, 3, 4, 5):
    seuil = {2: 30, 3: 210, 4: 2310, 5: 30030}[J]
    sol = representable(tuple(range(1, J + 1)), seuil - 1)
    lag = [Fr((-1) ** (a + 1) * comb(J, a), a) for a in range(1, J + 1)]
    ligne(sol is not None and sol[1:] == lag and sol[0] == -sum(lag),
          "O2 J = %d : solution unique = Lagrange, coefficients %s" % (J, ", ".join(str(v) for v in lag)))

# --- O3 : caracteres reels modulo 12
def chi(k):
    # quatre caracteres reels modulo 12 : principal, modulo 3, modulo 4, produit
    def f(n):
        if gcd(n, 12) > 1:
            return 0
        c3 = 1 if n % 3 == 1 else -1
        c4 = 1 if n % 4 == 1 else -1
        return (1, c3, c4, c3 * c4)[k]
    return f


CH = [chi(k) for k in range(4)]
paires = [(i, j) for i in range(4) for j in range(i, 4)]


def lignes_car(x, dil=(1,)):
    L = []
    for n in SQF:
        if n > x:
            break
        if gcd(n, 6) > 1:
            continue
        ps = [p for p, _ in FACT[n]]
        v = [1 if n == 1 else 0]
        for c in CH:                       # degre 1 : chi(n)
            v.append(c(n))
        for i, j in paires:                # degre 2 : (chi_i * chi_j)(n) = produit des (chi_i(p) + chi_j(p))
            pr = 1
            for p in ps:
                pr *= CH[i](p) + CH[j](p)
            v.append(pr)
        L.append(tuple(v + [1 if len(ps) == 1 else 0]))
    return L


x1 = 5 * 7 * 11 - 1      # avant le premier produit de trois premiers > 3
r1 = resoudre(lignes_car(x1))
r2 = resoudre(lignes_car(N))
ligne(r2 is None, "O3 caracteres reels mod 12, degres 1 et 2 (15 fonctions), n premiers a 6, x = %d : 1_premier hors de l'espace" % N)
print("       (pour x = %d, avant tout produit de trois premiers : %s)" % (x1, "representable" if r1 is not None else "deja impossible"))

# --- O4 : dilatations fixes. Fonctions n -> f(n/m) [m | n], f dans {delta, 1, 2^omega(sans carre : tau)}, m dans DIL.
DIL = (1, 2, 3, 4, 6)
TAU = [0] * (N + 1)
for d in range(1, N + 1):
    for m in range(d, N + 1, d):
        TAU[m] += 1
PREM = [0, 0] + [1 if ppf[n] == n else 0 for n in range(2, N + 1)]


def lignes_dil(x):
    L = []
    for n in range(1, x + 1):
        v = []
        for m in DIL:
            if n % m == 0:
                q = n // m
                v += [1 if q == 1 else 0, 1, TAU[q]]
            else:
                v += [0, 0, 0]
        L.append(tuple(v + [PREM[n]]))
    return L


ligne(resoudre(lignes_dil(3000)) is None,
      "O4 delta, 1, tau en n/m, m dans %s (15 fonctions, TOUS les n <= 3000) : 1_premier hors de l'espace" % (DIL,))

# --- O5 : combien de degres faut-il ? Trois decomptes (bits repris de recherche-modulo.md, section 6)
from math import factorial


def primorielle_J(x):
    pr, j, p = 1, 0, 2
    while True:
        if all(p % q for q in range(2, int(p ** 0.5) + 1)):
            if pr * p > x:
                return j
            pr *= p
            j += 1
        p += 1


print("       O5 x, bits a trouver (sous RH), plus grand module premier (restes chinois), K avec K! > 2^bits, J(x) = max omega, log2 x")
attendu = {16: (28, 29, 12, 13, 53), 20: (35, 31, 14, 16, 66), 23: (40, 37, 15, 17, 76), 50: (86, 71, 26, 31, 166)}
bon = True
for e, bits in ((16, 28), (20, 35), (23, 40), (50, 86)):
    x = 10 ** e
    pr, l = 1, 1
    while pr <= 2 ** bits:
        l += 1
        if all(l % q for q in range(2, l)):
            pr *= l
    K = next(k for k in range(1, 200) if factorial(k) > 2 ** bits)
    J = primorielle_J(x)
    L2 = x.bit_length() - 1
    bon &= attendu[e] == (bits, l, K, J, L2)
    print("       x = 10^%d : %d bits ; module premier jusqu'a %d ; K = %d ; J = %d ; log2 x = %d" % (e, bits, l, K, J, L2))
ligne(bon, "O5 decomptes des degres necessaires (valeurs du tableau de la section 3.4)")

print("BILAN :", "OK" if ok else "ERREUR")
