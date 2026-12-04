# Recherche exhaustive "de structure" (rapports/recherche-generalisation.md, section 4).
# Pour un module q, la methode calcule exactement les entiers
#     W[a][b](x) = #{(u, v) premiers entre eux, uv <= x, u = a, v = b mod q}.
# Un entier n = P1...Pk (puissances de premiers distincts) de "type" m = {classes des Pi} contribue a W[a][b]
# par le nombre M[(a,b), m] de facons de couper m en deux parties de produits a et b. Donc
#     W[a][b](x) = somme_m M[(a,b), m] X_m(x),   X_m(x) = nombre de n <= x de type m   (inconnues).
# Toute combinaison entiere des W est une combinaison des X_m de coefficients dans le reseau L engendre par les lignes de M.
# Ce qu'on peut en lire modulo les puissances de 2 est decrit par le sature 2-adique L2 de L :
#   - parites accessibles = L2 mod 2 ;
#   - "deuxieme bit de pi" accessible  <=>  le vecteur (1 sur les types a un element, 0 ailleurs) est dans L2 mod 4.
# Calcul exact, types tronques a K composantes : la troncature ne peut que rendre plus de choses accessibles,
# donc un resultat negatif est rigoureux ; un resultat positif (parites de paires) est confirme par ailleurs.
# Usage : python3 gen_structure.py      (environ 30 s)
import sys
import time
from math import gcd
from itertools import combinations_with_replacement
import numpy as np

ok = True
P = (1 << 31) - 1


def verdict(nom, bon):
    global ok
    ok &= bool(bon)
    print(("OK     " if bon else "ERREUR ") + nom)


def matrice(q, K):
    G = [a for a in range(1, q) if gcd(a, q) == 1] if q > 2 else [1]
    types = []
    for k in range(1, K + 1):
        types += list(combinations_with_replacement(G, k))
    lignes = [(a, b) for i, a in enumerate(G) for b in G[i:]]          # W[a][b] = W[b][a]
    pos = {ab: i for i, ab in enumerate(lignes)}
    M = np.zeros((len(lignes), len(types)), dtype=np.int64)
    for j, m in enumerate(types):
        k = len(m)
        prod = [1] * (1 << k)
        for s in range(1, 1 << k):
            bas = (s & -s).bit_length() - 1
            prod[s] = prod[s & (s - 1)] * m[bas] % q
        plein = (1 << k) - 1
        for s in range(1 << k):
            a, b = prod[s], prod[plein ^ s]
            if a <= b:
                M[pos[(a, b)], j] += 1 if a < b else 1
            # (a > b) : meme ligne que (b, a), deja compte par le complementaire ; on ne compte que W[a][b], a <= b
        # W[a][a] recoit toutes les coupes (s et son complementaire), W[a][b], a < b, une sur deux : c'est bien W[a][b].
    return G, types, lignes, M


def lignes_independantes(M):
    """indices d'un sous-ensemble de lignes independantes sur Q (elimination modulo un grand premier)."""
    A = M % P
    garde, pivots = [], []
    for i in range(A.shape[0]):
        v = A[i].copy()
        for (c, w) in pivots:
            if v[c]:
                v = (v - v[c] * w) % P
        nz = np.flatnonzero(v)
        if len(nz):
            c = nz[0]
            w = (v * pow(int(v[c]), -1, P)) % P
            pivots.append((c, w))
            garde.append(i)
    return garde


def vers_entier(bits):
    return int.from_bytes(np.packbits(np.asarray(bits, dtype=np.uint8), bitorder="little").tobytes(), "little")


def dependance_F2(B):
    """masque (entier) d'un ensemble de lignes de B de somme nulle modulo 2, ou 0."""
    T = B.shape[1]
    masque = (1 << T) - 1
    base = {}
    for i in range(B.shape[0]):
        v = vers_entier(B[i] & 1) | (1 << (T + i))
        while True:
            t = v & masque
            if not t:
                return v >> T
            bas = t & -t
            if bas in base:
                v ^= base[bas]
            else:
                base[bas] = v
                break
    return 0


def sature_2(B):
    """sature 2-adique du reseau engendre par les lignes (independantes) de B. Renvoie (base, nombre de divisions par 2)."""
    B = B.copy()
    nb = 0
    while True:
        dep = dependance_F2(B)
        if not dep:
            return B, nb
        idx = [i for i in range(B.shape[0]) if dep >> i & 1]
        v = B[idx].sum(axis=0)
        assert not (v & 1).any() and v.any()
        B[idx[-1]] = v // 2
        nb += 1


class Espace:
    """espace des lignes de B modulo 2, avec expression des vecteurs dans la base des lignes."""

    def __init__(self, B):
        self.T = B.shape[1]
        self.r = B.shape[0]
        self.masque = (1 << self.T) - 1
        self.base = {}
        for i in range(self.r):
            v = vers_entier(B[i] & 1) | (1 << (self.T + i))
            v, bas = self.reduit(v)
            assert bas is not None
            self.base[bas] = v

    def reduit(self, v):
        while True:
            t = v & self.masque
            if not t:
                return v, None
            bas = t & -t
            if bas in self.base:
                v ^= self.base[bas]
            else:
                return v, bas

    def coordonnees(self, bits):
        """None si le vecteur 0/1 n'est pas dans l'espace, sinon la liste des indices de lignes de somme = bits (mod 2)."""
        v, bas = self.reduit(vers_entier(bits))
        if bas is not None:
            return None
        return [i for i in range(self.r) if (v >> (self.T + i)) & 1]


def sous_espace_support(B, colonnes_interdites):
    """base (lignes 0/1) du sous-espace de l'espace des lignes de B mod 2 forme des vecteurs nuls sur colonnes_interdites."""
    T = B.shape[1]
    ordre = np.concatenate([np.flatnonzero(colonnes_interdites), np.flatnonzero(~colonnes_interdites)])
    n_int = int(colonnes_interdites.sum())
    masque = (1 << n_int) - 1
    base, restes = {}, []
    for i in range(B.shape[0]):
        v = vers_entier((B[i] & 1)[ordre])
        while True:
            t = v & masque
            if not t:
                restes.append(v >> n_int)
                break
            bas = t & -t
            if bas in base:
                v ^= base[bas]
            else:
                base[bas] = v
                break
    libres = np.flatnonzero(~colonnes_interdites)
    out = []
    for v in restes:
        out.append([int(libres[j]) for j in range(len(libres)) if (v >> j) & 1])
    return out


def rang_F2(vecteurs, T):
    base = {}
    for bits in vecteurs:
        v = vers_entier(bits)
        while v:
            bas = v & -v
            if bas in base:
                v ^= base[bas]
            else:
                base[bas] = v
                break
    return len(base)


def caracteres_quadratiques(q, G):
    """les caracteres d'ordre 2 de (Z/q)*, comme dictionnaires classe -> +-1 (par enumeration des sous-groupes d'indice 2)."""
    # generateurs : on construit tous les morphismes vers {+-1} en les fixant sur une famille generatrice
    gens = []
    engendre = {1}
    for g in G:
        if g not in engendre:
            gens.append(g)
            nouveau = set(engendre)
            front = list(engendre)
            while front:
                a = front.pop()
                b = a * g % q
                if b not in nouveau:
                    nouveau.add(b)
                    front.append(b)
            # fermeture complete
            chg = True
            while chg:
                chg = False
                for a in list(nouveau):
                    for h in gens:
                        b = a * h % q
                        if b not in nouveau:
                            nouveau.add(b)
                            chg = True
            engendre = nouveau
    out = []
    for signes in range(1, 1 << len(gens)):
        val = {1: 1}
        front = [1]
        bon = True
        while front and bon:
            a = front.pop()
            for i, g in enumerate(gens):
                b = a * g % q
                s = val[a] * (-1 if signes >> i & 1 else 1)
                if b in val:
                    if val[b] != s:
                        bon = False
                        break
                else:
                    val[b] = s
                    front.append(b)
        if bon and len(val) == len(G):
            out.append(val)
    return out


def etude(q, K, detail=False):
    t0 = time.time()
    G, types, lignes, M = matrice(q, K)
    T = len(types)
    taille = np.array([len(m) for m in types])
    ind = lignes_independantes(M)
    B, nb_div = sature_2(M[ind])
    r = B.shape[0]
    # parites accessibles ne portant que sur les types a <= 1 puis <= 2 composantes
    E1 = sous_espace_support(B, taille > 1)
    E2 = sous_espace_support(B, taille > 2)
    esp = Espace(B)
    # 1. parites par classe
    bon1 = len(E1) == len(G)
    # 2. le deuxieme bit : le vecteur 1_S (types a un element) dans L2 modulo 4 ?
    cible = (taille == 1).astype(np.int64)
    c0 = esp.coordonnees(cible)
    deuxieme = None
    if c0 is not None:
        reste = (cible - B[c0].sum(axis=0)) if c0 else cible.copy()
        assert not (reste & 1).any()
        deuxieme = esp.coordonnees((reste // 2) & 1) is not None
    # deuxieme bit d'une seule classe : pour chaque classe c
    classe_seule = []
    for j in range(len(G)):
        cible = np.zeros(T, dtype=np.int64)
        cible[j] = 1
        c0 = esp.coordonnees(cible)
        if c0 is None:
            classe_seule.append(None)
            continue
        reste = cible - (B[c0].sum(axis=0) if c0 else 0)
        classe_seule.append(esp.coordonnees((reste // 2) & 1) is not None)
    # 3. parite de toutes les paires (P2), et paires "deux non-residus" pour chaque caractere quadratique
    paires = (taille == 2)
    P2 = esp.coordonnees(paires.astype(np.int64)) is not None
    quad_ok = []
    quad_vecteurs = []
    for psi in caracteres_quadratiques(q, G):
        v = np.array([1 if len(m) == 2 and psi[m[0]] == -1 and psi[m[1]] == -1 else 0 for m in types])
        quad_ok.append(esp.coordonnees(v) is not None)
        quad_vecteurs.append(v)
        for c in G:                                   # la meme chose, restreinte a n = c mod q
            vc = np.array([1 if len(m) == 2 and psi[m[0]] == -1 and psi[m[1]] == -1 and m[0] * m[1] % q == c else 0 for m in types])
            if vc.any():
                quad_vecteurs.append(vc)
                quad_ok.append(esp.coordonnees(vc) is not None)
    # dimension de E2 modulo E1, et dimension engendree par les paires "non-residus" (par classe de n)
    dimE2 = len(E2) - len(E1)
    # on retire les composantes sur les singletons (connues) avant de comparer
    rq = rang_F2([v[len(G):] for v in quad_vecteurs], T) if quad_vecteurs else 0
    print("q=%-3d K=%d : groupe d'ordre %d, %d types, rang %d, %d divisions par 2 ; parites par classe : %d ; "
          "parites de paires accessibles : dimension %d (dont engendrees par les paires de non-residus : %d) ; %.1f s"
          % (q, K, len(G), T, r, nb_div, len(E1), dimE2, rq, time.time() - t0))
    if detail:
        for v in E2:
            if any(len(types[j]) == 2 for j in v):
                print("      parite accessible : somme des X_m, m dans %s" % [types[j] for j in v])
    return dict(q=q, K=K, G=G, bon1=bon1, deuxieme=deuxieme, classe_seule=classe_seule, P2=P2, quad_ok=quad_ok, dimE2=dimE2, rq=rq)


def main():
    t0 = time.time()
    res = {}
    plan = [(3, 8), (3, 9), (4, 8), (5, 6), (5, 7), (8, 6), (8, 7), (7, 5), (7, 6), (12, 6), (13, 4), (13, 5), (16, 5), (15, 5),
            (24, 4), (24, 5), (17, 4), (40, 4), (21, 4), (60, 3)]
    for q, K in plan:
        res[(q, K)] = etude(q, K, detail=(q, K) in ((5, 6), (8, 6), (7, 5)))
    verdict("parites par classe : une par classe, pour tous les q", all(r["bon1"] for r in res.values()))
    verdict("deuxieme bit de la somme sur toutes les classes (pi mod 4) : inaccessible, pour tous les q",
            all(r["deuxieme"] is False for r in res.values()))
    verdict("deuxieme bit d'une seule classe : inaccessible, pour toutes les classes de tous les q",
            all(all(c is False for c in r["classe_seule"]) for r in res.values()))
    verdict("parite de P2 (toutes les paires) : inaccessible, pour tous les q", all(not r["P2"] for r in res.values()))
    verdict("parite des paires de non-residus (chaque caractere quadratique, au total et par classe de n) : accessible",
            all(all(r["quad_ok"]) for r in res.values()))
    stable = all(res[(q, K)]["dimE2"] == res[(q, K + 1)]["dimE2"] for (q, K) in res if (q, K + 1) in res)
    verdict("la dimension des parites de paires ne change pas quand K augmente (q = 3, 5, 7, 8, 13, 24 testes)", stable)
    egal = all(r["dimE2"] == r["rq"] for r in res.values())
    print(("OK     " if egal else "NOTE   ") + "les parites de paires accessibles sont exactement celles des paires de non-residus : %s" % egal)
    print("duree : %.0f s" % (time.time() - t0))
    print("BILAN :", "OK" if ok else "ERREUR")


if __name__ == "__main__":
    main()
