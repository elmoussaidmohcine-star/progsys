# Combien d'information modulaire faut-il pour reconstituer pi(x) ?  (recherche-modulo.md, section 6)
# Sous l'hypothese de Riemann (Schoenfeld 1976) : |pi(x) - li(x)| < sqrt(x) ln(x) / (8 pi), x >= 2657.
# pi(x) est donc dans un intervalle connu de largeur 2E ; il faut un module M > 2E, c'est-a-dire
# log2(2E) bits, ou tous les premiers l <= L avec 2*3*5*...*L > 2E.
# Le script controle la borne sur des valeurs publiees de pi(10^n) (citees de memoire dans les
# rapports precedents) et affiche le besoin.
# Usage : python3 modulo_besoin.py
from decimal import Decimal, getcontext

getcontext().prec = 70
PI = Decimal("3.14159265358979323846264338327950288419716939937510582097494")
GAMMA = Decimal("0.57721566490153286060651209008240243104215933593992359880577")


def li(x):
    """Logarithme integral li(x) = gamma + ln ln x + somme (ln x)^n / (n n!)."""
    L = Decimal(x).ln()
    s, terme, n = GAMMA + L.ln(), Decimal(1), 1
    while True:
        terme = terme * L / n
        ajout = terme / n
        s += ajout
        if n > L and ajout < Decimal(10) ** -40:
            return s
        n += 1


def premiers(n):
    cr = bytearray([1]) * (n + 1)
    out = []
    for p in range(2, n + 1):
        if cr[p]:
            out.append(p)
            cr[p * p::p] = bytearray(len(cr[p * p::p]))
    return out


PUBLIE = {6: 78498, 8: 5761455, 10: 455052511, 12: 37607912018, 14: 3204941750802,
          16: 279238341033925, 18: 24739954287740860, 19: 234057667276344607,
          20: 2220819602560918840, 21: 21127269486018731928, 22: 201467286689315906290,
          23: 1925320391606803968923}
ok = True
print("  x      (li - pi)/E     bits a trouver   plus grand module premier   nb de modules   exposant (l-1)/(l+1)")
P = premiers(400)
for n in (6, 8, 10, 12, 14, 16, 18, 19, 20, 21, 22, 23, 30, 50, 100):
    x = 10 ** n
    E = Decimal(x).sqrt() * Decimal(x).ln() / (8 * PI)
    ratio = ""
    if n in PUBLIE:
        ecart = li(x) - PUBLIE[n]
        bon = abs(ecart) < E
        ok &= bon
        ratio = "%8.4f" % (ecart / E)
        if not bon:
            print("ERREUR borne violee pour 10^%d" % n)
    largeur = 2 * E + 1
    bits = largeur.ln() / Decimal(2).ln()
    prod, nb = 1, 0
    for p in P:
        prod *= p
        nb += 1
        if prod > largeur:
            break
    print("10^%-3d  %10s      %8.1f            %4d                  %4d             %.3f"
          % (n, ratio, bits, p, nb, (p - 1) / (p + 1)))
print(("OK     " if ok else "ERREUR ") + "|pi(10^n) - li(10^n)| < sqrt(x) ln x / (8 pi) sur les %d valeurs publiees" % len(PUBLIE))
print("BILAN :", "OK" if ok else "ERREUR")
