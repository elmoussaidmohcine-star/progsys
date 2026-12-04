# Recherche systematique, degre 2 et dependances non lineaires (rapports/recherche-generalisation.md, section 2).
# (a) Une cible est-elle un polynome de degre <= 2 sur F2 en les bits d'un jeu reduit de traits bon marche ?
#     Espace teste : 1, f_i, f_i f_j. Ajustement exact sur une partie des x, controle sur les x mis de cote.
# (b) Une cible est-elle une fonction QUELCONQUE de deux quantites (A mod 16, B mod 16) ?
#     On apprend la valeur majoritaire par case sur l'ajustement ; on mesure le taux de reussite sur le controle.
# Usage : python3 gen_recherche_quad.py        (environ 25 s)
import time
import numpy as np
from gen_commun import Table, echantillon, BaseF2, en_entier

ok = True


def verdict(nom, bon):
    global ok
    ok &= bool(bon)
    print(("OK     " if bon else "ERREUR ") + nom)


def jeu_reduit(tab):
    """liste (nom, tableau 0/1) : environ 120 bits choisis parmi ceux qui portent une information connue sur les premiers."""
    out = []

    def q(nom, k, bits):
        v = tab.q16[nom][k]
        for b in bits:
            out.append(("bit %d de %s (x/%d)" % (b, nom, k), (v >> b) & 1))

    def r(nom, bits):
        v = tab.racine[nom]
        for b in bits:
            out.append(("bit %d de %s" % (b, nom), ((v >> b) & 1).astype(np.uint8)))

    for nom in ("pi(x^(1/2))", "R = P1 - pi", "P2(sqrt x)", "#{omega=2, avec carre}"):
        r(nom, (0, 1))
    for nom in tab.racine:
        if nom.startswith("#{p^k") and nom.split("mod ")[1].rstrip("}") in ("3", "4", "5", "8"):
            r(nom, (0,))
    for k in (1, 2, 3, 4):
        q("F = S 2^omega", k, (1, 2))
    q("F = S 2^omega", 1, (3,))
    q("Fb = S mu^2 2^omega", 1, (1, 2, 3))
    for k in (1, 2):
        q("S (1 * 1)", k, (0, 1, 2))
    q("Q = S mu^2", 1, (0, 1))
    for nom in tab.q16:
        fam = tab.famille[nom]
        if fam == "S (classes)" and nom.split("[")[0] in ("S3", "S4", "S5", "S8"):
            q(nom, 1, (1, 2))
        if fam == "W (classes)" and nom.split("[")[0] in ("W3", "W4"):
            a, b = nom.split("[")[1].rstrip("]").split(",")
            if a <= b:
                q(nom, 1, (0, 1, 2))
        if fam == "W (classes)" and nom.split("[")[0] in ("W5", "W8"):
            a, b = nom.split("[")[1].rstrip("]").split(",")
            if int(a) <= int(b):
                q(nom, 1, (0, 1))
    for nom in ("G+(-3)", "G+(-4)", "G+(5)", "G+(8)"):
        q(nom, 1, (1, 2))
    for nom in ("Re G4(5)", "Im G4(5)"):
        q(nom, 1, (0, 1, 2))
    for nom in ("S (1 * -4)", "S (1 * -3)", "S (1 * 5)", "S (1 * 8)"):
        q(nom, 1, (0, 1))
    q("#{u^2+2v^2 <= y}", 1, (1, 2))
    q("#{u^2+uv+v^2 <= y}", 1, (1, 2))
    return out


def main():
    t0 = time.time()
    xs, n_train = echantillon()
    S = len(xs)
    tab = Table(xs)
    cible = {k: en_entier(v) for k, v in tab.cible.items() if k != "pi mod 3"}
    # controles de degre 2 exactement : produits de bits connus
    ca, cb, cc = (np.asarray(tab.cible[k]) for k in ("pi mod 2", "pi(x;4,1) mod 2", "pi(x;5,2) mod 2"))
    cible["produit a.b"] = en_entier(ca & cb)
    cible["e2(a, b, c)"] = en_entier((ca & cb) ^ (ca & cc) ^ (cb & cc))

    # ------------------------------------------------------------ (a) degre 2
    traits = jeu_reduit(tab)
    un = en_entier(np.ones(S, dtype=np.uint8))
    # base du degre 1 : on garde un sous-ensemble independant
    b1 = BaseF2(n_train)
    b1.ajoute(un)
    indep = []
    for nom, v in traits:
        e = en_entier(v)
        if b1.ajoute(e):
            indep.append((nom, e))
    r = len(indep)
    print("(a) jeu reduit : %d bits, dont %d independants sur l'ajustement ; %.0f s" % (len(traits), r, time.time() - t0))
    deg2 = ["produit a.b", "e2(a, b, c)"]
    principales = ["bit 1 de pi", "bit 1 de P1", "parite de P2", "parite de #{pq<=x}", "P_rr(5) mod 2", "bruit"]
    for nom in deg2 + principales:
        dans, vraie = b1.teste(cible[nom])
        verdict("[degre 1, jeu reduit] %-22s : hors de l'espace" % nom, not dans)
    for nom in ("pi mod 2", "pi(x;4,1) mod 2", "pi(x;5,2) mod 2", "bit1(P1) + P2", "bit1(pi) + P2", "bit1(pi) + #{pq}", "P_nn(5) mod 2", "P_egal(5) mod 2", "P_nn(16) mod 2"):
        dans, vraie = b1.teste(cible[nom])
        verdict("[degre 1, jeu reduit] %-22s : trouve, vrai sur le controle" % nom, dans and vraie)
    b2 = b1
    nb = 1 + r
    for i in range(r):
        ei = indep[i][1]
        for j in range(i + 1, r):
            b2.ajoute(ei & indep[j][1])
            nb += 1
    print("    degre 2 : %d monomes (1, f_i, f_i f_j), rang %d sur %d x d'ajustement ; %.0f s" % (nb, b2.rang, n_train, time.time() - t0))
    verdict("[degre 2] aucune relation fausse (vraie sur l'ajustement, fausse sur le controle) : %d" % b2.fausses, b2.fausses == 0)
    verdict("[degre 2] rang nettement inferieur au nombre de x d'ajustement", b2.rang < 0.5 * n_train)
    print("--- controles de degre 2 : a = pi mod 2, b = pi(x;4,1) mod 2, c = pi(x;5,2) mod 2 ; produit a.b et ab + ac + bc")
    for nom in deg2:
        dans, vraie = b2.teste(cible[nom])
        verdict("[degre 2] %-22s : trouve, vrai sur le controle" % nom, dans and vraie)
    print("--- cibles principales et controles negatifs")
    for nom in principales:
        dans, vraie = b2.teste(cible[nom])
        verdict("[degre 2] %-22s : hors de l'espace%s" % (nom, " (ajuste mais faux sur le controle !)" if dans else ""), not dans)

    # ------------------------------------------------------------ (b) fonction quelconque de deux quantites
    noms = [n for n in tab.q16 if tab.famille[n] in ("coeur", "S (classes)", "G reel", "G quartique", "formes", "poids n")
            and "[n=" not in n and "mod 12" not in n and "mod 13" not in n and "mod 16" not in n and "mod 7" not in n]
    noms += ["S (1 * 1)", "S (1 * -3)", "S (1 * -4)", "S (1 * 5)", "S (1 * 8)", "S (1 * -8)", "W4[3,3]", "W3[2,2]", "W5[2,3]", "W5[2,2]", "W8[3,5]"]
    vals = [(n, tab.q16[n][1].astype(np.int64)) for n in noms]
    vals += [("%s (x/2)" % n, tab.q16[n][2].astype(np.int64)) for n in ("F = S 2^omega", "S (1 * 1)", "Fb = S mu^2 2^omega")]
    vals += [(n, (tab.racine[n] % 16).astype(np.int64)) for n in ("pi(x^(1/2))", "R = P1 - pi", "P2(sqrt x)", "x mod 16")]
    m = len(vals)
    cibles_b = ["pi mod 2", "bit1(P1) + P2", "bit1(pi) + #{pq}", "bit 1 de pi", "parite de P2", "parite de #{pq<=x}", "bruit"]
    T = {c: np.asarray(tab.cible[c]).astype(np.int64) for c in cibles_b}
    meilleur = {c: (0.0, None) for c in cibles_b}
    # controle sur les x aleatoires seulement : dans une plage de x consecutifs, les quantites lentes sont constantes
    # et le taux de reussite n'y est pas une moyenne de tirages independants
    alea_te = np.arange(n_train + 8000, S)
    n_test = len(alea_te)
    for i in range(m):
        for j in range(i, m):
            cle = vals[i][1] * 16 + vals[j][1]
            ktr, kte = cle[:n_train], cle[alea_te]
            tot = np.bincount(ktr, minlength=256)
            for c in cibles_b:
                t = T[c]
                uns = np.bincount(ktr, weights=t[:n_train], minlength=256)
                pred = (2 * uns > tot).astype(np.int64)
                taux = float((pred[kte] == t[alea_te]).mean())
                if taux > meilleur[c][0]:
                    meilleur[c] = (taux, (vals[i][0], vals[j][0]))
    print("(b) %d quantites modulo 16, %d paires ; %d x de controle (aleatoires) ; %.0f s" % (m, m * (m + 1) // 2, n_test, time.time() - t0))
    for c in cibles_b[:3]:
        verdict("[fonction de 2 quantites] controle %-20s : taux %.4f avec %s" % (c, meilleur[c][0], meilleur[c][1]), meilleur[c][0] == 1.0)
    for c in cibles_b[3:]:
        verdict("[fonction de 2 quantites] %-20s : meilleur taux %.4f avec %s (hasard : 0.5 ; seuil 0.53)" % (c, meilleur[c][0], meilleur[c][1]), meilleur[c][0] < 0.53)
    print("duree : %.0f s" % (time.time() - t0))
    print("BILAN :", "OK" if ok else "ERREUR")


if __name__ == "__main__":
    main()
