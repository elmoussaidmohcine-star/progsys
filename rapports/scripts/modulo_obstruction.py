# Obstruction (rapports/recherche-modulo.md, section 5) : dans la famille "hyperbole a deux
# variables avec poids periodiques", seul le nombre premier 2 est accessible.
# Enonce teste. Soit h : (Z/q)* x (Z/q)* -> Z/l et H(n) = somme_{ab = n} h(a, b).
# Si H(n) = 0 mod l pour tout n sans facteur carre ayant 2 ou 3 facteurs premiers (premiers a q),
# alors, pour l impair, H(p) = 0 mod l pour tout premier p : aucune information sur les premiers.
# Pour l = 2 il reste des solutions avec H(p) non nul.
# On resout le systeme lineaire sur Z/l pour de petits q (toutes les classes d'unites contiennent
# des premiers, par Dirichlet, donc les contraintes portent sur toutes les classes).
# Usage : python3 modulo_obstruction.py
from math import gcd
from itertools import combinations_with_replacement, combinations


def noyau(lignes, n, l):
    """Base du noyau d'un systeme lineaire homogene sur Z/l (l premier)."""
    M = [r[:] for r in lignes]
    pivots, rang = [], 0
    for c in range(n):
        piv = next((i for i in range(rang, len(M)) if M[i][c] % l), None)
        if piv is None:
            continue
        M[rang], M[piv] = M[piv], M[rang]
        inv = pow(M[rang][c], -1, l)
        M[rang] = [v * inv % l for v in M[rang]]
        for i in range(len(M)):
            if i != rang and M[i][c] % l:
                f = M[i][c]
                M[i] = [(a - f * b) % l for a, b in zip(M[i], M[rang])]
        pivots.append(c)
        rang += 1
    base = []
    for c in range(n):
        if c in pivots:
            continue
        v = [0] * n
        v[c] = 1
        for i, pc in enumerate(pivots):
            v[pc] = (-M[i][c]) % l
        base.append(v)
    return base


def ligne_H(classes, q, idx, n):
    """Ligne exprimant H(n) pour n = produit de premiers distincts de classes donnees."""
    row = [0] * n
    k = len(classes)
    for t in range(k + 1):
        for S in combinations(range(k), t):
            a = b = 1
            for i in range(k):
                if i in S:
                    a = a * classes[i] % q
                else:
                    b = b * classes[i] % q
            row[idx[(a, b)]] += 1
    return row


ok = True
for l in (2, 3, 5, 7):
    for q in (3, 4, 5, 7, 8, 9, 12):
        U = [u for u in range(1, q) if gcd(u, q) == 1]
        idx = {(a, b): i for i, (a, b) in enumerate((a, b) for a in U for b in U)}
        n = len(idx)
        contraintes = [ligne_H(list(c), q, idx, n) for k in (2, 3)
                       for c in combinations_with_replacement(U, k)]
        base = noyau(contraintes, n, l)
        # H(p) sur chaque vecteur de base, pour chaque classe de p
        info = any(sum(x * y for x, y in zip(ligne_H([p], q, idx, n), v)) % l for v in base for p in U)
        attendu = (l == 2)
        bon = (info == attendu)
        ok &= bon
        print(("OK     " if bon else "ERREUR ") + "l=%d q=%2d : dimension du noyau %2d, H(p) %s"
              % (l, q, len(base), "peut etre non nul" if info else "force a 0"))
print("BILAN :", "OK" if ok else "ERREUR")
