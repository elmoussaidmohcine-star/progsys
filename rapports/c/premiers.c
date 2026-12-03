/*
 * premiers.c - comptage exact de pi(x) en x^(2/3) et calcul direct de p_k.
 *
 *   ./premiers pi  X      nombre de premiers <= X
 *   ./premiers pk  K      K-ieme nombre premier
 *   ./premiers test       verifications (crible exhaustif + valeurs connues)
 *
 * X et K s'ecrivent en entier (1000000) ou en puissance (10^12).
 * Aucune liste de nombres premiers n'est fournie : ils sont decouverts au vol.
 *
 * Principe (rapport n°3) : la table S(v) du rapport n°2, definie aux seuls
 * points v = floor(x/i), est coupee en deux au seuil y ~ (x/ln x)^(2/3) :
 *   - v >  y : gardee explicitement (x/y valeurs), mise a jour par
 *              S(v) <- S(v) - [ S(v/p) - S(p-1) ] ;
 *   - v <= y : plus de table ; S(v) est le nombre d'entiers non encore cribles
 *              dans [2, v], lu dans un arbre de Fenwick pose sur un crible.
 */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

typedef uint64_t u64;
typedef int64_t i64;

static double facteur_y = 1.0; /* reglage du seuil y (option -y) */

static u64 isqrt64(u64 n)
{
    u64 r = (u64)sqrtl((long double)n);
    while (r * r > n)
        r--;
    while ((r + 1) * (r + 1) <= n)
        r++;
    return r;
}

static void *xmalloc(size_t n)
{
    void *p = malloc(n);
    if (!p) {
        fprintf(stderr, "memoire insuffisante (%zu octets)\n", n);
        exit(1);
    }
    return p;
}

/* pi(x) par crible simple, pour les petits x et pour les tests. */
static u64 pi_crible(u64 x)
{
    if (x < 2)
        return 0;
    unsigned char *c = xmalloc(x + 1);
    memset(c, 1, x + 1);
    c[0] = c[1] = 0;
    for (u64 i = 2; i * i <= x; i++)
        if (c[i])
            for (u64 j = i * i; j <= x; j += i)
                c[j] = 0;
    u64 n = 0;
    for (u64 i = 2; i <= x; i++)
        n += c[i];
    free(c);
    return n;
}

static u64 pi_rapide(u64 x)
{
    if (x < 10000)
        return pi_crible(x);

    u64 r = isqrt64(x);
    double lx = log((double)x);
    u64 y = (u64)(facteur_y * pow((double)x / lx, 2.0 / 3.0));
    if (y < r + 1)
        y = r + 1;
    if (y > x / 2)
        y = x / 2;
    if (y >= (1ull << 31)) {
        fprintf(stderr, "x trop grand pour cette version (seuil y = %llu)\n",
                (unsigned long long)y);
        exit(1);
    }
    u64 I = x / (y + 1); /* i <= I  <=>  x/i > y */

    i64 *grand = xmalloc((I + 1) * sizeof *grand);
    for (u64 i = 1; i <= I; i++)
        grand[i] = (i64)(x / i) - 1;

    /* crible sur [1, y] et arbre de Fenwick du nombre de survivants */
    unsigned char *raye = xmalloc(y + 1);
    memset(raye, 0, y + 1);
    raye[0] = raye[1] = 1;
    int32_t *arbre = xmalloc((y + 1) * sizeof *arbre);
    arbre[0] = 0;
    for (u64 n = 1; n <= y; n++)
        arbre[n] = (n >= 2);
    for (u64 n = 1; n <= y; n++) {
        u64 m = n + (n & -n);
        if (m <= y)
            arbre[m] += arbre[n];
    }

    i64 nb = 0; /* nombre de premiers < p, c'est-a-dire S(p-1) */
    for (u64 p = 2; p <= r; p++) {
        if (raye[p])
            continue;
        u64 imax = x / (p * p);
        if (imax > I)
            imax = I;
        for (u64 i = 1; i <= imax; i++) {
            u64 d = i * p;
            i64 s;
            if (d <= I) {
                s = grand[d];
            } else {
                s = 0;
                for (u64 w = x / d; w; w &= w - 1)
                    s += arbre[w];
            }
            grand[i] -= s - nb;
        }
        for (u64 m = p * p; m <= y; m += p) {
            if (!raye[m]) {
                raye[m] = 1;
                for (u64 w = m; w <= y; w += w & -w)
                    arbre[w]--;
            }
        }
        nb++;
    }
    u64 res = (u64)grand[1];
    free(grand);
    free(raye);
    free(arbre);
    return res;
}

/* Logarithme integral li(x) = gamma + ln ln x + somme (ln x)^n / (n n!). */
static long double li(long double x)
{
    long double l = logl(x), terme = 1, s = 0;
    for (int n = 1; n < 400; n++) {
        terme *= l / n;
        s += terme / n;
        if (terme / n < 1e-22L * s)
            break;
    }
    return 0.57721566490153286061L + logl(l) + s;
}

/* Premiers de la tranche [a, b] (b - a petit), par crible segmente. */
static unsigned char *tranche(u64 a, u64 b)
{
    u64 n = b - a + 1, r = isqrt64(b);
    unsigned char *base = xmalloc(r + 1), *seg = xmalloc(n);
    memset(base, 1, r + 1);
    memset(seg, 1, n);
    for (u64 p = 2; p <= r; p++) {
        if (!base[p])
            continue;
        for (u64 j = p * p; j <= r; j += p)
            base[j] = 0;
        u64 m = (a + p - 1) / p * p;
        if (m < p * p)
            m = p * p;
        for (; m <= b; m += p)
            seg[m - a] = 0;
    }
    if (a == 0)
        seg[0] = 0;
    if (a <= 1 && b >= 1)
        seg[1 - a] = 0;
    free(base);
    return seg;
}

/* p_k : UNE evaluation de pi en x0 = li^-1(k), puis un crible local. */
static u64 kieme_premier(u64 k)
{
    if (k < 1)
        return 0;
    if (k <= 1000) { /* p_1000 = 7919 : crible direct */
        unsigned char *s = tranche(0, 8000);
        u64 j = 0;
        for (u64 n = k; n; j++)
            n -= s[j];
        free(s);
        return j - 1;
    }
    long double x = (long double)k * logl((long double)k);
    for (int n = 0; n < 60; n++)
        x -= (li(x) - (long double)k) * logl(x);
    u64 x0 = x < 10 ? 10 : (u64)x;
    u64 c = pi_rapide(x0);
    u64 L = 1u << 20;

    if (c < k) { /* monter : (k-c)-ieme premier > x0 */
        u64 reste = k - c;
        for (u64 a = x0 + 1;; a += L) {
            unsigned char *s = tranche(a, a + L - 1);
            for (u64 j = 0; j < L; j++)
                if (s[j] && --reste == 0) {
                    free(s);
                    return a + j;
                }
            free(s);
        }
    }
    /* descendre : (c-k+1)-ieme premier <= x0 en partant du haut */
    u64 reste = c - k + 1;
    for (u64 b = x0;;) {
        u64 a = b >= L ? b - L + 1 : 0;
        unsigned char *s = tranche(a, b);
        for (u64 j = b - a + 1; j-- > 0;)
            if (s[j] && --reste == 0) {
                free(s);
                return a + j;
            }
        free(s);
        b = a - 1;
    }
}

static u64 lire(const char *s)
{
    char *fin;
    u64 a = strtoull(s, &fin, 10);
    if (*fin == '^') {
        u64 e = strtoull(fin + 1, &fin, 10), v = 1;
        while (e--)
            v *= a;
        a = v;
    }
    if (*fin) {
        fprintf(stderr, "nombre illisible : %s\n", s);
        exit(1);
    }
    return a;
}

static double chrono(void)
{
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec * 1e-9;
}

static int tests(void)
{
    int ok = 1;

    /* 1. pi_rapide contre un crible */
    u64 N = 3000000;
    unsigned char *s = tranche(0, N);
    u64 cum = 0, vus = 0;
    for (u64 x = 0; x <= N; x++) {
        cum += s[x];
        if (x >= 10000 && (x < 12000 || x % 9973 == 0 || s[x])) {
            if (s[x] && x % 7 && x > 12000)
                continue; /* un premier sur 7 suffit */
            vus++;
            if (pi_rapide(x) != cum) {
                printf("ERREUR pi(%llu)\n", (unsigned long long)x);
                ok = 0;
            }
        }
    }
    printf("pi_rapide contre crible, %llu valeurs de x <= %llu : %s\n",
           (unsigned long long)vus, (unsigned long long)N, ok ? "OK" : "ERREUR");

    /* 2. p_k contre le crible, pour tous les k jusqu'a pi(N)/20 puis par pas */
    int okk = 1;
    u64 k = 0, testes = 0;
    for (u64 x = 0; x <= N; x++) {
        if (!s[x])
            continue;
        k++;
        if (k <= 3000 || k % 499 == 0) {
            testes++;
            if (kieme_premier(k) != x) {
                printf("ERREUR p_%llu\n", (unsigned long long)k);
                okk = 0;
            }
        }
    }
    free(s);
    printf("p_k contre crible, %llu valeurs de k <= %llu : %s\n",
           (unsigned long long)testes, (unsigned long long)k, okk ? "OK" : "ERREUR");
    ok &= okk;

    /* 3. valeurs publiees */
    static const u64 pi10[] = {0, 4, 25, 168, 1229, 9592, 78498, 664579,
                               5761455, 50847534, 455052511, 4118054813ull,
                               37607912018ull, 346065536839ull};
    static const u64 pk10[] = {2, 29, 541, 7919, 104729, 1299709, 15485863,
                               179424673, 2038074743, 22801763489ull,
                               252097800623ull, 2760727302517ull};
    printf("\n  n   pi(10^n)          temps(s)\n");
    u64 x = 1;
    for (int n = 1; n <= 13; n++) {
        x *= 10;
        double t = chrono();
        u64 v = pi_rapide(x);
        t = chrono() - t;
        printf(" %2d   %-15llu  %7.2f  %s\n", n, (unsigned long long)v, t,
               v == pi10[n] ? "OK" : "ERREUR");
        ok &= v == pi10[n];
    }
    printf("\n  n   p_(10^n)          temps(s)\n");
    k = 1;
    for (int n = 0; n <= 11; n++) {
        double t = chrono();
        u64 v = kieme_premier(k);
        t = chrono() - t;
        printf(" %2d   %-15llu  %7.2f  %s\n", n, (unsigned long long)v, t,
               v == pk10[n] ? "OK" : "ERREUR");
        ok &= v == pk10[n];
        k *= 10;
    }
    printf("\n%s\n", ok ? "TOUT EST CORRECT" : "DES ERREURS");
    return !ok;
}

int main(int argc, char **argv)
{
    if (argc >= 3 && !strcmp(argv[1], "-y")) {
        facteur_y = atof(argv[2]);
        argv += 2;
        argc -= 2;
    }
    if (argc == 2 && !strcmp(argv[1], "test"))
        return tests();
    if (argc == 3 && (!strcmp(argv[1], "pi") || !strcmp(argv[1], "pk"))) {
        u64 n = lire(argv[2]);
        double t = chrono();
        u64 v = argv[1][1] == 'i' ? pi_rapide(n) : kieme_premier(n);
        t = chrono() - t;
        printf("%llu\n", (unsigned long long)v);
        fprintf(stderr, "temps : %.2f s\n", t);
        return 0;
    }
    fprintf(stderr, "usage : %s [-y facteur] pi X | pk K | test\n", argv[0]);
    return 2;
}
