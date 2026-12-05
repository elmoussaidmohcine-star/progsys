/* fenetre.c -- nombre de premiers par cellule dans une longue plage [A, A + n*c), par crible segmente.
 *
 * Sert a mesurer le terme de fenetre D(x) de la methode analytique (recherche-rh-courbe.md) pour x grand,
 * sans aucun zero de zeta : D(x) ne depend que des premiers d'une fenetre autour de x.
 * Le script rapports/scripts/rh_fenetre.py appelle ce programme et fait l'analyse.
 *
 * Compilation :   gcc -O2 -Wall -Wextra -fopenmp -o fenetre fenetre.c -lm
 *
 * Usage :   ./fenetre A c n          A pair, c pair (largeur d'une cellule), n cellules ; A + n*c < 2^64, A >= 10^6
 *           sortie standard : n lignes, ligne i = nombre de premiers dans [A + i*c, A + (i+1)*c)
 *           sortie d'erreur : total et duree
 *           ./fenetre test       controle interne (pi(10^9 + 10^8) - pi(10^9), et un crible naif)
 *
 * Methode : nombres impairs seulement, un bit par impair. La plage est coupee en morceaux d'au plus 2^30 bits
 * (128 Mo par fil). Dans un morceau : les premiers < 2^20 sont cribles par blocs de 2^22 bits (cache) ;
 * les premiers plus grands, jusqu'a sqrt(A + n*c), par un seul passage sur le morceau.
 * Cout : environ 1 a 3 ns par entier et par fil a 10^18 ; memoire 4 octets par premier de base (200 Mo a 10^18).
 */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <math.h>
#include <omp.h>

typedef uint64_t u64;
typedef uint32_t u32;

#define BLOCBITS (1u << 22)
#define PETITMAX (1u << 20)
#define MORCEAUBITS (1ull << 30)

static u32 *bp;            /* premiers impairs de base */
static size_t nbp, npetit;

static u64 racine(u64 n)
{
    u64 r = (u64)sqrtl((long double)n);
    while (r * r > n) r--;
    while ((r + 1) * (r + 1) <= n) r++;
    return r;
}

static void premiers_de_base(u64 lim)
{
    u64 n = lim / 2 + 1;                       /* indice i <-> 2i + 1 */
    unsigned char *s = calloc(n, 1);
    if (!s) { fprintf(stderr, "memoire\n"); exit(1); }
    for (u64 i = 1; (2 * i + 1) * (2 * i + 1) <= lim; i++)
        if (!s[i])
            for (u64 j = 2 * i * (i + 1); j < n; j += 2 * i + 1) s[j] = 1;
    size_t k = 0;
    for (u64 i = 1; i < n; i++) k += !s[i] && 2 * i + 1 <= lim;
    bp = malloc((k + 1) * sizeof(u32));
    if (!bp) { fprintf(stderr, "memoire\n"); exit(1); }
    nbp = 0;
    npetit = 0;
    for (u64 i = 1; i < n; i++)
        if (!s[i] && 2 * i + 1 <= lim) {
            bp[nbp++] = (u32)(2 * i + 1);
            if (2 * i + 1 < PETITMAX) npetit = nbp;
        }
    free(s);
}

/* crible des impairs lo + 1 + 2i, 0 <= i < nbits (lo pair) ; bit a 1 = compose */
static void crible_morceau(u64 lo, u64 nbits, u64 *bits, u32 *dec)
{
    u64 hi = lo + 2 * nbits;
    memset(bits, 0, ((nbits + 63) / 64) * 8);
    for (size_t k = 0; k < npetit; k++) {
        u64 p = bp[k], r = (lo + 1) % p;
        dec[k] = (u32)(r ? ((p - r) * ((p + 1) / 2)) % p : 0);
    }
    for (u64 b0 = 0; b0 < nbits; b0 += BLOCBITS) {
        u64 len = nbits - b0 < BLOCBITS ? nbits - b0 : BLOCBITS;
        u64 *w = bits + b0 / 64;
        for (size_t k = 0; k < npetit; k++) {
            u64 p = bp[k], i = dec[k];
            if (p * p > hi) break;
            for (; i < len; i += p) w[i >> 6] |= 1ull << (i & 63);
            dec[k] = (u32)(i - len);
        }
    }
    for (size_t k = npetit; k < nbp; k++) {
        u64 p = bp[k];
        if (p * p > hi) break;
        u64 r = (lo + 1) % p;
        u64 i = r ? ((p - r) * ((p + 1) / 2)) % p : 0;
        for (; i < nbits; i += p) bits[i >> 6] |= 1ull << (i & 63);
    }
}

/* nombre de bits a 1 dans [a, b) */
static u64 compte_bits(const u64 *bits, u64 a, u64 b)
{
    if (a >= b) return 0;
    u64 wa = a >> 6, wb = (b - 1) >> 6;
    u64 ma = ~0ull << (a & 63), mb = ~0ull >> (63 - ((b - 1) & 63));
    if (wa == wb) return (u64)__builtin_popcountll(bits[wa] & ma & mb);
    u64 s = (u64)__builtin_popcountll(bits[wa] & ma) + (u64)__builtin_popcountll(bits[wb] & mb);
    for (u64 w = wa + 1; w < wb; w++) s += (u64)__builtin_popcountll(bits[w]);
    return s;
}

static void compter(u64 A, u64 c, u64 n, u64 *res)
{
    u64 hb = c / 2;                                        /* bits par cellule */
    u64 parm = hb >= MORCEAUBITS ? 1 : MORCEAUBITS / hb;   /* cellules par morceau */
    u64 nm = (n + parm - 1) / parm;
    premiers_de_base(racine(A + n * c));
#pragma omp parallel
    {
        u64 *bits = malloc(((parm * hb + 63) / 64 + 1) * 8);
        u32 *dec = malloc((npetit + 1) * sizeof(u32));
        if (!bits || !dec) { fprintf(stderr, "memoire\n"); exit(1); }
#pragma omp for schedule(dynamic, 1)
        for (u64 m = 0; m < nm; m++) {
            u64 c0 = m * parm, c1 = c0 + parm < n ? c0 + parm : n;
            u64 nbits = (c1 - c0) * hb;
            crible_morceau(A + c0 * c, nbits, bits, dec);
            for (u64 j = c0; j < c1; j++)
                res[j] = hb - compte_bits(bits, (j - c0) * hb, (j - c0 + 1) * hb);
        }
        free(bits);
        free(dec);
    }
    free(bp);
}

static int test(void)
{
    int ok = 1;
    /* 1. pi(1,1 * 10^9) - pi(10^9) = 55662470 - 50847534 = 4814936 (valeurs citees de memoire, recoupees par lmo) */
    u64 n = 1000, res[1000], tot = 0;
    compter(1000000000ull, 100000, n, res);
    for (u64 i = 0; i < n; i++) tot += res[i];
    printf("%s pi(1,1e9) - pi(1e9) = %llu (attendu 4814936)\n", tot == 4814936 ? "OK    " : "ERREUR", (unsigned long long)tot);
    ok &= tot == 4814936;
    /* 2. crible naif par divisions, 200 cellules de 50 a partir de 10^12 */
    u64 A = 1000000000000ull, r2[200];
    compter(A, 50, 200, r2);
    int bon = 1;
    for (u64 i = 0; i < 200; i++) {
        u64 k = 0;
        for (u64 v = A + i * 50 + 1; v < A + (i + 1) * 50; v += 2) {
            int pr = 1;
            for (u64 d = 3; d * d <= v; d += 2)
                if (v % d == 0) { pr = 0; break; }
            k += pr;
        }
        bon &= k == r2[i];
    }
    printf("%s 200 cellules de 50 entiers a 10^12 contre un crible par divisions\n", bon ? "OK    " : "ERREUR");
    ok &= bon;
    printf("BILAN : %s\n", ok ? "OK" : "ERREUR");
    return !ok;
}

int main(int argc, char **argv)
{
    if (argc == 2 && !strcmp(argv[1], "test")) return test();
    if (argc != 4) {
        fprintf(stderr, "usage : %s A c n   (A pair, c pair : n cellules de largeur c a partir de A)\n        %s test\n", argv[0], argv[0]);
        return 1;
    }
    u64 A = strtoull(argv[1], 0, 10), c = strtoull(argv[2], 0, 10), n = strtoull(argv[3], 0, 10);
    if ((A & 1) || (c & 1) || c == 0 || n == 0 || A < 1000000 || (long double)A + (long double)n * c >= 18446744073709551615.0L) {
        fprintf(stderr, "arguments refuses : A pair >= 10^6, c pair > 0, n > 0, A + n*c < 2^64\n");
        return 1;
    }
    u64 *res = malloc(n * sizeof(u64));
    if (!res) { fprintf(stderr, "memoire\n"); return 1; }
    double t0 = omp_get_wtime();
    compter(A, c, n, res);
    u64 tot = 0;
    for (u64 i = 0; i < n; i++) {
        printf("%llu\n", (unsigned long long)res[i]);
        tot += res[i];
    }
    fprintf(stderr, "fenetre : %llu premiers dans [%llu, %llu), %.1f s\n", (unsigned long long)tot,
            (unsigned long long)A, (unsigned long long)(A + n * c), omp_get_wtime() - t0);
    return 0;
}
