# Variante rugueuse de l'identite de Linnik et compromis sur y (rapports/recherche-unification.md, section 5).
#   R1  y >= x^(1/3) : il ne reste que k <= 2, et l'identite EST la formule de Meissel
#         pi(x) = phi(x, y) - 1 + pi(y) - P2(x, y),   P2 = #{y < p <= q, pq <= x}
#         t_2^y(x) = somme_{y < p <= x/y} (pi(x/p) - pi(y)) = 2*P2 - (pi(sqrt x) - pi(y))
#   R2  x^(1/4) <= y < x^(1/3) : k <= 3, formule de Lehmer (P2 et P3)
#   R3  phi(x, y) = somme_{d sans carre, y-friable} mu(d) [x/d] : mu sur une plage LONGUE.
#       Nombre de d <= x dans le support, compare a sqrt(x) (plage de la parite : d <= sqrt x).
#   R4  couples rugueux par torsion : 1 + 2 t_1^y + t_2^y = somme_d (mu_y * mu_y)(d) D(x/d)
#   R5  arithmetique des exposants des tableaux (sections 4 et 5)
# Usage : python3 linnik_rugueux.py
from fractions import Fraction as Fr
from bisect import bisect_right
from math import isqrt

ok = True


def ligne(bon, texte):
    global ok
    ok &= bool(bon)
    print(("OK     " if bon else "ERREUR ") + texte)


N = 1000000
crible = bytearray([1]) * (N + 1)
crible[0] = crible[1] = 0
for i in range(2, isqrt(N) + 1):
    if crible[i]:
        crible[i * i::i] = bytearray(len(crible[i * i::i]))
premiers = [i for i in range(N + 1) if crible[i]]


def pi(v):
    return bisect_right(premiers, v)


def phi(x, y):
    """Nombre de n <= x sans facteur premier <= y (Legendre recursif, exact)."""
    ps = [p for p in premiers if p <= y]

    def rec(v, a):
        if v == 0:
            return 0
        s = v
        for i in range(a):
            if ps[i] > v:
                break
            s -= rec(v // ps[i], i)
        return s
    return rec(x, len(ps))


def racine(x, a):
    r = int(round(x ** (1.0 / a)))
    while r ** a > x:
        r -= 1
    while (r + 1) ** a <= x:
        r += 1
    return r


# --- R1 : Meissel = Linnik rugueux a deux termes
bon, essais = True, 0
for x in (1000, 5000, 20011, 99991, 300000, 999983, 1000000):
    r3, r2 = racine(x, 3), isqrt(x)
    for y in sorted({r3, r3 + 1, (r3 + r2) // 2, r2 - 1, int(x ** 0.4)}):
        if not (y ** 3 >= x and y < r2):
            continue
        t1 = phi(x, y) - 1
        t2 = sum(pi(x // p) - pi(y) for p in premiers[pi(y):pi(x // y)])
        P2 = sum(pi(x // p) - pi(p) + 1 for p in premiers[pi(y):pi(r2)])
        bon &= t2 == 2 * P2 - (pi(r2) - pi(y))
        bon &= Fr(t1) - Fr(t2, 2) == (pi(x) - pi(y)) + Fr(pi(r2) - pi(y), 2)
        bon &= pi(x) == phi(x, y) - 1 + pi(y) - P2
        essais += 1
ligne(bon, "R1 y >= x^(1/3) : t_1 - t_2/2 redonne Meissel, pi(x) = phi(x,y) - 1 + pi(y) - P2 (%d couples x, y)" % essais)

# --- R2 : trois termes (Lehmer), par enumeration directe des t_k^y
bon, essais, avec3 = True, 0, 0
for x in (5000, 20011, 60000):
    r4, r3 = racine(x, 4), racine(x, 3)
    for y in sorted({r4 + 1, (r4 + r3) // 2, r3 - 1}):
        if not (y ** 4 >= x and y ** 3 < x):
            continue
        rug = [n for n in range(2, x + 1) if all(n % p for p in premiers[:pi(y)])]
        t1 = len(rug)
        t2 = sum(bisect_right(rug, x // a) for a in rug)
        t3 = sum(bisect_right(rug, x // (a * b)) for a in rug for b in rug[:bisect_right(rug, x // a)])
        gauche = Fr(t1) - Fr(t2, 2) + Fr(t3, 3)
        droite = sum(Fr(1, j) * (pi(racine(x, j)) - pi(y)) for j in (1, 2, 3))
        bon &= gauche == droite
        avec3 += t3 > 0
        essais += 1
ligne(bon and avec3 >= 3, "R2 x^(1/4) <= y < x^(1/3) : t_1 - t_2/2 + t_3/3 = somme_j (pi(x^(1/j)) - pi(y))/j (%d couples x, y, dont %d avec t_3 > 0)" % (essais, avec3))

# --- R3 : support de la torsion mu pour phi(x, y)
def support(x, y):
    """Nombre de d <= x sans facteur carre dont tous les facteurs premiers sont <= y, et somme mu(d)[x/d]."""
    ps = [p for p in premiers if p <= y]
    compte, total = 0, 0
    pile = [(1, 0, 1)]
    while pile:
        d, i, s = pile.pop()
        compte += 1
        total += s * (x // d)
        for j in range(i, len(ps)):
            if d * ps[j] > x:
                break
            pile.append((d * ps[j], j + 1, -s))
    return compte, total


print("       R3 x, y, nombre de d dans la somme de Legendre, sqrt(x), exposant log(nombre)/log(x)")
bon = True
from math import log
for x in (10 ** 4, 10 ** 5, 10 ** 6):
    for th in (Fr(1, 4), Fr(1, 3), Fr(2, 5)):
        y = int(x ** float(th))
        c, tot = support(x, y)
        bon &= tot == phi(x, y) and (th < Fr(1, 3) or c > isqrt(x))
        print("       x = %7d  y = x^(%s) = %4d : %7d termes, sqrt(x) = %4d, exposant %.2f" % (x, th, y, c, isqrt(x), log(c) / log(x)))
ligne(bon, "R3 somme de Legendre exacte ; pour y >= x^(1/3) elle a toujours plus de sqrt(x) termes")

# --- R4 : couples rugueux par torsion de D
x, y = 20000, 13
ps = [p for p in premiers if p <= y]
muy = {1: 1}
for p in ps:
    for d, s in list(muy.items()):
        if d * p <= x:
            muy[d * p] = -s
conv = {}
for d1, s1 in muy.items():
    for d2, s2 in muy.items():
        if d1 * d2 <= x:
            conv[d1 * d2] = conv.get(d1 * d2, 0) + s1 * s2


def D(v):
    r = isqrt(v)
    return 2 * sum(v // i for i in range(1, r + 1)) - r * r


rug = [n for n in range(2, x + 1) if all(n % p for p in ps)]
t1 = len(rug)
t2 = sum(bisect_right(rug, x // a) for a in rug)
tors = sum(c * D(x // d) for d, c in conv.items() if c)
ligne(tors == 1 + 2 * t1 + t2, "R4 1 + 2 t_1^y + t_2^y = somme_d (mu_y*mu_y)(d) D(x/d), x = %d, y = %d : %d termes non nuls (sqrt x = %d)"
      % (x, y, sum(1 for c in conv.values() if c), isqrt(x)))

# --- R5 : arithmetique des exposants
def elem(k):          # plus petites variables fixees, enveloppe convexe pour les deux dernieres
    return 1 - Fr(4, 3 * k)


def voronoi(k):       # H = x^(k-1)/H^k
    return Fr(k - 1, k + 1)


def plancher(k):      # blocs a une variable : M^((k-1)/k) lignes, M = x^(k-1)/H^k
    return Fr(k - 1, k) ** 2


bon = (elem(2), elem(3), elem(4)) == (Fr(1, 3), Fr(5, 9), Fr(2, 3))
bon &= (voronoi(2), voronoi(3), voronoi(4)) == (Fr(1, 3), Fr(1, 2), Fr(3, 5))
bon &= (plancher(2), plancher(3), plancher(4)) == (Fr(1, 4), Fr(4, 9), Fr(9, 16))
bon &= [k for k in range(2, 50) if plancher(k) < Fr(1, 2)] == [2, 3]
bon &= [k for k in range(2, 50) if voronoi(k) < Fr(1, 2)] == [2]
bon &= [k for k in range(2, 50) if elem(k) < Fr(1, 2)] == [2]
ligne(bon, "R5 exposants : elementaire 1 - 4/(3k), Voronoi (k-1)/(k+1), plancher ((k-1)/k)^2 ; sous 1/2 seulement k = 2, 3")
# Meissel-Lehmer : cout max(x/y, y^2) minimal en y = x^(1/3) -> 2/3
grille = [Fr(i, 300) for i in range(60, 151)]
meil = min(grille, key=lambda th: max(1 - th, 2 * th))
ligne(meil == Fr(1, 3) and max(1 - meil, 2 * meil) == Fr(2, 3), "R5 Meissel-Lehmer : min sur y de max(x/y, y^2) atteint en y = x^(1/3), cout x^(2/3)")
# P2 par crible : x/y < sqrt(x) exige y > sqrt(x), ou P2 est vide
ligne(all(1 - th >= Fr(1, 2) for th in grille if th <= Fr(1, 2)), "R5 P2 par crible jusqu'a x/y : jamais sous sqrt(x) tant que y <= sqrt(x)")

print("BILAN :", "OK" if ok else "ERREUR")
