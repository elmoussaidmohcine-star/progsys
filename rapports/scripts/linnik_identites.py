# Identite de Linnik et ses lectures (rapports/recherche-unification.md, sections 2 et 3).
# Tout est controle par force brute, en arithmetique exacte (fractions).
#   1a  Pi(x) = somme_k (-1)^(k+1)/k * t_k(x),  t_k = nombre de k-uplets d'entiers >= 2 de produit <= x
#   1b  variante y-rugueuse : somme_k (-1)^(k+1)/k * t_k^y(x) = somme_{p > y, p^j <= x} 1/j
#   1c  forme binomiale : Pi(x) = -H_K + somme_j (-1)^(j+1) C(K,j)/j * T_j(x)   (K >= log2 x)
#   1d  meme polynome en z = -1 : somme_k (-1)^k t_k(x) = M(x) (Mertens)
#   2a  Linnik "premiers entre eux" : P1(x) = somme_k (-1)^(k+1) (k-1)! u_k(x), u_k entier
#   2b  u_k = nombre d'ensembles de k entiers >= 2 deux a deux premiers entre eux, produit <= x
#   2c  lecture modulo m : seuls restent les k avec m ne divisant pas (k-1)!
#   2d  interpolation : P1(x) = -H_J + somme_a g_a * somme a^omega ; pi(x) avec mu^2 * a^omega
#   2e  lecture l-adique : somme l^omega = 1 + l*P1 mod l^2 ; somme 2^omega = 1 + 2P1 + 4P2 mod 8
#   2f  zeta^l / zeta(l s) : somme_d mu(d) T_l(x/d^l) = 1 + l * somme_{l ne divise pas a} (1/a) pi(x^(1/a)) mod l^2
# Usage : python3 linnik_identites.py
from fractions import Fraction
from math import comb, factorial, gcd
from itertools import combinations

N = 20000
ok = True


def ligne(bon, texte):
    global ok
    ok &= bool(bon)
    print(("OK     " if bon else "ERREUR ") + texte)


# --- crible : plus petit facteur premier, omega, mu, puissances de premiers
ppf = list(range(N + 1))
for i in range(2, int(N ** 0.5) + 1):
    if ppf[i] == i:
        for j in range(i * i, N + 1, i):
            if ppf[j] == j:
                ppf[j] = i
omega = [0] * (N + 1)
mu = [1] * (N + 1)
kappa = [Fraction(0)] * (N + 1)      # 1/j sur p^j, 0 ailleurs
ppuiss = [0] * (N + 1)               # 1 si puissance de premier
premier = [0] * (N + 1)
for n in range(2, N + 1):
    m, w, sq, e = n, 0, False, 0
    while m > 1:
        p, e = ppf[m], 0
        while m % p == 0:
            m //= p
            e += 1
        w += 1
        sq |= e > 1
    omega[n] = w
    mu[n] = 0 if sq else (-1) ** w
    if w == 1:
        ppuiss[n] = 1
        kappa[n] = Fraction(1, e)
        premier[n] = 1 if e == 1 else 0


def cumul(a):
    s, out = 0, [0] * len(a)
    for i in range(1, len(a)):
        s += a[i]
        out[i] = s
    return out


Pi = cumul(kappa)                    # Pi(x) = somme pi(x^(1/k))/k
P1 = cumul(ppuiss)
pi = cumul(premier)
M = cumul(mu)


def puissances_convolution(f):
    """Liste des cumuls de f, f*f, f*f*f, ... (convolution de Dirichlet), tant que non nul. f(1) = 0."""
    supp = [d for d in range(2, N + 1) if f[d]]
    g, out = f[:], []
    while any(g):
        out.append(cumul(g))
        h = [0] * (N + 1)
        for d in supp:
            for m in range(d, N + 1, d):
                if g[m // d]:
                    h[m] += g[m // d]
        g = h
    return out


# --- 1a : Linnik
f = [0, 0] + [1] * (N - 1)
t = puissances_convolution(f)        # t[k-1][x] = t_k(x)
Kmax = len(t)
bon = all(sum(Fraction((-1) ** (k + 1), k) * t[k - 1][x] for k in range(1, Kmax + 1)) == Pi[x]
          for x in range(1, N + 1))
ligne(bon, "1a Linnik : Pi(x) = somme (-1)^(k+1) t_k(x)/k, tous les x <= %d (k jusqu'a %d)" % (N, Kmax))
ligne(Kmax == N.bit_length() - 1, "1a t_k(x) = 0 des que k > log2 x : dernier k non nul = %d" % Kmax)

# controle independant de t_2, t_3 par enumeration directe
X0 = 400
t2 = sum(1 for a in range(2, X0 + 1) for b in range(2, X0 // a + 1))
t3 = sum(1 for a in range(2, X0 + 1) for b in range(2, X0 // a + 1) for c in range(2, X0 // (a * b) + 1))
ligne(t2 == t[1][X0] and t3 == t[2][X0], "1a t_2(%d) = %d et t_3(%d) = %d par enumeration directe" % (X0, t2, X0, t3))

# --- 1b : variante rugueuse
for y in (2, 3, 5, 7, 13, 27, 50, 141):
    fy = [0] * (N + 1)
    for n in range(2, N + 1):
        m, r = n, True
        while m > 1:
            if ppf[m] <= y:
                r = False
                break
            m //= ppf[m]
        fy[n] = 1 if r else 0
    ty = puissances_convolution(fy)
    cible = cumul([kappa[n] if n > 1 and ppf[n] > y else Fraction(0) for n in range(N + 1)])
    bon = all(sum(Fraction((-1) ** (k + 1), k) * ty[k - 1][x] for k in range(1, len(ty) + 1)) == cible[x]
              for x in range(1, N + 1))
    # borne du nombre de termes : k <= log x / log(y+)
    q = next(n for n in range(y + 1, N) if premier[n])
    kth = 0
    while q ** (kth + 1) <= N:
        kth += 1
    ligne(bon and len(ty) == kth, "1b rugueux y = %3d : identite pour tout x <= %d ; termes k <= %d (prevu %d)"
          % (y, N, len(ty), kth))

# --- 1c : forme binomiale avec les T_j (sommes de tau_j)
T = [None, [0] + list(range(1, N + 1))]            # T_1(x) = x
for j in range(2, Kmax + 3):
    # t_k -> T_j : T_j = somme_k C(j,k) t_k (t_0 = 1)
    T.append([0] + [1 + sum(comb(j, k) * t[k - 1][x] for k in range(1, min(j, Kmax) + 1)) for x in range(1, N + 1)])
tau3 = [0] * (N + 1)                               # controle direct de T_3
tau = [0] * (N + 1)
for d in range(1, N + 1):
    for m in range(d, N + 1, d):
        tau[m] += 1
for d in range(1, N + 1):
    for m in range(d, N + 1, d):
        tau3[m] += tau[m // d]
ligne(cumul(tau)[1:] == T[2][1:] and cumul(tau3)[1:] == T[3][1:], "1c T_2 et T_3 (sommes de tau, tau_3) retrouves a partir des t_k")
for K in (Kmax, Kmax + 2):
    H = sum(Fraction(1, k) for k in range(1, K + 1))
    bon = all(-H + sum(Fraction((-1) ** (j + 1) * comb(K, j), j) * T[j][x] for j in range(1, K + 1)) == Pi[x]
              for x in range(1, N + 1))
    ligne(bon, "1c Pi(x) = -H_K + somme (-1)^(j+1) C(K,j)/j T_j(x), K = %d, tous les x <= %d" % (K, N))

# --- 1d : z = -1 donne Mertens
bon = all(1 + sum((-1) ** k * t[k - 1][x] for k in range(1, Kmax + 1)) == M[x] for x in range(1, N + 1))
ligne(bon, "1d meme polynome en z = -1 : 1 + somme (-1)^k t_k(x) = M(x), tous les x <= %d" % N)

# --- 1e : identites de Heath-Brown et de Vaughan (section 5.2), en flottants, n <= NH
from math import log
NH = 2000


def conv(f, g):
    h = [0.0] * (NH + 1)
    for d in range(1, NH + 1):
        if f[d]:
            fd = f[d]
            for m in range(d, NH + 1, d):
                h[m] += fd * g[m // d]
    return h


Lam = [0.0] * (NH + 1)
for n in range(2, NH + 1):
    if ppuiss[n]:
        Lam[n] = log(ppf[n])
un = [0.0] + [1.0] * NH
lg = [0.0] + [log(n) for n in range(1, NH + 1)]
for K, z in ((1, NH), (2, 45), (3, 13), (4, 7), (11, 1)):
    muz = [0.0] + [float(mu[n]) if n <= z else 0.0 for n in range(1, NH + 1)]
    tot = [0.0] * (NH + 1)
    mj = [0.0, 1.0] + [0.0] * (NH - 1)             # mu_z^(*j)
    uj = None                                      # 1^(*(j-1)) * log
    for j in range(1, K + 1):
        mj = conv(mj, muz)
        uj = lg if j == 1 else conv(uj, un)
        terme = conv(mj, uj)
        c = (-1) ** (j - 1) * comb(K, j)
        tot = [a + c * b for a, b in zip(tot, terme)]
    borne = min(NH, (z + 1) ** K - 1)
    bon = max(abs(tot[n] - Lam[n]) for n in range(1, borne + 1)) < 1e-6
    ligne(bon, "1e Heath-Brown K = %2d, z = %4d : Lambda retrouvee pour tout n <= %d%s"
          % (K, z, borne, " (z = 1 : c'est Linnik, forme binomiale)" if z == 1 else ""))
U, V = 12, 20
LU = [v if n <= U else 0.0 for n, v in enumerate(Lam)]
LgU = [v if n > U else 0.0 for n, v in enumerate(Lam)]
mV = [0.0] + [float(mu[n]) if n <= V else 0.0 for n in range(1, NH + 1)]
mgV = [0.0] + [float(mu[n]) if n > V else 0.0 for n in range(1, NH + 1)]
t2_, t3_, t4_ = conv(mV, lg), conv(conv(mV, LU), un), conv(conv(mgV, LgU), un)
bon = max(abs(LU[n] + t2_[n] - t3_[n] + t4_[n] - Lam[n]) for n in range(1, NH + 1)) < 1e-6
ligne(bon, "1e Vaughan U = %d, V = %d : Lambda = L<=U + mu<=V*ln - mu<=V*L<=U*1 + mu>V*L>U*1, tout n <= %d" % (U, V, NH))

# --- 2a : Linnik premiers entre eux. u_k(x) = somme_n S(omega(n), k), S = Stirling 2e espece
J = max(omega)
S = [[0] * (J + 2) for _ in range(J + 2)]
S[0][0] = 1
for n in range(1, J + 2):
    for k in range(1, n + 1):
        S[n][k] = k * S[n - 1][k] + S[n - 1][k - 1]
u = [None] + [cumul([0, 0] + [S[omega[n]][k] for n in range(2, N + 1)]) for k in range(1, J + 1)]
bon = all(sum((-1) ** (k + 1) * factorial(k - 1) * u[k][x] for k in range(1, J + 1)) == P1[x] for x in range(1, N + 1))
ligne(bon, "2a P1(x) = somme (-1)^(k+1) (k-1)! u_k(x), entiers, tous les x <= %d (k <= %d = max omega)" % (N, J))

# --- 2b : u_k compte bien les ensembles de k entiers >= 2 premiers entre eux deux a deux
X0 = 300
for k in (2, 3):
    c = 0
    for combi in combinations(range(2, X0 + 1), k):
        prod = 1
        for v in combi:
            prod *= v
        if prod <= X0 and all(gcd(a, b) == 1 for a, b in combinations(combi, 2)):
            c += 1
    ligne(c == u[k][X0], "2b u_%d(%d) = %d par enumeration directe des ensembles" % (k, X0, c))
F = cumul([0] + [2 ** omega[n] for n in range(1, N + 1)])
bon = all(2 * u[2][x] == F[x] - 2 * x + 1 for x in range(1, N + 1))
ligne(bon, "2b u_2(x) = (F(x) - 2x + 1)/2 avec F = somme 2^omega (la quantite de parite.c)")

# --- 2c : lecture modulo m
for m in (2, 3, 4, 5, 6, 7, 8, 9, 16):
    kk = [k for k in range(1, J + 1) if factorial(k - 1) % m]
    bon = all((sum((-1) ** (k + 1) * factorial(k - 1) * u[k][x] for k in kk) - P1[x]) % m == 0 for x in range(1, N + 1))
    # et le dernier terme garde est necessaire (si present dans la plage)
    court = kk[:-1]
    besoin = any((sum((-1) ** (k + 1) * factorial(k - 1) * u[k][x] for k in court) - P1[x]) % m for x in range(1, N + 1))
    kth = next(k for k in range(1, 99) if factorial(k) % m == 0)      # regle : k <= kth
    ligne(bon and (besoin or len(kk) == 1) and kk[-1] == min(kth, J),
          "2c P1(x) mod %2d : regle k <= %d ; dans la plage (max omega = %d) k <= %d suffit%s"
          % (m, kth, J, kk[-1], " et k = %d est necessaire" % kk[-1] if besoin else ""))

# --- 2d : interpolation de Lagrange en z = 1..J
sqf = [0] + [1 if mu[n] else 0 for n in range(1, N + 1)]
R = [None] + [cumul([0] + [a ** omega[n] for n in range(1, N + 1)]) for a in range(1, J + 3)]
Q = [None] + [cumul([0] + [sqf[n] * a ** omega[n] for n in range(1, N + 1)]) for a in range(1, J + 3)]
for JJ in (J, J + 2):
    H = sum(Fraction(1, k) for k in range(1, JJ + 1))
    g = [None] + [Fraction((-1) ** (a + 1) * comb(JJ, a), a) for a in range(1, JJ + 1)]
    b1 = all(-H + sum(g[a] * R[a][x] for a in range(1, JJ + 1)) == P1[x] for x in range(1, N + 1))
    b2 = all(-H + sum(g[a] * Q[a][x] for a in range(1, JJ + 1)) == pi[x] for x in range(1, N + 1))
    ligne(b1, "2d P1(x) = -H_J + somme g_a * somme_n a^omega(n), J = %d, tous les x <= %d" % (JJ, N))
    ligne(b2, "2d pi(x) = -H_J + somme g_a * somme_n mu^2(n) a^omega(n), J = %d, tous les x <= %d" % (JJ, N))
# avec un degre trop petit la formule est fausse des le premier n ayant J facteurs premiers
JJ = J - 1
H = sum(Fraction(1, k) for k in range(1, JJ + 1))
g = [None] + [Fraction((-1) ** (a + 1) * comb(JJ, a), a) for a in range(1, JJ + 1)]
x0 = next(x for x in range(1, N + 1) if -H + sum(g[a] * Q[a][x] for a in range(1, JJ + 1)) != pi[x])
prim = next(n for n in range(1, N + 1) if omega[n] == J)
ligne(x0 == prim, "2d degre J - 1 = %d : la formule casse exactement en x = %d = premier entier a %d facteurs premiers" % (JJ, x0, J))

# --- 2e : lecture l-adique du polynome R_x(z) = somme z^omega
P2 = cumul([0] + [1 if omega[n] == 2 else 0 for n in range(1, N + 1)])
for l in (2, 3, 5, 7):
    bon = all((R[l][x] - 1 - l * P1[x]) % (l * l) == 0 for x in range(1, N + 1))
    ligne(bon, "2e somme %d^omega = 1 + %d*P1(x) mod %d, tous les x <= %d" % (l, l, l * l, N))
bon = all((R[2][x] - 1 - 2 * P1[x] - 4 * P2[x]) % 8 == 0 for x in range(1, N + 1))
ligne(bon, "2e somme 2^omega = 1 + 2*P1 + 4*P2 mod 8 (deuxieme ordre : les paires apparaissent)")

# --- 2f : zeta^l / zeta(l s)
def racine(x, a):
    r = int(round(x ** (1.0 / a)))
    while r ** a > x:
        r -= 1
    while (r + 1) ** a <= x:
        r += 1
    return r


for l in (2, 3, 5):
    bon = True
    for x in list(range(1, 3000)) + list(range(N - 500, N + 1)):
        g_ = sum(mu[d] * T[l][x // d ** l] for d in range(1, racine(x, l) + 1))
        if l == 2:
            droite = 1 + 2 * P1[x]
        else:
            droite = 1 + l * sum(pow(a, -1, l) * pi[racine(x, a)] for a in range(1, x.bit_length() + 1) if a % l)
        bon &= (g_ - droite) % (l * l) == 0
    if l == 2:
        ligne(bon, "2f somme_d mu(d) T_2(x/d^2) = 1 + 2*P1(x) mod 4 (tous les exposants a comptent : terme m = 2 de l'exponentielle)")
    else:
        ligne(bon, "2f somme_d mu(d) T_%d(x/d^%d) = 1 + %d * somme_{%d ne divise pas a} (1/a) pi(x^(1/a)) mod %d" % (l, l, l, l, l * l))

print("BILAN :", "OK" if ok else "ERREUR")
