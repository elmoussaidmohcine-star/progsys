# Prototype de l'algorithme de Li (arXiv 2609.29949) pour D(N) = somme des tau(n), n <= N.
# Partie commune : lissage, terme principal, fenetre, poids de la somme duale.
#
# Schema (sections 2 et 3 de l'article) :
#   u(t) = (sqrt(N) + L t)^2,  L = H / (4 sqrt(N)),  delta = H / (4 N),  t dans [-1, 1]
#   S    = integrale de eta(t) D(u(t)) dt = somme tau(n) v(n),  v(n) = integrale de eta de t_n a 1
#   D(N) = S + somme sur |n - N| <~ H/2 de tau(n) (1{n <= N} - v(n))            [fenetre]
#   S    = J + Re somme_{m <= M} tau(m) W(m) e(2 sqrt(N m)) + reste             [formule (3)]
#   W(m) = (1 - i) N^(1/4) / (2 pi m^(3/4)) * F_delta(2 L sqrt(m))
#   F_delta(xi) = integrale de eta(t) sqrt(1 + delta t) e(xi t) dt
#
# Deux densites eta :
#   "bosse" : celle de l'article, exp(-1 / (1 - t^2)) normalisee (support compact) ;
#   "gauss" : gaussienne d'ecart type 1/G (G = 7.5), tronquee a |t| <= 1 dans la fenetre
#             (la masse hors de [-1, 1] vaut 6e-14 : negligee, et comptee dans le budget d'erreur).
# Ce module n'a pas d'autotest propre : voir li_etape_a.py, li_etape_b.py, li_compte.py.
import math
import os
import sys
from decimal import Decimal, getcontext
from math import isqrt

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from parite import D as D_enveloppe          # reference : marche sur l'enveloppe convexe, N^(1/3)

getcontext().prec = 60
GAMMA = Decimal("0.57721566490153286060651209008240243104215933593992")
LD = np.longdouble
G_GAUSS = 7.5


def note(bilan, nom, ok, detail=""):
    bilan.append(bool(ok))
    print(("OK      " if ok else "ERREUR  ") + nom + ("   " + detail if detail else ""), flush=True)


# ------------------------------------------------------------------ densite de lissage

class Lissage:
    """Densite eta paire sur [-1, 1] : integrales partielles, transformee F, moments."""

    def __init__(self, genre="bosse"):
        self.genre = genre
        x, w = np.polynomial.legendre.leggauss(16)
        self.glx, self.glw = (x + 1) / 2, w / 2                  # noeuds de Gauss sur [0, 1]
        self.ncell = 4096
        self.hcell = 2.0 / self.ncell
        if genre == "bosse":
            self.Z = 1.0
            bords = -1 + self.hcell * np.arange(self.ncell + 1)
            t = bords[:-1, None] + self.hcell * self.glx[None, :]
            par_cell = (self._eta(t) * self.glw[None, :]).sum(axis=1) * self.hcell
            self.Z = float(par_cell.sum())
            par_cell /= self.Z
            self.m2 = float(((t ** 2) * self._eta(t) * self.glw[None, :]).sum() * self.hcell)
            self.m4 = float(((t ** 4) * self._eta(t) * self.glw[None, :]).sum() * self.hcell)
            # table de F0(xi) = int eta cos(2 pi xi t), F1(xi) = int eta t sin(2 pi xi t), par FFT
            self.pas_xi = 1.0 / 1024
            dt = 1.0 / 512
            n = 1 << 19                                           # periode n * dt = 1024
            j = np.arange(n)
            tt = np.where(j < n // 2, j, j - n) * dt
            e = self._eta(tt)
            self.tabF0 = np.fft.rfft(e).real * dt
            self.tabF1 = -np.fft.rfft(e * tt).imag * dt           # int eta t sin(2 pi xi t)
            self.xi_table = (len(self.tabF0) - 4) * self.pas_xi   # 256
        else:
            s = 1.0 / G_GAUSS
            self.sigma = s
            self.m2, self.m4 = s * s, 3 * s ** 4
            bords = -1 + self.hcell * np.arange(self.ncell + 1)
            t = bords[:-1, None] + self.hcell * self.glx[None, :]
            par_cell = (self._eta(t) * self.glw[None, :]).sum(axis=1) * self.hcell
            self.xi_table = 40.0
        # cumul aux bords de cellule, ancre a gauche ; cum(-1) = masse a gauche de -1 (0 pour la bosse)
        gauche = 0.0 if genre == "bosse" else 0.5 * math.erfc(G_GAUSS / math.sqrt(2))
        self.cum_bords = gauche + np.concatenate(([0.0], np.cumsum(par_cell)))
        # enveloppe decroissante de |F0| et integrale de queue  Q(xi) = int_xi^inf x^(-1/2) env(x) dx
        self.gx = np.arange(1, int(self.xi_table * 256)) / 256.0
        f = np.abs(self.F(self.gx, 0.0))
        env = np.maximum.accumulate(f[::-1])[::-1]
        self.queue = np.cumsum((env / np.sqrt(self.gx))[::-1])[::-1] / 256.0

    def _eta(self, t):
        t = np.asarray(t, dtype=np.float64)
        if self.genre == "bosse":
            d = 1 - t * t
            ok = d > 1e-300
            r = np.zeros_like(t)
            r[ok] = np.exp(-1.0 / d[ok])
            return r / self.Z
        s = self.sigma
        return np.exp(-0.5 * (t / s) ** 2) / (s * math.sqrt(2 * math.pi))

    def cum(self, t):
        """Integrale de eta de -infini a t (t dans [-1, 1], tableau)."""
        t = np.clip(np.asarray(t, dtype=np.float64), -1.0, 1.0)
        i = np.minimum(((t + 1) / self.hcell).astype(np.int64), self.ncell - 1)
        a = -1 + i * self.hcell
        larg = t - a
        pts = a[:, None] + larg[:, None] * self.glx[None, :]
        return self.cum_bords[i] + (self._eta(pts) * self.glw[None, :]).sum(axis=1) * larg

    def F(self, xi, delta):
        """F_delta(xi) au premier ordre en delta : F0(xi) + i (delta / 2) F1(xi). xi >= 0, tableau."""
        xi = np.asarray(xi, dtype=np.float64)
        if self.genre == "gauss":
            s = self.sigma
            f0 = np.exp(-2 * (math.pi * s * xi) ** 2)
            return f0 * (1 + 1j * (delta / 2) * (2 * math.pi * s * s) * xi)
        # interpolation de Lagrange a 4 points sur la table (pas 1/1024)
        x = np.minimum(xi, self.xi_table) / self.pas_xi
        i = np.maximum(x.astype(np.int64), 1)
        u = x - i
        c0 = -u * (u - 1) * (u - 2) / 6
        c1 = (u + 1) * (u - 1) * (u - 2) / 2
        c2 = -(u + 1) * u * (u - 2) / 2
        c3 = (u + 1) * u * (u - 1) / 6
        f0 = c0 * self.tabF0[i - 1] + c1 * self.tabF0[i] + c2 * self.tabF0[i + 1] + c3 * self.tabF0[i + 2]
        if delta == 0.0:
            return f0 + 0j
        f1 = c0 * self.tabF1[i - 1] + c1 * self.tabF1[i] + c2 * self.tabF1[i + 1] + c3 * self.tabF1[i + 2]
        return f0 + 1j * (delta / 2) * f1

    def coupure(self, N, H, tol):
        """Plus petit M tel que la borne de queue  somme_{m > M} tau(m) |W(m)|  soit < tol.
        Borne : sqrt(2N/H) / (sqrt(2) pi) * (ln M + 2 gamma) * Q(xi_M),  xi_M = 2 L sqrt(M)."""
        L = H / (4 * math.sqrt(N))
        pre = math.sqrt(2.0 * N / H) / (math.sqrt(2) * math.pi)
        lnm = np.log((self.gx / (2 * L)) ** 2 + 3.0) + 1.2
        ok = np.nonzero(pre * lnm * self.queue < tol)[0]
        xi = self.gx[ok[0]] if len(ok) else self.gx[-1]
        return max(1, int(math.ceil((xi / (2 * L)) ** 2))), float(xi)


# ------------------------------------------------------------------ arithmetique

def premiers_jusqua(n):
    """Nombres premiers <= n (crible sur les impairs)."""
    if n < 2:
        return np.zeros(0, dtype=np.int64)
    m = (n + 1) // 2                                              # indice i <-> 2 i + 1
    c = np.ones(m, dtype=bool)
    c[0] = False
    for i in range(1, (isqrt(n) + 1) // 2 + 1):
        if c[i]:
            p = 2 * i + 1
            c[(p * p) // 2::p] = False
    r = 2 * np.nonzero(c)[0] + 1
    return np.concatenate(([2], r)).astype(np.int64)


def tau_segment(lo, hi, premiers=None):
    """tau(n) pour lo <= n < hi (lo >= 1), par crible. Les nombres premiers <= sqrt(hi) suffisent."""
    if premiers is None:
        premiers = premiers_jusqua(isqrt(hi) + 1)
    larg = hi - lo
    reste = np.arange(lo, hi, dtype=np.int64)
    t = np.ones(larg, dtype=np.int64)
    petits = premiers[premiers <= larg]
    for p in petits.tolist():
        d = (-lo) % p
        idx = np.arange(d, larg, p)
        e = np.zeros(len(idx), dtype=np.int64)
        cur, sel = idx, np.arange(len(idx))
        while len(sel):
            reste[cur] //= p
            e[sel] += 1
            garde = reste[cur] % p == 0
            cur, sel = cur[garde], sel[garde]
        t[idx] *= e + 1
    grands = premiers[premiers > larg]
    if len(grands):
        d = (-lo) % grands
        ok = d < larg
        idx, pp = d[ok], grands[ok]
        while len(idx):                                           # un indice peut etre touche plusieurs fois
            u, prem = np.unique(idx, return_index=True)
            p1 = pp[prem]
            e = np.zeros(len(u), dtype=np.int64)
            cur, sel, pc = u, np.arange(len(u)), p1
            while len(sel):
                reste[cur] //= pc
                e[sel] += 1
                garde = reste[cur] % pc == 0
                cur, sel, pc = cur[garde], sel[garde], pc[garde]
            t[u] *= e + 1
            m = np.ones(len(idx), dtype=bool)
            m[prem] = False
            idx, pp = idx[m], pp[m]
    t[reste > 1] *= 2
    return t


def tau_jusqua(M):
    """tau(m) pour 0 <= m <= M (tau(0) = 0), tableau int32."""
    t = np.zeros(M + 1, dtype=np.int32)
    r = isqrt(M)
    for i in range(1, r + 1):
        t[i * i::i] += 2                                          # couples (i, j), j >= i, comptes deux fois
    k = np.arange(1, r + 1)
    t[k * k] -= 1                                                 # sauf le carre
    return t


# ------------------------------------------------------------------ morceaux de la formule

def terme_principal(N, H, lis):
    """J = integrale de eta(t) A(u(t)) dt, A(u) = u (ln u + 2 gamma - 1) + 1/4.
    Renvoie (partie entiere, partie fractionnaire). Developpement exact en delta :
    J = 1/4 + (ln N + 2 gamma - 1) N (1 + delta^2 m2) + 2 N (3/2 delta^2 m2 - delta^4 m4 / 12 + ...)."""
    Nd = Decimal(N)
    delta = Decimal(H) / (4 * Nd)
    m2, m4 = Decimal(lis.m2), Decimal(lis.m4)
    J = Decimal(1) / 4 + (Nd.ln() + 2 * GAMMA - 1) * Nd * (1 + delta ** 2 * m2)
    J += 2 * Nd * (Decimal(3) / 2 * delta ** 2 * m2 - delta ** 4 * m4 / 12)
    ent = int(J.to_integral_value(rounding="ROUND_FLOOR"))
    return ent, float(J - ent)


def fenetre(N, H, lis, premiers=None):
    """Correction exacte D(N) - S = somme tau(n) (1{n <= N} - v(n)). Renvoie (valeur, nombre d'entiers cribles)."""
    L = H / (4 * math.sqrt(N))
    demi = int(H / 2 + H * H / (16.0 * N)) + 2
    lo, hi = max(1, N - demi), N + demi + 1
    tau = tau_segment(lo, hi, premiers)
    n = np.arange(lo, hi, dtype=np.int64)
    ecart = (n - N).astype(np.float64)
    rn = np.sqrt(n.astype(LD)).astype(np.float64)
    tn = ecart / (L * (rn + math.sqrt(N)))
    # n <= N : 1 - v = cum(t_n) ; n > N : -v = -(1 - cum(t_n)) = -cum(-t_n) (eta paire)
    c = lis.cum(-np.abs(tn))                                      # masse au-dela de |t_n|
    val = np.where(n <= N, c, -c)
    val[np.abs(tn) >= 1.0] = 0.0
    return math.fsum((tau * val).tolist()), hi - lo


def phase_frac(N, m):
    """Partie fractionnaire de 2 sqrt(N m), m tableau d'entiers (N m peut depasser 2^64).
    Precision etendue 80 bits : erreur absolue ~ 2e-19 * 2 sqrt(N m)."""
    sN = np.sqrt(LD(N))
    x = 2 * sN * np.sqrt(m.astype(LD))
    return (x - np.floor(x)).astype(np.float64)


def somme_duale_directe(N, H, lis, M, tau=None, second=True, tranche=1 << 20):
    """Re somme_{m <= M} tau(m) W(m) e(2 sqrt(N m)), terme a terme.
    second = True ajoute le deuxieme terme du developpement de Hankel (l'article le jette).
    Renvoie (somme du terme dominant, somme du deuxieme terme)."""
    if tau is None:
        tau = tau_jusqua(M)
    L = H / (4 * math.sqrt(N))
    delta = H / (4.0 * N)
    c1 = N ** 0.25 / (2 * math.pi)
    c2 = -3.0 * N ** -0.25 / (32 * math.sqrt(2) * math.pi ** 2)
    s1, s2 = [], []
    for a in range(1, M + 1, tranche):
        b = min(M + 1, a + tranche)
        m = np.arange(a, b, dtype=np.int64)
        mf = m.astype(np.float64)
        fr = 2 * math.pi * phase_frac(N, m)
        F = lis.F(2 * L * np.sqrt(mf), delta)
        z = (1 - 1j) * F * (np.cos(fr) + 1j * np.sin(fr))
        t = tau[a:b]
        s1.append(float(np.sum(t * mf ** -0.75 * z.real)))
        if second:
            s2.append(float(np.sum(t * mf ** -1.25 * F.real * np.sin(fr - math.pi / 4))))
    return c1 * math.fsum(s1), c2 * math.fsum(s2)


def W_reel(N, H, lis, m):
    """W(m) pour m reel (tableau float64) : (1 - i) N^(1/4) / (2 pi m^(3/4)) F_delta(2 L sqrt(m))."""
    L = H / (4 * math.sqrt(N))
    return (1 - 1j) * (N ** 0.25 / (2 * math.pi)) * m ** -0.75 * lis.F(2 * L * np.sqrt(m), H / (4.0 * N))
