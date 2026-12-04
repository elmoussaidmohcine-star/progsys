# Decompte des operations de l'algorithme de Li (arXiv 2609.29949) pour de grands N, SANS calcul
# numerique : on ne fait que le decoupage en blocs (le meme que li_etape_b.py) et on compte.
#
# Modele "article" : 1 par entier de la fenetre, 1 par bloc, 1 par terme isole, 1 par entree de table.
#   (L'article compte ainsi, a des facteurs polylogarithmiques pres.)
# Modele "degre" : un bloc coute d + 1 evaluations du poids, une cle de table coute d + 1 entrees.
# Reference : somme duale directe = M termes (tau(m) par crible), cout total H + M.
#
# Parametres libres optimises pour chaque N : H (donc M), et kappa dans le plafond de longueur
#   U_X = plus grand dyadique avec C_X U^11 <= kappa X     (section 6 de l'article : kappa = 1).
# Pour les grands M, les lignes a sont echantillonnees (grille geometrique, poids = largeur).
# Usage : python3 li_compte.py        (environ 1 minute)
import math
import sys
import time
from math import isqrt

import numpy as np

from li_commun import Lissage, note
from li_etape_b import A5MAX, C0_ARTICLE, c0_de_a5, compte, decoupe

DEGRE_REEL = 20


def lignes_echantillon(M, n=1200, plein=300):
    """Lignes a representatives et leurs poids (nombre de lignes representees)."""
    A = isqrt(M)
    if A <= plein + n:
        return np.arange(1, A + 1, dtype=np.int64), np.ones(A)
    bords = np.unique(np.concatenate((np.arange(1, plein + 1),
                                      np.geomspace(plein, A + 1, n).astype(np.int64))))
    bords[-1] = A + 1
    a = (bords[:-1] + bords[1:] - 1) // 2
    return a.astype(np.int64), (bords[1:] - bords[:-1]).astype(np.float64)


def cout_dual(N, M, kappa, c0=None, kmax=40, degre=None):
    """Cout de la somme duale acceleree. degre = None : modele article ; sinon modele degre."""
    lignes, poids = lignes_echantillon(M)
    suites = decoupe(N, M, c0, kappa, kmax, lignes)
    w = poids[np.searchsorted(lignes, suites[0])]
    c = compte(N, M, suites, w)
    f = 1 if degre is None else degre + 1
    c["cout"] = c["isoles"] + isqrt(M) + f * (c["nblocs"] + c["ntable"])
    return c


def M_de_H(N, H, c_coupure):
    return max(4, int(c_coupure * N / (H * H)))


def optimum(N, c_coupure, c0=None, degre=None, kappas=None, kmax=40):
    """Minimise H + cout_dual sur H et kappa. Renvoie un dictionnaire."""
    if kappas is None:
        kappas = [4.0 ** j for j in range(-3, 9)]
    best = None
    H0 = (2 * c_coupure * N) ** (1 / 3)                           # optimum de la somme directe
    for e in range(-8, 6):
        H = H0 * 1.35 ** e
        M = M_de_H(N, H, c_coupure)
        for kap in kappas:
            c = cout_dual(N, M, kap, c0, kmax, degre)
            tot = H + c["cout"]
            if best is None or tot < best["total"]:
                best = {"total": tot, "H": H, "M": M, "kappa": kap, "dual": c["cout"], "c": c}
    best["direct"] = 1.5 * H0                                     # H0 + c N / H0^2 = 1,5 H0
    return best


def pente(xs, ys):
    return float(np.polyfit(np.log(np.array(xs, dtype=float)), np.log(np.array(ys, dtype=float)), 1)[0])


def autotest():
    bilan = []
    t0 = time.time()
    c_g = 150.0            # coupure du lissage gaussien : M ~ 150 N / H^2 (mesure dans li_etape_a.py)

    # 0. l'echantillonnage des lignes reproduit le decompte complet
    N, M = 10 ** 16, 3 * 10 ** 7
    complet = compte(N, M, decoupe(N, M, None, 16.0, 40))
    ech = cout_dual(N, M, 16.0)
    r = (ech["nblocs"] + ech["isoles"]) / (complet["nblocs"] + complet["isoles"])
    note(bilan, "echantillonnage des lignes : blocs + isoles a 2 % pres du decompte complet", abs(r - 1) < 0.02,
         "rapport %.4f (%d lignes au lieu de %d)" % (r, len(lignes_echantillon(M)[0]), isqrt(M)))

    # 1. a (N, M) fixes sur la courbe d'equilibre de l'article M = N^(5/14) : cout dual accelere contre M
    print()
    print("    A. Somme duale seule, M = N^(5/14) (equilibre de l'article), meilleur kappa, modele article")
    print("       %6s %10s %10s %10s %10s %10s %7s %9s %9s" % ("N", "M", "paires", "blocs", "table", "dual acc.",
                                                           "K max", "acc./M", "N^(9/28)"))
    Ns, duals, Ms = [], [], []
    for e in range(8, 49, 4):
        N = 10 ** e
        M = int(N ** (5 / 14))
        best = None
        for kap in [4.0 ** j for j in range(-3, 9)]:
            c = cout_dual(N, M, kap)
            if best is None or c["cout"] < best["cout"]:
                best = c
        paires = 0.5 * M * math.log(M)
        Kmax = max(best["blocs"]) if best["blocs"] else 1
        print("       10^%-3d %10.2e %10.2e %10.2e %10.2e %10.2e %7d %9.2f %9.2e"
              % (e, M, paires, best["nblocs"] + best["isoles"], best["ntable"], best["cout"], Kmax,
                 best["cout"] / M, N ** (9 / 28)))
        Ns.append(N), duals.append(best["cout"]), Ms.append(M)
    p_bas = pente(Ns[:4], duals[:4])
    p_haut = pente(Ns[-5:], duals[-5:])
    # la formule (4) remplace M termes par (M/2) ln M couples : facteur ln M, cache dans le "o(1)"
    p_corr = pente(Ns[-5:], [d / math.log(M) for d, M in zip(duals[-5:], Ms[-5:])])
    print("       pente du cout dual accelere : %.4f (10^8..10^20), %.4f (10^32..10^48) ; article : 9/28 = %.4f ;"
          " M seul : 5/14 = %.4f" % (p_bas, p_haut, 9 / 28, 5 / 14))
    note(bilan, "a M = N^(5/14) : pente asymptotique du cout dual accelere < 5/14 (la table fait gagner un exposant)",
         p_haut < 5 / 14 - 0.01, "pente %.4f" % p_haut)
    note(bilan, "pente du cout dual divise par ln M (10^32..10^48) compatible avec 9/28 a 0,01 pres",
         abs(p_corr - 9 / 28) < 0.01, "pente brute %.4f, corrigee %.4f, 9/28 = %.4f" % (p_haut, p_corr, 9 / 28))
    croise = [e for e, d, M in zip(range(8, 49, 4), duals, Ms) if d < M]
    note(bilan, "le cout dual accelere reste > M (somme directe) jusqu'a 10^20 au moins", not croise or croise[0] > 20,
         "premier N de la grille ou acc. < M : " + ("10^%d" % croise[0] if croise else "aucun jusqu'a 10^48"))

    # 2. cout total optimise sur H : accelere contre direct
    for nom, degre in (("article (bloc = 1, entree de table = 1)", None),
                       ("degre (bloc = table = d + 1 = %d)" % (DEGRE_REEL + 1), DEGRE_REEL)):
        print()
        print("    B. Cout total optimise sur H et kappa, lissage gaussien (M = 150 N / H^2), modele " + nom)
        print("       %6s %10s %10s %10s %10s %8s %10s %10s %8s" % ("N", "direct", "accelere", "H", "M", "kappa",
                                                                "dual acc.", "table", "acc/dir"))
        Ns, acc, dire = [], [], []
        for e in range(8, 45, 4):
            N = 10 ** e
            b = optimum(N, c_g, degre=degre, kappas=[4.0 ** j for j in range(-3, 9, 2)] if degre else None)
            print("       10^%-3d %10.2e %10.2e %10.2e %10.2e %8.3g %10.2e %10.2e %8.2f"
                  % (e, b["direct"], b["total"], b["H"], b["M"], b["kappa"], b["dual"], b["c"]["ntable"],
                     b["total"] / b["direct"]))
            Ns.append(N), acc.append(b["total"]), dire.append(b["direct"])
        pa1, pa2, pd = pente(Ns[:4], acc[:4]), pente(Ns[-4:], acc[-4:]), pente(Ns, dire)
        print("       pentes : direct %.4f ; accelere %.4f (10^8..10^20), %.4f (10^32..10^44) ; 1/3 = 0.3333, 9/28 = 0.3214"
              % (pd, pa1, pa2))
        if degre is None:
            note(bilan, "modele article : aucun gain entre 10^8 et 10^20 (accelere >= direct)",
                 all(a >= d * 0.999 for a, d in zip(acc[:4], dire[:4])),
                 "rapports " + ", ".join("%.2f" % (a / d) for a, d in zip(acc[:4], dire[:4])))
            gain = [e for e, a, d in zip(range(8, 45, 4), acc, dire) if a < 0.95 * d]
            print("       premier N de la grille avec un gain > 5 % (modele article) : "
                  + ("10^%d" % gain[0] if gain else "aucun jusqu'a 10^44"))
        else:
            note(bilan, "modele degre : aucun gain jusqu'a 10^44", all(a >= d * 0.999 for a, d in zip(acc, dire)),
                 "rapport a 10^44 : %.2f" % (acc[-1] / dire[-1]))

    print()
    print("%d controles, %d erreurs, %.0f s" % (len(bilan), bilan.count(False), time.time() - t0))
    print("BILAN : " + ("OK" if all(bilan) else "ERREUR"))
    return all(bilan)


if __name__ == "__main__":
    sys.exit(0 if autotest() else 1)
