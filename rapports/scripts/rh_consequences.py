# Consequences explicites de l'hypothese de Riemann pour nos programmes.
# (recherche-rh-etat.md, sections 4 a 6)
#
# Sous HR (Schoenfeld 1976) :   |pi(x) - li(x)| < E(x) = sqrt(x) ln(x) / (8 pi)    pour x >= 2657.
#
# Partie A : la borne contre les valeurs exactes pi(10^n), n = 4 ... 25 (n <= 19 : recoupees par nos programmes).
# Partie B : la borne sur tout l'intervalle [2657, 2 000 000], par crible ; le seuil 2657 est le bon.
# Partie C : la borne contre ./lmo sur des x non ronds, et recoupement de la table de la partie A.
# Partie D : fenetre garantie pour le k-ieme premier ; cas k = 10^17.
# Partie E : nombre de bits de pi(x) que li(x) ne donne pas, x = 10^16 ... 10^25.
# Partie F : recherche deterministe d'un premier : balayage sqrt(x) ln x (Cramer explicite) contre x^(3/7).
# Partie G : seuil de Buthe (HR verifiee jusqu'a la hauteur T) : ce qui etait deja demontre avant.
# Partie H : test de Miller rendu deterministe par HRG (Bach) sur le premier trouve au rapport n.7.
#
# Usage : python3 rh_consequences.py        (environ 20 s ; construit ../c/lmo par make si besoin)
import math
import os
import subprocess
import numpy as np
from mpmath import mp, mpf, li as mpli, log as mplog, sqrt as mpsqrt, pi as mppi, zeta as mpzeta

mp.dps = 50
ok = True
ICI = os.path.dirname(os.path.abspath(__file__))
REP_C = os.path.join(ICI, "..", "c")
LMO = os.path.join(REP_C, "lmo")


def controle(cond, texte):
    global ok
    ok &= bool(cond)
    print(("OK     " if cond else "ERREUR ") + texte)


def E(x):
    """Borne de Schoenfeld sous HR."""
    x = mpf(x)
    return mpsqrt(x) * mplog(x) / (8 * mppi)


def sep(n):
    return "{:,}".format(int(n)).replace(",", " ")


def lmo(mode, n):
    r = subprocess.run([LMO, mode, str(n)], capture_output=True, text=True, timeout=120)
    return int(r.stdout.strip().split()[-1])


# pi(10^n). n <= 19 : valeurs publiees, recoupees par lmo, premiers, racine (rapport n.7).
# n >= 20 : valeurs publiees citees de memoire, controlees ici contre les ecarts li - pi publies (memoire aussi).
PI10 = {
    4: 1229, 5: 9592, 6: 78498, 7: 664579, 8: 5761455, 9: 50847534, 10: 455052511,
    11: 4118054813, 12: 37607912018, 13: 346065536839, 14: 3204941750802,
    15: 29844570422669, 16: 279238341033925, 17: 2623557157654233,
    18: 24739954287740860, 19: 234057667276344607,
    20: 2220819602560918840, 21: 21127269486018731928, 22: 201467286689315906290,
    23: 1925320391606803968923, 24: 18435599767349200867866, 25: 176846309399143769411680,
}
ECART_PUBLIE = {20: 222744644, 21: 597394254, 22: 1932355208, 23: 7250186216, 24: 17146907278, 25: 55160980939}

# ---------------------------------------------------------------------------------------------
print("Partie A : borne de Schoenfeld contre pi(10^n)")
print("    n    li(x) - pi(x)       borne E(x)     ecart / borne")
pire = 0
for n in sorted(PI10):
    x = mpf(10) ** n
    d = mpli(x) - PI10[n]
    r = abs(d) / E(x)
    pire = max(pire, r)
    print("   %2d  %16s  %16s      %.4f" % (n, sep(d), sep(E(x)), r))
controle(pire < 1, "|pi(10^n) - li(10^n)| < sqrt(x) ln x / (8 pi) pour n = 4 ... 25 ; pire rapport %.3f (n = 4)" % pire)
controle(all(int(mp.nint(mpli(mpf(10) ** n) - PI10[n])) == ECART_PUBLIE[n] for n in ECART_PUBLIE),
         "n = 20 ... 25 : les valeurs de pi et les ecarts li - pi cites de memoire se recoupent a l'unite")
r19 = abs(mpli(mpf(10) ** 19) - PI10[19]) / E(mpf(10) ** 19)
controle(r19 < 0.02, "a 10^19 l'ecart reel vaut %.2f %% de la borne : la borne est tres large" % (100 * r19))

# ---------------------------------------------------------------------------------------------
print()
print("Partie B : la borne sur tout [2657, 2 000 000]")
N = 2_000_000
crible = np.ones(N + 2, dtype=bool)
crible[:2] = False
for p in range(2, int(N ** 0.5) + 1):
    if crible[p]:
        crible[p * p::p] = False
PI = np.cumsum(crible)                       # PI[n] = pi(n)
# li(n) = li(2) + somme des integrales de 1/ln t sur [m, m+1], Gauss-Legendre a 3 points
m = np.arange(2, N + 1, dtype=np.float64)
g = math.sqrt(0.6)
inc = (5 / np.log(m + 0.5 - g / 2) + 8 / np.log(m + 0.5) + 5 / np.log(m + 0.5 + g / 2)) / 18
DEB = 200                                    # li exact (mpmath) jusqu'a DEB, quadrature au-dela
LI = np.concatenate(([0.0, 0.0], [float(mpli(j)) for j in range(2, DEB + 1)],
                     float(mpli(DEB)) + np.cumsum(inc[DEB - 2:])))                    # LI[n] = li(n), n <= N+1
controle(len(LI) == N + 2 and abs(LI[N] - float(mpli(N))) < 1e-7 and abs(LI[2657] - float(mpli(2657))) < 1e-9,
         "li par quadrature : ecart %.1e avec mpmath a 2 000 000" % abs(LI[N] - float(mpli(N))))
n = np.arange(0, N + 1)
B = np.zeros(N + 2)
B[2:] = np.sqrt(np.arange(2, N + 2)) * np.log(np.arange(2, N + 2)) / (8 * math.pi)
# sur [n, n+1[ : pi est constant, li et la borne croissent. Pire cas a droite pour li - pi, a gauche pour pi - li.
haut = LI[1:N + 2] - PI[:N + 1] - B[1:N + 2]          # sup de li(t) - pi(t) - E(t) sur [n, n+1[
bas = PI[:N + 1] - LI[:N + 1] - B[:N + 1]             # sup de pi(t) - li(t) - E(t)
viol = (haut > 0) | (bas >= 0)
controle(not viol[2657:N].any(), "aucune violation pour 2657 <= x < 2 000 000 (marge minimale %.4f, en x = 2657)" % (-haut[2657:N].max()))
dern = int(np.nonzero(viol[2:2657])[0].max()) + 2
controle(dern == 2656, "le seuil est exact : la borne est violee juste avant 2657 (li(2657) - 383 = %.3f > E = %.3f)"
         % (LI[2657] - 383, B[2657]))
controle(bool((LI[2:N + 1] > PI[2:N + 1]).all()), "li(x) > pi(x) pour tout entier 2 <= x <= 2 000 000 (pas de changement de signe ici)")

# ---------------------------------------------------------------------------------------------
print()
print("Partie C : contre ./lmo")
if not os.path.exists(LMO):
    subprocess.run(["make", "-C", REP_C], capture_output=True)
if not os.path.exists(LMO):
    controle(False, "programme ../c/lmo introuvable (lancer make dans rapports/c)")
else:
    controle(all(lmo("pi", 10 ** k) == PI10[k] for k in range(4, 17)), "lmo redonne la table pi(10^n) pour n = 4 ... 16")
    print("                       x                 pi(x)     li(x) - pi(x)        borne    rapport")
    pire = 0
    for x in (2657, 7777777777777, 123456789012345, 2718281828459045, 31415926535897932):
        v = lmo("pi", x)
        d = mpli(x) - v
        r = abs(d) / E(x)
        pire = max(pire, r)
        print("    %20s  %20s  %14s  %12s    %.4f" % (sep(x), sep(v), sep(d), sep(E(x)), r))
    controle(pire < 1, "borne respectee sur 5 valeurs non rondes calculees par lmo (pire rapport %.3f, en x = 2657)" % pire)

# ---------------------------------------------------------------------------------------------
print()
print("Partie D : fenetre garantie pour le k-ieme premier")


def resoudre(f, x0):
    """Zero de f croissante de derivee proche de 1/ln x : Newton."""
    x = mpf(x0)
    for _ in range(60):
        dx = f(x) * mplog(x)
        x -= dx
        if abs(dx) < mpf(10) ** (-20) * x:
            break
    return x


def R(x):
    """Fonction R de Riemann, serie de Gram."""
    L = mplog(x)
    s, t, k = mpf(1), mpf(1), 1
    while True:
        t *= L / k
        a = t / (k * mpzeta(k + 1))
        s += a
        if k > L and a < mpf(10) ** (-30) * s:
            return s
        k += 1


def fenetre(k):
    x0 = resoudre(lambda x: mpli(x) - k, k * math.log(k))
    xm = resoudre(lambda x: mpli(x) + E(x) - k, x0)     # pi(x) < li + E <= k pour x <= xm : donc p_k > xm
    xp = resoudre(lambda x: mpli(x) - E(x) - k, x0)     # pi(x) > li - E >= k pour x >= xp : donc p_k <= xp
    return x0, xm, xp


# p_k : k = 10^13, 10^15 calcules ici par lmo ; 10^16, 10^17 calcules au rapport n.7 ; 10^18, 10^19 cites de memoire
PK = {16: 394906913903735329, 17: 4185296581467695669, 18: 44211790234832169331, 19: 465675465116607065549}
if os.path.exists(LMO):
    PK[13] = lmo("pk", 10 ** 13)
    PK[15] = lmo("pk", 10 ** 15)
print("    k       largeur de la fenetre   premiers dedans (env.)   |p_k - li^-1(k)|   |p_k - R^-1(k)|   part de la demi-fenetre")
dedans = True
for e in sorted(PK):
    k = 10 ** e
    x0, xm, xp = fenetre(k)
    xr = resoudre(lambda x: R(x) - k, x0)
    p = PK[e]
    dedans &= bool(xm < p <= xp)
    print("    10^%d  %22s  %22s  %17s  %16s      %.4f"
          % (e, sep(xp - xm), sep((xp - xm) / mplog(x0)), sep(abs(p - x0)), sep(abs(p - xr)), abs(p - x0) / ((xp - xm) / 2)))
controle(dedans, "p_k est dans la fenetre ]x-, x+] pour k = 10^13 ... 10^19")
k = 10 ** 17
x0, xm, xp = fenetre(k)
print("    k = 10^17 : li^-1(k) = %s" % sep(x0))
print("                x- = %s" % sep(xm))
print("                x+ = %s" % sep(xp))
print("                largeur %s entiers, soit environ %s premiers candidats" % (sep(xp - xm), sep((xp - xm) / mplog(x0))))
print("                apres un calcul exact de pi(li^-1(k)) : crible garanti d'au plus %s entiers" % sep(max(xp - x0, x0 - xm)))
controle(abs((xp - xm) / (mpsqrt(x0) * mplog(x0) ** 2 / (4 * mppi)) - 1) < 1e-6,
         "largeur = sqrt(x) ln^2 x / (4 pi) a 10^-6 pres ; nombre de premiers = sqrt(x) ln x / (4 pi)")
rt = mpsqrt(k) * mplog(k) ** 2.5 / mppi
controle(max(xp - x0, x0 - xm) < rt, "la demi-fenetre (%s) est sous la borne publiee (1/pi) sqrt(k) ln^(5/2) k = %s (Arias de Reyna, Toulisse)"
         % (sep(max(xp - x0, x0 - xm)), sep(rt)))
controle(float(xp - xm) < 0.2 * float(x0) ** (2 / 3), "a k = 10^17 la fenetre (%.1e) est petite devant le cout x^(2/3) = %.1e du calcul de pi"
         % (float(xp - xm), float(x0) ** (2 / 3)))

# ---------------------------------------------------------------------------------------------
print()
print("Partie E : bits de pi(x) que li(x) ne donne pas (sous HR)")
print("    x        bits de pi(x)   valeurs possibles 2E(x)   bits inconnus   bits connus   bits qu'il faudrait vu l'ecart reel")
tab = {}
for e in range(16, 26):
    x = mpf(10) ** e
    tot = float(mplog(PI10[e], 2))
    inc = float(mplog(2 * E(x), 2))
    reel = float(mplog(2 * abs(mpli(x) - PI10[e]), 2))
    tab[e] = inc
    print("    10^%d      %6.1f     %22s        %5.1f          %5.1f           %5.1f" % (e, tot, sep(2 * E(x)), inc, tot - inc, reel))
controle(28 < tab[16] < 29 and 43 < tab[25] < 44, "bits inconnus : %.1f a 10^16, %.1f a 10^20, %.1f a 10^25 ; environ la moitie des bits de pi(x)"
         % (tab[16], tab[20], tab[25]))
controle(all(abs(tab[e] - (0.5 * e * math.log2(10) + math.log2(e * math.log(10) / (4 * math.pi)))) < 1e-9 for e in tab),
         "formule : bits inconnus = (1/2) log2 x + log2( ln x / (4 pi) )")
controle(tab[20] > 30, "la parite de pi(x) (1 bit, notre x^(3/7)) ne comble pas l'ecart : il reste %.0f bits a 10^20" % (tab[20] - 1))

# ---------------------------------------------------------------------------------------------
print()
print("Partie F : trouver un premier au-dela de x, de facon deterministe")
print("    x        balayage garanti (22/25) sqrt(x) ln x     x^(1/2)      x^(3/7)    balayage / x^(3/7)")
for e in (12, 18, 20, 25, 30):
    x = 10.0 ** e
    bal = 0.88 * math.sqrt(x) * math.log(x)
    print("    10^%d         %12.3e                     %10.3e   %10.3e      %10.1f" % (e, bal, x ** 0.5, x ** (3 / 7), bal / x ** (3 / 7)))
controle(0.88 * math.sqrt(1e20) * math.log(1e20) > 1e11, "a 10^20 : au plus %.1e tests de primalite sous HR ; ecarts reels : < ln^2 p pour p <= 4.10^18, soit moins de 1 840 (lu dans Carneiro et al.)"
         % (0.88 * math.sqrt(1e20) * math.log(1e20)))

# ---------------------------------------------------------------------------------------------
print()
print("Partie G : ce qui etait deja demontre (Buthe : HR verifiee jusqu'a T suffit si 4,92 sqrt(x / ln x) <= T)")


def seuil(T):
    x = mpf(10) ** 24
    for _ in range(100):
        x = (mpf(T) / mpf("4.92")) ** 2 * mplog(x)
    return float(x)


s1, s2, s3, s4 = seuil(3.061e10), seuil(1e11), seuil(2.445e12), seuil(3.0001753328e12)
print("    T = 3,061.10^10 : x <= %.2e      T = 10^11 : x <= %.2e      T = 2,445.10^12 : x <= %.2e" % (s1, s2, s3))
controle(abs(s1 / 1.89e21 - 1) < 0.01 and abs(s2 / 2.1e22 - 1) < 0.03 and abs(s3 / 1.4e25 - 1) < 0.03,
         "on retrouve les trois seuils imprimes dans l'article de Buthe (1,89.10^21 ; 2,1.10^22 ; 1,4.10^25)")
print("    T = 3 000 175 332 800 (Platt et Trudgian 2021, de memoire) : x <= %.2e" % s4)
controle(s4 > 1e25, "donc la borne de Schoenfeld etait deja un theoreme pour tout x <= 10^25 : rien ne change dans notre plage de calcul")

# ---------------------------------------------------------------------------------------------
print()
print("Partie H : test de Miller avec toutes les bases <= 2 ln^2 n (deterministe sous HRG, Bach 1990, de memoire)")


def miller(n, bases):
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2
        s += 1
    for a in bases:
        if a % n == 0:
            continue
        y = pow(a, d, n)
        if y in (1, n - 1):
            continue
        for _ in range(s - 1):
            y = y * y % n
            if y == n - 1:
                break
        else:
            return False
    return True


n3 = 107988911287502766349
lim = int(2 * math.log(n3) ** 2)
controle(n3 > 2 ** 64 and miller(n3, range(2, lim + 1)), "107 988 911 287 502 766 349 (rapport n.7, > 2^64) passe les %d bases de 2 a %d" % (lim - 1, lim))
controle(not miller(n3 + 2, range(2, lim + 1)) and miller(3215031751, (2, 3, 5, 7)),
         "temoins : n + 2 est rejete ; 3 215 031 751 (pseudo-premier fort en bases 2, 3, 5, 7) passe ces 4 bases")
controle(not miller(3215031751, range(2, int(2 * math.log(3215031751) ** 2) + 1)), "et il est rejete avec toutes les bases <= 2 ln^2 n")

print()
print("BILAN :", "OK" if ok else "ERREUR")
