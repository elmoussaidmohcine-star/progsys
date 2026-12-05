#!/usr/bin/env python3
"""Parite de C_q(x) = somme des q_{t-1} q_t : controle des deux identites de recherche-correlation.md.
q_t = parite du nombre Pi(t) de puissances de premiers <= t (exposant >= 1)."""
import sys
N = 300000
omega = [0]*(N+1); estpp = bytearray(N+1)
for p in range(2, N+1):
    if omega[p] == 0:
        for m in range(p, N+1, p): omega[m] += 1
        m = p
        while m <= N: estpp[m] = 1; m *= p
Pi = 0; q = 0; prev = 0; C = 0; S4 = 0; ok1 = ok2 = ok3 = True
G = 0; sG = 0; sgG = 0   # G(t) = (F(t)-1)/2, sommes de G(t-1) et de g(t)G(t-1)
for x in range(1, N+1):
    if x >= 2:
        g = 1 << (omega[x]-1)
        sG += G; sgG += g*G; G += g
    Pi += estpp[x]; q = Pi & 1
    C += prev & q; prev = q
    S4 += 4**omega[x]
    if x < 2: continue
    L = x.bit_length()-1                       # nombre de puissances de 2 dans [2, x]
    # identite 1 : C_q mod 2 en fonction de Pi(x) mod 4
    if C % 2 != ((Pi - L) + Pi//2 + (Pi & 1)*x) % 2: ok1 = False
    # identite 2 : la somme a quatre variables donne Pi(x) mod 4
    if S4 % 16 != (1 + 4*Pi) % 16: ok2 = False
    # identite 3 : decomposition C_q = somme G(t-1) + somme g(t)G(t-1)  (mod 2)
    if C % 2 != (sG + sgG) % 2: ok3 = False
for nom, ok in (("C_q(x) mod 2 = (Pi - L) + floor(Pi/2) + (Pi mod 2) x, pour 2 <= x <= %d" % N, ok1),
                ("somme des 4^omega(n) mod 16 = 1 + 4 Pi(x) mod 16", ok2),
                ("C_q = somme G(t-1) + somme g(t) G(t-1) mod 2", ok3)):
    print(("OK     " if ok else "ECHEC  ") + nom)
print("BILAN : " + ("OK" if ok1 and ok2 and ok3 else "ECHEC"))
sys.exit(0 if ok1 and ok2 and ok3 else 1)
