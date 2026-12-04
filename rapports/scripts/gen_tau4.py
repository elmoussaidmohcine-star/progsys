# pi(x) mod 4 par la somme a quatre variables (rapports/recherche-generalisation.md, section 6).
#   somme_{n <= x} 4^omega(n) = 1 + 4 P1(x)  (mod 16),  P1 = nombre de puissances de premiers <= x
#   4^omega = tau_4 * h,  h multiplicative portee par les entiers puissants : h(p^2) = -6, h(p^3) = 8, h(p^4) = -3
#   T4(y) = somme_{n <= y} tau_4(n) = 2 somme_{n <= sqrt y} tau(n) D(y/n) - D(sqrt y)^2,   D en y^(1/3)
# Cout : x^(2/3). C'est l'exposant elementaire pour l = 4 ; il n'est PAS sous sqrt(x), ni meme sous le cout de pi(x) entier.
# Le script montre seulement que l'identite donne bien pi(x) mod 4.
# Usage : python3 gen_tau4.py      (environ 60 s)
import time
from math import isqrt
import numpy as np
from gen_classes_q import compte, racine

PI = {10 ** 4: 1229, 10 ** 5: 9592, 10 ** 6: 78498, 10 ** 7: 664579, 10 ** 8: 5761455, 10 ** 9: 50847534,
      10 ** 10: 455052511, 10 ** 11: 4118054813}


class Calcul:
    def __init__(self, x):
        self.x = x
        self.L = max(1000, min(2 * 10 ** 6, int(4 * x ** (2 / 3))))
        L = self.L
        tau = np.zeros(L + 1, dtype=np.int64)
        for d in range(1, isqrt(L) + 1):
            tau[d * d::d] += 2
            tau[d * d] -= 1
        self.tau = tau
        self.Dtab = np.cumsum(tau)
        self.memo = {}
        self.appels = 0

    def D(self, y):
        if y <= self.L:
            return int(self.Dtab[y])
        v = self.memo.get(y)
        if v is None:
            self.appels += 1
            v = compte(y, 1, 1, 1)
            self.memo[y] = v
        return v

    def T4(self, y):
        if y < 1:
            return 0
        s = isqrt(y)
        if y <= self.L:                              # tout dans la table : produit scalaire
            nn = np.arange(1, s + 1)
            return int(2 * (self.tau[1: s + 1] * self.Dtab[y // nn]).sum() - int(self.Dtab[s]) ** 2)
        tot = 0
        for n in range(1, s + 1):
            tot += int(self.tau[n]) * self.D(y // n)
        return 2 * tot - self.D(s) ** 2


def somme_4omega(x):
    c = Calcul(x)
    r = isqrt(x)
    cr = bytearray([1]) * (r + 1)
    premiers = []
    for p in range(2, r + 1):
        if cr[p]:
            premiers.append(p)
            cr[p * p::p] = bytearray(len(cr[p * p::p]))
    coef = {2: -6, 3: 8, 4: -3}
    total = 0

    def descend(i, d, hd):                            # d puissant, h(d) = hd, premiers suivants a partir de l'indice i
        nonlocal total
        total += hd * c.T4(x // d)
        for j in range(i, len(premiers)):
            p = premiers[j]
            if d * p * p > x:
                break
            pk = p * p
            for e in (2, 3, 4):
                if d * pk > x:
                    break
                descend(j + 1, d * pk, hd * coef[e])
                pk *= p

    descend(0, 1, 1)
    return total, premiers, c.appels


def pi_mod4(x):
    S, premiers, appels = somme_4omega(x)
    assert (S - 1) % 4 == 0
    P1 = ((S - 1) // 4) % 4
    R, k = 0, 2
    while 2 ** k <= x:
        rk = racine(x, k)
        R += sum(1 for p in premiers if p <= rk)
        k += 1
    return (P1 - R) % 4, appels


def main():
    ok = True
    # petits x contre un crible
    Nmax = 30000
    cr = bytearray([1]) * (Nmax + 1)
    cr[0] = cr[1] = 0
    for i in range(2, isqrt(Nmax) + 1):
        if cr[i]:
            cr[i * i::i] = bytearray(len(cr[i * i::i]))
    pi, bon, nb = 0, True, 0
    for x in range(1, Nmax + 1):
        pi += cr[x]
        if x < 400 or x % 211 == 0:
            nb += 1
            if pi_mod4(x)[0] != pi % 4:
                bon = False
    ok &= bon
    print(("OK     " if bon else "ERREUR ") + "pi(x) mod 4 contre un crible, %d valeurs de x <= %d" % (nb, Nmax))
    prec = None
    for x in sorted(PI):
        t = time.time()
        v, appels = pi_mod4(x)
        dt = time.time() - t
        bon = v == PI[x] % 4
        ok &= bon
        print(("OK     " if bon else "ERREUR ") + "x = 10^%d : pi(x) mod 4 = %d (valeur publiee %d) ; %d marches D ; %.1f s%s"
              % (len(str(x)) - 1, v, PI[x], appels, dt, "" if prec is None or prec < 0.3 else " ; facteur %.1f" % (dt / prec)))
        prec = dt
    print("       facteur attendu pour x^(2/3) : 4,6 par decade ; la table de D est plafonnee a 2.10^6 entrees,")
    print("       donc au-dela de 10^9 le prototype est plus lent que x^(2/3) (il se comporte comme x / table)")
    print("BILAN :", "OK" if ok else "ERREUR")


if __name__ == "__main__":
    main()
