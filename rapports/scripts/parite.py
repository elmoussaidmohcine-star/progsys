# Parite de pi(x) en temps ~ x^(4/9), sans aucune liste de nombres premiers.
# Version courte et lisible de rapports/c/parite.c (rapport n°5).
from math import isqrt


def racine(x, j):
    """Plus grand r tel que r^j <= x."""
    r = int(round(x ** (1.0 / j)))
    while r ** j > x:
        r -= 1
    while (r + 1) ** j <= x:
        r += 1
    return r


def D(N):
    """D(N) = somme des tau(n) pour n <= N = nombre de couples (u, v) avec uv <= N.
    On suit le bord convexe des points entiers au-dessus de l'hyperbole uv = N :
    environ N^(1/3) etapes."""
    if N < 1:
        return 0
    v, w = isqrt(N), racine(N, 3)
    x = N // v
    y = N // x + 1
    total = 0
    pile = [(1, 0), (1, 1)]                      # pentes en attente
    dedans = lambda a, b: a * b > N              # point strictement au-dessus de l'hyperbole
    while True:
        lx, ly = pile.pop()
        while dedans(x + lx, y - ly):            # avancer tant qu'on reste au-dessus
            total += x * ly + (ly + 1) * (lx - 1) // 2
            x += lx
            y -= ly
        if y <= w:
            break
        rx, ry = lx, ly
        while True:                              # retrouver une pente qui reste au-dessus
            lx, ly = pile[-1]
            if dedans(x + lx, y - ly):
                break
            rx, ry = lx, ly
            pile.pop()
        while True:                              # affiner entre les deux pentes (mediantes)
            mx, my = lx + rx, ly + ry
            if dedans(x + mx, y - my):
                lx, ly = mx, my
                pile.append((lx, ly))
            else:
                if (x + mx) ** 2 * ly >= N * lx:
                    break
                rx, ry = mx, my
    for i in range(1, y):                        # les dernieres lignes, une par une
        total += N // i
    return 2 * total - v * v


def pi_table(n):
    """pi(n) par la table du rapport n°2 (sert seulement pour n <= sqrt(x))."""
    if n < 2:
        return 0
    r = isqrt(n)
    petit = [i - 1 for i in range(r + 1)]
    petit[0] = 0
    grand = [0] + [n // i - 1 for i in range(1, r + 1)]
    for p in range(2, r + 1):
        if petit[p] == petit[p - 1]:
            continue
        s, p2 = petit[p - 1], p * p
        for i in range(1, min(r, n // p2) + 1):
            d = i * p
            grand[i] -= (grand[d] if d <= r else petit[n // d]) - s
        for t in range(r, p2 - 1, -1):
            petit[t] -= petit[t // p] - s
    return grand[1]


def parite_pi(x):
    """pi(x) modulo 2."""
    if x < 2:
        return 0
    rx = isqrt(x)
    # Avec D0 ~ x^(2/7) et U ~ x^(2/5), le meme calcul coute x^(3/7) (rapport n°7, parite.c).
    # Cette version garde le reglage simple du rapport n°5, en x^(4/9).
    D0 = max(1, min(rx, racine(x, 3)))           # seuil x^(1/3)
    U = max(D0, min(rx, int((x / D0) ** (2 / 3))))   # taille de la table, x^(4/9)

    # 1. table de mu et de M jusqu'a U (crible)
    mu = [1] * (U + 1)
    mu[0] = 0
    premier = [True] * (U + 1)
    for p in range(2, U + 1):
        if premier[p]:
            for k in range(p, U + 1, p):
                premier[k] = False
                mu[k] = -mu[k]
            for k in range(p * p, U + 1, p * p):
                mu[k] = 0
    M = [0] * (U + 1)
    for n in range(1, U + 1):
        M[n] = M[n - 1] + mu[n]

    # 2. petits d : somme des mu(d) D(x/d^2)
    F = sum(mu[d] * D(x // (d * d)) for d in range(1, D0 + 1) if mu[d])

    # 3. grands d, regroupes par m : somme des tau(m) (M(sqrt(x/m)) - M(D0))
    def mertens(y):
        if y <= U:
            return M[y]
        nk = y // U
        t = [0] * (nk + 1)                       # t[k] = M(y // k)
        for k in range(nk, 0, -1):
            v = y // k
            if v <= U:
                t[k] = M[v]
                continue
            s, i = 1, 2
            while i <= v:                        # M(v) = 1 - somme des M(v // i), i >= 2
                q = v // i
                j = v // q
                s -= (j - i + 1) * (M[q] if q <= U else t[k * i])
                i = j + 1
            t[k] = s
        return t[1]

    mmax = x // ((D0 + 1) ** 2)
    tau = [0] * (mmax + 1)
    for a in range(1, mmax + 1):
        for b in range(a, mmax + 1, a):
            tau[b] += 1
    for m in range(1, mmax + 1):
        F += tau[m] * (mertens(isqrt(x // m)) - M[D0])

    # 4. F = 1 + 2 (pi(x) + pi(x^(1/2)) + pi(x^(1/3)) + ...) modulo 4
    assert F % 2 == 1
    b = ((F - 1) // 2) % 2
    j = 2
    while racine(x, j) >= 2:
        b ^= pi_table(racine(x, j)) % 2
        j += 1
    return b


if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:
        print(parite_pi(eval(sys.argv[1].replace("^", "**"))))
    else:
        # verification contre un crible
        N = 20000
        c = [True] * (N + 1)
        c[0] = c[1] = False
        for i in range(2, isqrt(N) + 1):
            if c[i]:
                for k in range(i * i, N + 1, i):
                    c[k] = False
        cum, ok, vus = 0, True, 0
        for x in range(N + 1):
            cum += c[x]
            if x < 600 or x % 37 == 0:
                vus += 1
                ok &= parite_pi(x) == cum % 2
        print("parite contre crible, %d valeurs de x <= %d : %s" % (vus, N, "OK" if ok else "ERREUR"))
        connus = {10**6: 78498, 10**9: 50847534, 10**12: 37607912018}
        for x, v in connus.items():
            print("pi(%d) mod 2 = %d, attendu %d" % (x, parite_pi(x), v % 2))
