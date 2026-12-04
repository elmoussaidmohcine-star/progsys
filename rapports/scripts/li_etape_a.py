# Etape A du prototype de Li (arXiv 2609.29949) : D(N) EXACT par la formule de Voronoi lissee,
# somme duale calculee TERME A TERME (aucune acceleration).
#   D(N) = arrondi( J + somme duale (m <= M) + fenetre )
# Controle : contre la marche sur l'enveloppe convexe (parite.py, routine D).
# Cout compte : (entiers cribles dans la fenetre) + (termes de la somme duale) = H + M,
# M = c N / H^2 : le minimum en H est en N^(1/3). L'etape A valide tout sauf l'acceleration.
# Usage : python3 li_etape_a.py        (environ 1 minute)
#         python3 li_etape_a.py N [H] [bosse|gauss]
import math
import random
import sys
import time

import numpy as np

from li_commun import (D_enveloppe, Lissage, fenetre, note, premiers_jusqua, somme_duale_directe,
                       terme_principal)

TOL = 1e-3            # borne visee pour la queue de la somme duale


def D_li_direct(N, H, lis, tol=TOL, premiers=None, second=False):
    """Renvoie (D(N) calcule, ecart du reel a l'entier, M, taille de fenetre, morceaux)."""
    M, xi = lis.coupure(N, H, tol)
    Je, Jf = terme_principal(N, H, lis)
    fen, nfen = fenetre(N, H, lis, premiers)
    d1, d2 = somme_duale_directe(N, H, lis, M, second=second)
    reel = Jf + fen + d1 + (d2 if second else 0.0)
    ent = round(reel)
    return Je + ent, reel - ent, M, nfen, (Jf, fen, d1, d2)


def H_optimal(N, lis, tol=TOL):
    """H qui minimise fenetre + M (recherche sur une grille geometrique)."""
    best = None
    h = max(8.0, N ** (1 / 3) / 4)
    while h < 400 * N ** (1 / 3) and h < N / 3:
        H = int(h)
        M, _ = lis.coupure(N, H, tol)
        c = H + M
        if best is None or c < best[0]:
            best = (c, H, M)
        h *= 1.12
    return best


def pente(xs, ys):
    lx, ly = np.log(np.array(xs, dtype=float)), np.log(np.array(ys, dtype=float))
    return float(np.polyfit(lx, ly, 1)[0])


def autotest():
    bilan = []
    t0 = time.time()
    random.seed(20261204)
    for genre in ("bosse", "gauss"):
        lis = Lissage(genre)
        print("=== lissage '%s' : m2 = %.6f" % (genre, lis.m2))

        # 1. exactitude sur beaucoup de N, H pris pres de l'optimum
        pire, nb, faux = 0.0, 0, 0
        liste = [10 ** k for k in range(4, 13)] + [10 ** k + 1 for k in range(4, 13)]
        liste += [random.randrange(10 ** 4, 10 ** 12) for _ in range(30)]
        liste += [random.randrange(10 ** 11, 10 ** 12) for _ in range(10)]
        liste += [k * k for k in (1000, 31623, 999983)] + [k * k - 1 for k in (1000, 31623, 999983)]
        for N in liste:
            _, H, M = H_optimal(N, lis)
            val, ecart, M, nf, _ = D_li_direct(N, H, lis)
            nb += 1
            faux += val != D_enveloppe(N)
            pire = max(pire, abs(ecart))
        note(bilan, "%d valeurs de N entre 10^4 et 10^12 : D(N) exact" % nb, faux == 0, "%d fausses" % faux)
        note(bilan, "reel avant arrondi a moins de 0,1 d'un entier", pire < 0.1, "pire ecart %.1e" % pire)

        # 2. H varie a N fixe : exactitude et cout H + M
        N = 10 ** 11 + 3
        ref = D_enveloppe(N)
        print("    N = %d : balayage de H (cout = fenetre + M)" % N)
        print("        %10s %10s %10s %12s %10s" % ("H", "fenetre", "M", "cout", "ecart"))
        ok = True
        couts = []
        for H in (1500, 4000, 10000, 25000, 60000, 150000, 400000, 1000000):
            val, ecart, M, nf, _ = D_li_direct(N, H, lis)
            ok &= val == ref and abs(ecart) < 0.1
            couts.append((H, nf + M))
            print("        %10d %10d %10d %12d %+10.1e" % (H, nf, M, nf + M, ecart))
        note(bilan, "exact pour les 8 valeurs de H", ok)
        cmin = min(couts, key=lambda c: c[1])
        note(bilan, "le cout est minimal a l'interieur (ni au plus petit H ni au plus grand)",
             cmin[0] not in (couts[0][0], couts[-1][0]), "minimum en H = %d" % cmin[0])
        # M H^2 / N doit etre a peu pres constant
        r = [lis.coupure(N, H, TOL)[0] * H * H / N for H in (4000, 25000, 150000, 1000000)]
        note(bilan, "M = c N / H^2 avec c lentement variable", max(r) / min(r) < 3,
             "c = " + ", ".join("%.0f" % v for v in r))

        # 3. exposant du cout optimal
        Ns = [10 ** k for k in range(8, 21, 2)]
        opt = [H_optimal(N, lis) for N in Ns]
        print("    cout optimal (modele) : " + ", ".join("10^%d: %.2e" % (k, o[0]) for k, o in zip(range(8, 21, 2), opt)))
        p = pente(Ns, [o[0] for o in opt])
        if genre == "gauss":
            note(bilan, "exposant du cout optimal H + M entre 10^8 et 10^20 proche de 1/3", abs(p - 1 / 3) < 0.02,
                 "pente %.4f" % p)
        else:
            # bosse de l'article : F decroit en exp(-sqrt(xi)), donc c croit comme (ln N)^4 a tolerance fixe
            note(bilan, "exposant apparent du cout optimal entre 10^8 et 10^20 : entre 1/3 et 0,40 (c croit en ln^4 N)",
                 1 / 3 < p < 0.40, "pente %.4f" % p)

        # 4. le reste de Hankel (l'article annonce < N^(-1/4) / 4 en gardant un seul terme)
        pire1 = pire2 = 0.0
        for N in (10 ** 8 + 1, 10 ** 10 + 7, 10 ** 12 + 39):
            _, H, _ = H_optimal(N, lis)
            ref = D_enveloppe(N)
            val, ecart, M, nf, (Jf, fen, d1, d2) = D_li_direct(N, H, lis, tol=1e-9, second=True)
            e1 = Jf + fen + d1 - (ref - (val - round(Jf + fen + d1 + d2)))
            pire1 = max(pire1, abs(e1) * N ** 0.25)
            pire2 = max(pire2, abs(e1 + d2))
        note(bilan, "un seul terme de Hankel : reste < N^(-1/4) / 4 (lemme 2)", pire1 < 0.25,
             "max de |reste| N^(1/4) = %.4f" % pire1)
        note(bilan, "avec le 2e terme de Hankel : reste absolu < 1e-7 (formule et calcul flottant justes)",
             pire2 < 1e-7, "max %.1e" % pire2)

    # 5. grandes valeurs
    lis = Lissage("gauss")
    for N in (10 ** 14 + 31, 10 ** 15 + 37, 10 ** 16 + 61):
        t1 = time.time()
        _, H, M = H_optimal(N, lis)
        val, ecart, M, nf, _ = D_li_direct(N, H, lis)
        note(bilan, "N = %d (gauss), H = %d, M = %d" % (N, H, M), val == D_enveloppe(N) and abs(ecart) < 0.1,
             "ecart %+.1e, %.1f s" % (ecart, time.time() - t1))
    lis = Lissage("bosse")
    N = 10 ** 14 + 31
    t1 = time.time()
    _, H, M = H_optimal(N, lis)
    val, ecart, M, nf, _ = D_li_direct(N, H, lis)
    note(bilan, "N = %d (bosse), H = %d, M = %d" % (N, H, M), val == D_enveloppe(N) and abs(ecart) < 0.1,
         "ecart %+.1e, %.1f s" % (ecart, time.time() - t1))

    print()
    print("%d controles, %d erreurs, %.0f s" % (len(bilan), bilan.count(False), time.time() - t0))
    print("BILAN : " + ("OK" if all(bilan) else "ERREUR"))
    return all(bilan)


if __name__ == "__main__":
    if len(sys.argv) == 1:
        sys.exit(0 if autotest() else 1)
    N = int(eval(sys.argv[1]))
    lis = Lissage(sys.argv[3] if len(sys.argv) > 3 else "gauss")
    H = int(eval(sys.argv[2])) if len(sys.argv) > 2 else H_optimal(N, lis)[1]
    t1 = time.time()
    val, ecart, M, nf, _ = D_li_direct(N, H, lis)
    print("N = %d, H = %d, M = %d, fenetre = %d" % (N, H, M, nf))
    print("D(N) = %d (ecart a l'entier %+.2e), %.1f s" % (val, ecart, time.time() - t1))
    ref = D_enveloppe(N)
    print("enveloppe convexe : %d  ->  %s" % (ref, "OK" if ref == val else "ERREUR"))
