# Recherche systematique, degre 1 (rapports/recherche-generalisation.md, section 2).
# Question : une cible (bit 1 de pi(x), parite de P2(x), parite de #{pq <= x}, pi(x) mod 3) est-elle une
# combinaison lineaire sur F2 (resp. F3) des bits (resp. chiffres en base 3) de quantites bon marche ?
# Methode : algebre lineaire exacte sur un echantillon d'ajustement, puis controle sur des x mis de cote.
# Les identites connues doivent etre retrouvees par le meme code : ce sont les controles.
# Usage : python3 gen_recherche_lin.py        (environ 45 s)
import time
import numpy as np
from gen_commun import Table, echantillon, BaseF2, en_entier, traits_binaires, traits_racine

ok = True


def verdict(nom, bon):
    global ok
    ok &= bool(bon)
    print(("OK     " if bon else "ERREUR ") + nom)


def elimination_F3(M, n_train):
    """M : lignes = traits puis cibles, entrees dans F3 (int8). Echelonne les lignes en pivotant sur les colonnes < n_train.
    Renvoie le rang ; M est modifiee (les lignes suivantes sont reduites par les precedentes)."""
    rang = 0
    L = M.shape[0]
    for i in range(L):
        nz = np.flatnonzero(M[i, :n_train])
        if len(nz) == 0:
            continue
        c = nz[0]
        if M[i, c] == 2:
            M[i] = (2 * M[i]) % 3
        rang += 1
        coef = M[i + 1:, c].copy()
        idx = np.flatnonzero(coef) + i + 1
        if len(idx):
            M[idx] = (M[idx] - coef[idx - i - 1][:, None] * M[i][None, :]) % 3
    return rang


def main():
    t0 = time.time()
    xs, n_train = echantillon()
    S = len(xs)
    print("echantillon : %d x pour l'ajustement, %d x de controle (x <= 2 000 000 ; plages consecutives + aleatoires)" % (n_train, S - n_train))
    tab = Table(xs)

    # ------------------------------------------------------------ F2
    rac = traits_racine(tab)
    nouvelles = {"G quartique", "G reel", "W (classes)"}
    hors_quart = traits_binaires(tab, familles={f for f in set(tab.famille.values()) if f not in nouvelles})
    quart = traits_binaires(tab, familles=nouvelles)
    cible = {k: en_entier(v) for k, v in tab.cible.items() if k != "pi mod 3"}

    base = BaseF2(n_train)
    for nom, v in rac + hors_quart:
        base.ajoute(en_entier(v))
    n1 = len(rac) + len(hors_quart)
    print("etape 1 : %d traits binaires (bits 0..3 ; sans les familles W, G reel, G quartique), rang %d sur %d x ; %.0f s"
          % (n1, base.rang, n_train, time.time() - t0))
    verdict("aucune relation fausse (vraie sur l'ajustement, fausse sur le controle) : %d" % base.fausses, base.fausses == 0)
    verdict("rang nettement inferieur au nombre de x d'ajustement (sinon tout s'ajuste)", base.rang < 0.5 * n_train)

    def bilan(noms, attendu, etape):
        for nom in noms:
            dans, vraie = base.teste(cible[nom])
            etat = "dans l'espace, identite vraie sur le controle" if dans and vraie else (
                "dans l'espace sur l'ajustement mais FAUX sur le controle" if dans else "hors de l'espace")
            verdict("[%s] %-22s : %s (attendu : %s)" % (etape, nom, etat, "trouve" if attendu else "absent"), (dans and vraie) == attendu and not (dans and not vraie))

    controles = ["pi mod 2", "pi(x;4,1) mod 2", "pi(x;4,3) mod 2", "pi(x;3,1) mod 2", "pi(x;5,2) mod 2", "pi(x;7,3) mod 2",
                 "pi(x;8,5) mod 2", "bit1(P1) + P2", "bit1(pi) + P2", "bit1(pi) + #{pq}"]
    principales = ["bit 1 de pi", "bit 1 de P1", "parite de P2", "parite de #{pq<=x}"]
    quadr = ["P_nn(5) mod 2", "P_egal(5) mod 2", "P_nn(13) mod 2", "P_egal(13) mod 2", "P_nn(16) mod 2", "P_egal(16) mod 2"]
    print("--- controles : identites connues (doivent etre retrouvees)")
    bilan(controles, True, "etape 1")
    print("--- cibles principales")
    bilan(principales, False, "etape 1")
    print("--- bits quadratiques (paires de non-residus) : absents tant que les familles W et G manquent ; controles negatifs")
    bilan(quadr + ["P_rr(5) mod 2", "bruit"], False, "etape 1")

    for nom, v in quart:
        base.ajoute(en_entier(v))
    print("etape 2 : + %d traits des familles W (factorisations premieres entre elles, par classes), G reel, G quartique ; rang %d ; %.0f s"
          % (len(quart), base.rang, time.time() - t0))
    verdict("aucune relation fausse : %d" % base.fausses, base.fausses == 0)
    print("--- bits quadratiques : identite de la section 3 (doivent etre trouves)")
    bilan(quadr, True, "etape 2")
    print("--- cibles principales et controles negatifs")
    bilan(principales + ["P_rr(5) mod 2", "bruit"], False, "etape 2")
    rang_F2, n_F2 = base.rang, n1 + len(quart)

    # ------------------------------------------------------------ F3
    n_tr3, n_te3 = 9000, 4000
    sel = np.concatenate([np.arange(0, n_train)[:: max(1, n_train // n_tr3)][:n_tr3],
                          np.arange(n_train, S)[:: max(1, (S - n_train) // n_te3)][:n_te3]])
    lignes, noms = [np.ones(len(sel), dtype=np.int8)], ["1"]
    for nom, d in tab.q9.items():
        for k, v in d.items():
            if k > 4:
                continue
            v = v[sel]
            for ch in (v % 3, (v // 3) % 3):
                lignes.append(ch.astype(np.int8))
                lignes.append((ch * ch % 3).astype(np.int8))
    for nom in ("pi(x^(1/2))", "pi(x^(1/3))", "pi(x^(1/4))", "R = P1 - pi", "P2(sqrt x)"):
        v = tab.racine[nom][sel]
        for ch in (v % 3, (v // 3) % 3):
            lignes.append(ch.astype(np.int8))
            lignes.append((ch * ch % 3).astype(np.int8))
    n_traits = len(lignes)
    c3 = tab.controle9["S 3^omega [pas bon marche]"][1][sel]
    ctrl = [((c3 // 3) % 3).astype(np.int8)]
    t3 = (tab.cible["pi mod 3"][sel]).astype(np.int8)
    rng = np.random.default_rng(3)
    # sans le controle
    M = np.array(lignes + [t3, rng.integers(0, 3, len(sel)).astype(np.int8)], dtype=np.int8)
    rang = elimination_F3(M, n_tr3)
    r_cible, r_bruit = M[n_traits], M[n_traits + 1]
    print("F3 : %d traits (chiffres en base 3 de C mod 9 et leurs carres), rang %d sur %d x ; %.0f s" % (n_traits, rang, n_tr3, time.time() - t0))
    verdict("[F3] rang nettement inferieur au nombre de x", rang < 0.5 * n_tr3)
    verdict("[F3] pi mod 3 : hors de l'espace des quantites bon marche (attendu : absent)", r_cible[:n_tr3].any())
    verdict("[F3] bruit : hors de l'espace", r_bruit[:n_tr3].any())
    # avec le controle (somme a trois variables)
    M = np.array(lignes + ctrl + [t3], dtype=np.int8)
    elimination_F3(M, n_tr3)
    r = M[-1]
    verdict("[F3] controle : avec le chiffre 1 de S 3^omega (somme a trois variables), pi mod 3 est trouve et vrai sur le controle",
            not r[:n_tr3].any() and not r[n_tr3:].any())

    print("resume : F2 %d traits, rang %d, %d x d'ajustement ; F3 %d traits, rang %d, %d x" % (n_F2, rang_F2, n_train, n_traits, rang, n_tr3))
    print("duree : %.0f s" % (time.time() - t0))
    print("BILAN :", "OK" if ok else "ERREUR")


if __name__ == "__main__":
    main()
