# Prototype : module q quelconque (5, 7, 8, 13...), sous sqrt(x).
# Objet calcule : la matrice exacte
#     W[a][b](x) = #{(u, v) : u, v >= 1, pgcd(u, v) = 1, uv <= x, u = a mod q, v = b mod q}   (a, b premiers a q)
#               = somme_{(d,q)=1} mu(d) * A[a/d][b/d](x/d^2),   A[a][b](y) = #{uv <= y, u = a, v = b mod q}
# (rapports/recherche-generalisation.md, section 3). On en tire :
#   - S_c = somme_{ab = c} W[a][b] = somme_{n <= x, n = c mod q} 2^omega(n) = [c=1] + 2 N_c  (mod 4),
#     N_c = #{p^k <= x, p^k = c mod q}  ->  parite de pi(x; q, c) pour chaque classe c ;
#   - si chi est un caractere d'ordre 4 modulo q (q = 5, 13, 16...) :
#     G = somme chi(b) W[a][b] dans Z[i], et modulo (2+2i) la parite du nombre de n = P.Q <= x
#     (deux puissances de premiers distincts) avec chi(P), chi(Q) dans {i, -i} : un bit "quadratique".
# d^2 n'est pas 1 modulo q en general : il faut les sommes de mu par classe de d (table + recurrence).
# Usage : python3 gen_classes_q.py           (tests, environ 100 s)
#         python3 gen_classes_q.py 10^12 5   (un calcul)
import sys
import time
from math import isqrt, gcd
import numpy as np


def racine(x, j):
    r = int(round(x ** (1.0 / j)))
    while r ** j > x:
        r -= 1
    while (r + 1) ** j <= x:
        r += 1
    return r


# ---------------------------------------------------------------- comptage sous l'hyperbole decalee
def compte_bas(N, q, ra, rb, vb):
    """#{(a, b) : a >= 1, 1 <= b <= vb, (q(a-1)+ra)(q(b-1)+rb) <= N}, 1 <= ra, rb <= q.
    Suppose q(vb-1)+rb <= sqrt(N) (pente au plus 1). Marche sur le bord convexe."""
    if vb <= 0:
        return 0

    def ligne(b):
        t = N // (q * (b - 1) + rb)
        return (t - ra) // q + 1 if t >= ra else 0

    if vb < 40:
        return sum(ligne(b) for b in range(1, vb + 1))

    def dehors(a, b):
        return b > vb or (q * (a - 1) + ra) * (q * (b - 1) + rb) > N

    w = max(2, racine(N // (q * q) + 1, 3))
    x, y = ligne(vb), vb + 1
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
                if (q * (x + mx - 1) + ra) ** 2 * ly >= N * lx:
                    break
                rx, ry = mx, my
    for b in range(1, y):
        total += ligne(b)
    return total


def compte(N, q, ra, rb):
    """A[ra][rb](N) = #{(u, v) : uv <= N, u = ra, v = rb mod q}, 1 <= ra, rb <= q. Environ (N/q^2)^(1/3) etapes."""
    if N < ra * rb:
        return 0
    s = isqrt(N)
    va = (s - ra) // q + 1 if s >= ra else 0       # nombre de u <= sqrt(N) dans la classe
    vb = (s - rb) // q + 1 if s >= rb else 0
    return compte_bas(N, q, ra, rb, vb) + compte_bas(N, q, rb, ra, va) - va * vb


def compte_brut(N, q, ra, rb):
    return sum((N // u - rb) // q + 1 for u in range(ra, N + 1, q) if N // u >= rb)


# ---------------------------------------------------------------- sommes de mu par classe
class MertensClasses:
    """M_c(y) = somme des mu(d), d <= y, d = c mod q, pour chaque classe c premiere a q.
    Table jusqu'a U ; au-dela, recurrence  somme_{k, (k,q)=1} M_{c/k}(y/k) = [c = 1]."""

    def __init__(self, U, q):
        self.U, self.q = U, q
        self.unites = [c for c in range(1, q + 1) if gcd(c, q) == 1]
        self.inv = {c: pow(c, -1, q) if q > 1 else 1 for c in self.unites}
        mu = np.ones(U + 1, dtype=np.int8)
        mu[0] = 0
        cr = np.ones(U + 1, dtype=bool)
        for p in range(2, U + 1):
            if cr[p]:
                cr[2 * p::p] = False
                mu[p::p] *= -1
                if p * p <= U:
                    mu[p * p::p * p] = 0
        self.mu = mu
        self.tab = {}
        idx = np.arange(U + 1) % q
        for c in self.unites:
            self.tab[c] = np.cumsum(np.where(idx == c % q, mu, 0).astype(np.int32))
        self.memo = {}

    def nb(self, n, r):
        """nombre de k dans [1, n] avec k = r mod q (1 <= r <= q)"""
        return (n - r) // self.q + 1 if n >= r else 0

    def M(self, y):
        """dictionnaire c -> M_c(y)"""
        if y <= self.U:
            return {c: int(self.tab[c][y]) for c in self.unites}
        if y in self.memo:
            return self.memo[y]
        q = self.q
        s = {c: 0 for c in self.unites}
        s[1 % q if q > 1 else 1] = 1
        k = 2
        while k <= y:
            v = y // k
            k2 = y // v
            mv = self.M(v)
            for r in self.unites:
                n = self.nb(k2, r) - self.nb(k - 1, r)
                if n:
                    for c in self.unites:
                        # d = c/k : contribution de M_{c/r}(v) a la classe c
                        s[c] -= n * mv[(c * self.inv[r] - 1) % q + 1]
            k = k2 + 1
        self.memo[y] = s
        return s


# ---------------------------------------------------------------- la matrice W
def matrice_W(x, q, verbeux=False):
    """W[(a, b)] pour a, b dans 1..q premiers a q. Cout sur le papier x^(4/9) (reglage simple)."""
    unites = [c for c in range(1, q + 1) if gcd(c, q) == 1]
    red = lambda n: (n - 1) % q + 1
    W = {(a, b): 0 for a in unites for b in unites}
    if x < 1:
        return W
    t0 = time.time()
    D0 = max(1, racine(x, 3))
    U = max(D0, min(racine(x, 9) ** 4, isqrt(x)))
    mer = MertensClasses(U, q)
    inv = mer.inv
    # petits d : une famille d'hyperboles decalees par d
    for d in range(1, D0 + 1):
        m = int(mer.mu[d])
        if m == 0 or gcd(d, q) != 1:
            continue
        y = x // (d * d)
        dr = red(d)
        for i, a in enumerate(unites):
            for b in unites[i:]:
                A = compte(y, q, a, b)
                if A:
                    aa, bb = red(a * dr), red(b * dr)
                    W[(aa, bb)] += m * A
                    if a != b:
                        W[(bb, aa)] += m * A
    t1 = time.time()
    # grands d : regroupement par m = uv <= x/(D0+1)^2
    L = x // ((D0 + 1) * (D0 + 1))
    if L >= 1:
        m0 = mer.M(D0)
        paires = {}                                  # m -> {(classe u, classe v): nombre}
        for u in range(1, L + 1):
            if gcd(u, q) != 1:
                continue
            ur = red(u)
            for v in range(1, L // u + 1):
                if gcd(v, q) != 1:
                    continue
                dd = paires.setdefault(u * v, {})
                k = (ur, red(v))
                dd[k] = dd.get(k, 0) + 1
        for m, dd in paires.items():
            z = isqrt(x // m)
            if z <= D0:
                continue
            mz = mer.M(z)
            for c in unites:
                coef = mz[c] - m0[c]
                if coef:
                    for (r, s), n in dd.items():
                        W[(red(r * c), red(s * c))] += coef * n
    if verbeux:
        print("   x=%d q=%d : petits d %.1f s, grands d %.1f s (D0=%d, table %d)" % (x, q, t1 - t0, time.time() - t1, D0, U))
    return W


# ---------------------------------------------------------------- exploitation
def puissances_par_classe(x, q):
    """nombre de p^k <= x, k >= 2, p premier ne divisant pas q, par classe de p^k (crible jusqu'a sqrt(x))."""
    r = isqrt(x)
    cr = bytearray([1]) * (r + 1)
    res = {}
    for p in range(2, r + 1):
        if cr[p]:
            cr[p * p::p] = bytearray(len(cr[p * p::p]))
            if q % p == 0:
                continue
            pk = p * p
            while pk <= x:
                c = (pk - 1) % q + 1
                res[c] = res.get(c, 0) + 1
                pk *= p
    return res


def caractere_ordre4(q):
    """un caractere chi d'ordre 4 modulo q (q premier = 1 mod 4, ou q = 16), comme dictionnaire classe -> exposant e,
    chi = i^e. Renvoie None s'il n'y en a pas de cette forme simple."""
    if q == 16:
        # (Z/16)* = <-1> x <5>, 5 d'ordre 4 ; chi(-1) = 1, chi(5) = i
        e = {}
        for s in (1, 15):
            g = 1
            for k in range(4):
                e[(s * g) % 16] = k
                g = g * 5 % 16
        return e
    if q % 4 != 1 or any(q % p == 0 for p in range(2, isqrt(q) + 1)):
        return None
    for g in range(2, q):                           # racine primitive
        o, t = 1, g
        while t != 1:
            t = t * g % q
            o += 1
        if o == q - 1:
            break
    e, t = {}, 1
    for k in range(q - 1):
        e[t] = k % 4
        t = t * g % q
    return e


def exploite(x, q, W):
    """Renvoie (parN, parpi, quad) :
    parN[c]  = parite de N_c = #{p^k <= x, p ne divisant pas q, p^k = c mod q}
    parpi[c] = parite de pi(x; q, c)
    quad     = None, ou (parite de P_nn, parite de P_egal) pour un caractere chi d'ordre 4 :
               P_nn   = #{n <= x : n = P.Q, P, Q puissances de premiers distincts, chi(P), chi(Q) dans {i, -i}}
               P_egal = meme chose avec en plus chi(P) = chi(Q)  (c'est-a-dire chi(n) = -1)."""
    unites = [c for c in range(1, q + 1) if gcd(c, q) == 1]
    red = lambda n: (n - 1) % q + 1
    S = {c: 0 for c in unites}
    for (a, b), w in W.items():
        S[red(a * b)] += w
    parN = {}
    for c in unites:
        t = S[c] - (1 if c == red(1) else 0)
        assert t % 2 == 0
        parN[c] = (t // 2) % 2
    pp = puissances_par_classe(x, q)
    parpi = {c: (parN[c] + pp.get(c, 0)) % 2 for c in unites}
    quad = None
    e = caractere_ordre4(q)
    if e is not None:
        I = (1, 1j, -1, -1j)
        G = sum(I[e[b % q]] * w for (a, b), w in W.items())
        G4 = sum(I[e[b % q]] * w for (a, b), w in W.items() if e[a * b % q] == 2)   # n avec chi(n) = -1
        gr, gi = int(round(G.real)), int(round(G.imag))
        c1 = sum(parN[c] for c in unites if e[c % q] == 0)
        ci = sum(parN[c] for c in unites if e[c % q] == 1)
        assert (gr + gi - 1) % 2 == 0
        p_nn = ((gr + gi - 1) // 2 + c1 + ci) % 2
        g4i = int(round(G4.imag))
        assert g4i % 2 == 0 and int(round(G4.real)) % 4 == 0
        p_egal = (g4i // 2) % 2
        quad = (p_nn, p_egal)
    return parN, parpi, quad


def calcule(x, q, verbeux=False):
    return exploite(x, q, matrice_W(x, q, verbeux))


# ---------------------------------------------------------------- references par force brute
def reference_petite(N, q):
    """Pour tout x <= N : W, N_c, pi(x;q,c), paires. Renvoie des fonctions d'acces par prefixes."""
    unites = [c for c in range(1, q + 1) if gcd(c, q) == 1]
    red = lambda n: (n - 1) % q + 1
    ppf = [0] * (N + 1)                             # plus petit facteur premier
    for p in range(2, N + 1):
        if ppf[p] == 0:
            for j in range(p, N + 1, p):
                if ppf[j] == 0:
                    ppf[j] = p
    e = caractere_ordre4(q)
    cles = [(a, b) for a in unites for b in unites]
    pos = {k: i for i, k in enumerate(cles)}
    Wn = np.zeros((N + 1, len(cles)), dtype=np.int64)
    Nc = np.zeros((N + 1, q + 1), dtype=np.int64)
    Pi = np.zeros((N + 1, q + 1), dtype=np.int64)
    Q2 = np.zeros((N + 1, 2), dtype=np.int64)
    for n in range(1, N + 1):
        if gcd(n, q) != 1:
            continue
        comp, m = [], n
        while m > 1:
            p, pk = ppf[m], 1
            while m % p == 0:
                m //= p
                pk *= p
            comp.append(pk)
        k = len(comp)
        for masque in range(1 << k):
            u = 1
            for j in range(k):
                if masque >> j & 1:
                    u *= comp[j]
            Wn[n, pos[(red(u), red(n // u))]] += 1
        if k == 1:
            Nc[n, red(n)] += 1
            if ppf[n] == n:
                Pi[n, red(n)] += 1
        if k == 2 and e is not None:
            e1, e2 = e[comp[0] % q], e[comp[1] % q]
            if e1 % 2 == 1 and e2 % 2 == 1:
                Q2[n, 0] += 1
                if e1 == e2:
                    Q2[n, 1] += 1
    return cles, np.cumsum(Wn, axis=0), np.cumsum(Nc, axis=0), np.cumsum(Pi, axis=0), np.cumsum(Q2, axis=0)


def reference_crible(x, q):
    """Reference independante pour x moyen (<= 10^9 environ) : crible numpy jusqu'a x.
    Renvoie (pi(x;q,c) par classe, P_nn, P_egal) exacts."""
    cr = np.ones(x + 1, dtype=bool)
    cr[:2] = False
    for p in range(2, isqrt(x) + 1):
        if cr[p]:
            cr[p * p::p] = False
    pr = np.flatnonzero(cr)
    del cr
    unites = [c for c in range(1, q + 1) if gcd(c, q) == 1]
    cl = pr % q
    pic = {c: int(np.count_nonzero(cl == c % q)) for c in unites}
    e = caractere_ordre4(q)
    if e is None:
        return pic, None, None
    # puissances de premiers (p ne divisant pas q), avec le premier et la valeur de chi
    vals, bases = [pr], [pr]
    k = 2
    while 2 ** k <= x:
        b = pr[pr <= racine(x, k)]
        vals.append(b ** k)
        bases.append(b)
        k += 1
    vals = np.concatenate(vals)
    bases = np.concatenate(bases)
    garde = (bases % q != 0) if q % 2 else (bases % 2 != 0)
    garde &= np.array([gcd(int(r), q) == 1 for r in range(q)])[vals % q]
    vals, bases = vals[garde], bases[garde]
    ex = np.array([e.get(r, -1) for r in range(q)])[vals % q]
    listes = {t: np.sort(vals[ex == t]) for t in (1, 3)}
    tot = {}
    for t1 in (1, 3):
        for t2 in (1, 3):
            A, B = listes[t1], listes[t2]
            A = A[A <= x // 2]
            tot[(t1, t2)] = int(np.searchsorted(B, x // A, side="right").sum())     # couples ordonnes (P, Q), PQ <= x
    # retirer les couples P, Q puissances du meme premier
    meme = {(t1, t2): 0 for t1 in (1, 3) for t2 in (1, 3)}
    petits = pr[pr <= isqrt(x)]
    for p in petits.tolist():
        if q % p == 0:
            continue
        pw, pk = [], p
        while pk <= x:
            pw.append(pk)
            pk *= p
        for A in pw:
            for B in pw:
                if A * B <= x and e[A % q] % 2 == 1 and e[B % q] % 2 == 1:
                    meme[(e[A % q], e[B % q])] += 1
    p11 = (tot[(1, 1)] - meme[(1, 1)]) // 2
    p33 = (tot[(3, 3)] - meme[(3, 3)]) // 2
    p13 = tot[(1, 3)] - meme[(1, 3)]
    return pic, p11 + p33 + p13, p11 + p33


PI_PUBLIE = {10 ** 10: 455052511, 10 ** 11: 4118054813, 10 ** 12: 37607912018}


def tests():
    ok = True
    t_debut = time.time()

    def verdict(nom, bon):
        nonlocal ok
        ok &= bool(bon)
        print(("OK     " if bon else "ERREUR ") + nom)

    # 1. comptage decale non symetrique contre la force brute
    bon, nb = True, 0
    for q in (1, 2, 3, 5, 7, 8, 13):
        for ra in range(1, q + 1):
            for rb in range(1, q + 1):
                for N in list(range(1, 200, 3)) + [1000, 4097, 12345, 99999, 250001, 2000003]:
                    nb += 1
                    if compte(N, q, ra, rb) != compte_brut(N, q, ra, rb):
                        bon = False
    verdict("comptage (u, v) = (ra, rb) mod q, uv <= N, non symetrique, contre la force brute (%d cas)" % nb, bon)

    # 2. W, parites par classe, bit quadratique : tous les echantillons x <= 10^5
    Nmax = 100000
    for q in (5, 7, 8, 13, 16):
        cles, Wp, Ncp, Pip, Q2p = reference_petite(Nmax, q)
        unites = [c for c in range(1, q + 1) if gcd(c, q) == 1]
        bw = bn = bp = bq = True
        nb = 0
        xs = list(range(1, 300)) + list(range(301, 20000, 211)) + list(range(20000, Nmax + 1, 3331)) + [Nmax]
        for x in xs:
            nb += 1
            W = matrice_W(x, q)
            if any(W[k] != Wp[x, i] for i, k in enumerate(cles)):
                bw = False
            parN, parpi, quad = exploite(x, q, W)
            if any(parN[c] != Ncp[x, c] % 2 for c in unites):
                bn = False
            if any(parpi[c] != Pip[x, c] % 2 for c in unites):
                bp = False
            if quad is not None and quad != (Q2p[x, 0] % 2, Q2p[x, 1] % 2):
                bq = False
        verdict("q=%d : matrice W exacte, %d valeurs de x <= %d" % (q, nb, Nmax), bw)
        verdict("q=%d : parites de N_c et de pi(x; q, c), toutes les classes" % q, bn and bp)
        if caractere_ordre4(q) is not None:
            verdict("q=%d : bit quadratique (parites de P_nn et P_egal) contre le denombrement direct" % q, bq)

    # 3. x moyens contre un crible complet (reference independante)
    for q, x in ((5, 10 ** 7), (7, 10 ** 7), (13, 10 ** 7), (16, 3 * 10 ** 7), (5, 10 ** 8), (7, 10 ** 8)):
        t = time.time()
        parN, parpi, quad = calcule(x, q)
        t1 = time.time() - t
        pic, pnn, peg = reference_crible(x, q)
        bon = all(parpi[c] == pic[c] % 2 for c in pic)
        txt = "q=%d x=%.0e : parites de pi(x;q,c) = %s" % (q, x, [parpi[c] for c in sorted(parpi)])
        if quad is not None:
            bon &= quad == (pnn % 2, peg % 2)
            txt += " ; (P_nn, P_egal) mod 2 = %s, reference P_nn=%d P_egal=%d" % (quad, pnn, peg)
        verdict(txt + " ; %.1f s" % t1, bon)

    # 4. grands x : seule la somme des bits est comparable a la parite publiee de pi(x)
    for q, x in ((5, 10 ** 10), (7, 10 ** 10), (5, 10 ** 11), (5, 10 ** 12)):
        if time.time() - t_debut > 75 and x >= 10 ** 12:
            print("       (10^12 saute : temps ; lancer  python3 gen_classes_q.py 10^12 5)")
            continue
        t = time.time()
        parN, parpi, quad = calcule(x, q, verbeux=True)
        t1 = time.time() - t
        somme = (sum(parpi.values()) + sum(1 for p in (2, 3, 5, 7, 11, 13) if q % p == 0)) % 2
        bon = somme == PI_PUBLIE[x] % 2
        verdict("q=%d x=10^%d : parites par classe %s, bit quadratique %s ; somme = parite publiee de pi(x) ; %.1f s"
                % (q, len(str(x)) - 1, [parpi[c] for c in sorted(parpi)], quad, t1), bon)
    print("BILAN :", "OK" if ok else "ERREUR")


if __name__ == "__main__":
    if len(sys.argv) >= 2:
        xx = eval(sys.argv[1].replace("^", "**"))
        qq = int(sys.argv[2]) if len(sys.argv) > 2 else 5
        t = time.time()
        parN, parpi, quad = calcule(xx, qq, verbeux=True)
        print("parites de pi(x; %d, c), c = %s : %s" % (qq, sorted(parpi), [parpi[c] for c in sorted(parpi)]))
        if quad is not None:
            print("bit quadratique : P_nn mod 2 = %d, P_egal mod 2 = %d" % quad)
        print("%.1f s" % (time.time() - t))
    else:
        tests()
