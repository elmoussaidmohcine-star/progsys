/*
 * parite.c - parite de pi(x) en temps ~ x^(3/7), donc SOUS la racine de x.
 *
 *   ./parite [-v] [-a A] [-u B] [-t T] X   affiche pi(X) mod 2   (X entier, 10^18 ou 2^64)
 *        -a, -u : constantes des seuils D0 et U ; -t : taille maximale de la table
 *   ./parite intervalle A B    parite du nombre de premiers dans [A, B]
 *   ./parite trouver A B       si ce nombre est impair, trouve un premier de [A, B]
 *                              par dichotomie, sans aucun test de primalite
 *   ./parite test              verifications
 *
 * Idee (Polymath4, arXiv 1009.3956, section 2) : 2^omega(n) vaut 1 pour n = 1,
 * 2 pour une puissance de premier, un multiple de 4 sinon. Donc
 *
 *     F(x) = somme_{n <= x} 2^omega(n)  =  1 + 2 * somme_{j >= 1} pi(x^(1/j))   (mod 4)
 *
 * et F se calcule sans connaitre les premiers :
 *
 *     F(x) = somme_d mu(d) * D(x / d^2),      D(y) = somme_{n <= y} tau(n).
 *
 * Decoupage au seuil D0 ~ x^(2/7) (rapport n°7 ; le rapport n°5 prenait x^(1/3)) :
 *   - d <= D0 : D(x/d^2) par comptage des points entiers sous l'hyperbole,
 *               en (x/d^2)^(1/3) operations chacun ; total x^(1/3) D0^(1/3) = x^(3/7) ;
 *   - d >  D0 : on regroupe par m = n/d^2 <= x/D0^2 = x^(3/7) :
 *               somme_m tau(m) * ( M(sqrt(x/m)) - M(D0) ),  M = fonction de Mertens,
 *               avec une table de M jusqu'a U ~ x^(2/5) ; au-dela de la table
 *               (m < x/U^2 seulement), M vient d'une recurrence.
 * Tout le calcul se fait modulo 2^64 ; seul le resultat modulo 4 sert.
 */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

typedef uint64_t u64;
typedef int64_t i64;
typedef uint32_t u32;
typedef unsigned __int128 u128;

static int bavard = 0;
static double reglage = 0.6;   /* D0 = reglage * x^(2/7) */
static double reglage_u = 2.0; /* U = reglage_u * x^(2/5), plafonne par table_max */
static double table_max = 1.2e9;

static double chrono(void)
{
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec * 1e-9;
}

static void *xmalloc(size_t n)
{
    void *p = malloc(n ? n : 1);
    if (!p) {
        fprintf(stderr, "memoire insuffisante (%zu octets)\n", n);
        exit(1);
    }
    return p;
}

/* plus grand r tel que r^j <= x */
static u64 racine_j(u128 x, int j)
{
    u64 r = (u64)powl((long double)x, 1.0L / j);
    for (;;) { /* descendre tant que r^j > x */
        u128 p = 1;
        for (int i = 0; i < j && p <= x; i++)
            p *= r;
        if (p <= x)
            break;
        r--;
    }
    for (;;) { /* monter tant que (r+1)^j <= x */
        u128 p = 1;
        for (int i = 0; i < j && p <= x; i++)
            p *= r + 1;
        if (p > x)
            break;
        r++;
    }
    return r;
}

/*
 * D(N) = somme_{n <= N} tau(n) = somme_{i <= N} floor(N / i), modulo 2^64.
 * Parcours de l'enveloppe convexe des points entiers situes au-dessus de
 * l'hyperbole xy = N, par descente dans l'arbre de Stern-Brocot des pentes :
 * environ N^(1/3) etapes.
 */
static _Thread_local u64 *px, *py; /* pile de pentes, agrandie au besoin */
static _Thread_local int cap_pile;

static u64 D(u128 N)
{
    if (N < 1)
        return 0;
    u64 v = racine_j(N, 2), w = racine_j(N, 3);
    u64 x = (u64)(N / v), y = (u64)(N / x) + 1, ret = 0;
    int h = 0;
    if (!cap_pile) {
        cap_pile = 1024;
        px = xmalloc(cap_pile * sizeof(u64));
        py = xmalloc(cap_pile * sizeof(u64));
    }
    px[h] = 1, py[h++] = 0;
    px[h] = 1, py[h++] = 1;
#define DEDANS(a, b) ((u128)(a) * (b) > N)
    for (;;) {
        u64 lx = px[--h], ly = py[h];
        while (DEDANS(x + lx, y - ly)) {
            ret += x * ly + (ly + 1) * (lx - 1) / 2;
            x += lx, y -= ly;
        }
        if (y <= w)
            break;
        u64 rx = lx, ry = ly;
        for (;;) {
            lx = px[h - 1], ly = py[h - 1];
            if (DEDANS(x + lx, y - ly))
                break;
            rx = lx, ry = ly;
            h--;
        }
        for (;;) {
            u64 mx = lx + rx, my = ly + ry;
            if (DEDANS(x + mx, y - my)) {
                lx = mx, ly = my;
                if (h == cap_pile) {
                    cap_pile *= 2;
                    px = realloc(px, cap_pile * sizeof(u64));
                    py = realloc(py, cap_pile * sizeof(u64));
                    if (!px || !py) {
                        fprintf(stderr, "memoire insuffisante\n");
                        exit(1);
                    }
                }
                px[h] = lx, py[h++] = ly;
            } else {
                /* test (x+mx)^2 ly >= N lx ; un debordement a gauche vaut « vrai » */
                u128 g;
                if (__builtin_mul_overflow((u128)(x + mx) * (x + mx), (u128)ly, &g) ||
                    g >= N * lx)
                    break;
                rx = mx, ry = my;
            }
        }
    }
#undef DEDANS
    for (u64 i = 1; i < y; i++)
        ret += (u64)(N / i);
    return ret * 2 - v * v;
}

/* pi(n) pour n modeste (ici n <= sqrt(x)) : table du rapport n°2. */
static u64 pi_table(u64 n)
{
    if (n < 2)
        return 0;
    u64 r = racine_j(n, 2);
    u64 *petit = xmalloc((r + 2) * sizeof(u64)), *grand = xmalloc((r + 2) * sizeof(u64));
    for (u64 i = 1; i <= r; i++) {
        petit[i] = i - 1;
        grand[i] = n / i - 1;
    }
    petit[0] = 0;
    for (u64 p = 2; p <= r; p++) {
        if (petit[p] == petit[p - 1])
            continue;
        u64 s = petit[p - 1], p2 = p * p, imax = n / p2 < r ? n / p2 : r;
        for (u64 i = 1; i <= imax; i++) {
            u64 d = i * p;
            grand[i] -= (d <= r ? grand[d] : petit[n / d]) - s;
        }
        for (u64 t = r; t >= p2; t--)
            petit[t] -= petit[t / p] - s;
    }
    u64 res = grand[1];
    free(petit);
    free(grand);
    return res;
}

/* Table de mu et de M jusqu'a U, par crible lineaire. */
static signed char *mu;
static int32_t *Mtab;
static u64 U;

static void crible_mu(u64 borne)
{
    U = borne;
    mu = xmalloc(U + 1);
    Mtab = xmalloc((U + 1) * sizeof(int32_t));
    unsigned char *comp = xmalloc(U + 1);
    memset(comp, 0, U + 1);
    u32 *pr = xmalloc((size_t)(1.3 * U / (log((double)U + 2) - 1) + 100) * sizeof(u32));
    u64 np = 0;
    mu[0] = 0;
    mu[1] = 1;
    for (u64 i = 2; i <= U; i++) {
        if (!comp[i]) {
            pr[np++] = (u32)i;
            mu[i] = -1;
        }
        for (u64 k = 0; k < np; k++) {
            u64 t = i * pr[k];
            if (t > U)
                break;
            comp[t] = 1;
            if (i % pr[k] == 0) {
                mu[t] = 0;
                break;
            }
            mu[t] = -mu[i];
        }
    }
    free(comp);
    free(pr);
    Mtab[0] = 0;
    for (u64 i = 1; i <= U; i++)
        Mtab[i] = Mtab[i - 1] + mu[i];
}

/* M(y) par la relation M(y) = 1 - somme_{k >= 2} M(y / k), table en dessous de U. */
static _Thread_local i64 *tampon;
static u64 taille_tampon;
static i64 mertens(u64 y)
{
    if (y <= U)
        return Mtab[y];
    if (!tampon)
        tampon = xmalloc(taille_tampon * sizeof(i64));
    u64 nk = y / U; /* y/k > U implique k <= nk */
    for (u64 k = nk; k >= 1; k--) {
        u64 v = y / k;
        if (v <= U) {
            tampon[k] = Mtab[v];
            continue;
        }
        i64 s = 1;
        for (u64 i = 2, j; i <= v; i = j + 1) {
            u64 q = v / i;
            j = v / q;
            s -= (i64)(j - i + 1) * (q <= U ? Mtab[q] : tampon[k * i]);
        }
        tampon[k] = s;
    }
    return tampon[1];
}

/* pi(x) mod 2 */
static int parite_pi(u128 x)
{
    if (x < 2)
        return 0;
    double t0 = chrono(), t1;
    u64 rx = racine_j(x, 2);
    /* D0 ~ x^(2/7) : autant d'hyperboles (cout x^(1/3) D0^(1/3)) que de valeurs de m (x/D0^2) */
    u64 D0 = (u64)(reglage * pow((double)x, 2.0 / 7.0));
    if (D0 < 1)
        D0 = 1;
    if (D0 > rx)
        D0 = rx;
    /* table de M jusqu'a U ~ x^(2/5) : le crible (U) equilibre les recurrences (x/U^(3/2)) */
    double bd = reglage_u * pow((double)x, 0.4);
    if (bd > table_max)
        bd = table_max;
    u64 borne = (u64)bd;
    if (borne < D0 && (double)D0 <= table_max)
        borne = D0; /* sinon mu(d) pour U < d <= D0 vient d'un crible par blocs */
    if (borne > rx)
        borne = rx;
    if (borne < 2)
        borne = 2;
    crible_mu(borne);
    t1 = chrono();
    if (bavard)
        fprintf(stderr, "  crible de mu jusqu'a %llu          %7.2f s\n",
                (unsigned long long)U, t1 - t0);
    t0 = t1;

    /* petits d : somme mu(d) D(x/d^2) */
    u64 F = 0;
    u64 fin_table = D0 < U ? D0 : U;
#pragma omp parallel for schedule(dynamic, 16) reduction(+ : F)
    for (u64 d = 1; d <= fin_table; d++)
        if (mu[d])
            F += (u64)(i64)mu[d] * D(x / ((u128)d * d));
    if (D0 > U) {
        /* mu sur ]U, D0] par blocs : produit des facteurs premiers <= sqrt(D0) */
        u64 rd = racine_j(D0, 2), B = 1u << 22;
        u64 *prod = xmalloc(B * sizeof(u64));
        signed char *mb = xmalloc(B);
        for (u64 lo = U + 1; lo <= D0; lo += B) {
            u64 len = D0 - lo + 1 < B ? D0 - lo + 1 : B;
            for (u64 j = 0; j < len; j++) {
                prod[j] = 1;
                mb[j] = 1;
            }
            for (u64 p = 2; p <= rd; p++) {
                if (mu[p] != -1 || Mtab[p] - Mtab[p - 1] != -1)
                    continue;
                int premier = 1; /* mu(p) = -1 : p premier ou produit de 3 premiers... */
                for (u64 q = 2; q * q <= p; q++)
                    if (p % q == 0) {
                        premier = 0;
                        break;
                    }
                if (!premier)
                    continue;
                for (u64 j = (p - lo % p) % p; j < len; j += p) {
                    prod[j] *= p;
                    mb[j] = -mb[j];
                }
                u64 p2 = p * p;
                for (u64 j = (p2 - lo % p2) % p2; j < len; j += p2)
                    mb[j] = 0;
            }
#pragma omp parallel for schedule(dynamic, 16) reduction(+ : F)
            for (u64 j = 0; j < len; j++) {
                int m = mb[j];
                if (!m)
                    continue;
                if (prod[j] < lo + j)
                    m = -m; /* un facteur premier > sqrt(D0) restant */
                u64 d = lo + j;
                F += (u64)(i64)m * D(x / ((u128)d * d));
            }
        }
        free(prod);
        free(mb);
    }
    t1 = chrono();
    if (bavard)
        fprintf(stderr, "  d <= %-10llu (hyperboles)        %7.2f s\n",
                (unsigned long long)D0, t1 - t0);
    t0 = t1;

    /* grands d : somme_m tau(m) (M(sqrt(x/m)) - M(D0)) */
    u64 mmax = (u64)(x / ((u128)(D0 + 1) * (D0 + 1)));
    if (mmax) {
        taille_tampon = rx / U + 2;
        i64 M0 = mertens(D0);
        free(tampon);
        tampon = NULL;
        const u64 B = 1u << 20;
        /* les m < 2^20 (recurrences de Mertens couteuses) par tranches de 256, le reste par blocs de B */
        const i64 petits = (i64)(B / 256);
        i64 nblocs = mmax < B ? (i64)(mmax / 256 + 1) : (i64)(mmax / B) + petits;
#pragma omp parallel reduction(+ : F)
        {
            /* tau modulo 256 suffit : seul F modulo 4 sert */
            unsigned char *tau = xmalloc(B);
#pragma omp for schedule(dynamic, 1)
            for (i64 bl = nblocs - 1; bl >= 0; bl--) {
                u64 lo, hi; /* m dans [lo, hi] */
                if (bl < petits)
                    lo = (u64)bl * 256, hi = lo + 255;
                else
                    lo = (u64)(bl - petits + 1) * B, hi = lo + B - 1;
                if (lo > mmax)
                    continue;
                if (hi > mmax)
                    hi = mmax;
                memset(tau, 0, B);
                for (u64 a = 1; a * a <= hi; a++) {
                    u64 k = (lo + a - 1) / a;
                    if (k <= a) {
                        if (a * a >= lo)
                            tau[a * a - lo]++;
                        k = a + 1;
                    }
                    for (u64 b = a * k; b <= hi; b += a)
                        tau[b - lo] += 2;
                }
                for (u64 m = lo ? lo : 1; m <= hi; m++) {
                    u64 y = (u64)sqrt((double)x / (double)m);
                    while ((u128)y * y * m > x)
                        y--;
                    while ((u128)(y + 1) * (y + 1) * m <= x)
                        y++;
                    F += (u64)tau[m - lo] * (u64)(mertens(y) - M0);
                }
            }
            free(tau);
            free(tampon);
            tampon = NULL;
        }
    }
    t1 = chrono();
    if (bavard)
        fprintf(stderr, "  d >  %-10llu (%llu valeurs de M)  %7.2f s\n",
                (unsigned long long)D0, (unsigned long long)mmax, t1 - t0);
    free(mu);
    free(Mtab);

    if ((F & 1) == 0) {
        fprintf(stderr, "erreur interne : F pair\n");
        exit(1);
    }
    /* F = 1 + 2 (pi(x) + pi(x^(1/2)) + pi(x^(1/3)) + ...) mod 4 */
    int b = (int)((F - 1) / 2 & 1);
    for (int j = 2; j < 128; j++) {
        u64 r = racine_j(x, j);
        if (r < 2)
            break;
        b ^= (int)(pi_table(r) & 1);
    }
    return b;
}

static u128 lire(const char *s)
{
    char *fin;
    u128 a = 0;
    for (fin = (char *)s; *fin >= '0' && *fin <= '9'; fin++)
        a = a * 10 + (u128)(*fin - '0');
    if (*fin == '^') {
        u128 v = 1;
        u64 e = strtoull(fin + 1, &fin, 10);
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

static int tests(void)
{
    int ok = 1;
    /* 1. D contre la somme directe */
    for (u64 n = 1; n <= 20000; n += (n < 3000 ? 1 : 37)) {
        u64 s = 0;
        for (u64 i = 1; i <= n; i++)
            s += n / i;
        if (D(n) != s) {
            printf("ERREUR D(%llu)\n", (unsigned long long)n);
            ok = 0;
        }
    }
    printf("D(n) contre la somme directe : %s\n", ok ? "OK" : "ERREUR");

    /* 2. parite contre un crible, pour plusieurs reglages du seuil */
    int ok2 = 1;
    u64 M = 300000, vus = 0;
    unsigned char *c = xmalloc(M + 1);
    memset(c, 1, M + 1);
    c[0] = c[1] = 0;
    for (u64 i = 2; i * i <= M; i++)
        if (c[i])
            for (u64 j = i * i; j <= M; j += i)
                c[j] = 0;
    u64 cum = 0;
    static const double regl[] = {0.3, 1.0, 2.5, 8.0, 1.0, 1.0};
    static const double tmax[] = {1.2e9, 1.2e9, 1.2e9, 1.2e9, 40, 110}; /* petites tables : crible par blocs */
    for (u64 x = 0; x <= M; x++) {
        cum += c[x];
        if (x > 3000 && x % 53)
            continue;
        for (int i = 0; i < 6; i++) {
            reglage = regl[i];
            table_max = tmax[i];
            vus++;
            if (parite_pi(x) != (int)(cum & 1)) {
                printf("ERREUR parite pi(%llu), reglage %.1f\n", (unsigned long long)x,
                       reglage);
                ok2 = 0;
            }
        }
    }
    free(c);
    reglage = 0.6;
    table_max = 1.2e9;
    printf("parite contre crible, %llu calculs pour x <= %llu : %s\n",
           (unsigned long long)vus, (unsigned long long)M, ok2 ? "OK" : "ERREUR");
    ok &= ok2;

    /* 3. valeurs publiees de pi(10^n) */
    static const u64 pi10[] = {0, 4, 25, 168, 1229, 9592, 78498, 664579, 5761455,
                               50847534, 455052511, 4118054813ull, 37607912018ull,
                               346065536839ull, 3204941750802ull, 29844570422669ull,
                               279238341033925ull, 2623557157654233ull,
                               24739954287740860ull, 234057667276344607ull};
    printf("\n  n   pi(10^n) mod 2   attendu   temps(s)\n");
    u64 x = 1;
    for (int n = 1; n <= 19; n++) {
        x *= 10;
        double t = chrono();
        int b = parite_pi(x);
        t = chrono() - t;
        int att = (int)(pi10[n] & 1);
        printf(" %2d        %d              %d      %7.2f  %s\n", n, b, att, t,
               b == att ? "OK" : "ERREUR");
        ok &= b == att;
    }
    /* 4. au-dela de 2^64 : pi(2^64) = 425656284035217743, pi(10^20) = 2220819602560918840 */
    int b64 = parite_pi((u128)1 << 64), b20 = parite_pi((u128)10000000000ull * 10000000000ull);
    printf("pi(2^64) mod 2 = %d (attendu 1), pi(10^20) mod 2 = %d (attendu 0) : %s\n", b64, b20,
           b64 == 1 && b20 == 0 ? "OK" : "ERREUR");
    ok &= b64 == 1 && b20 == 0;
    printf("\n%s\n", ok ? "TOUT EST CORRECT" : "DES ERREURS");
    return !ok;
}

int main(int argc, char **argv)
{
    while (argc >= 2 && argv[1][0] == '-') {
        if (!strcmp(argv[1], "-v")) {
            bavard = 1;
            argv++, argc--;
        } else if (!strcmp(argv[1], "-a") && argc >= 3) {
            reglage = atof(argv[2]);
            argv += 2, argc -= 2;
        } else if (!strcmp(argv[1], "-u") && argc >= 3) {
            reglage_u = atof(argv[2]);
            argv += 2, argc -= 2;
        } else if (!strcmp(argv[1], "-t") && argc >= 3) {
            table_max = atof(argv[2]);
            argv += 2, argc -= 2;
        } else
            break;
    }
    if (argc == 2 && !strcmp(argv[1], "test"))
        return tests();
    if (argc == 4 && (!strcmp(argv[1], "intervalle") || !strcmp(argv[1], "trouver"))) {
        /* parite du nombre de premiers dans [A, B], puis dichotomie */
        u128 a = lire(argv[2]), b = lire(argv[3]);
        if (a < 1 || a > b || b >> 84) {
            fprintf(stderr, "il faut 1 <= A <= B\n");
            return 1;
        }
        double t = chrono();
        int sauve = bavard, appels = 2;
        bavard = 0;
        int pa = parite_pi(a - 1), pb = parite_pi(b); /* pa = pi(a-1) mod 2 */
        printf("nombre de premiers dans [A, B] : %s\n", pa ^ pb ? "impair" : "pair");
        if (!strcmp(argv[1], "trouver")) {
            if (!(pa ^ pb)) {
                printf("nombre pair : la dichotomie ne peut pas demarrer\n");
            } else {
                /* invariant : [a, b] contient un nombre impair de premiers */
                while (a < b) {
                    u128 m = a + (b - a) / 2;
                    int pm = parite_pi(m);
                    appels++;
                    if (pa ^ pm)
                        b = m; /* [a, m] impair */
                    else {
                        a = m + 1; /* ]m, b] impair */
                        pa = pm;
                    }
                    if (sauve)
                        fprintf(stderr, "  reste %.3g entiers\n", (double)(b - a + 1));
                }
                char buf[64];
                int k = 0;
                for (u128 v = a; v; v /= 10)
                    buf[k++] = (char)('0' + (int)(v % 10));
                printf("premier trouve : ");
                while (k)
                    putchar(buf[--k]);
                printf("\n(un intervalle reduit a un entier et contenant un nombre impair"
                       " de premiers : cet entier est premier)\n");
            }
        }
        fprintf(stderr, "%d calculs de parite, temps : %.2f s\n", appels, chrono() - t);
        return 0;
    }
    if (argc == 2) {
        u128 x = lire(argv[1]);
        if (x >> 84) {
            fprintf(stderr, "X trop grand\n");
            return 1;
        }
        double t = chrono();
        int b = parite_pi(x);
        t = chrono() - t;
        printf("%d\n", b);
        fprintf(stderr, "temps : %.2f s\n", t);
        return 0;
    }
    fprintf(stderr, "usage : %s [-v] [-a reglage] X | intervalle A B | trouver A B | test\n",
            argv[0]);
    return 2;
}
