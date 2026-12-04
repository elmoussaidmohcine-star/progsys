# Verification par force brute des identites de rapports/recherche-modulo.md.
# Aucune de ces verifications n'est une preuve : elles controlent les enonces pour x <= N.
# Usage : python3 modulo_identites.py     (environ 20 s)
from math import isqrt, gcd

N = 200000
ok_global = True


def verdict(nom, ok, detail=""):
    global ok_global
    ok_global &= bool(ok)
    print(("OK     " if ok else "ERREUR ") + nom + ((" -- " + detail) if detail else ""))


# ---------- tables de base ----------
ppf = list(range(N + 1))                       # plus petit facteur premier
for i in range(2, isqrt(N) + 1):
    if ppf[i] == i:
        for j in range(i * i, N + 1, i):
            if ppf[j] == j:
                ppf[j] = i


def facteurs(n):
    f = []
    while n > 1:
        p, e = ppf[n], 0
        while n % p == 0:
            n //= p
            e += 1
        f.append((p, e))
    return f


FACT = [None, []] + [facteurs(n) for n in range(2, N + 1)]
omega = [0, 0] + [len(FACT[n]) for n in range(2, N + 1)]
mu = [0, 1] + [0] * (N - 1)
tau = [0, 1] + [0] * (N - 1)
for n in range(2, N + 1):
    m, t = 1, 1
    for p, e in FACT[n]:
        m = -m if e == 1 else 0
        t *= e + 1
    mu[n], tau[n] = m, t
premier = [False, False] + [ppf[n] == n for n in range(2, N + 1)]


def prefixe(f):
    s, out = 0, [0] * (N + 1)
    for n in range(1, N + 1):
        s += f(n)
        out[n] = s
    return out


Dtab = prefixe(lambda n: tau[n])               # D(y) = somme des tau
Ftab = prefixe(lambda n: 1 << omega[n])        # F(y) = somme des 2^omega
P1 = prefixe(lambda n: 1 if omega[n] == 1 else 0)   # puissances de premiers
P2 = prefixe(lambda n: 1 if omega[n] == 2 else 0)
ECH = [1, 2, 3, 10, 97, 1000, 4096, 65536, 99991, 123456, N]   # echantillon de x

# ---------- 1. module 4 et module 8 a partir de 2^omega ----------
verdict("1a  F(x) = 1 + 2*P1(x) mod 4, tout x <= N",
        all((Ftab[x] - 1 - 2 * P1[x]) % 4 == 0 for x in range(1, N + 1)))
verdict("1b  F(x) = 1 + 2*P1(x) + 4*P2(x) mod 8, tout x <= N",
        all((Ftab[x] - 1 - 2 * P1[x] - 4 * P2[x]) % 8 == 0 for x in range(1, N + 1)))
verdict("1c  F(x) = somme mu(d) D(x/d^2), echantillon",
        all(Ftab[x] == sum(mu[d] * Dtab[x // (d * d)] for d in range(1, isqrt(x) + 1)) for x in ECH))
# toute fonction multiplicative f avec f(p^k) = 2*c_k (c_1 impair) donne la meme combinaison :
# somme f = 1 + 2*c_1*(pi + 2*pi_11) + termes en p^k, k >= 2      (mod 8)
for nom, c in (("tau(n^2)-1 -> c_k = k", lambda k: k), ("c_k = 3", lambda k: 3),
               ("c_k = 2k+1", lambda k: 2 * k + 1)):
    s, bon = 0, True
    lin = [0] * (N + 1)        # somme sur p^k de 2*c_k
    quad = [0] * (N + 1)       # somme sur p^a q^b de 4*c_a*c_b
    for n in range(2, N + 1):
        if omega[n] == 1:
            lin[n] = 2 * c(FACT[n][0][1])
        elif omega[n] == 2:
            quad[n] = 4 * c(FACT[n][0][1]) * c(FACT[n][1][1])
    a = b = 0
    for x in range(1, N + 1):
        v = 1
        for p, e in FACT[x]:
            v *= 2 * c(e)
        s += v
        a += lin[x]
        b += quad[x]
        if (s - 1 - a - b) % 8:
            bon = False
            break
    verdict("1d  somme f = 1 + lin + quad mod 8 pour f(p^k)=2c_k, " + nom, bon)

# ---------- 2. classes modulo q : parite de pi(x; q, a) ----------
for q in (3, 4, 5, 8, 12):
    unites = [a for a in range(1, q) if gcd(a, q) == 1]
    A = {a: prefixe(lambda n, a=a: tau[n] if n % q == a else 0) for a in unites}
    S = {a: prefixe(lambda n, a=a: (1 << omega[n]) if n % q == a else 0) for a in unites}
    PP = {a: prefixe(lambda n, a=a: 1 if (omega[n] == 1 and n % q == a) else 0) for a in unites}
    bon = all((S[a][x] - (1 if a == 1 else 0) - 2 * PP[a][x]) % 4 == 0
              for a in unites for x in range(1, N + 1))
    verdict("2a  q=%d : S_a(x) = [a=1] + 2*#{p^k <= x, p^k = a mod q} mod 4, tout x" % q, bon)
    bon = True
    for a in unites:
        for x in ECH:
            t = 0
            for d in range(1, isqrt(x) + 1):
                if mu[d] and gcd(d, q) == 1:
                    b = a * pow(d * d, -1, q) % q
                    t += mu[d] * A[b][x // (d * d)]
            bon &= (t == S[a][x])
    verdict("2b  q=%d : S_a(x) = somme_{(d,q)=1} mu(d) A_{a/d^2}(x/d^2), echantillon" % q, bon)

# ---------- 3. module 3 (et 5) : tau_3, 3^omega ----------
def binom(n, k):
    if k < 0 or n < k:
        return 0
    r = 1
    for i in range(k):
        r = r * (n - i) // (i + 1)
    return r


def racine(x, j):
    r = int(round(x ** (1.0 / j)))
    while r ** j > x:
        r -= 1
    while (r + 1) ** j <= x:
        r += 1
    return r


pi = prefixe(lambda n: 1 if premier[n] else 0)
for ell in (3, 5):
    # g = tau_ell * (mu sur les puissances ell-iemes) : g(p^k) = C(k+ell-1, ell-1) - C(k-1, ell-1)
    gk = lambda k: binom(k + ell - 1, ell - 1) - binom(k - 1, ell - 1)
    verdict("3a  ell=%d : g(p)=ell et ell | g(p^k) pour k <= 60" % ell,
            gk(1) == ell and all(gk(k) % ell == 0 for k in range(1, 61)))
    if ell == 3:
        verdict("3a' ell=3 : g(p^k) = 3k", all(gk(k) == 3 * k for k in range(1, 61)))
    s, bon, m2 = 0, True, ell * ell
    for x in range(1, N + 1):
        v = 1
        for p, e in FACT[x]:
            v *= gk(e)
        s += v
        if x % 997 == 0 or x == N:
            att = 1
            k = 1
            while 2 ** k <= x:
                att += gk(k) * pi[racine(x, k)]
                k += 1
            bon &= ((s - att) % m2 == 0)
    verdict("3b  ell=%d : somme g(n) = 1 + somme_k g(p^k) pi(x^(1/k)) mod %d" % (ell, m2), bon)
# 3^omega = tau_3 * h, h porte par les entiers puissants, h(p^2) = -3, h(p^3) = 2, h(p^k) = 0 sinon
M3 = 20000
tau3 = [0] * (M3 + 1)
for a in range(1, M3 + 1):
    for b in range(a, M3 + 1, a):
        tau3[b] += tau[a]                       # tau_3 = tau * 1
hh = [0] * (M3 + 1)
for n in range(1, M3 + 1):
    v = 1
    for p, e in FACT[n]:
        v *= {2: -3, 3: 2}.get(e, 0)
    hh[n] = v
conv = [0] * (M3 + 1)
for d in range(1, M3 + 1):
    if hh[d]:
        for m in range(1, M3 // d + 1):
            conv[d * m] += hh[d] * tau3[m]
verdict("3c  3^omega = tau_3 * h (h sur les entiers puissants), n <= %d" % M3,
        all(conv[n] == 3 ** omega[n] for n in range(1, M3 + 1)))
verdict("3d  somme 3^omega(n) = 1 + 3*P1(x) mod 9, x <= %d" % M3,
        all((sum(3 ** omega[n] for n in range(1, x + 1)) - 1 - 3 * P1[x]) % 9 == 0
            for x in (10, 100, 1000, 5000, M3)))

# ---------- 4. cercle de Gauss : r(n) = somme_{d|n} chi(d), chi = caractere modulo 4 ----------
chi = lambda n: 0 if n % 2 == 0 else (1 if n % 4 == 1 else -1)


def r(n):
    v = 1
    for p, e in FACT[n]:
        if p == 2:
            continue
        v *= (e + 1) if p % 4 == 1 else (1 if e % 2 == 0 else 0)
    return v


M4 = 60000
for x in (1, 2, 5, 100, 1000, 10007, M4):       # nombre de points du disque = 1 + 4*somme r(n)
    pts = sum(2 * isqrt(x - u * u) + 1 for u in range(-isqrt(x), isqrt(x) + 1))
    if pts != 1 + 4 * sum(r(n) for n in range(1, x + 1)):
        verdict("4a  points du disque u^2+v^2 <= x  =  1 + 4*somme r(n)", False, "x=%d" % x)
        break
else:
    verdict("4a  points du disque u^2+v^2 <= x  =  1 + 4*somme r(n)", True)


def classe_r(n):
    """0 si r(n) pair multiple de 4 attendu, 1 si impair attendu, 2 si = 2 mod 4 attendu."""
    impairs = [(p, e) for p, e in FACT[n] if p != 2 and e % 2 == 1]
    if not impairs:
        return 1                                # n = carre ou 2*carre
    if len(impairs) == 1 and impairs[0][0] % 4 == 1 and impairs[0][1] % 4 == 1:
        return 2                                # n = 2^a p^(4j+1) m^2, p = 1 mod 4
    return 0


verdict("4b  r(n) mod 4 : impair ssi n = carre ou 2*carre ; = 2 ssi n = 2^a p^(4j+1) m^2, p = 1 mod 4",
        all((r(n) % 2 == 1 and classe_r(n) == 1) or (r(n) % 4 == 2 and classe_r(n) == 2)
            or (r(n) % 4 == 0 and classe_r(n) == 0) for n in range(1, N + 1)))
# ideaux sans facteur carre de Z[i] : g = r * c, serie zeta_K(s)/zeta_K(2s)
cc = [0] * (M4 + 1)                             # c(d) : coefficient de d^(-2s) dans 1/zeta_K(2s)
for d in range(1, isqrt(M4) + 1):
    v = 1
    for p, e in FACT[d]:
        if p == 2:
            v *= -1 if e == 1 else 0
        elif p % 4 == 1:
            v *= {1: -2, 2: 1}.get(e, 0)
        else:
            v *= -1 if e == 2 else 0            # (1 - q^(-4s)) : d contient q^2
    cc[d] = v
gg = [0] * (M4 + 1)
for d in range(1, isqrt(M4) + 1):
    if cc[d]:
        for m in range(1, M4 // (d * d) + 1):
            gg[d * d * m] += cc[d] * r(m)


def g_attendu(n):
    # facteurs locaux de zeta_K(s)/zeta_K(2s) : 1+u en 2, (1+u)^2 pour p = 1 mod 4, 1+u^2 pour q = 3 mod 4
    v = 1
    for p, e in FACT[n]:
        if p == 2:
            v *= 1 if e == 1 else 0
        elif p % 4 == 1:
            v *= {1: 2, 2: 1}.get(e, 0)
        else:
            v *= 1 if e == 2 else 0
    return v


verdict("4c  g = r * c (ideaux sans facteur carre de Z[i]) : g(2)=1, g(p)=2, g(p^2)=1, g(q^2)=1, 0 sinon",
        all(gg[n] == g_attendu(n) for n in range(1, M4 + 1)))
# consequence : G(x) = A(x) + 2*B(x) mod 4, ou B melange pi(x/(2^a M^2); 4, 1) sur tous les M
A_ = B_ = G_ = 0
bon = True
for n in range(1, M4 + 1):
    G_ += gg[n]
    if g_attendu(n):
        simples = [p for p, e in FACT[n] if p % 4 == 1 and e == 1]
        if len(simples) == 0:
            A_ += 1                             # n = 2^a M^2, M impair sans facteur carre
        elif len(simples) == 1:
            B_ += 1                             # n = 2^a p M^2, p = 1 mod 4, p ne divise pas M
    bon &= ((G_ - A_ - 2 * B_) % 4 == 0)
verdict("4d  G(x) = A(x) + 2*B(x) mod 4 (B = nb de n = 2^a p M^2 <= x, p = 1 mod 4), tout x <= %d" % M4, bon)

# ---------- 5. caractere : somme 2^omega(n) chi(n) ne donne que la parite ----------
Fchi = prefixe(lambda n: (1 << omega[n]) * chi(n))
Podd = prefixe(lambda n: 1 if (omega[n] == 1 and n % 2 == 1) else 0)
verdict("5   somme 2^omega(n) chi(n) = 1 + 2*#{p^k impair <= x} mod 4 (aucun bit nouveau a lui seul)",
        all((Fchi[x] - 1 - 2 * Podd[x]) % 4 == 0 for x in range(1, N + 1)))

print("BILAN :", "OK" if ok_global else "ERREUR")
