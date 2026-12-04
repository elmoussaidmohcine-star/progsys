# pi(x) mod 3 par tau_3 : prototype en x^(5/9) environ, donc AU-DESSUS de sqrt(x).
# Identite (Polymath4, section 4 ; verifiee dans modulo_identites.py) :
#   G(x) = somme_{d <= x^(1/3)} mu(d) T3(x/d^3),   T3(y) = #{(a, b, c) : abc <= y}
#   G(x) = 1 + 3 * somme_k k * pi(x^(1/k))   (mod 9)
# T3(y) : on fixe la plus petite variable a <= y^(1/3) et on compte les couples (b, c), b, c > a,
# bc <= y/a par la marche convexe (cout (y/a)^(1/3) chacun, total y^(5/9)).
# Usage : python3 modulo_tau3.py      (tests, environ 1 minute)
import time
from math import isqrt


def racine(x, j):
    r = int(round(x ** (1.0 / j)))
    while r ** j > x:
        r -= 1
    while (r + 1) ** j <= x:
        r += 1
    return r


def D_restreint(N, a):
    """Nombre de couples (b, c) avec b > a, c > a, bc <= N."""
    v = isqrt(N)
    if v <= a:
        return 0
    w = max(racine(N, 3), a + 1)
    x = N // v
    y = N // x + 1                                 # = v + 1
    total = 0                                      # somme des N // b pour b de la marche
    pile = [(1, 0), (1, 1)]
    while True:
        lx, ly = pile.pop()
        while x * y + lx * y - ly * x - lx * ly > N:          # (x+lx)(y-ly) > N
            total += x * ly + (ly + 1) * (lx - 1) // 2
            x += lx
            y -= ly
        if y <= w:
            break
        rx, ry = lx, ly
        while True:
            lx, ly = pile[-1]
            if (x + lx) * (y - ly) > N:
                break
            rx, ry = lx, ly
            pile.pop()
        while True:
            mx, my = lx + rx, ly + ry
            if (x + mx) * (y - my) > N:
                lx, ly = mx, my
                pile.append((lx, ly))
            else:
                if (x + mx) ** 2 * ly >= N * lx:
                    break
                rx, ry = mx, my
    # la marche a couvert les lignes b = y .. v ; on veut b = a+1 .. v
    for b in range(a + 1, y):
        total += N // b
    for b in range(y, a + 1):
        total -= N // b
    return 2 * (total - a * (v - a)) - (v - a) ** 2


def T3(y):
    """Nombre de triplets (a, b, c) d'entiers >= 1 avec abc <= y."""
    if y < 1:
        return 0
    s = 0
    for a in range(1, racine(y, 3) + 1):
        z = y // a
        ordonnes = D_restreint(z, a)               # (b, c) ordonnes, b, c > a
        diag = max(0, isqrt(z) - a)                # b = c > a
        s += 6 * ((ordonnes - diag) // 2)          # a < b < c
        s += 3 * diag                              # a < b = c
        s += 3 * max(0, y // (a * a) - a)          # a = b < c
        s += 1                                     # a = b = c
    return s


def cribles(n):
    mu = [1] * (n + 1)
    pr = bytearray([1]) * (n + 1)
    pr[0] = 0
    if n >= 1:
        pr[1] = 0
    for p in range(2, n + 1):
        if pr[p]:
            for j in range(2 * p, n + 1, p):
                pr[j] = 0
            for j in range(p, n + 1, p):
                mu[j] = -mu[j]
            for j in range(p * p, n + 1, p * p):
                mu[j] = 0
    return mu, pr


def pi_mod3(x):
    r = isqrt(x)
    mu, pr = cribles(r)
    cumul = [0] * (r + 1)
    for i in range(1, r + 1):
        cumul[i] = cumul[i - 1] + pr[i]
    G = sum(mu[d] * T3(x // d ** 3) for d in range(1, racine(x, 3) + 1) if mu[d])
    reste = G - 1
    k = 2
    while 2 ** k <= x:
        reste -= 3 * k * cumul[racine(x, k)]
        k += 1
    assert reste % 3 == 0
    return (reste // 3) % 3


def tests():
    ok = True
    bon = True
    for y in list(range(1, 300)) + [1000, 5000, 20000]:
        brut = sum((y // a) // b for a in range(1, y + 1) for b in range(1, y // a + 1))
        if T3(y) != brut:
            bon = False
    print(("OK     " if bon else "ERREUR ") + "T3(y) contre la force brute")
    ok &= bon
    n = 20000
    _, pr = cribles(n)
    c, bon = 0, True
    for x in range(1, n + 1):
        c += pr[x]
        if (x < 300 or x % 211 == 0) and pi_mod3(x) != c % 3:
            bon = False
    print(("OK     " if bon else "ERREUR ") + "pi(x) mod 3 contre un crible, x <= %d" % n)
    ok &= bon
    connus = {10 ** 6: 78498, 10 ** 7: 664579, 10 ** 8: 5761455, 10 ** 9: 50847534,
              10 ** 10: 455052511, 10 ** 11: 4118054813}
    for x, p in connus.items():
        t = time.time()
        got = pi_mod3(x)
        bon = got == p % 3
        print(("OK     " if bon else "ERREUR ") + "pi(%d) mod 3 = %d (valeur publiee %d), %.1f s" % (x, got, p, time.time() - t))
        ok &= bon
    print("BILAN :", "OK" if ok else "ERREUR")


if __name__ == "__main__":
    tests()
