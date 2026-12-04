/*
 * parite37.c - parite de pi(x) : variante de parite.c ou les valeurs de la
 *              fonction de Mertens au-dessus de la table viennent du calcul
 *              groupe de mertens_fft.c (une transformee de Fourier pour tous
 *              les seuils, puis une correction courte par seuil).
 *
 *   ./parite37 [-v] [-a A] [-u B] [-e E] X    affiche pi(X) mod 2
 *   ./parite37 test                           verifications
 *
 *   -a A : D0 = A * x^(2/7)      (defaut 1)
 *   -u B : U  = B * x^(2/5)      (defaut 1 ; table de mu et M jusqu'a U)
 *   -e E : 2^E cellules pour la transformee (defaut : choix automatique)
 *
 * Meme decoupage que parite.c :
 *
 *     F(x) = somme_{d <= D0} mu(d) D(x/d^2)
 *          + somme_{m <= x/D0^2} tau(m) ( M(sqrt(x/m)) - M(D0) )      (mod 2^64)
 *
 * et F = 1 + 2 somme_j pi(x^(1/j)) (mod 4).
 *   - M(y) pour y <= U : table ;
 *   - M(y) pour y >  U : mf_mertens(y) (mertens_fft.c).
 * Un seul fil d'execution.
 *
 * Compilation : gcc -O2 -o parite37 parite37.c -lm   (mertens_fft.c dans le meme dossier)
 */
#define MERTENS_FFT_SANS_MAIN
#include "mertens_fft.c"

static double reglage = 1.0;   /* D0 = reglage * x^(2/7) */
static double reglage_u = 1.0; /* U = reglage_u * x^(2/5) */
static double table_max = 1.2e9;
static int e_force = 0;
static u64 dernier_F;                /* F(x) du dernier calcul ; exact modulo 256 seulement (tau est pris modulo 256) */
static u64 dernier_nfft, dernier_mmax; /* nombre de seuils passes par la transformee */

/* plus grand r tel que r^j <= x (copie de parite.c) */
static u64 racine_j(u128 x, int j)
{
    u64 r = (u64)powl((long double)x, 1.0L / j);
    for (;;) {
        u128 p = 1;
        for (int i = 0; i < j && p <= x; i++)
            p *= r;
        if (p <= x)
            break;
        r--;
    }
    for (;;) {
        u128 p = 1;
        for (int i = 0; i < j && p <= x; i++)
            p *= r + 1;
        if (p > x)
            break;
        r++;
    }
    return r;
}

/* D(N) = somme_{n <= N} tau(n) modulo 2^64 (copie de parite.c). */
static u64 *px, *py;
static int cap_pile;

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

/* pi(n) pour n modeste (copie de parite.c). */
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

/* pi(x) mod 2 */
static int parite_pi(u128 x)
{
    dernier_F = 0, dernier_nfft = 0, dernier_mmax = 0;
    if (x < 2)
        return 0;
    double t0 = chrono(), t1;
    u64 rx = racine_j(x, 2);
    u64 D0 = (u64)(reglage * pow((double)x, 2.0 / 7.0));
    if (D0 < 1)
        D0 = 1;
    if (D0 > rx)
        D0 = rx;
    if ((double)D0 > table_max) {
        fprintf(stderr, "x trop grand pour cette version (D0 > table)\n");
        exit(1);
    }
    double bd = reglage_u * pow((double)x, 0.4);
    if (bd > table_max)
        bd = table_max;
    u64 borne = (u64)bd;
    if (borne < D0)
        borne = D0;
    if (borne > rx)
        borne = rx;
    if (borne < 2)
        borne = 2;
    u64 mmax = (u64)(x / ((u128)(D0 + 1) * (D0 + 1)));
    int avec_fft = mmax >= 1 && rx > borne;
    if (avec_fft && !mf_possible(rx)) {
        if (rx < 64) { /* trop petit pour la transformee : tout par la table */
            avec_fft = 0;
            borne = rx;
        } else {
            fprintf(stderr, "x trop grand pour cette version\n");
            exit(1);
        }
    }
    if (avec_fft) {
        /* somme des seuils y > borne : environ 2 x / borne */
        int e = e_force ? e_force : mf_choisir_e(2.0 * (double)x / (double)borne, rx);
        mf_t_fft = mf_t_corr = 0;
        mf_nb_corr = mf_nb_entiers = mf_nb_triplets = 0;
        mf_preparer(rx, e, borne); /* table de mu jusqu'a U >= max(borne, T) */
    } else
        crible_mu(borne);
    t1 = chrono();
    if (bavard)
        fprintf(stderr, "  crible de mu jusqu'a %llu%s   %7.2f s\n", (unsigned long long)U,
                avec_fft ? " et transformee" : "", t1 - t0);
    t0 = t1;

    /* petits d : somme mu(d) D(x/d^2) ; D0 <= U */
    u64 F = 0;
    for (u64 d = 1; d <= D0; d++)
        if (mu[d])
            F += (u64)(i64)mu[d] * D(x / ((u128)d * d));
    t1 = chrono();
    if (bavard)
        fprintf(stderr, "  d <= %-10llu (hyperboles)        %7.2f s\n",
                (unsigned long long)D0, t1 - t0);
    t0 = t1;

    /* grands d : somme_m tau(m) (M(sqrt(x/m)) - M(D0)), m croissant, y decroissant */
    if (mmax) {
        i64 M0 = Mtab[D0];
        const u64 B = 1u << 18;
        unsigned char *tau = xmalloc(B); /* tau modulo 256 suffit : seul F modulo 4 sert */
        u64 y = rx;
        for (u64 lo = 0; lo <= mmax; lo += B) {
            u64 hi = lo + B - 1; /* m dans [lo, hi] */
            if (hi > mmax)
                hi = mmax;
            /* tau par blocs : couples (a, b), a <= b, a b = m (comme parite.c) */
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
                if (m < (1u << 20)) {
                    y = (u64)sqrt((double)x / (double)m);
                    while ((u128)(y + 1) * (y + 1) * m <= x)
                        y++;
                }
                while ((u128)y * y * m > x)
                    y--;
                i64 My;
                if (y <= U)
                    My = Mtab[y];
                else {
                    My = mf_mertens(y);
                    dernier_nfft++;
                }
                F += (u64)tau[m - lo] * (u64)(My - M0);
            }
        }
        free(tau);
    }
    t1 = chrono();
    if (bavard) {
        fprintf(stderr, "  d >  %-10llu (%llu valeurs de M)  %7.2f s\n",
                (unsigned long long)D0, (unsigned long long)mmax, t1 - t0);
        if (avec_fft)
            fprintf(stderr,
                    "      dont %llu seuils par transformee : transformee %.2f s, correction %.2f s"
                    " (%llu entiers, %llu triplets)\n",
                    (unsigned long long)dernier_nfft, mf_t_fft, mf_t_corr,
                    (unsigned long long)mf_nb_entiers, (unsigned long long)mf_nb_triplets);
    }
    dernier_F = F;
    dernier_mmax = mmax;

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

static u128 lire128(const char *s)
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
    /* 1. parite ET F(x) = somme 2^omega(n) contre un crible, plusieurs reglages.
     *    reglage_u = 0 : table minimale, presque tous les seuils par la transformee. */
    int ok2 = 1;
    u64 M = 300000, vus = 0, vus_fft = 0, seuils_fft = 0;
    unsigned char *om = xmalloc(M + 1); /* omega(n) */
    memset(om, 0, M + 1);
    for (u64 i = 2; i <= M; i++)
        if (!om[i])
            for (u64 j = i; j <= M; j += i)
                om[j]++;
    u64 cum, Fref = 0;
    static const double regl[] = {1.0, 1.0, 0.3, 2.5, 8.0, 1.0, 0.5};
    static const double reglu[] = {1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.2};
    static const int ef[] = {0, 0, 8, 9, 10, 13, 11};
    for (u64 x = 0; x <= M; x++) {
        if (x >= 1)
            Fref += 1ull << om[x];
        if (x > 3000 && x % 53)
            continue;
        for (int i = 0; i < 7; i++) {
            reglage = regl[i];
            reglage_u = reglu[i];
            e_force = ef[i];
            vus++;
            parite_pi(x);
            if (dernier_nfft)
                vus_fft++, seuils_fft += dernier_nfft;
            if (x >= 2 && (dernier_F & 255) != (Fref & 255)) {
                if (ok2)
                    printf("ERREUR F(%llu), reglage no %d\n", (unsigned long long)x, i);
                ok2 = 0;
            }
        }
    }
    printf("F(x) contre crible, %llu calculs pour x <= %llu (dont %llu avec transformee,"
           " %llu seuils) : %s\n",
           (unsigned long long)vus, (unsigned long long)M, (unsigned long long)vus_fft,
           (unsigned long long)seuils_fft, ok2 ? "OK" : "ERREUR");
    ok &= ok2;
    /* parite contre un crible d'Eratosthene */
    ok2 = 1;
    vus = 0;
    unsigned char *c = xmalloc(M + 1);
    memset(c, 1, M + 1);
    c[0] = c[1] = 0;
    for (u64 i = 2; i * i <= M; i++)
        if (c[i])
            for (u64 j = i * i; j <= M; j += i)
                c[j] = 0;
    cum = 0;
    for (u64 x = 0; x <= M; x++) {
        cum += c[x];
        if (x > 3000 && x % 53)
            continue;
        for (int i = 0; i < 7; i++) {
            reglage = regl[i];
            reglage_u = reglu[i];
            e_force = ef[i];
            vus++;
            if (parite_pi(x) != (int)(cum & 1)) {
                if (ok2)
                    printf("ERREUR parite pi(%llu), reglage no %d\n", (unsigned long long)x, i);
                ok2 = 0;
            }
        }
    }
    free(c);
    free(om);
    printf("parite contre crible, %llu calculs pour x <= %llu : %s\n", (unsigned long long)vus,
           (unsigned long long)M, ok2 ? "OK" : "ERREUR");
    ok &= ok2;

    /* 2. F(x) modulo 256 doit etre le meme pour tous les reglages */
    ok2 = 1;
    {
        static const double xs[] = {1e9, 1e10, 1e11, 1e12, 1e13, 3.7e13, 1e14};
        static const double ra[] = {1.0, 1.0, 0.4, 3.0, 1.0};
        static const double ru[] = {1.0, 0.0, 0.05, 0.02, 0.3};
        static const int ee[] = {0, 0, 16, 0, 20};
        for (int k = 0; k < 7; k++) {
            u64 x = (u64)xs[k] + (k % 3) * 12345, F0 = 0, n = 0;
            for (int i = 0; i < 5; i++) {
                reglage = ra[i];
                reglage_u = ru[i];
                e_force = ee[i];
                parite_pi(x);
                n += dernier_nfft;
                if (i == 0)
                    F0 = dernier_F & 255;
                else if ((dernier_F & 255) != F0) {
                    printf("ERREUR F(%llu) differe, reglage no %d\n", (unsigned long long)x, i);
                    ok2 = 0;
                }
            }
            printf("  x = %-17llu F mod 256 = %-3llu identique pour 5 reglages"
                   " (%llu seuils par transformee) : %s\n",
                   (unsigned long long)x, (unsigned long long)F0, (unsigned long long)n,
                   ok2 ? "OK" : "ERREUR");
            fflush(stdout);
        }
    }
    ok &= ok2;

    /* 3. valeurs publiees de pi(10^n) ; reglages par defaut, puis table reduite */
    static const u64 pi10[] = {0, 4, 25, 168, 1229, 9592, 78498, 664579, 5761455,
                               50847534, 455052511, 4118054813ull, 37607912018ull,
                               346065536839ull, 3204941750802ull, 29844570422669ull,
                               279238341033925ull, 2623557157654233ull,
                               24739954287740860ull, 234057667276344607ull};
    printf("\n                defaut                       table reduite (-u 0.1)\n");
    printf("  n   pi(10^n) mod 2  seuils FFT  temps(s)   mod 2  seuils FFT  temps(s)   attendu\n");
    u64 x = 1;
    for (int n = 1; n <= 19; n++) {
        x *= 10;
        reglage = 1.0, reglage_u = 1.0, e_force = 0;
        double t = chrono();
        int b = parite_pi(x);
        t = chrono() - t;
        u64 n1 = dernier_nfft, F1 = dernier_F;
        double t2 = chrono();
        int b2 = b;
        if (n <= 17) { /* au-dela : trop long pour un test */
            reglage_u = 0.1;
            b2 = parite_pi(x);
        }
        t2 = chrono() - t2;
        int att = (int)(pi10[n] & 1);
        int bon = b == att && b2 == att && (F1 & 255) == (dernier_F & 255);
        printf(" %2d        %d         %8llu   %7.2f      %d    %8llu   %7.2f       %d    %s\n", n,
               b, (unsigned long long)n1, t, b2, (unsigned long long)dernier_nfft, t2, att,
               bon ? "OK" : "ERREUR");
        fflush(stdout);
        ok &= bon;
    }
    reglage = 1.0, reglage_u = 1.0, e_force = 0;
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
        } else if (!strcmp(argv[1], "-e") && argc >= 3) {
            e_force = atoi(argv[2]);
            argv += 2, argc -= 2;
        } else
            break;
    }
    if (argc == 2 && !strcmp(argv[1], "test"))
        return tests();
    if (argc == 2) {
        u128 x = lire128(argv[1]);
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
    fprintf(stderr, "usage : %s [-v] [-a A] [-u B] [-e E] X | test\n", argv[0]);
    return 2;
}
