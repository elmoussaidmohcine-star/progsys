# Decompte sur le papier des exposants d'un algorithme "a la Li" pour la somme de tau_k.
# Rien n'est calcule sur des entiers ici : c'est un optimiseur d'exposants (tout est en puissances de x).
#
# Modele (generalisation directe de Li, arXiv 2609.29949, sections 2, 4 et 6) :
#   fenetre de lissage H = x^h, somme duale de longueur M = x^(k-1) / H^k, soit mu = k-1-k*h ;
#   somme duale = somme sur a_1 <= ... <= a_k, produit <= M, de W * e(k (x a_1...a_k)^(1/k)) ;
#   on coupe en "classes" : produit ~ x^m (m <= mu), derniere variable ~ x^g (g >= m/k) ;
#   blocs de longueur K = x^kap dans la derniere variable (K <= B) ;
#   phase sur un bloc : coefficient de t^j de taille P (K/B)^j, P = x^((1+m)/k) ;
#   table des moments : le coefficient j prend min(K^j, 1 + P (K/B)^j) valeurs utiles ;
#   cout de la classe = max(nombre de blocs, taille de la table), au mieux sur kap ;
#   nombre de lignes de la classe (au moins un bloc par ligne) : x^(m-g).
# Sortie : le plus petit h tel que tout coute au plus x^h.
# Controle : pour k = 2 on doit retrouver 10/31 (table sans restriction) et 9/28 (Li).
# Usage : python3 tau3_exposants.py     (environ 25 secondes)
from fractions import Fraction as F

bilan = []


def note(nom, ok, detail=""):
    bilan.append(ok)
    print(("OK      " if ok else "ERREUR  ") + nom + ("   " + detail if detail else ""))


def cout_classe(k, m, g, R, restreint, pas=300):
    """Plus petit exposant de cout pour la classe (produit x^m, derniere variable x^g)."""
    lignes = m - g
    P = (1.0 + m) / k
    meilleur = m                                   # sommation terme a terme
    for i in range(1, pas + 1):
        kap = g * i / pas                          # K <= B
        table = 0.0
        ok = True
        for j in range(1, 60):
            utile = P + j * (kap - g)              # exposant de P (K/B)^j
            if j <= R:
                table += min(j * kap, max(0.0, utile)) if restreint else j * kap
            elif utile > 1e-12:                    # condition de courbure violee
                ok = False
                break
            else:
                break
        if not ok:
            continue
        c = max(m - kap, table, lignes)
        if c < meilleur:
            meilleur = c
    return meilleur


def cout_dual(k, mu, R, restreint, grille=24):
    """Maximum sur les classes du cout, pour une somme duale de longueur x^mu."""
    pire = 0.0
    for im in range(1, grille + 1):
        m = mu * im / grille
        for ig in range(0, grille + 1):
            g = m / k + (m - m / k) * ig / grille  # de la classe centrale (m/k) a la classe a = 1
            c = cout_classe(k, m, g, R, restreint)
            if c > pire:
                pire = c
    return pire


def exposant(k, R, restreint):
    """Plus petit h avec cout_dual(k-1-k*h) <= h, par dichotomie."""
    lo, hi = 0.0, (k - 1.0) / (k + 1.0)            # a hi, la somme terme a terme suffit
    for _ in range(22):
        h = (lo + hi) / 2
        if cout_dual(k, k - 1 - k * h, R, restreint) <= h:
            hi = h
        else:
            lo = h
    return hi


def proche(v, f, tol=2e-3):
    return abs(v - float(f)) < tol


print("--- k = 2 : controle sur les exposants de l'article de Li")
v = exposant(2, 4, False)
note("k=2, degre 4, table sans restriction : 10/31", proche(v, F(10, 31)), "trouve %.4f" % v)
v = exposant(2, 4, True)
note("k=2, degre 4, 4e coefficient restreint : 9/28", proche(v, F(9, 28)), "trouve %.4f" % v)
v = exposant(2, 3, False)
note("k=2, degre 3 : pas de gain sur 1/3 (lemme 9 de Li)", proche(v, F(1, 3)), "trouve %.4f" % v)
v2libre = exposant(2, 12, True)
note("k=2, degre libre : rien sous 9/28 dans ce modele", proche(v2libre, F(9, 28)), "trouve %.4f" % v2libre)

print("--- k = 3 : meme decompte")
v = exposant(3, 2, False)
note("k=3, degre 2 : pas de gain sur 1/2", proche(v, F(1, 2)), "trouve %.4f" % v)
v = exposant(3, 3, False)
note("k=3, degre 3, sans restriction : 19/39 = 0,4872", proche(v, F(19, 39)), "trouve %.4f" % v)
v = exposant(3, 4, False)
note("k=3, degre 4, sans restriction : 20/41 = 0,4878", proche(v, F(20, 41)), "trouve %.4f" % v)
v3 = exposant(3, 4, True)
note("k=3, degre 4, coefficients 3 et 4 restreints : 13/27 = 0,4815", proche(v3, F(13, 27)), "trouve %.4f" % v3)
v = exposant(3, 12, True)
note("k=3, degre libre : rien sous 13/27 dans ce modele", proche(v, F(13, 27)), "trouve %.4f" % v)
note("k=3 : exposant sous 1/2", v3 < 0.5 - 0.01)

print("--- k = 3 : detail de l'equilibre a h = 13/27 (fractions exactes)")
h = F(13, 27)
mu = 2 - 3 * h
kap = mu - h
B = mu / 3
P = (1 + mu) / 3
comptes = [min(j * kap, max(F(0), P + j * (kap - B))) for j in range(1, 7)]
print("        mu = %s, B = x^%s, K = x^%s, P = x^%s" % (mu, B, kap, P))
print("        valeurs utiles des coefficients 1..6 : exposants %s" % ", ".join(str(c) for c in comptes))
note("table = blocs = fenetre = 13/27", sum(comptes) == h and mu - kap == h)
note("lignes (a, b) : M^(2/3) = x^(10/27) < x^(13/27)", 2 * mu / 3 < h)
note("courbure : le coefficient 5 est sous 1", P + 5 * (kap - B) < 0, "exposant %s" % (P + 5 * (kap - B)))
# cout dual en fonction de M dans ce regime : x^(2/33) M^(25/33)
note("formule x^(2/33) M^(25/33) a l'equilibre", F(2, 33) + F(25, 33) * mu == h)

print("--- k = 4 (necessaire pour pi(x) mod 4)")
v4 = exposant(4, 12, True)
note("k=4, blocs a une variable : entre le plancher 9/16 et la barriere 3/5, donc au-dessus de 1/2",
     F(9, 16) <= v4 < F(3, 5), "trouve %.4f" % v4)
# plancher general du nombre de lignes : M^((k-1)/k) <= H  <=>  h >= ((k-1)/k)^2
for k in (2, 3, 4, 5):
    plancher = F(k - 1, k) ** 2
    print("        k = %d : plancher des lignes ((k-1)/k)^2 = %s = %.4f ; barriere (k-1)/(k+1) = %.4f"
          % (k, plancher, float(plancher), (k - 1) / (k + 1)))
note("plancher sous 1/2 seulement pour k <= 3", F(4, 9) < F(1, 2) and F(9, 16) > F(1, 2))

print("--- schema hybride : T3(x) = somme sur a <= x^(1/3) de comptages a deux variables en (x/a)^theta")
for nom, th in (("enveloppe convexe", F(1, 3)), ("Li", F(9, 28)), ("plancher des methodes a la Li", F(1, 4))):
    c = (1 + 2 * th) / 3
    print("        theta = %-6s (%s) : exposant (1 + 2 theta)/3 = %s = %.4f" % (th, nom, c, float(c)))
note("hybride : 5/9 pour 1/3, 23/42 pour 9/28, exactement 1/2 pour 1/4",
     (1 + 2 * F(1, 3)) / 3 == F(5, 9) and (1 + 2 * F(9, 28)) / 3 == F(23, 42) and (1 + 2 * F(1, 4)) / 3 == F(1, 2))

print()
print("BILAN : %d controles, %d erreurs" % (len(bilan), bilan.count(False)))
