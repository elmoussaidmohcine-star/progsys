# Verification par force brute des identites de rapports/recherche-generalisation.md (sections 3 et 5).
# Aucune de ces verifications n'est une preuve : elles controlent les enonces pour tous les x <= N.
# Usage : python3 gen_identites.py     (environ 20 s)
from math import gcd, isqrt
import numpy as np
from gen_commun import Table, CAR_REELS, exposants_ordre4

N = 200000
ok = True


def verdict(nom, bon):
    global ok
    ok &= bool(bon)
    print(("OK     " if bon else "ERREUR ") + nom)


def main():
    xs = np.arange(1, N + 1)
    tab = Table(xs, nmax=N, complet=False, ks=(1,), ks_coeur=(1,), verbeux=False)
    n = np.arange(N + 1)
    om = tab.omega.astype(np.int64)
    pp = om == 1                                    # puissances de premiers
    P = tab.comp
    Qc = n // np.maximum(P, 1)
    pref = lambda a: np.cumsum(a.astype(np.int64))
    deux_om = np.where(n >= 1, 1 << om, 0)

    # 1. poids quelconque : somme w(n) 2^omega(n) = w(1) + 2 somme_{p^k} w(p^k)  (mod 4)
    rng = np.random.default_rng(0)
    bon = True
    poids = {"aleatoire": rng.integers(-50, 50, N + 1), "periodique mod 7": np.array([3, 1, 4, 1, 5, 9, 2])[n % 7],
             "intervalle ]N/3, 2N/3]": ((n > N // 3) & (n <= 2 * N // 3)).astype(np.int64),
             "classe 2 mod 5 et intervalle": ((n % 5 == 2) & (n > N // 4)).astype(np.int64)}
    for nom, w in poids.items():
        g = pref(w * deux_om)
        d = int(w[1]) + 2 * pref(w * pp)
        bon &= bool(((g - d)[1:] % 4 == 0).all())
    verdict("1. somme w(n) 2^omega(n) = w(1) + 2 somme_{p^k <= x} w(p^k) mod 4, quatre poids w, tous les x <= %d" % N, bon)

    # 2. paires de non-residus : somme_{psi(a) = psi(b) = -1} W[a][b] = 2 P--  (mod 4), et la version u dans C, v dans H
    bon2 = bon2c = bon2m = True
    liste = []
    for nom in ("-3", "-4", "5", "-7", "8", "-8", "12"):
        q, psi = CAR_REELS[nom]
        unites = [c for c in range(1, q) if gcd(c, q) == 1]
        t = tab.diviseurs_par_classes(q, unites)
        w = tab.sans_carre_tordu(t, q, unites)
        psiv = np.array(psi)
        cop = psiv[n % q] != 0
        e1, e2 = psiv[P % q], psiv[Qc % q]
        mm = (om == 2) & (e1 == -1) & (e2 == -1)
        g = sum(w[(a, b)].astype(np.int64) for a in unites for b in unites if psi[a] == -1 and psi[b] == -1)
        bon2 &= bool(((pref(g) - 2 * pref(mm))[1:] % 4 == 0).all())
        for c in unites:
            gc = np.zeros(N + 1, dtype=np.int64)
            for a in unites:
                for b in unites:
                    if psi[a] == -1 and psi[b] == -1 and a * b % q == c:
                        gc += w[(a, b)]
            bon2c &= bool(((pref(gc) - 2 * pref(mm & (n % q == c)))[1:] % 4 == 0).all())
        # u non-residu, v residu : N_C + 2 P_{C,H}  (mod 4)
        gm = sum(w[(a, b)].astype(np.int64) for a in unites for b in unites if psi[a] == -1 and psi[b] == 1)
        nc = pp & (psiv[n % q] == -1)
        pch = (om == 2) & (e1 * e2 == -1)
        bon2m &= bool(((pref(gm) - pref(nc) - 2 * pref(pch))[1:] % 4 == 0).all())
        liste.append(nom)
    verdict("2a. #{uv <= x premiers entre eux, psi(u) = psi(v) = -1} = 2 #{n = P.Q <= x, psi(P) = psi(Q) = -1} mod 4 ; psi = %s" % liste, bon2)
    verdict("2b. meme identite restreinte a n = c mod q, toutes les classes c", bon2c)
    verdict("2c. #{psi(u) = -1, psi(v) = +1} = N_- + 2 P_{+-} mod 4 (le deuxieme bit de N_- reste mele a une parite de paires)", bon2m)

    # 3. caractere d'ordre 4 : G = somme prod (1 + chi(p^k)) modulo 2 et modulo 2+2i
    I = (1, 1j, -1, -1j)
    bon3a = bon3b = bon3c = True
    for q in (5, 13, 16, 17):
        e = exposants_ordre4(q)
        ev = np.array([e.get(r, -1) for r in range(q)])
        cop = ev[n % q] >= 0
        cop[0] = False
        chi = np.where(cop, np.array([I[e[r]] if r in e else 0 for r in range(q)])[n % q], 0)
        # g(n) = prod (1 + chi(p^k)) par recurrence sur la plus petite composante
        g = np.zeros(N + 1, dtype=np.complex128)
        g[1] = 1
        # remplissage par niveaux de omega
        for k in range(1, int(om.max()) + 1):
            idx = np.flatnonzero((om == k) & cop)
            g[idx] = (1 + chi[P[idx]]) * g[Qc[idx]]
        gr, gi = pref(np.rint(g.real)), pref(np.rint(g.imag))
        cnt = lambda val: pref(pp & cop & (ev[n % q] == val))
        c1, ci, cmi = cnt(0), cnt(1), cnt(3)
        e1, e2 = ev[P % q], ev[Qc % q]
        nn = (om == 2) & cop & (e1 % 2 == 1) & (e2 % 2 == 1)
        pnn = pref(nn)
        # modulo 2 : G = 1 + (1+i) #{p^k : chi = +-i}
        zr = gr - 1 - (ci + cmi)
        zi = gi - (ci + cmi)
        bon3a &= bool(((zr[1:] % 2 == 0) & (zi[1:] % 2 == 0)).all())
        # modulo (2+2i) : G - 1 - 2 c1 - (1+i) ci - (1-i) cmi - 2 P_nn  dans l'ideal (2+2i) = {a + bi : a, b pairs, (a+b)/2 pair}
        zr = gr - 1 - 2 * c1 - ci - cmi - 2 * pnn
        zi = gi - ci + cmi
        bon3b &= bool(((zr[1:] % 2 == 0) & (zi[1:] % 2 == 0) & ((zr[1:] + zi[1:]) % 4 == 0)).all())
        # restreint a chi(n) = -1 : Im G / 2 = P_egal (mod 2), Re G = 0 (mod 4)
        m4 = cop & (ev[n % q] == 2)
        g4r, g4i = pref(np.where(m4, np.rint(g.real), 0)), pref(np.where(m4, np.rint(g.imag), 0))
        peg = pref(nn & (e1 == e2))
        bon3c &= bool(((g4r[1:] % 4 == 0) & ((g4i[1:] - 2 * peg[1:]) % 4 == 0)).all())
    verdict("3a. chi d'ordre 4 (q = 5, 13, 16, 17) : G = 1 + (1+i) #{p^k : chi(p^k) = +-i} mod 2", bon3a)
    verdict("3b. G = 1 + 2 N_1 + (1+i) N_i + (1-i) N_-i + 2 P_nn mod (2+2i)", bon3b)
    verdict("3c. somme sur chi(n) = -1 : partie imaginaire = 2 P_egal mod 4", bon3c)

    # 4. caractere d'ordre 3 modulo 7 : 1 + chi(p) est une unite pour chi(p) != 1 : aucun filtrage modulo 2
    #    (norme de prod (1 + chi(p^k)) = 4^(nombre de composantes avec chi = 1) : impaire des qu'aucune composante n'a chi = 1)
    t, ind = 1, {}
    for k in range(6):
        ind[t] = k % 3
        t = t * 3 % 7
    w3 = np.exp(2j * np.pi / 3)
    cnt_unites = int(((om == 3) & (n % 7 != 0) & (np.array([ind.get(r, 0) for r in range(7)])[P % 7] != 0)).sum())
    verdict("4. caractere d'ordre 3 : 1 + chi(P) est une unite si chi(P) != 1 (|1 + w| = 1) ; pas de filtrage par omega", abs(abs(1 + w3) - 1) < 1e-12 and cnt_unites > 0)

    # 5. corps Q(i) : nombre d'ideaux premiers de norme <= x, calcule a partir de r(n) = somme_{d | n} chi_-4(d) seulement
    r = tab.convolution(CAR_REELS["1"], CAR_REELS["-4"]).astype(np.int64)
    prem = tab.premier
    a1 = np.where(prem, r, 0)                        # ideaux premiers de norme p
    piK = pref(a1)
    for p in tab.premiers[tab.premiers <= isqrt(N)].tolist():
        a2 = 2 * int(r[p * p]) - int(r[p]) ** 2      # coefficient de X^2 dans X F'/F
        piK[p * p:] += (a2 - int(r[p])) // 2         # ideaux premiers de norme p^2
    pi41 = pref(prem & (n % 4 == 1))
    pi43 = pref(prem & (n % 4 == 3))
    rac = np.array([isqrt(int(x)) for x in n])
    formule = 2 * pi41 + (n >= 2) + pi43[rac]
    verdict("5a. pi_K(x) = 2 pi(x;4,1) + [x >= 2] + pi(sqrt x;4,3) pour K = Q(i), tous les x", bool((piK[1:] == formule[1:]).all()))
    verdict("5b. donc pi_K(x) mod 4 se lit sur la parite de pi(x;4,1) et sur pi(sqrt x;4,3) mod 4",
            bool(((piK - 2 * (pi41 % 2) - (n >= 2) - pi43[rac])[1:] % 4 == 0).all()))

    # 6. module l : somme l^omega = 1 + l P1 mod l^2 ; l^omega = tau_l * h_l, h_l porte par les entiers puissants
    bon = True
    P1 = pref(pp)
    for l in (3, 4, 5, 6):
        bon &= bool(((pref(np.where(n >= 1, l ** om, 0)) - 1 - l * P1)[1:] % (l * l) == 0).all())
    verdict("6a. somme l^omega(n) = 1 + l P1(x) mod l^2, l = 3, 4, 5, 6", bon)
    M = 20000
    tau4 = np.zeros(M + 1, dtype=np.int64)
    tau2 = np.zeros(M + 1, dtype=np.int64)
    for d in range(1, M + 1):
        tau2[d::d] += 1
    for d in range(1, M + 1):                       # tau4 = tau * tau
        tau4[d::d] += tau2[d] * tau2[1: M // d + 1]
    h = np.zeros(M + 1, dtype=np.int64)             # h multiplicative : h(p^2) = -6, h(p^3) = 8, h(p^4) = -3
    h[1] = 1
    coef = {2: -6, 3: 8, 4: -3}
    for m in range(2, M + 1):
        pk, co = int(P[m]), int(Qc[m])
        # exposant de la composante
        p, k, t = 0, 0, pk
        for cand in range(2, isqrt(pk) + 2):
            if t % cand == 0:
                p = cand
                break
        if p == 0:
            p = pk
        while t > 1:
            t //= p
            k += 1
        h[m] = coef.get(k, 0) * h[co]
    conv = np.zeros(M + 1, dtype=np.int64)
    for d in np.flatnonzero(h).tolist():
        conv[d::d] += h[d] * tau4[1: M // d + 1]
    verdict("6b. 4^omega = tau_4 * h, h(p^2) = -6, h(p^3) = 8, h(p^4) = -3, pour n <= %d" % M, bool((conv[1:] == (4 ** om[1: M + 1])).all()))
    # mu^2 2^omega = tau * h', h'(p^2) = -3, h'(p^3) = 2 ; et = 1 + 2 pi + 4 #{pq} mod 8
    fb = pref(deux_om * tab.sanscarre)
    p11 = pref((om == 2) & tab.sanscarre)
    verdict("6c. somme mu^2(n) 2^omega(n) = 1 + 2 pi(x) + 4 #{pq <= x} mod 8", bool(((fb - 1 - 2 * pref(prem) - 4 * p11)[1:] % 8 == 0).all()))

    # 7. Polymath : somme_{p <= x} t^p modulo (2, g(t)), g = t^3 + t + 1 (divise t^7 - 1) : fonction lineaire des parites par classe mod 7
    def red(expo):                                   # t^expo mod (2, t^3+t+1), comme masque de 3 bits
        v = 1
        for _ in range(expo % 7):
            v <<= 1
            if v & 8:
                v ^= 0b1011
        return v
    bon = True
    for x in (100, 1000, 54321, N):
        direct = 0
        for p in tab.premiers[tab.premiers <= x].tolist():
            direct ^= red(p)
        par_classes = 0
        for c in range(7):
            if int((tab.premiers[tab.premiers <= x] % 7 == c).sum()) % 2:
                par_classes ^= red(c)
        bon &= direct == par_classes
    verdict("7. somme t^p mod (2, t^3+t+1) = combinaison des parites de pi(x; 7, c)", bon)
    print("BILAN :", "OK" if ok else "ERREUR")


if __name__ == "__main__":
    main()
