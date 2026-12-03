/*
 * racine.c - comptage exact de pi(N) en temps ~ sqrt(N), a des logarithmes pres.
 *
 *   ./racine [-v] [-e E] pi N     nombre de premiers <= N  (N entier ou 10^12)
 *   ./racine pk K                 K-ieme nombre premier
 *   ./racine test                 verifications
 *
 * Methode de Hirsch, Kessler et Mendlovic (arXiv 2212.09857), en version
 * simplifiee (rapport n°4). Aucune liste de premiers en entree.
 *
 * 1. Chaque entier n est range dans la case kb(n) = floor(log2(n) / D).
 *    Un produit devient alors, a une case pres par facteur, une somme d'indices.
 * 2. mu[j] = somme des mu(d) sur les d sans facteur carre, a facteurs premiers
 *    dans ]B, sqrt(N)], dont la somme des cases des facteurs vaut j.
 *    C'est le polynome  prod_p (1 - x^kb(p)) = exp(- somme_p somme_r x^(r kb(p)) / r),
 *    calcule par une exponentielle de serie formelle (transformee de Fourier
 *    sur un corps fini, donc en entiers exacts).
 * 3. A = somme_j mu[j] * (nombre d'entiers de case <= K - j sans facteur
 *    premier <= B, dits « rugueux »), ou K est la case de N.
 *    A approche 1 + pi(N) - pi(sqrt N) : l'ecart ne vient que d'entiers
 *    situes dans un court intervalle ]N, N + S].
 * 4. Correction : on crible ]N, N + S] et on retire exactement les termes en trop.
 *
 * Exactitude : elle ne demande pas que kb soit calcule sans erreur d'arrondi,
 * seulement que kb soit une fonction croissante, la meme partout, proche de
 * log2(n)/D a bien moins d'une case pres. D est choisi pour que N tombe au
 * milieu de sa case : aucun produit <= N ne peut alors etre mal classe.
 */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

typedef uint64_t u64;
typedef uint32_t u32;
typedef unsigned __int128 u128;

static int bavard = 0;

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

static u64 isqrt64(u64 n)
{
    u64 r = (u64)sqrtl((long double)n);
    while (r * r > n)
        r--;
    while ((r + 1) * (r + 1) <= n)
        r++;
    return r;
}

/* ------------------------------------------------------------------ */
/* Arithmetique modulo Q = 29 * 2^57 + 1 (premier, racine primitive 3), */
/* en representation de Montgomery.                                     */
/* ------------------------------------------------------------------ */
static const u64 Q = 4179340454199820289ull;
static u64 QINV, UN, R2;

static inline u64 mmul(u64 a, u64 b)
{
    u128 t = (u128)a * b;
    u64 m = (u64)t * QINV;
    u64 u = (u64)((t + (u128)m * Q) >> 64);
    return u >= Q ? u - Q : u;
}
static inline u64 madd(u64 a, u64 b)
{
    u64 s = a + b;
    return s >= Q ? s - Q : s;
}
static inline u64 msub(u64 a, u64 b)
{
    return a >= b ? a - b : a + Q - b;
}
static inline u64 vers_mont(u64 x)
{
    return mmul(x % Q, R2);
}
static u64 mpuiss(u64 a, u64 e)
{
    u64 r = UN;
    for (; e; e >>= 1, a = mmul(a, a))
        if (e & 1)
            r = mmul(r, a);
    return r;
}
static void init_mod(void)
{
    u64 inv = Q;
    for (int i = 0; i < 6; i++)
        inv *= 2 - Q * inv;
    QINV = -inv;
    u64 r = (u64)(((u128)1 << 64) % Q);
    UN = r;
    R2 = (u64)((u128)r * r % Q);
}

/* Tables de racines : rac[h + j] = w_(2h)^j pour j < h, irac pareil pour l'inverse. */
static u64 *rac, *irac, taille_rac;

static void init_racines(u64 n)
{
    taille_rac = n;
    rac = xmalloc(n * sizeof(u64));
    irac = xmalloc(n * sizeof(u64));
    u64 w = mpuiss(vers_mont(3), (Q - 1) / n), wi = mpuiss(w, Q - 2);
    u64 h = n / 2, a = UN, b = UN;
    for (u64 j = 0; j < h; j++) {
        rac[h + j] = a;
        irac[h + j] = b;
        a = mmul(a, w);
        b = mmul(b, wi);
    }
    for (h /= 2; h >= 1; h /= 2)
        for (u64 j = 0; j < h; j++) {
            rac[h + j] = rac[2 * h + 2 * j];
            irac[h + j] = irac[2 * h + 2 * j];
        }
}

static void ntt(u64 *a, u64 n)
{
    for (u64 h = n / 2; h >= 1; h /= 2) {
        const u64 *w = rac + h;
        for (u64 i = 0; i < n; i += 2 * h)
            for (u64 j = 0; j < h; j++) {
                u64 u = a[i + j], v = a[i + j + h];
                a[i + j] = madd(u, v);
                a[i + j + h] = mmul(msub(u, v), w[j]);
            }
    }
}

static void intt(u64 *a, u64 n)
{
    for (u64 h = 1; h < n; h *= 2) {
        const u64 *w = irac + h;
        for (u64 i = 0; i < n; i += 2 * h)
            for (u64 j = 0; j < h; j++) {
                u64 u = a[i + j], v = mmul(a[i + j + h], w[j]);
                a[i + j] = madd(u, v);
                a[i + j + h] = msub(u, v);
            }
    }
    u64 ninv = mpuiss(vers_mont(n), Q - 2);
    for (u64 i = 0; i < n; i++)
        a[i] = mmul(a[i], ninv);
}

/* ------------------------------------------------------------------ */
/* Series formelles modulo x^n (n puissance de 2)                       */
/* ------------------------------------------------------------------ */
static u64 *inverses; /* inverses[i] = 1/i */

/*
 * g = exp(f) mod x^n, avec f[0] = 0. Iteration de Newton qui transporte
 * h = 1/g : a chaque niveau, g et h sont connus mod x^m et passent a x^(2m).
 * Toutes les transformees sont de taille 2m (produits cycliques dont le
 * repliement ne touche que des coefficients deja connus).
 */
static void serie_exp(const u64 *f, u64 n, u64 *g)
{
    u64 *h = xmalloc(n * sizeof(u64));
    u64 *A = xmalloc(n * sizeof(u64)), *B = xmalloc(n * sizeof(u64));
    u64 *C = xmalloc(n * sizeof(u64)), *H = xmalloc(n * sizeof(u64));
    g[0] = h[0] = UN;
    for (u64 m = 1; m < n; m *= 2) {
        u64 t = 2 * m;
        /* A = transformee de g */
        memcpy(A, g, m * sizeof(u64));
        memset(A + m, 0, m * sizeof(u64));
        ntt(A, t);
        /* B = g * f' (cyclique) ; seuls les coefficients m-1 .. 2m-2 servent */
        for (u64 i = 0; i + 1 < t; i++)
            B[i] = mmul(f[i + 1], vers_mont(i + 1));
        B[t - 1] = 0;
        ntt(B, t);
        for (u64 i = 0; i < t; i++)
            B[i] = mmul(B[i], A[i]);
        intt(B, t);
        /* C = (g' - g f') / x^(m-1), puis v = C * h mod x^m */
        for (u64 i = 0; i < m; i++)
            C[i] = msub(0, B[m - 1 + i]);
        memset(C + m, 0, m * sizeof(u64));
        ntt(C, t);
        memcpy(H, h, m * sizeof(u64));
        memset(H + m, 0, m * sizeof(u64));
        ntt(H, t);
        for (u64 i = 0; i < t; i++)
            C[i] = mmul(C[i], H[i]);
        intt(C, t);
        /* s = (f - ln g) / x^m = - integrale de x^(m-1) v ; g += x^m (g s mod x^m) */
        for (u64 i = 0; i < m; i++)
            C[i] = msub(0, mmul(C[i], inverses[m + i]));
        memset(C + m, 0, m * sizeof(u64));
        ntt(C, t);
        for (u64 i = 0; i < t; i++)
            C[i] = mmul(C[i], A[i]);
        intt(C, t);
        memcpy(g + m, C, m * sizeof(u64));
        if (t >= n)
            break;
        /* h : un pas de Newton, h -= x^m (e h mod x^m) avec g h = 1 + x^m e */
        memcpy(A, g, t * sizeof(u64));
        ntt(A, t);
        for (u64 i = 0; i < t; i++)
            A[i] = mmul(A[i], H[i]);
        intt(A, t);
        memcpy(C, A + m, m * sizeof(u64));
        memset(C + m, 0, m * sizeof(u64));
        ntt(C, t);
        for (u64 i = 0; i < t; i++)
            C[i] = mmul(C[i], H[i]);
        intt(C, t);
        for (u64 i = 0; i < m; i++)
            h[m + i] = msub(0, C[i]);
    }
    free(h);
    free(A);
    free(B);
    free(C);
    free(H);
}

/* ------------------------------------------------------------------ */
/* Cases logarithmiques                                                 */
/* ------------------------------------------------------------------ */
static long double invD_l; /* 1 / D */
static double invD_d;

/* Definition de reference de la case d'un entier. */
static u64 kb_exact(u64 n)
{
    return (u64)floorl(log2l((long double)n) * invD_l);
}
/* Meme valeur, calculee vite quand on est loin d'une frontiere de case. */
static inline u64 kb(u64 n)
{
    double x = log2((double)n) * invD_d;
    double fl = floor(x), fr = x - fl;
    if (fr > 1e-4 && fr < 1 - 1e-4)
        return (u64)fl;
    return kb_exact(n);
}
/* Plus petit entier n >= 1 de case >= m. */
static u64 seuil(u64 m)
{
    u64 n = (u64)ceill(exp2l((long double)m / invD_l));
    if (n < 1)
        n = 1;
    while (n > 1 && kb(n - 1) >= m)
        n--;
    while (kb(n) < m)
        n++;
    return n;
}

/* ------------------------------------------------------------------ */
/* Entiers sans facteur premier <= 17                                   */
/* ------------------------------------------------------------------ */
#define PRIMO 510510u /* 2*3*5*7*11*13*17 */
#define BORNE_B 17
static const u32 petits[] = {2, 3, 5, 7, 11, 13, 17};
static unsigned char *rugueux; /* rugueux[x] pour x mod PRIMO */
static u32 *cumul;             /* cumul[x] = nombre de rugueux dans [1, x] */

static void init_rugueux(void)
{
    if (rugueux)
        return;
    rugueux = xmalloc(PRIMO);
    cumul = xmalloc(PRIMO * sizeof(u32));
    memset(rugueux, 1, PRIMO);
    for (int i = 0; i < 7; i++)
        for (u32 x = 0; x < PRIMO; x += petits[i])
            rugueux[x] = 0;
    u32 c = 0;
    for (u32 x = 0; x < PRIMO; x++)
        cumul[x] = c += rugueux[x];
}
static inline u64 nb_rugueux(u64 x)
{
    return x / PRIMO * cumul[PRIMO - 1] + cumul[x % PRIMO];
}

/* ------------------------------------------------------------------ */
/* pi(N)                                                                */
/* ------------------------------------------------------------------ */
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

#define MAXF 12

/* e : log2 du nombre de cases (0 = choix automatique). */
static u64 pi_racine(u64 N, int e)
{
    if (N < 100000)
        return pi_crible(N);
    double t0 = chrono(), t1;
    init_rugueux();

    /* --- premiers p <= sqrt(N), decouverts par crible --- */
    u64 r = isqrt64(N);
    unsigned char *cr = xmalloc(r + 1);
    memset(cr, 1, r + 1);
    cr[0] = cr[1] = 0;
    for (u64 i = 2; i * i <= r; i++)
        if (cr[i])
            for (u64 j = i * i; j <= r; j += i)
                cr[j] = 0;
    u64 pi_r = 0, np = 0;
    for (u64 i = 2; i <= r; i++)
        pi_r += cr[i];
    u32 *prem = xmalloc(pi_r * sizeof(u32)); /* premiers > B */
    for (u64 i = BORNE_B + 1; i <= r; i++)
        if (cr[i])
            prem[np++] = (u32)i;
    free(cr);

    /* W : nombre maximal de facteurs premiers distincts > B d'un entier <= 2N */
    int W = 0;
    for (u128 prod = 1; (u64)W < np; W++) {
        prod *= prem[W];
        if (prod > (u128)2 * N)
            break;
    }

    /* --- cases : K = 2^e - 1, et log2(N)/D = K + 1/2 --- */
    if (e == 0) {
        /* equilibre mesure entre l'exponentielle (~0,6 us par case) et la
         * correction (~10 ns par entier crible) ; 2^26 cases = 5,4 Go */
        e = (int)lround(log2(sqrt(0.016 * (double)N * log((double)N) * (W + 2))));
        if (e < 8)
            e = 8;
        if (e > 26)
            e = 26;
    }
    u64 n = 1ull << e, K = n - 1;
    invD_l = ((long double)K + 0.5L) / log2l((long double)N);
    invD_d = (double)invD_l;
    if (kb_exact(N) != K || kb(N) != K) {
        fprintf(stderr, "erreur interne : case de N\n");
        exit(1);
    }

    /* --- serie f = somme_p ln(1 - x^kb(p)), tronquee au degre K --- */
    init_mod();
    if (taille_rac < n) {
        free(rac);
        free(irac);
        init_racines(n);
    }
    inverses = xmalloc(n * sizeof(u64));
    inverses[0] = 0;
    inverses[1] = UN;
    for (u64 i = 2; i < n; i++)
        inverses[i] = msub(0, mmul(vers_mont(Q / i), inverses[Q % i]));

    u32 *kbp = xmalloc(np * sizeof(u32));
    u32 *E1 = xmalloc(n * sizeof(u32));
    memset(E1, 0, n * sizeof(u32));
    for (u64 i = 0; i < np; i++) {
        kbp[i] = (u32)kb(prem[i]);
        E1[kbp[i]]++;
    }
    u64 *f = xmalloc(n * sizeof(u64)), *mu = xmalloc(n * sizeof(u64));
    memset(f, 0, n * sizeof(u64));
    u64 kmin = np ? kbp[0] : n;
    for (u64 rr = 1; rr * kmin <= K; rr++) {
        u64 ir = inverses[rr];
        for (u64 k = kmin; rr * k <= K; k++)
            if (E1[k])
                f[rr * k] = msub(f[rr * k], mmul(vers_mont(E1[k]), ir));
    }
    free(E1);
    t1 = chrono();
    if (bavard)
        fprintf(stderr, "  preparation      %7.2f s  (cases : 2^%d, W = %d)\n", t1 - t0, e, W);
    t0 = t1;

    serie_exp(f, n, mu);
    free(f);
    free(inverses);
    t1 = chrono();
    if (bavard)
        fprintf(stderr, "  exponentielle    %7.2f s\n", t1 - t0);
    t0 = t1;

    /* --- A = somme_j mu[K - m] * #{rugueux de case <= m} --- */
    u64 A = 0;
    for (u64 m = 0; m <= K; m++) {
        if (!mu[K - m])
            continue;
        u64 c = nb_rugueux(seuil(m + 1) - 1);
        A = madd(A, mmul(mu[K - m], c % Q));
    }
    free(mu);
    /* A est un entier relatif petit devant Q : on le recentre. */
    int64_t As = A > Q / 2 ? -(int64_t)(Q - A) : (int64_t)A;
    t1 = chrono();
    if (bavard)
        fprintf(stderr, "  produit scalaire %7.2f s\n", t1 - t0);
    t0 = t1;

    /* --- correction sur ]N, Nmax] ---
     * Un entier x de case K + c ne peut contribuer que par des diviseurs
     * ayant au moins c - 1 facteurs premiers : d'ou Nmax et l'elagage. */
    if (W > MAXF) {
        fprintf(stderr, "N trop grand pour cette version\n");
        exit(1);
    }
    u64 Nmax = seuil(K + W + 2) - 1;
    int64_t corr = 0;
    u64 bloc = 1u << 18;
    while (bloc < r / 8)
        bloc *= 2;
    unsigned char *nf = xmalloc(bloc);
    u32 (*fac)[MAXF] = xmalloc((size_t)bloc * sizeof *fac);
    /* crible : multiples p*m de chaque premier, m premier avec 30 */
    static const unsigned char saut[8] = {6, 4, 2, 4, 2, 4, 6, 2};
    static const signed char rang30[30] = {-1, 0,  -1, -1, -1, -1, -1, 1,  -1, -1,
                                           -1, 2,  -1, 3,  -1, -1, -1, 4,  -1, 5,
                                           -1, -1, -1, 6,  -1, -1, -1, -1, -1, 7};
    unsigned char *motif = xmalloc(PRIMO);
    for (u32 x = 0; x < PRIMO; x++)
        motif[x] = rugueux[x] ? 0 : 255;
    double *lp = xmalloc(np * sizeof(double)); /* log2 des premiers */
    for (u64 i = 0; i < np; i++)
        lp[i] = log2((double)prem[i]);
    u64 *mult = xmalloc(np * sizeof(u64));
    unsigned char *roue = xmalloc(np);
    for (u64 i = 0; i < np; i++) {
        u64 m = N / prem[i] + 1;
        while (rang30[m % 30] < 0)
            m++;
        mult[i] = m * prem[i];
        roue[i] = (unsigned char)rang30[m % 30];
    }
    int64_t c = 0;
    u64 prochain = seuil(K + 1); /* premier entier de case > K + c */
    for (u64 lo = N + 1; lo <= Nmax; lo += bloc) {
        u64 len = Nmax - lo + 1 < bloc ? Nmax - lo + 1 : bloc, hi = lo + len;
        /* nf = 0 pour les rugueux, 255 (a ignorer) pour les autres */
        for (u64 j = 0, res = lo % PRIMO; j < len;) {
            u64 k = PRIMO - res < len - j ? PRIMO - res : len - j;
            memcpy(nf + j, motif + res, k);
            j += k;
            res = 0;
        }
        for (u64 i = 0; i < np; i++) {
            u64 x = mult[i];
            if (x >= hi)
                continue;
            u64 p = prem[i];
            unsigned w = roue[i];
            do {
                u64 j = x - lo;
                if (nf[j] != 255)
                    fac[j][nf[j]++] = (u32)i;
                x += p * saut[w];
                w = (w + 1) & 7;
            } while (x < hi);
            mult[i] = x;
            roue[i] = (unsigned char)w;
        }
        for (u64 j = 0; j < len; j++) {
            u64 x = lo + j;
            while (x >= prochain)
                prochain = seuil(K + ++c + 1);
            int w = nf[j];
            if (w == 255 || w < c - 1)
                continue;
            if (c == 0)
                corr++; /* diviseur d = 1 */
            double lx = log2((double)x);
            for (u32 masque = 1; masque < (1u << w); masque++) {
                int taille = __builtin_popcount(masque);
                if (taille < c - 1)
                    continue;
                u64 kh = 0;
                double l = lx;
                for (int b = 0; b < w; b++)
                    if (masque >> b & 1) {
                        kh += kbp[fac[j][b]];
                        l -= lp[fac[j][b]];
                    }
                if (kh > K)
                    continue;
                /* case de x/d : estimee par les logarithmes, recalculee
                 * exactement pres d'une frontiere de case */
                double z = l * invD_d, fl = floor(z), fr = z - fl;
                u64 kq;
                if (fr > 1e-4 && fr < 1 - 1e-4)
                    kq = (u64)fl;
                else {
                    u64 d = 1;
                    for (int b = 0; b < w; b++)
                        if (masque >> b & 1)
                            d *= prem[fac[j][b]];
                    kq = kb_exact(x / d);
                }
                if (kq + kh <= K)
                    corr += taille & 1 ? -1 : 1;
            }
        }
    }
    free(mult);
    free(roue);
    free(motif);
    free(lp);
    free(nf);
    free(fac);
    free(prem);
    free(kbp);
    t1 = chrono();
    if (bavard)
        fprintf(stderr, "  correction       %7.2f s  (%llu entiers cribles)\n", t1 - t0,
                (unsigned long long)(Nmax - N));

    return (u64)(As - corr - 1 + (int64_t)pi_r);
}

/* ------------------------------------------------------------------ */
/* k-ieme premier                                                       */
/* ------------------------------------------------------------------ */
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
    u64 c = pi_racine(x0, 0);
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

/* ------------------------------------------------------------------ */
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

static int tests(void)
{
    int ok = 1;
    /* 1. contre un crible, avec plusieurs tailles de cases */
    u64 M = 4000000, vus = 0;
    unsigned char *c = xmalloc(M + 1);
    memset(c, 1, M + 1);
    c[0] = c[1] = 0;
    for (u64 i = 2; i * i <= M; i++)
        if (c[i])
            for (u64 j = i * i; j <= M; j += i)
                c[j] = 0;
    u64 cum = 0;
    for (u64 x = 0; x <= M; x++) {
        cum += c[x];
        if (x < 100000 || !(x % 4001 == 0 || (x > 999900 && x < 1000100)))
            continue;
        for (int e = 0; e <= 16; e += (e ? 3 : 7)) {
            vus++;
            u64 v = pi_racine(x, e);
            if (v != cum) {
                printf("ERREUR pi(%llu) avec e=%d : %llu au lieu de %llu\n",
                       (unsigned long long)x, e, (unsigned long long)v,
                       (unsigned long long)cum);
                ok = 0;
            }
        }
    }
    free(c);
    printf("pi_racine contre crible, %llu calculs pour N <= %llu : %s\n",
           (unsigned long long)vus, (unsigned long long)M, ok ? "OK" : "ERREUR");

    /* 2. valeurs publiees */
    static const u64 pi10[] = {0, 4, 25, 168, 1229, 9592, 78498, 664579,
                               5761455, 50847534, 455052511, 4118054813ull,
                               37607912018ull, 346065536839ull};
    printf("\n  n   pi(10^n)          temps(s)\n");
    u64 x = 100000;
    for (int k = 6; k <= 13; k++) {
        x *= 10;
        double t = chrono();
        u64 v = pi_racine(x, 0);
        t = chrono() - t;
        printf(" %2d   %-15llu  %7.2f  %s\n", k, (unsigned long long)v, t,
               v == pi10[k] ? "OK" : "ERREUR");
        ok &= v == pi10[k];
    }
    /* 3. p_k */
    static const u64 pk10[] = {2, 29, 541, 7919, 104729, 1299709, 15485863,
                               179424673, 2038074743, 22801763489ull,
                               252097800623ull, 2760727302517ull};
    printf("\n  n   p_(10^n)          temps(s)\n");
    u64 k = 1;
    for (int i = 0; i <= 11; i++) {
        double t = chrono();
        u64 v = kieme_premier(k);
        t = chrono() - t;
        printf(" %2d   %-15llu  %7.2f  %s\n", i, (unsigned long long)v, t,
               v == pk10[i] ? "OK" : "ERREUR");
        ok &= v == pk10[i];
        k *= 10;
    }
    int okk = 1;
    u64 q = 0, nk = 0;
    for (u64 y = 2; nk < 60000; y++) { /* p_k pour k = 1..60000 par crible naif */
        int pr = 1;
        for (u64 d = 2; d * d <= y; d++)
            if (y % d == 0) {
                pr = 0;
                break;
            }
        if (!pr)
            continue;
        nk++;
        q = y;
        if ((nk < 1200 || nk % 211 == 0) && kieme_premier(nk) != q) {
            printf("ERREUR p_%llu\n", (unsigned long long)nk);
            okk = 0;
        }
    }
    printf("p_k contre crible pour k <= 60000 : %s\n", okk ? "OK" : "ERREUR");
    ok &= okk;
    printf("\n%s\n", ok ? "TOUT EST CORRECT" : "DES ERREURS");
    return !ok;
}

int main(int argc, char **argv)
{
    int e = 0;
    while (argc >= 2 && argv[1][0] == '-') {
        if (!strcmp(argv[1], "-v")) {
            bavard = 1;
            argv++, argc--;
        } else if (!strcmp(argv[1], "-e") && argc >= 3) {
            e = atoi(argv[2]);
            argv += 2, argc -= 2;
        } else
            break;
    }
    if (argc == 2 && !strcmp(argv[1], "test"))
        return tests();
    if (argc == 3 && (!strcmp(argv[1], "pi") || !strcmp(argv[1], "pk"))) {
        u64 N = lire(argv[2]);
        double t = chrono();
        u64 v = argv[1][1] == 'i' ? pi_racine(N, e) : kieme_premier(N);
        t = chrono() - t;
        printf("%llu\n", (unsigned long long)v);
        fprintf(stderr, "temps : %.2f s\n", t);
        return 0;
    }
    fprintf(stderr, "usage : %s [-v] [-e E] pi N | pk K | test\n", argv[0]);
    return 2;
}
