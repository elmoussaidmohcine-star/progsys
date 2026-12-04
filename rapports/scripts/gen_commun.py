# Module commun de la recherche systematique (rapports/recherche-generalisation.md, section 2).
# Construit par force brute (crible jusqu'a NMAX) :
#   - des "quantites bon marche" C(y) = somme_{n <= y} f(n), f convolution a deux variables a poids periodiques,
#     evaluees en y = x, x/2, x/3, ... pour un echantillon de x ; on garde C mod 16 (et mod 9 pour un sous-ensemble) ;
#   - des quantites "racine" (fonctions de x^(1/2), x^(1/3)..., bon marche par nature) ;
#   - les cibles : pi(x) mod 4, parite de P2(x), parite du nombre de pq <= x, pi(x) mod 3, et les controles.
# Lance seul : controle quelques quantites contre une force brute independante (environ 30 s).
import time
from math import isqrt, gcd
import numpy as np

NMAX = 2_000_000

# caracteres reels : nom -> (periode, valeurs sur 0..q-1)
def _car(q, plus, moins):
    v = [0] * q
    for r in plus:
        v[r] = 1
    for r in moins:
        v[r] = -1
    return q, v

CAR_REELS = {
    "1": (1, [1]),
    "p2": _car(2, [1], []),             # caractere principal modulo 2
    "p3": _car(3, [1, 2], []),          # caractere principal modulo 3
    "-3": _car(3, [1], [2]),
    "-4": _car(4, [1], [3]),
    "5": _car(5, [1, 4], [2, 3]),
    "-7": _car(7, [1, 2, 4], [3, 5, 6]),
    "8": _car(8, [1, 7], [3, 5]),
    "-8": _car(8, [1, 3], [5, 7]),
    "12": _car(12, [1, 11], [5, 7]),
}


def exposants_ordre4(q):
    """caractere chi d'ordre 4 modulo q (q premier = 1 mod 4 ou q = 16) : classe -> e, chi = i^e."""
    if q == 16:
        e = {}
        for s in (1, 15):
            g = 1
            for k in range(4):
                e[(s * g) % 16] = k
                g = g * 5 % 16
        return e
    for g in range(2, q):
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


def echantillon(graine=1, nmax=NMAX, n_cons=(16000, 8000), n_alea=(20000, 10000)):
    """Renvoie (xs, n_train) : les n_train premiers x servent a l'ajustement, les autres au controle.
    Chaque partie : une plage de x consecutifs + des x aleatoires distincts."""
    rng = np.random.default_rng(graine)
    a = np.arange(1_200_000, 1_200_000 + n_cons[0])
    b = np.arange(1_700_000, 1_700_000 + n_cons[1])
    alea = rng.choice(np.arange(50_000, nmax + 1), size=n_alea[0] + n_alea[1], replace=False)
    alea = alea[~((alea >= a[0]) & (alea <= a[-1])) & ~((alea >= b[0]) & (alea <= b[-1]))]
    r1 = alea[: n_alea[0]]
    r2 = alea[n_alea[0]:]
    xs = np.concatenate([a, r1, b, r2]).astype(np.int64)
    return xs, len(a) + len(r1)


class Table:
    """Quantites et cibles pour un echantillon de x."""

    def __init__(self, xs, ks=(1, 2, 3), ks_coeur=(1, 2, 3, 4, 5, 6), nmax=NMAX, complet=True, verbeux=True):
        self.xs = np.asarray(xs, dtype=np.int64)
        self.nmax = nmax
        self.ks = ks
        self.ks_coeur = ks_coeur
        self.q16 = {}        # nom -> {k: tableau uint8 (S,) = C(x//k) mod 16}
        self.q9 = {}         # nom -> {k: C(x//k) mod 9}
        self.famille = {}    # nom -> famille
        self.racine = {}     # nom -> (S,) entiers (fonctions de x^(1/k) : bon marche)
        self.cible = {}      # nom -> (S,) entiers
        self.verbeux = verbeux
        t0 = time.time()
        self._crible()
        self._cibles()
        self._racines()
        self._quantites(complet)
        if verbeux:
            print("   table : %d quantites, %d x, crible jusqu'a %d, %.0f s" % (len(self.q16), len(self.xs), nmax, time.time() - t0))

    # ------------------------------------------------------------ crible
    def _crible(self):
        N = self.nmax
        cr = np.ones(N + 1, dtype=bool)
        cr[:2] = False
        for p in range(2, isqrt(N) + 1):
            if cr[p]:
                cr[p * p::p] = False
        self.premier = cr
        self.premiers = np.flatnonzero(cr)
        om = np.zeros(N + 1, dtype=np.int8)
        ppf = np.zeros(N + 1, dtype=np.int32)
        for p in self.premiers.tolist():
            om[p::p] += 1
        for p in self.premiers[self.premiers <= isqrt(N)].tolist()[::-1]:
            ppf[p * p::p] = p
        ppf[self.premiers] = self.premiers
        ppf[1] = 1
        self.omega = om
        # composante de n pour son plus petit facteur premier : P = p^k exactement
        n = np.arange(N + 1, dtype=np.int64)
        comp = np.ones(N + 1, dtype=np.int64)
        m = n.copy()
        m[0] = 1
        p = ppf.astype(np.int64)
        p[0] = 2
        actif = m > 1
        while actif.any():
            div = actif & (m % p == 0)
            comp[div] *= p[div]
            m[div] //= p[div]
            actif = div
        self.comp = comp                 # pour omega(n) = 2 : n = comp * (n // comp), deux puissances de premiers
        sq = np.ones(N + 1, dtype=bool)
        sq[0] = False
        for p in self.premiers[self.premiers <= isqrt(N)].tolist():
            sq[p * p::p * p] = False
        self.sanscarre = sq
        R = isqrt(N)
        mu = [1] * (R + 1)
        for p in self.premiers[self.premiers <= R].tolist():
            for j in range(p, R + 1, p):
                mu[j] = -mu[j]
            for j in range(p * p, R + 1, p * p):
                mu[j] = 0
        self.mu = mu

    def _prefixe(self, ind):
        return np.cumsum(ind.astype(np.int64))

    # ------------------------------------------------------------ cibles
    def _cibles(self):
        N, xs = self.nmax, self.xs
        om = self.omega
        n = np.arange(N + 1)
        pi = self._prefixe(self.premier)
        P1 = self._prefixe(om == 1)
        P2 = self._prefixe(om == 2)
        P11 = self._prefixe((om == 2) & self.sanscarre)
        self.pi_pref, self.P1_pref, self.P2_pref = pi, P1, P2
        c = self.cible
        c["pi mod 2"] = pi[xs] & 1
        c["bit 1 de pi"] = (pi[xs] >> 1) & 1
        c["bit 1 de P1"] = (P1[xs] >> 1) & 1
        c["parite de P2"] = P2[xs] & 1
        c["parite de #{pq<=x}"] = P11[xs] & 1
        c["bit1(P1) + P2"] = c["bit 1 de P1"] ^ c["parite de P2"]
        c["bit1(pi) + P2"] = c["bit 1 de pi"] ^ c["parite de P2"]
        c["bit1(pi) + #{pq}"] = c["bit 1 de pi"] ^ c["parite de #{pq<=x}"]
        c["pi mod 3"] = pi[xs] % 3
        # parites par classe
        for q, a in ((4, 1), (4, 3), (3, 1), (5, 2), (7, 3), (8, 5)):
            c["pi(x;%d,%d) mod 2" % (q, a)] = self._prefixe(self.premier & (n % q == a))[xs] & 1
        # bits quadratiques : n = P.Q, chi(P), chi(Q) dans {i, -i}
        P = self.comp
        Qc = n // np.maximum(P, 1)
        for q in (5, 13, 16):
            e = exposants_ordre4(q)
            ev = np.array([e.get(r, -1) for r in range(q)])
            e1, e2 = ev[P % q], ev[Qc % q]
            nn = (om == 2) & (e1 % 2 == 1) & (e2 % 2 == 1) & (e1 >= 0) & (e2 >= 0)
            c["P_nn(%d) mod 2" % q] = self._prefixe(nn)[xs] & 1
            c["P_egal(%d) mod 2" % q] = self._prefixe(nn & (e1 == e2))[xs] & 1
        # un bit quadratique que la famille ne donne pas (controle negatif) : paires de residus modulo 5
        e = exposants_ordre4(5)
        ev = np.array([e.get(r, -1) for r in range(5)])
        e1, e2 = ev[P % 5], ev[Qc % 5]
        c["P_rr(5) mod 2"] = self._prefixe((om == 2) & (e1 % 2 == 0) & (e2 % 2 == 0) & (e1 >= 0) & (e2 >= 0))[xs] & 1
        # bruit pur : controle negatif absolu
        rng = np.random.default_rng(7)
        c["bruit"] = rng.integers(0, 2, size=len(xs))

    # ------------------------------------------------------------ quantites racine
    def _racines(self):
        N, xs = self.nmax, self.xs
        r = self.racine
        fl = lambda k: np.array([_racine_entiere(int(x), k) for x in np.unique(xs)])
        ux, invx = np.unique(xs, return_inverse=True)
        rac = {k: fl(k)[invx] for k in (2, 3, 4, 5)}
        pi = self.pi_pref
        for k in (2, 3, 4, 5):
            r["pi(x^(1/%d))" % k] = pi[rac[k]]
        R = np.zeros(len(xs), dtype=np.int64)
        k = 2
        while 2 ** k <= N:
            rk = rac[k] if k in rac else np.array([_racine_entiere(int(x), k) for x in ux])[invx]
            R += pi[rk]
            k += 1
        r["R = P1 - pi"] = R
        r["P2(sqrt x)"] = self.P2_pref[rac[2]]
        # report de l'addition pi + R (pi mod 2 est bon marche)
        r["report (pi mod 2)(R mod 2)"] = (pi[xs] & 1) & (R & 1)
        # puissances p^k, k >= 2, par classe (ne demandent que les premiers <= sqrt x)
        n = np.arange(N + 1)
        puiss = (self.omega == 1) & ~self.premier
        for q in (3, 4, 5, 7, 8, 12, 13, 16):
            for a in range(1, q):
                if gcd(a, q) == 1:
                    r["#{p^k, k>=2, = %d mod %d}" % (a, q)] = self._prefixe(puiss & (n % q == a))[xs]
        # entiers a deux facteurs premiers, non sans facteur carre [papier : x^(7/15)]
        r["#{omega=2, avec carre}"] = self._prefixe((self.omega == 2) & ~self.sanscarre)[xs]
        r["x mod 16"] = xs % 16
        r["sqrt(x) mod 16"] = rac[2] % 16

    # ------------------------------------------------------------ quantites
    def _ajoute(self, nom, par_n, famille, coeur=False, mod9=False):
        """par_n : tableau (NMAX+1) de f(n) (f(0) compte dans le prefixe)."""
        pref = np.cumsum(par_n.astype(np.int64))
        ks = self.ks_coeur if coeur else self.ks
        self.q16[nom] = {k: (pref[self.xs // k] & 15).astype(np.uint8) for k in ks}
        self.famille[nom] = famille
        if mod9:
            self.q9[nom] = {k: (pref[self.xs // k] % 9).astype(np.int8) for k in ks}

    def diviseurs_par_classes(self, q, classes):
        """t[(a, b)][n] = #{(u, v) : uv = n, u = a, v = b mod q} pour a, b dans classes."""
        N = self.nmax
        cl = set(classes)
        t = {(a, b): np.zeros(N + 1, dtype=np.int16) for a in classes for b in classes}
        for u in range(1, isqrt(N) + 1):
            ur = u % q
            if ur not in cl:
                continue
            for r in classes:
                v0 = u + ((r - u) % q)                  # premier v >= u, v = r mod q
                if u * v0 > N:
                    continue
                sl = slice(u * v0, N + 1, u * q)
                t[(ur, r)][sl] += 1
                t[(r, ur)][sl] += 1
                if v0 == u:
                    t[(r, r)][u * u] -= 1
        return t

    def diviseurs_une_classe(self, q):
        """c[b][n] = #{v | n, v = b mod q}, b = 0..q-1."""
        N = self.nmax
        c = [np.zeros(N + 1, dtype=np.int16) for _ in range(q)]
        for u in range(1, isqrt(N) + 1):
            c[u % q][u * u::u] += 1                     # le diviseur u de n = u.v, v >= u
            for r in range(q):
                v0 = u + 1 + ((r - u - 1) % q)          # v > u, v = r mod q
                if u * v0 <= N:
                    c[r][u * v0::u * q] += 1
        return c

    def convolution(self, f1, f2):
        """somme_{ab = n} f1(a) f2(b), f1, f2 = (periode, valeurs)."""
        N = self.nmax
        q1, v1 = f1
        q2, v2 = f2
        n = np.arange(N + 1)
        F1 = np.array(v1, dtype=np.int32)[n % q1]
        F2 = np.array(v2, dtype=np.int32)[n % q2]
        out = np.zeros(N + 1, dtype=np.int32)
        for u in range(1, isqrt(N) + 1):
            a1, a2 = int(F1[u]), int(F2[u])
            if a1 == 0 and a2 == 0:
                continue
            top = N // u
            out[u * u] += a1 * a2
            if top > u:
                out[u * (u + 1)::u] += a1 * F2[u + 1: top + 1] + a2 * F1[u + 1: top + 1]
        return out

    def sans_carre_tordu(self, t, q, unites):
        """w[(a, b)][n] = #{uv = n, pgcd(u, v) = 1, u = a, v = b} = somme_{d^2 | n} mu(d) t[(a/d, b/d)][n/d^2]."""
        N = self.nmax
        w = {k: np.zeros(N + 1, dtype=np.int16) for k in t}
        for d in range(1, isqrt(N) + 1):
            m = self.mu[d]
            if m == 0 or gcd(d, q) != 1:
                continue
            di = pow(d, -1, q) if q > 1 else 0
            d2 = d * d
            top = N // d2
            for a in unites:
                for b in unites:
                    src = t[(a * di % q, b * di % q)]
                    if m == 1:
                        w[(a, b)][d2::d2] += src[1: top + 1]
                    else:
                        w[(a, b)][d2::d2] -= src[1: top + 1]
        return w

    def _quantites(self, complet):
        N = self.nmax
        n = np.arange(N + 1)
        om = self.omega.astype(np.int64)
        un = np.ones(N + 1, dtype=np.int64)
        un[0] = 0
        deux_om = np.where(n >= 1, 1 << om, 0)
        self._ajoute("F = S 2^omega", deux_om, "coeur", coeur=True, mod9=True)
        self._ajoute("Q = S mu^2", self.sanscarre, "coeur", coeur=True, mod9=True)
        self._ajoute("Fb = S mu^2 2^omega", deux_om * self.sanscarre, "coeur", coeur=True, mod9=True)
        self._ajoute("S n 2^omega", n * deux_om, "poids n", coeur=True)
        self._ajoute("S n mu^2", n * self.sanscarre, "poids n", coeur=True)
        for q in (3, 4, 5, 7, 8, 12, 13, 16):
            for c in range(1, q):
                if gcd(c, q) == 1:
                    self._ajoute("S%d[%d] = S_{n=%d mod %d} 2^omega" % (q, c, c, q), np.where(n % q == c, deux_om, 0),
                                 "S (classes)", coeur=(q <= 8), mod9=(q <= 8))
        # 3^omega : controle seulement (somme a trois variables, PAS bon marche)
        pref3 = np.cumsum(np.where(n >= 1, 3 ** om, 0))
        self.controle9 = {"S 3^omega [pas bon marche]": {1: (pref3[self.xs] % 9).astype(np.int8)}}
        # convolutions de deux caracteres reels
        noms = list(CAR_REELS)
        tau = None
        for i, a in enumerate(noms):
            for b in noms[i:]:
                if not complet and not (a == "1"):
                    continue
                cv = self.convolution(CAR_REELS[a], CAR_REELS[b])
                coeur = a == "1" and b in ("1", "-3", "-4", "5", "-7", "8", "-8", "12")
                self._ajoute("S (%s * %s)" % (a, b), cv, "chi1*chi2", coeur=coeur, mod9=coeur)
                if a == "1" and b == "1":
                    tau = cv
                if a == "1" and b == "-4":
                    self._ajoute("S n (1 * -4)", n * cv.astype(np.int64), "poids n", coeur=True)
        self._ajoute("S n tau", n * tau.astype(np.int64), "poids n", coeur=True)
        # formes quadratiques : nombre de (u, v) dans Z^2
        R = isqrt(N)
        u = np.arange(0, R + 1, dtype=np.int64)
        for k in (1, 2, 3, 5, 6, 7):
            vmax = isqrt(N // k)
            v = np.arange(0, vmax + 1, dtype=np.int64)
            val = u[:, None] ** 2 + k * v[None, :] ** 2
            mult = np.where(u[:, None] > 0, 2, 1) * np.where(v[None, :] > 0, 2, 1)
            ok = val <= N
            rep = np.bincount(val[ok], weights=mult[ok], minlength=N + 1).astype(np.int64)
            self._ajoute("#{u^2+%dv^2 <= y}" % k, rep, "formes", coeur=True, mod9=True)
        uu = np.arange(-R - 1, R + 2, dtype=np.int64)
        val = uu[:, None] ** 2 + uu[:, None] * uu[None, :] + uu[None, :] ** 2
        ok = val <= N
        self._ajoute("#{u^2+uv+v^2 <= y}", np.bincount(val[ok], minlength=N + 1), "formes", coeur=True, mod9=True)
        I = (1, 1j, -1, -1j)
        # classes : comptages sous l'hyperbole, factorisations premieres entre elles, 2^omega par classe
        liste_q = (3, 4, 5, 7, 8, 12) if complet else (4, 5)
        for q in liste_q:
            unites = [c for c in range(1, q) if gcd(c, q) == 1]
            toutes = list(range(q)) if q in (3, 4, 5, 8) and complet else unites
            t = self.diviseurs_par_classes(q, toutes)
            if q in (3, 4, 5, 8) and complet:
                for (a, b), arr in t.items():
                    if a <= b:                      # A[a][b] = A[b][a]
                        self._ajoute("A%d[%d,%d]" % (q, a, b), arr, "A (classes)", mod9=(q == 3))
            w = self.sans_carre_tordu({k: v for k, v in t.items() if k[0] in unites and k[1] in unites}, q, unites)
            del t
            for (a, b), arr in w.items():
                self._ajoute("W%d[%d,%d]" % (q, a, b), arr, "W (classes)", mod9=(q in (3, 4)))
            # caracteres reels de ce module : G+ = somme prod (1 + psi(p^k)), au total et par classe de n
            for nom, (qq, vals) in CAR_REELS.items():
                if qq != q or nom in ("p2", "p3"):
                    continue
                for c in [None] + unites:
                    g = np.zeros(N + 1, dtype=np.int64)
                    for (a, b), arr in w.items():
                        if c is None or a * b % q == c:
                            g += vals[b] * arr
                    lab = "G+(%s)" % nom + ("" if c is None else "[n=%d mod %d]" % (c, q))
                    self._ajoute(lab, g, "G reel", coeur=(c is None), mod9=(c is None))
            if q == 5:
                self._quartique(q, lambda cls, w=w: sum(
                    I[self._e[b]] * w[(a, b)].astype(np.complex128) for (a, b) in w if cls is None or a * b % q == cls), unites)
            del w
        if complet:
            for q in (13, 16):
                unites = [c for c in range(1, q) if gcd(c, q) == 1]
                e = exposants_ordre4(q)
                c = self.diviseurs_une_classe(q)
                cre = sum((1 if e[b] == 0 else -1) * c[b].astype(np.int32) for b in unites if e[b] % 2 == 0)
                cim = sum((1 if e[b] == 1 else -1) * c[b].astype(np.int32) for b in unites if e[b] % 2 == 1)
                del c
                conv = cre + 1j * cim
                g = np.zeros(N + 1, dtype=np.complex128)
                for d in range(1, isqrt(N) + 1):
                    m = self.mu[d]
                    if m == 0 or gcd(d, q) != 1:
                        continue
                    g[d * d::d * d] += m * I[e[d % q]] * conv[1: N // (d * d) + 1]
                g[np.array([gcd(r, q) != 1 for r in range(q)])[n % q]] = 0

                def par_classe(cls, g=g, q=q):
                    return g if cls is None else np.where(n % q == cls, g, 0)
                self._e = e
                self._quartique(q, par_classe, unites, deja=True)

    def _quartique(self, q, fabrique, unites, deja=False):
        if not deja:
            self._e = exposants_ordre4(q)
        for c in [None] + unites:
            g = fabrique(c)
            gr = np.rint(g.real).astype(np.int64)
            gi = np.rint(g.imag).astype(np.int64)
            lab = "G4(%d)" % q + ("" if c is None else "[n=%d]" % c)
            self._ajoute("Re " + lab, gr, "G quartique", coeur=(c is None))
            self._ajoute("Im " + lab, gi, "G quartique", coeur=(c is None))
            self._ajoute("Re+Im " + lab, gr + gi, "G quartique", coeur=(c is None))


def _racine_entiere(x, j):
    r = int(round(x ** (1.0 / j)))
    while r ** j > x:
        r -= 1
    while (r + 1) ** j <= x:
        r += 1
    return r


# ---------------------------------------------------------------- algebre lineaire sur F2 (vecteurs = entiers Python)
def en_entier(bits):
    """tableau 0/1 (S,) -> entier Python, bit s = bits[s]."""
    return int.from_bytes(np.packbits(np.asarray(bits, dtype=np.uint8), bitorder="little").tobytes(), "little")


class BaseF2:
    """Base echelonnee sur les n_train premiers bits. Les bits suivants (controle) sont transportes sans servir de pivot."""

    def __init__(self, n_train):
        self.masque = (1 << n_train) - 1
        self.base = {}
        self.fausses = 0       # relations vraies sur l'ajustement et fausses sur le controle

    def reduit(self, v):
        base, masque = self.base, self.masque
        while True:
            t = v & masque
            if not t:
                return v, None
            bas = t & -t
            b = base.get(bas)
            if b is None:
                return v, bas
            v ^= b

    def ajoute(self, v):
        v, bas = self.reduit(v)
        if bas is None:
            if v:
                self.fausses += 1
            return False
        self.base[bas] = v
        return True

    def teste(self, v):
        """(dans l'espace sur l'ajustement ?, et alors : identite vraie sur le controle ?)"""
        v, bas = self.reduit(v)
        if bas is not None:
            return False, False
        return True, v == 0

    @property
    def rang(self):
        return len(self.base)


def traits_binaires(tab, bits=(0, 1, 2, 3), familles=None, ks=None):
    """liste (nom, tableau 0/1) : bits des quantites en x//k, puis bits des quantites racine."""
    out = []
    for nom, d in tab.q16.items():
        if familles is not None and tab.famille[nom] not in familles:
            continue
        for k, v in d.items():
            if ks is not None and k not in ks:
                continue
            for b in bits:
                out.append(("bit %d de %s (x/%d)" % (b, nom, k), (v >> b) & 1))
    return out


def traits_racine(tab, bits=(0, 1, 2, 3)):
    out = [("1", np.ones(len(tab.xs), dtype=np.uint8))]
    for nom, v in tab.racine.items():
        for b in bits:
            out.append(("bit %d de %s" % (b, nom), ((v >> b) & 1).astype(np.uint8)))
    return out


if __name__ == "__main__":
    # controle du module : quelques quantites contre une force brute independante, petit NMAX
    ok = True
    Np = 30000
    xs = np.array(list(range(1, 3000, 7)) + list(range(3000, Np, 101)) + [Np])
    tab = Table(xs, nmax=Np, verbeux=True)

    def verdict(nom, bon):
        global ok
        ok &= bool(bon)
        print(("OK     " if bon else "ERREUR ") + nom)

    # force brute directe
    tau = [0] * (Np + 1)
    om = [0] * (Np + 1)
    for d in range(1, Np + 1):
        for j in range(d, Np + 1, d):
            tau[j] += 1
    for p in range(2, Np + 1):
        if om[p] == 0:
            for j in range(p, Np + 1, p):
                om[j] += 1

    def pref(f):
        s, out = 0, [0] * (Np + 1)
        for m in range(1, Np + 1):
            s += f(m)
            out[m] = s
        return out

    def compare(nom, f, k=1):
        p = pref(f)
        return all(tab.q16[nom][k][i] == p[int(x) // k] % 16 for i, x in enumerate(xs))

    verdict("S tau, en x et x/3", compare("S (1 * 1)", lambda m: tau[m]) and compare("S (1 * 1)", lambda m: tau[m], 3))
    verdict("S 2^omega, en x et x/5", compare("F = S 2^omega", lambda m: 2 ** om[m]) and compare("F = S 2^omega", lambda m: 2 ** om[m], 5))
    chi4 = lambda d: (0, 1, 0, -1)[d % 4]
    r4 = [0] * (Np + 1)
    for d in range(1, Np + 1):
        for j in range(d, Np + 1, d):
            r4[j] += chi4(d)
    verdict("S (1 * chi_-4)", compare("S (1 * -4)", lambda m: r4[m]))
    cercle = [0] * (Np + 1)
    R = isqrt(Np)
    for a in range(-R, R + 1):
        for b in range(-R, R + 1):
            if a * a + b * b <= Np:
                cercle[a * a + b * b] += 1
    p = pref(lambda m: cercle[m])
    verdict("#{u^2+v^2 <= y} (origine comprise)", all(tab.q16["#{u^2+1v^2 <= y}"][1][i] == (p[int(x)] + 1) % 16 for i, x in enumerate(xs)))
    verdict("cercle = 1 + 4 S (1 * chi_-4)", all((1 + 4 * int(tab.q16["S (1 * -4)"][1][i])) % 16 == tab.q16["#{u^2+1v^2 <= y}"][1][i] for i in range(len(xs))))
    # W5[2,3] par enumeration
    w = [0] * (Np + 1)
    a5 = [0] * (Np + 1)
    for u in range(1, Np + 1):
        for v in range(1, Np // u + 1):
            if u % 5 == 2 and v % 5 == 3:
                a5[u * v] += 1
                if gcd(u, v) == 1:
                    w[u * v] += 1
    verdict("A5[2,3] et W5[2,3]", compare("A5[2,3]", lambda m: a5[m]) and compare("W5[2,3]", lambda m: w[m]))
    # S5[c] contre 2^omega par classe
    verdict("S5[3] = somme de 2^omega sur n = 3 mod 5", compare("S5[3] = S_{n=3 mod 5} 2^omega", lambda m: 2 ** om[m] if m % 5 == 3 else 0))
    # G4(13) contre le produit direct
    e = exposants_ordre4(13)
    I = (1, 1j, -1, -1j)
    g = [0j] * (Np + 1)
    for m in range(1, Np + 1):
        if m % 13 == 0:
            continue
        val, mm, p = 1, m, 2
        while mm > 1:
            if mm % p == 0:
                pk = 1
                while mm % p == 0:
                    mm //= p
                    pk *= p
                val *= 1 + I[e[pk % 13]]
            p += 1 if p * p <= mm or mm == 1 else max(1, mm - p)
        g[m] = val
    pr = pref(lambda m: int(round(g[m].real)))
    pim = pref(lambda m: int(round(g[m].imag)))
    verdict("G4(13) = somme de prod (1 + chi(p^k)), parties reelle et imaginaire",
            all(tab.q16["Re G4(13)"][1][i] == pr[int(x)] % 16 and tab.q16["Im G4(13)"][1][i] == pim[int(x)] % 16 for i, x in enumerate(xs)))
    print("BILAN :", "OK" if ok else "ERREUR")
