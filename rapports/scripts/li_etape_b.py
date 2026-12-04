# Etape B du prototype de Li (arXiv 2609.29949) : la somme duale par BLOCS et TABLE PARTAGEE.
#
#   somme_{m <= M} tau(m) T(m) = somme_{a <= sqrt(M)} [ 2 somme_{b = a}^{M/a} T(a b) - T(a^2) ],
#   T(m) = W(m) e(2 sqrt(N m))                                                    [formule (4)]
# Chaque ligne a est coupee en blocs b = B + k, 0 <= k < K, K puissance de deux.
# Sur un bloc : phase 2 sqrt(N a (B + K t)) = somme alpha_j t^j ; q_j = arrondi de alpha_j (j <= 4) ;
#   V(t) = phase - somme q_j t^j ; f(t) = W(a (B + K t)) e(V(t)) est lisse ;
#   somme du bloc = somme_i f(t_i) * Lambda_i(K ; q1 mod K, q2 mod K^2, q3 mod K^3, q4 mod K^4)
# ou t_i sont d + 1 noeuds de Tchebychev et
#   Lambda_i = somme_k l_i(k / K) e(somme_j q_j (k / K)^j),   l_i = polynomes de Lagrange des noeuds.
# Les Lambda_i sont une combinaison lineaire fixe des moments T_r de l'article (base de Lagrange au
# lieu de la base t^r : meme table, memes cles, meme taille, mais stable en double precision).
# La table est construite comme au lemme 10 : une transformee de Fourier en q1 par (q2, q3, q4),
# et seulement pour les residus q4 reellement demandes (section 6).
#
# Ecarts par rapport a l'article (voir rapports/recherche-li.md) :
#   - degre d fixe (20 par defaut) au lieu de O(log^2 N) ;
#   - condition de courbure |alpha_5| <= A5MAX au lieu de 2^20 N a K^10 <= B^9 ;
#   - plafond de longueur K <= KMAX (8 : au-dela la table ne tient pas en memoire) ;
#   - un seul jeu de tables pour toutes les couronnes (union des residus q4 demandes).
# Usage : python3 li_etape_b.py          (autotest, environ 1 minute 20)
#         python3 li_etape_b.py N [H]
import math
import sys
import time
from math import isqrt

import numpy as np
from numpy.polynomial import chebyshev as cheb

from li_commun import (D_enveloppe, LD, Lissage, W_reel, fenetre, note, phase_frac, somme_duale_directe,
                       terme_principal)

DEGRE = 20
A5MAX = 0.25
BIN = [1.0]
for _j in range(1, 30):
    BIN.append(BIN[-1] * (0.5 - (_j - 1)) / _j)                   # binomial(1/2, j)
NQUEUE = 14                                                       # alpha_5 ... alpha_18 gardes dans V


def c0_de_a5(a5max):
    """|alpha_5| = (7/128) sqrt(N a K^10 / B^9) <= a5max  <=>  c0 N a K^10 <= B^9."""
    return (7.0 / (128.0 * a5max)) ** 2


C0_ARTICLE = 2.0 ** 20                                            # condition (9) de l'article


# ------------------------------------------------------------------ decoupage en blocs

def plafonds(N, M, kappa, kmax):
    """Par couronne X = 2^s : exposant du plafond U_X, plus grand dyadique avec C_X U^11 <= kappa X,
    C_X = min(1, sqrt(N) X^(-3/2)) (section 6), limite a 2^kmax."""
    S = max(1, M.bit_length() + 1)
    u = np.zeros(S + 1, dtype=np.int64)
    for s in range(S + 1):
        X = 2.0 ** s
        C = min(1.0, math.sqrt(N) * X ** -1.5)
        u[s] = min(kmax, max(0, int(math.floor(math.log2(kappa * X / C) / 11))))
    return u


def decoupe(N, M, c0=None, kappa=1.0, kmax=3, lignes=None):
    """Decoupage glouton des lignes a <= b <= M/a en suites de blocs (lemme 9, theoreme 11).
    Un bloc (a, B, K) est permis si K <= U_X, 8K <= B, c0 N a K^10 <= B^9, et s'il reste dans la
    couronne et dans la ligne. K = 1 : terme isole.
    Renvoie les suites (a, B, k, n, s) : n blocs consecutifs de longueur 2^k a partir de B."""
    if c0 is None:
        c0 = c0_de_a5(A5MAX)
    a = np.arange(1, isqrt(M) + 1, dtype=np.int64) if lignes is None else np.asarray(lignes, dtype=np.int64)
    E = M // a
    B = a.copy()
    actif = B <= E
    logc = np.log(c0 * float(N) * a.astype(np.float64))
    ucap = plafonds(N, M, kappa, kmax)
    ln2 = math.log(2.0)
    sortie = []
    while True:
        idx = np.nonzero(actif)[0]
        if len(idx) == 0:
            break
        aa, BB = a[idx], B[idx]
        prod = aa * BB
        s = np.frexp(prod.astype(np.float64))[1].astype(np.int64) - 1
        s = np.where(np.left_shift(np.int64(1), s) > prod, s - 1, s)
        s = np.where(np.left_shift(np.int64(1), s + 1) <= prod, s + 1, s)
        fin_couronne = -((-np.left_shift(np.int64(1), s + 1)) // aa)
        coupe = np.minimum(E[idx] + 1, fin_couronne)
        Bf = BB.astype(np.float64)
        kb = np.floor(np.log2(Bf / 8.0) + 1e-12).astype(np.int64)
        kc = np.floor((9.0 * np.log(Bf) - logc[idx]) / (10.0 * ln2)).astype(np.int64)
        us = ucap[s]
        k = np.maximum(np.minimum(us, np.minimum(kb, kc)), 0)
        place = coupe - BB
        k = np.minimum(k, np.frexp(place.astype(np.float64))[1].astype(np.int64) - 1)
        K = np.left_shift(np.int64(1), k)
        seuil = np.maximum(8.0 * 2.0 ** (k + 1), np.exp((logc[idx] + 10.0 * (k + 1) * ln2) / 9.0))
        seuil = np.where(k + 1 <= us, np.ceil(seuil), 4.0e18).astype(np.int64)
        cible = np.minimum(seuil, coupe)
        n = np.where(cible > BB, -((-(cible - BB)) // K), 1)
        n = np.maximum(np.minimum(n, place // K), 1)
        sortie.append((aa, BB, k, n, s))
        B[idx] = BB + n * K
        actif[idx] = B[idx] <= E[idx]
    return tuple(np.concatenate([x[i] for x in sortie]) for i in range(5))


def alpha4_max(N, a, B, k):
    """|alpha_4| au debut d'une suite : (5/64) sqrt(N a) B^(-7/2) K^4."""
    return (5.0 / 64.0) * np.sqrt(float(N) * a) * B.astype(np.float64) ** -3.5 * 16.0 ** k


def compte(N, M, suites, poids=None):
    """Decompte au sens de l'article : 1 par bloc, 1 par terme isole, 1 par entree de table.
    Table pour K : K^6 * (nombre de residus q4 possibles), residus = entiers de -max|alpha_4| a 0."""
    a, B, k, n, s = suites
    w = np.ones(len(a)) if poids is None else poids
    res = {"isoles": float(np.sum((n * w)[k == 0])), "blocs": {}, "table": {}, "nq4": {}}
    for kk in range(1, int(k.max()) + 1 if len(k) else 1):
        sel = k == kk
        if not sel.any():
            continue
        K = 1 << kk
        res["blocs"][K] = float(np.sum((n * w)[sel]))
        nq = min(K ** 4, int(math.floor(float(alpha4_max(N, a[sel], B[sel], kk).max()))) + 2)
        res["nq4"][K] = nq
        res["table"][K] = float(K ** 6 * nq)
    res["nblocs"] = sum(res["blocs"].values())
    res["ntable"] = sum(res["table"].values())
    res["total"] = res["isoles"] + res["nblocs"] + res["ntable"]
    return res


# ------------------------------------------------------------------ table partagee

def noeuds_tcheb(d):
    return (np.cos(math.pi * (np.arange(d + 1) + 0.5) / (d + 1)) + 1) / 2


def lagrange_aux_points(noeuds, pts):
    """Matrice L[p, i] = l_i(pts[p]) (passage par la base de Tchebychev, bien conditionnee)."""
    d = len(noeuds) - 1
    return cheb.chebvander(2 * pts - 1, d) @ np.linalg.inv(cheb.chebvander(2 * noeuds - 1, d))


def construit_table(K, Q4, noeuds):
    """Lambda[i4, q3, q2, q1, i] pour q4 = Q4[i4], 0 <= qj < K^j.
    Pour chaque (q4, q3, q2) : vecteur v_k = l_i(k/K) e(q2 k^2/K^2 + q3 k^3/K^3 + q4 k^4/K^4),
    puis transformee de Fourier (signe +) en k, qui donne les K valeurs de q1 (lemme 10)."""
    k = np.arange(K, dtype=np.int64)
    Lg = lagrange_aux_points(noeuds, k / K)                       # (K, d+1)
    K4 = K ** 4
    q2 = np.arange(K ** 2, dtype=np.int64)[None, :, None]
    q3 = np.arange(K ** 3, dtype=np.int64)[:, None, None]
    kk = k[None, None, :]
    base = (q2 * (kk ** 2 % K4) * K ** 2 + q3 * (kk ** 3 % K4) * K) % K4       # (K^3, K^2, K)
    T = np.empty((len(Q4), K ** 3, K ** 2, K, len(noeuds)), dtype=np.complex128)
    for i4, q4 in enumerate(Q4):
        num = (base + int(q4) * (kk ** 4 % K4)) % K4
        e = np.exp((2j * math.pi / K4) * num)
        v = e[..., None] * Lg[None, None, :, :]                   # (K^3, K^2, K[k], d+1)
        T[i4] = np.fft.ifft(v, axis=2) * K                        # somme_k v_k e(+ q1 k / K)
    return T


# ------------------------------------------------------------------ evaluation des blocs

def cles_et_restes(N, a, B, K):
    """Pour chaque bloc : residus (q1 mod K, ..., q4 mod K^4), parties fractionnaires de alpha_0..4,
    coefficients alpha_5.. de la queue. Les alpha_j, j <= 4, sont calcules en precision etendue."""
    P = np.sqrt(LD(N)) * np.sqrt((a * B).astype(LD))
    r = LD(K) / B.astype(LD)
    al = [2 * P, P * r, -P * r * r / 4, P * r ** 3 / 8, -5 * P * r ** 4 / 64]
    frac = [(al[0] - np.floor(al[0])).astype(np.float64)]
    cles = []
    for j in range(1, 5):
        q = np.rint(al[j])
        frac.append((al[j] - q).astype(np.float64))
        cles.append(np.mod(q.astype(np.int64), K ** j))
    Pf, rf = P.astype(np.float64), r.astype(np.float64)
    queue = [2 * Pf * BIN[j] * rf ** j for j in range(5, 5 + NQUEUE)]
    return cles, frac, queue


def somme_blocs(N, H, lis, a, B, K, noeuds, table, Q4, tranche=150000):
    """Somme sur les blocs (a, B, K) de S(a, B, K), par la table. Renvoie un complexe."""
    tot = 0j
    for i0 in range(0, len(a), tranche):
        aa, BB = a[i0:i0 + tranche], B[i0:i0 + tranche]
        cles, frac, queue = cles_et_restes(N, aa, BB, K)
        t = noeuds[None, :]
        V = np.zeros((len(aa), len(noeuds)))
        for c in reversed(frac + queue):
            V = V * t + c[:, None]
        m = aa[:, None] * (BB[:, None] + K * t)
        f = W_reel(N, H, lis, m) * np.exp(2j * math.pi * V)
        i4 = np.searchsorted(Q4, cles[3])
        lam = table[i4, cles[2], cles[1], cles[0]]
        tot += complex(np.sum(f * lam))
    return tot


def T_direct(N, H, lis, m):
    """T(m) = W(m) e(2 sqrt(N m)) pour un tableau d'entiers m."""
    fr = 2 * math.pi * phase_frac(N, m)
    return W_reel(N, H, lis, m.astype(np.float64)) * (np.cos(fr) + 1j * np.sin(fr))


def deplie(a, B, n, K):
    """Deplie des suites (a, B, n) en blocs individuels (a, B + i K)."""
    rep = np.repeat(np.arange(len(a)), n)
    debut = np.cumsum(n) - n
    rang = np.arange(len(rep)) - debut[rep]
    return a[rep], B[rep] + rang * K


def somme_duale_blocs(N, H, lis, M, kmax=3, kappa=1.0, c0=None, degre=DEGRE, controle=0):
    """Re somme_{m <= M} tau(m) T(m) par blocs et table. Renvoie (valeur, decompte)."""
    a, B, k, n, s = decoupe(N, M, c0, kappa, kmax)
    noeuds = noeuds_tcheb(degre)
    tot = 0j
    dec = {"isoles": 0, "blocs": {}, "table": {}, "nq4": {}, "pire": 0.0}
    sel = k == 0
    aa, bb = deplie(a[sel], B[sel], n[sel], 1)
    dec["isoles"] = len(aa)
    for i0 in range(0, len(aa), 1 << 20):
        tot += complex(np.sum(T_direct(N, H, lis, aa[i0:i0 + (1 << 20)] * bb[i0:i0 + (1 << 20)])))
    for kk in range(1, int(k.max()) + 1 if len(k) else 1):
        sel = k == kk
        if not sel.any():
            continue
        K = 1 << kk
        aa, BB = deplie(a[sel], B[sel], n[sel], K)
        q4 = np.zeros(0, dtype=np.int64)                          # passe 1 : residus q4 demandes
        for i0 in range(0, len(aa), 1 << 20):
            P = np.sqrt(LD(N)) * np.sqrt((aa[i0:i0 + (1 << 20)] * BB[i0:i0 + (1 << 20)]).astype(LD))
            r = LD(K) / BB[i0:i0 + (1 << 20)].astype(LD)
            q = np.mod(np.rint(-5 * P * r ** 4 / 64).astype(np.int64), K ** 4)
            q4 = np.union1d(q4, q)
        table = construit_table(K, q4, noeuds)
        dec["blocs"][K] = len(aa)
        dec["nq4"][K] = len(q4)
        dec["table"][K] = K ** 6 * len(q4)
        tot += somme_blocs(N, H, lis, aa, BB, K, noeuds, table, q4)
        if controle:                                              # quelques blocs refaits terme a terme
            rng = np.random.default_rng(1)
            for i in rng.integers(0, len(aa), size=min(controle, len(aa))):
                d = complex(np.sum(T_direct(N, H, lis, aa[i] * (BB[i] + np.arange(K, dtype=np.int64)))))
                t = somme_blocs(N, H, lis, aa[i:i + 1], BB[i:i + 1], K, noeuds, table, q4)
                dec["pire"] = max(dec["pire"], abs(d - t))
        del table
    carres = np.arange(1, isqrt(M) + 1, dtype=np.int64)
    diag = complex(np.sum(T_direct(N, H, lis, carres * carres)))
    dec["diag"] = len(carres)
    dec["nblocs"] = sum(dec["blocs"].values())
    dec["ntable"] = sum(dec["table"].values())
    dec["total"] = dec["isoles"] + dec["nblocs"] + dec["ntable"] + dec["diag"]
    dec["paires"] = int(np.sum(n * np.left_shift(np.int64(1), k)))
    return (2 * tot - diag).real, dec


def D_li_blocs(N, H, lis, tol=1e-3, kmax=3, kappa=1.0, c0=None, degre=DEGRE, controle=0):
    M, _ = lis.coupure(N, H, tol)
    Je, Jf = terme_principal(N, H, lis)
    fen, nfen = fenetre(N, H, lis)
    dual, dec = somme_duale_blocs(N, H, lis, M, kmax, kappa, c0, degre, controle)
    reel = Jf + fen + dual
    ent = round(reel)
    dec["M"], dec["fenetre"] = M, nfen
    return Je + ent, reel - ent, dec


def ligne_decompte(dec):
    b = " ".join("K=%d:%d" % (K, v) for K, v in sorted(dec["blocs"].items()))
    q = " ".join("K=%d:%d" % (K, v) for K, v in sorted(dec["nq4"].items()))
    return ("M = %d ; paires (a, b) = %d ; isoles = %d ; blocs [%s] ; residus q4 [%s] ; table = %d"
            % (dec["M"], dec["paires"], dec["isoles"], b, q, dec["ntable"]))


def autotest():
    bilan = []
    t0 = time.time()
    lis = Lissage("gauss")

    # 1. le decoupage couvre chaque couple (a, b) une fois et une seule
    N, M = 10 ** 10, 30000
    a, B, k, n, s = decoupe(N, M, kmax=3)
    vu = {}
    ok = True
    for ai, Bi, ki, ni in zip(a.tolist(), B.tolist(), k.tolist(), n.tolist()):
        for b in range(Bi, Bi + ni * (1 << ki)):
            vu[(ai, b)] = vu.get((ai, b), 0) + 1
        if ki > 0:
            ok &= 8 * (1 << ki) <= Bi and ai * (Bi + ni * (1 << ki) - 1) <= M
    attendu = sum(M // x - x + 1 for x in range(1, isqrt(M) + 1))
    note(bilan, "decoupage : chaque couple a <= b, ab <= M couvert une fois", ok and len(vu) == attendu
         and set(vu.values()) == {1}, "%d couples" % attendu)

    # 2. la table : periodicite en q_j mod K^j et accord avec la somme directe des moments
    K = 4
    noeuds = noeuds_tcheb(DEGRE)
    tab = construit_table(K, np.array([0, 3, 255]), noeuds)
    Lg = lagrange_aux_points(noeuds, np.arange(K) / K)
    pire = 0.0
    rng = np.random.default_rng(5)
    for _ in range(200):
        q = [int(rng.integers(0, K ** j)) for j in (1, 2, 3)] + [int(rng.choice([0, 3, 255]))]
        gros = [q[j] + int(rng.integers(-5, 5)) * K ** (j + 1) for j in range(4)]       # meme cle mod K^j
        kk = np.arange(K)
        direct = Lg.T @ np.exp(2j * math.pi * sum(gros[j] * (kk / K) ** (j + 1) for j in range(4)))
        pire = max(pire, float(np.abs(direct - tab[[0, 3, 255].index(q[3]), q[2], q[1], q[0]]).max()))
    note(bilan, "table (transformee de Fourier en q1) = moments directs, cles prises modulo K^j", pire < 1e-9,
         "ecart max %.1e" % pire)

    # 3. D(N) exact par blocs, plusieurs N, K <= 8
    garde = {}
    print("    D(N) par blocs et table (lissage gaussien, degre %d, |alpha_5| <= %.2f, K <= 8)" % (DEGRE, A5MAX))
    for N, H in ((10 ** 8 + 7, 300), (10 ** 9 + 9, 800), (10 ** 10 + 19, 1500), (10 ** 11 + 3, 4000),
                 (10 ** 12 + 39, 12000)):
        t1 = time.time()
        val, ecart, dec = D_li_blocs(N, H, lis, controle=200)
        garde[N] = dec
        ref = D_enveloppe(N)
        note(bilan, "N = %d, H = %d : D(N) exact par blocs" % (N, H), val == ref and abs(ecart) < 0.1,
             "ecart %+.1e ; pire bloc %.1e ; %.1f s" % (ecart, dec["pire"], time.time() - t1))
        print("        " + ligne_decompte(dec))
        direct = dec["M"]
        print("        somme duale : directe = %d termes ; par blocs = %d operations (rapport %.2f)"
              % (direct, dec["total"], dec["total"] / direct))

    # 4. meme calcul avec la bosse de l'article et avec la constante de courbure de l'article
    lisb = Lissage("bosse")
    N, H = 10 ** 10 + 19, 6000
    val, ecart, dec = D_li_blocs(N, H, lisb, controle=200)
    note(bilan, "N = %d, bosse de l'article : exact" % N, val == D_enveloppe(N) and abs(ecart) < 0.1,
         "ecart %+.1e ; pire bloc %.1e" % (ecart, dec["pire"]))
    print("        " + ligne_decompte(dec))
    val, ecart, dec3 = D_li_blocs(N, H, lisb, kappa=300.0, degre=28, controle=200)
    note(bilan, "idem avec plafond releve (kappa = 300, blocs K = 8, degre 28) : exact", val == D_enveloppe(N)
         and abs(ecart) < 0.1, "ecart %+.1e ; pire bloc %.1e" % (ecart, dec3["pire"]))
    print("        " + ligne_decompte(dec3))
    print("        somme duale : directe = %d termes ; par blocs = %d operations (rapport %.2f)"
          % (dec3["M"], dec3["total"], dec3["total"] / dec3["M"]))
    val, ecart, dec2 = D_li_blocs(N, H, lisb, c0=C0_ARTICLE, controle=200)
    note(bilan, "idem avec la courbure de l'article (2^20 N a K^10 <= B^9) : exact", val == D_enveloppe(N)
         and abs(ecart) < 0.1, "ecart %+.1e ; pire bloc %.1e" % (ecart, dec2["pire"]))
    print("        " + ligne_decompte(dec2))
    note(bilan, "la constante 2^20 de l'article donne plus de termes isoles et de blocs courts",
         dec2["isoles"] > dec["isoles"] and dec2["nblocs"] > dec["nblocs"],
         "isoles %d contre %d ; blocs %d contre %d" % (dec2["isoles"], dec["isoles"], dec2["nblocs"], dec["nblocs"]))

    # 5. le decompte modele (residus q4 = entiers de -max|alpha_4| a 0) borne bien le decompte reel
    N, H = 10 ** 11 + 3, 4000
    M, _ = lis.coupure(N, H, 1e-3)
    mod = compte(N, M, decoupe(N, M, kmax=3))
    dec = garde[N]
    ok = all(mod["nq4"][K] >= dec["nq4"][K] for K in dec["nq4"]) and mod["nblocs"] == dec["nblocs"]
    note(bilan, "decompte modele (li_compte.py) coherent avec le decompte reel", ok,
         "residus q4 modele %s, reel %s" % (mod["nq4"], dec["nq4"]))

    # 5 bis. valeurs de N au hasard
    import random
    random.seed(4122026)
    faux, pire = 0, 0.0
    for _ in range(10):
        N = random.randrange(10 ** 7, 10 ** 10)
        H = int(0.6 * N ** (1 / 3))
        val, ecart, dec = D_li_blocs(N, H, lis)
        faux += val != D_enveloppe(N)
        pire = max(pire, abs(ecart))
    note(bilan, "10 valeurs de N au hasard entre 10^7 et 10^10, H = 0,6 N^(1/3) : exact par blocs", faux == 0
         and pire < 0.1, "%d fausses, pire ecart %.1e" % (faux, pire))

    # 5 ter. au H et au plafond qui minimisent le cout accelere (modele article, K <= 8) : calcul reel
    from li_compte import optimum, pente
    print("    Calcul reel au meilleur reglage du modele article (K <= 8), lissage gaussien")
    print("        %8s %9s %9s %7s %10s %10s %10s %8s" % ("N", "H", "M", "kappa", "dual acc.", "total acc.",
                                                        "direct opt.", "rapport"))
    Ns, acc, dire, ok = [], [], [], True
    for e in (8, 10, 12, 14, 16):
        N = 10 ** e + 39
        b = optimum(N, 150.0, kmax=3, kappas=[4.0, 64.0, 256.0, 4096.0])
        H = int(b["H"])
        val, ecart, dec = D_li_blocs(N, H, lis, kappa=b["kappa"], degre=28)
        ok &= val == D_enveloppe(N) and abs(ecart) < 0.1
        tot = dec["fenetre"] + dec["total"]
        print("        10^%-5d %9d %9d %7.3g %10d %10d %10d %8.2f" % (e, H, dec["M"], b["kappa"], dec["total"], tot,
                                                                   b["direct"], tot / b["direct"]))
        Ns.append(N), acc.append(tot), dire.append(b["direct"])
    pa, pd = pente(Ns, acc), pente(Ns, dire)
    note(bilan, "ces 5 calculs (10^8 a 10^16) sont exacts", ok)
    note(bilan, "cout accelere reel >= cout direct optimal pour ces 5 valeurs",
         all(x >= y for x, y in zip(acc, dire)), "pentes mesurees : accelere %.4f, direct %.4f (1/3 = 0.3333,"
         " 9/28 = 0.3214)" % (pa, pd))

    # 6. blocs longs isoles (K = 64 a 1024), cle calculee directement : la courbure est necessaire
    N, H = 10 ** 16 + 61, 2 * 10 ** 5
    pires = {}
    for K, degre in ((64, 28), (256, 28), (1024, 28)):
        noeuds = noeuds_tcheb(degre)
        Lg = lagrange_aux_points(noeuds, np.arange(K) / K)
        p = 0.0
        for a1, B1 in ((200, 50000), (17, 30011), (333, 81234)):
            aa, BB = np.array([a1], dtype=np.int64), np.array([B1], dtype=np.int64)
            cles, frac, queue = cles_et_restes(N, aa, BB, K)
            kk = np.arange(K)
            q = [int(c[0]) for c in cles]
            ph = np.array([sum(q[j] * x ** (j + 1) * K ** (3 - j) for j in range(4)) % K ** 4
                           for x in range(K)], dtype=np.float64)  # entiers Python : pas de debordement
            lam = Lg.T @ np.exp(2j * math.pi * ph / K ** 4)       # la ligne de table de cette cle
            t = noeuds
            V = np.zeros(len(t))
            for c in reversed(frac + queue):
                V = V * t + c[0]
            f = W_reel(N, H, lis, a1 * (B1 + K * t)) * np.exp(2j * math.pi * V)
            direct = complex(np.sum(T_direct(N, H, lis, a1 * (B1 + kk.astype(np.int64)))))
            ref_abs = float(np.sum(np.abs(T_direct(N, H, lis, a1 * (B1 + kk.astype(np.int64))))))
            p = max(p, abs(direct - complex(np.dot(f, lam))) / ref_abs)
        pires[K] = p
    a5 = [7 / 128 * math.sqrt(N * 333 * K ** 10 / 81234 ** 9) for K in (64, 256, 1024)]
    note(bilan, "blocs isoles K = 64 et 256 (|alpha_5| <= %.2f) : table = somme directe" % a5[1],
         pires[64] < 1e-6 and pires[256] < 1e-6, "erreurs relatives %.1e, %.1e (limite : phase en flottants 80 bits)"
         % (pires[64], pires[256]))
    note(bilan, "bloc K = 1024 (|alpha_5| ~ %.0f, courbure violee) : la reconstruction echoue" % a5[2],
         pires[1024] > 1e-3, "erreur relative %.1e" % pires[1024])

    print()
    print("%d controles, %d erreurs, %.0f s" % (len(bilan), bilan.count(False), time.time() - t0))
    print("BILAN : " + ("OK" if all(bilan) else "ERREUR"))
    return all(bilan)


if __name__ == "__main__":
    if len(sys.argv) == 1:
        sys.exit(0 if autotest() else 1)
    N = int(eval(sys.argv[1]))
    lis = Lissage("gauss")
    H = int(eval(sys.argv[2])) if len(sys.argv) > 2 else int(2 * N ** (1 / 3))
    t1 = time.time()
    val, ecart, dec = D_li_blocs(N, H, lis, controle=100)
    print("N = %d, H = %d" % (N, H))
    print(ligne_decompte(dec))
    print("D(N) = %d (ecart a l'entier %+.2e, pire bloc %.1e), %.1f s" % (val, ecart, dec["pire"], time.time() - t1))
    ref = D_enveloppe(N)
    print("enveloppe convexe : %d  ->  %s" % (ref, "OK" if ref == val else "ERREUR"))
