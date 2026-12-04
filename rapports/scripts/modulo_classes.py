# Prototype : parite de pi(x; q, 1) et de pi(x; q, q-1) pour q = 3, 4 ou 6, sous sqrt(x).
# Identite (voir rapports/recherche-modulo.md, section 2) :
#   S_a(x) = somme_{n <= x, n = a mod q} 2^omega(n) = somme_{(d,q)=1} mu(d) A_a(x/d^2)
#   A_a(y) = somme_{m <= y, m = a mod q} tau(m)   (d^2 = 1 mod q pour q = 3, 4, 6)
#   S_a(x) = [a = 1] + 2 * #{puissances de premiers p^k <= x, p^k = a mod q}   (mod 4)
# A_1 se compte par points entiers sous une hyperbole decalee (meme marche convexe que D),
# A_{q-1} par difference. Aucune liste de premiers jusqu'a x : seulement jusqu'a x^(4/9) environ.
# Usage : python3 modulo_classes.py            (tests, environ 30 s)
#         python3 modulo_classes.py 10^13 4    (un calcul ; second argument q = 3, 4 ou 6)
import sys
import time
from math import isqrt, gcd


def racine(x, j):
    r = int(round(x ** (1.0 / j)))
    while r ** j > x:
        r -= 1
    while (r + 1) ** j <= x:
        r += 1
    return r


def compte_sym(N, q, r):
    """Nombre de couples (u, v), u = v = r mod q, u, v >= 1, uv <= N  (1 <= r <= q).
    Marche sur le bord convexe, environ (N/q^2)^(1/3) etapes.
    Coordonnees entieres (a, b) >= 1 avec u = q(a-1)+r, v = q(b-1)+r."""
    s = isqrt(N)
    if s < r:
        return 0
    v = (s - r) // q + 1                          # plus grand a avec (a, a) sous la courbe
    ligne = lambda b: ((N // (q * (b - 1) + r) - r) // q + 1) if N // (q * (b - 1) + r) >= r else 0
    dehors = lambda a, b: (q * (a - 1) + r) * (q * (b - 1) + r) > N
    w = racine(N // (q * q) + 1, 3)
    x, y = ligne(v), v + 1
    total = 0
    pile = [(1, 0), (1, 1)]
    while True:
        lx, ly = pile.pop()
        while dehors(x + lx, y - ly):
            total += x * ly + (ly + 1) * (lx - 1) // 2
            x += lx
            y -= ly
        if y <= w:
            break
        rx, ry = lx, ly
        while True:
            lx, ly = pile[-1]
            if dehors(x + lx, y - ly):
                break
            rx, ry = lx, ly
            pile.pop()
        while True:
            mx, my = lx + rx, ly + ry
            if dehors(x + mx, y - my):
                lx, ly = mx, my
                pile.append((lx, ly))
            else:
                if (q * (x + mx - 1) + r) ** 2 * ly >= N * lx:
                    break
                rx, ry = mx, my
    for b in range(1, y):
        total += ligne(b)
    return 2 * total - v * v


def D(N):
    return compte_sym(N, 1, 1) if N >= 1 else 0


def A_classes(y, q):
    """(A_1(y), A_{q-1}(y)) pour q = 3, 4, 6 : sommes de tau(m), m <= y, m = +-1 mod q."""
    if y < 1:
        return 0, 0
    a1 = sum(compte_sym(y, q, r) for r in range(1, q) if gcd(r, q) == 1)   # u = v = r
    # nombre de couples (u, v) premiers a q avec uv <= y, par inclusion-exclusion sur les premiers de q
    if q == 3:
        tous = D(y) - 2 * D(y // 3) + D(y // 9)
    elif q == 4:
        tous = D(y) - 2 * D(y // 2) + D(y // 4)
    else:
        f2 = lambda z: D(z) - 2 * D(z // 2) + D(z // 4)
        tous = f2(y) - 2 * f2(y // 3) + f2(y // 9)
    return a1, tous - a1


class Mertens:
    """M_q(y) = somme des mu(d), d <= y, (d, q) = 1. Table jusqu'a U, puis recurrence
    somme_{k, (k,q)=1} M_q(y/k) = 1."""

    def __init__(self, U, q):
        self.U, self.q = U, q
        mu = [1] * (U + 1)
        mu[0] = 0
        crible = bytearray([1]) * (U + 1)
        for p in range(2, U + 1):
            if crible[p]:
                for j in range(p, U + 1, p):
                    crible[j] = 0 if j > p else 1
                    mu[j] = -mu[j]
                for j in range(p * p, U + 1, p * p):
                    mu[j] = 0
        self.mu = mu
        self.tab = [0] * (U + 1)
        s = 0
        for n in range(1, U + 1):
            if gcd(n, q) == 1:
                s += mu[n]
            self.tab[n] = s
        self.memo = {}
        # nombre d'entiers <= n premiers a q
        self.phi = sum(1 for r in range(1, q + 1) if gcd(r, q) == 1)
        self.cumul = [0] * (q + 1)
        for r in range(1, q + 1):
            self.cumul[r] = self.cumul[r - 1] + (1 if gcd(r, q) == 1 else 0)

    def copremiers(self, n):
        return (n // self.q) * self.phi + self.cumul[n % self.q]

    def M(self, y):
        if y <= self.U:
            return self.tab[y]
        if y in self.memo:
            return self.memo[y]
        s, k = 1, 2
        while k <= y:
            v = y // k
            k2 = y // v
            s -= (self.copremiers(k2) - self.copremiers(k - 1)) * self.M(v)
            k = k2 + 1
        self.memo[y] = s
        return s


def pi_classes_lucy(n, q):
    """(pi(n; q, 1), pi(n; q, q-1)) pour q = 3, 4, 6, methode en n^(3/4) (sert pour n <= sqrt(x),
    et comme reference independante dans les tests)."""
    if n < 2:
        return 0, 0
    chi = lambda m: 0 if gcd(m, q) > 1 else (1 if m % q == 1 else -1)
    r = isqrt(n)
    V = [n // i for i in range(1, r + 1)]
    V += list(range(V[-1] - 1, 0, -1))

    def cop(v):                                    # entiers de [2, v] premiers a q
        c = 0
        for t in range(1, q + 1):
            if gcd(t, q) == 1:
                c += (v - t) // q + 1 if v >= t else 0
        return c - 1

    def schi(v):                                   # somme de chi sur [2, v]
        c = 0
        for t in range(1, q + 1):
            if gcd(t, q) == 1 and v >= t:
                c += ((v - t) // q + 1) * chi(t)
        return c - 1

    S0 = {v: cop(v) for v in V}
    S1 = {v: schi(v) for v in V}
    for p in range(2, r + 1):
        if gcd(p, q) > 1:
            continue
        if S0[p] > S0[p - 1]:                      # p premier (premier a q)
            a0, a1, c, p2 = S0[p - 1], S1[p - 1], chi(p), p * p
            for v in V:
                if v < p2:
                    break
                S0[v] -= S0[v // p] - a0
                S1[v] -= c * (S1[v // p] - a1)
    return (S0[n] + S1[n]) // 2, (S0[n] - S1[n]) // 2


def parites(x, q=4, verbeux=False):
    """Renvoie (pi(x; q, 1) mod 2, pi(x; q, q-1) mod 2), q dans {3, 4, 6}."""
    assert q in (3, 4, 6)
    if x < 2:
        return 0, 0
    t0 = time.time()
    D0 = max(1, racine(x, 3))
    U = max(D0, min(racine(x, 9) ** 4, isqrt(x)))
    mer = Mertens(U, q)
    # petits d : une hyperbole (decalee) par d
    S1 = S3 = 0
    for d in range(1, D0 + 1):
        if mer.mu[d] and gcd(d, q) == 1:
            a1, a3 = A_classes(x // (d * d), q)
            S1 += mer.mu[d] * a1
            S3 += mer.mu[d] * a3
    t1 = time.time()
    # grands d : regroupement par m = n/d^2 < x/D0^2, tau(m) par crible
    L = x // (D0 * D0)
    tau = [0] * (L + 1)
    for a in range(1, L + 1):
        for b in range(a, L + 1, a):
            tau[b] += 1
    m0 = mer.M(D0)
    for m in range(1, L + 1):
        c = m % q
        if c != 1 and c != q - 1:
            continue
        y = isqrt(x // m)
        if y <= D0:
            continue
        t = tau[m] * (mer.M(y) - m0)
        if c == 1:
            S1 += t
        else:
            S3 += t
    t2 = time.time()
    assert S1 % 2 == 1 and S3 % 2 == 0
    pp1 = ((S1 - 1) // 2) % 2          # parite du nombre de p^k = 1 mod q
    pp3 = (S3 // 2) % 2                # parite du nombre de p^k = -1 mod q
    # retirer les puissances k >= 2 : p^k = 1 si p = 1, ou si p = -1 et k pair ; p^k = -1 si p = -1 et k impair
    k = 2
    while 2 ** k <= x:
        a, b = pi_classes_lucy(racine(x, k), q)
        if k % 2 == 0:
            pp1 ^= (a + b) & 1
        else:
            pp1 ^= a & 1
            pp3 ^= b & 1
        k += 1
    if verbeux:
        print("   x=%d q=%d : petits d %.1f s, grands d %.1f s, puissances %.1f s"
              % (x, q, t1 - t0, t2 - t1, time.time() - t2))
    return pp1, pp3


def tests():
    ok = True
    # 1. le comptage sous l'hyperbole decalee contre la force brute
    bon = True
    for q in (1, 3, 4, 5, 6, 8):
        for r in range(1, q + 1):
            for N in list(range(1, 400)) + [1000, 4097, 12345, 99999]:
                brut = sum((N // u - r) // q + 1 for u in range(r, N + 1, q) if N // u >= r)
                if compte_sym(N, q, r) != brut:
                    bon = False
    print(("OK     " if bon else "ERREUR ") + "comptage (u, v) = (r, r) mod q, uv <= N, contre la force brute")
    ok &= bon
    # 2. parites contre un crible, tous les x d'une plage
    Nmax = 30000
    cr = bytearray([1]) * (Nmax + 1)
    cr[0] = cr[1] = 0
    for i in range(2, isqrt(Nmax) + 1):
        if cr[i]:
            cr[i * i::i] = bytearray(len(cr[i * i::i]))
    for q in (4, 3, 6):
        c1 = c3 = 0
        bon = True
        nb = 0
        for x in range(1, Nmax + 1):
            if cr[x]:
                c1 += x % q == 1
                c3 += x % q == q - 1
            if x < 600 or x % 37 == 0:
                nb += 1
                if parites(x, q) != (c1 & 1, c3 & 1):
                    bon = False
        print(("OK     " if bon else "ERREUR ") + "q=%d : parites de pi(x;q,1), pi(x;q,-1) contre un crible, %d valeurs de x <= %d" % (q, nb, Nmax))
        ok &= bon
    # 3. grands x contre la methode independante en x^(3/4)
    for q, x in ((4, 10 ** 7), (3, 10 ** 7), (6, 3 * 10 ** 7 + 1), (4, 10 ** 8), (3, 10 ** 8), (4, 10 ** 9), (4, 10 ** 10), (4, 10 ** 11)):
        t = time.time()
        got = parites(x, q, verbeux=True)
        t1 = time.time() - t
        t = time.time()
        a, b = pi_classes_lucy(x, q)
        t2 = time.time() - t
        bon = got == (a & 1, b & 1)
        print(("OK     " if bon else "ERREUR ") + "q=%d x=%d : parites %s ; reference pi(x;q,1)=%d, pi(x;q,-1)=%d ; %.1f s contre %.1f s"
              % (q, x, got, a, b, t1, t2))
        ok &= bon
    print("BILAN :", "OK" if ok else "ERREUR")


if __name__ == "__main__":
    if len(sys.argv) >= 2:
        xx = eval(sys.argv[1].replace("^", "**"))
        qq = int(sys.argv[2]) if len(sys.argv) > 2 else 4
        print(parites(xx, qq, verbeux=True))
    else:
        tests()
