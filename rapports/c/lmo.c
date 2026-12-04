/*
 * lmo.c - comptage exact de pi(x) par la methode combinatoire de
 *         Meissel-Lehmer, variante Lagarias-Miller-Odlyzko avec les
 *         raffinements de Deleglise-Rivat (feuilles triviales, faciles,
 *         groupees) : temps ~ x^(2/3), memoire ~ x^(1/3).
 *
 *   gcc -O2 -Wall -Wextra -o lmo lmo.c -lm              (un seul fil)
 *   gcc -O2 -Wall -Wextra -fopenmp -o lmo lmo.c -lm     (plusieurs fils)
 *
 *   ./lmo [-v] [-a alpha] pi X    nombre de premiers <= X
 *   ./lmo [-v] pk K               K-ieme nombre premier (K <= 2.10^17)
 *   ./lmo test [N]                verifications (crible, pi(10^n) pour n <= N,
 *                                 p_(10^n) pour n <= N - 2 ; N = 15 par
 *                                 defaut, 19 au plus)
 *
 * X s'ecrit en entier (1000000) ou en puissance (10^15) ; X < 2^64.
 * -v affiche le detail des termes et des temps, -a regle y = alpha * x^(1/3).
 *
 * Principe. Soit y = alpha * x^(1/3) (x^(1/3) <= y <= x^(1/2)), a = pi(y),
 * z = x / y, et phi(n, b) le nombre d'entiers de [1, n] sans facteur parmi
 * les b premiers nombres premiers p_1..p_b. Alors
 *
 *      pi(x) = phi(x, a) + a - 1 - P2(x, y)
 *
 *   P2(x, y) = somme, pour y < p <= sqrt(x), de pi(x/p) - pi(p) + 1
 *              (crible segmente de [0, z], un seul passage) ;
 *
 *   phi(x, a) = S1 + S2, en deroulant phi(n, b) = phi(n, b-1) - phi(n/p_b, b-1)
 *   et en arretant la recursion aux noeuds (m, b), m sans carre <= y, de plus
 *   petit facteur > p_b :
 *     S1 = somme des mu(m) phi(x/m, c) pour m <= y, ppf(m) > p_c ; phi(., c)
 *          se lit dans une table periodique (c <= 6) ;
 *     S2 = somme des -mu(m) phi(x/(m p_b), b-1) pour c < b < a, m <= y,
 *          m p_b > y, ppf(m) > p_b : les << feuilles speciales >>.
 *
 * Les feuilles speciales sont traitees ainsi :
 *   (A) p_b^2 < y : m quelconque ; phi(n, b-1) est lu dans un crible segmente
 *       de [0, z] dont on a retire les multiples de p_1..p_(b-1) ;
 *   (B) p_b^2 >= y : m est un premier p_l, l > b, et avec n = x/(p_b p_l) :
 *       - n < p_b          : phi = 1 (triviales, comptees en bloc) ;
 *       - n < y (<= p_b^2) : phi = pi(n) - b + 2 (faciles, table de pi(.)
 *         jusqu'a y ; les l consecutifs de meme pi(n) sont groupes) ;
 *       - sinon            : lues dans le crible, comme en (A).
 * Le crible ne garde que les impairs, un bit par nombre, par segments de
 * 32 Ko. Des compteurs par blocs de 512 bits sont tenus a jour pendant le
 * criblage ; avant les feuilles d'un b, on en fait les sommes cumulees, et
 * le nombre de survivants <= n vaut alors un cumul plus le popcount d'un
 * bloc masque (cela remplace l'arbre de Fenwick ; rien n'est en log).
 * Le crible n'a besoin, a la hauteur n, que des premiers <= sqrt(x/n).
 *
 * p_K : une seule evaluation de pi, en x0 = R^-1(K) (R de Riemann, par
 * Newton), puis un crible local de x0 jusqu'a p_K, long d'environ
 * |pi(x0) - K| ln x0, avec les premiers jusqu'a sqrt(x0) produits au vol.
 *
 * Parallelisme facultatif (compiler avec -fopenmp, regler le nombre de fils
 * par OMP_NUM_THREADS) : les cribles de P2 et de S2 sont coupes en tranches
 * de segments, chacune criblee a partir de rien par un fil qui note, pour
 * chaque b, la somme de ses feuilles avec phi(b) compte depuis le debut de
 * la tranche, le nombre (signe) de ces feuilles et le total des survivants ;
 * les phi(b) de depart sont reportes ensuite, tranche apres tranche. Les
 * feuilles faciles sont reparties par b. Sans -fopenmp, ou avec un seul
 * fil, il n'y a qu'une tranche : c'est le calcul sequentiel. Memoire : environ 3,5 octets par entier <= y
 * (quelques Mo pour 10^15, ~100 Mo pour 10^18, 380 Mo mesures pour 2^64 - 1).
 */
#if defined(__x86_64__) || defined(__i386__)
#pragma GCC target("popcnt")
#endif
#include <math.h>
#ifdef _OPENMP
#include <omp.h>
#endif
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

typedef uint64_t u64;
typedef int64_t i64;
typedef uint32_t u32;
typedef uint16_t u16;
typedef __int128 i128;
typedef unsigned __int128 u128;

/* ------------------------------------------------------------------ */
/* reglages                                                            */

static double alpha_force = 0;      /* option -a ; 0 = choix automatique */
static int bavard = 0;              /* option -v */
static u64 taille_segment = 1 << 19; /* nombres par segment (multiple de 128) */
static int dec1 = 3;                /* blocs de compteurs : 2^dec1 mots de 64 bits */
static u64 tranche_forcee = 0;      /* segments par tranche ; 0 = automatique */

#define CMAX 6     /* phi(., c) tabule pour c <= CMAX */
#define PLAF 32767 /* plafond de l'indice du plus petit facteur dans fm[] */

/* ------------------------------------------------------------------ */
/* utilitaires                                                         */

#ifdef _OPENMP
#define NB_FILS omp_get_max_threads()
#else
#define NB_FILS 1
#endif

/* Les cribles de P2 et de S2 sont decoupes en tranches de segments
   consecutifs, calculees independamment (en parallele avec OpenMP) puis
   raccordees dans l'ordre. Avec un seul fil, une seule tranche : le calcul
   est alors le calcul sequentiel ordinaire. */
static u64 segments_par_tranche(u64 nsegments, u64 defaut)
{
    if (tranche_forcee)
        return tranche_forcee;
    return NB_FILS > 1 ? defaut : nsegments;
}

static double chrono(void)
{
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return ts.tv_sec + ts.tv_nsec * 1e-9;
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

static inline int popc(u64 v)
{
    return __builtin_popcountll(v);
}

static u64 isqrt64(u64 n)
{
    u64 r = (u64)sqrtl((long double)n);
    while ((u128)r * r > n)
        r--;
    while ((u128)(r + 1) * (r + 1) <= n)
        r++;
    return r;
}

static u64 icbrt64(u64 n)
{
    u64 r = (u64)cbrtl((long double)n);
    while ((u128)r * r * r > n)
        r--;
    while ((u128)(r + 1) * (r + 1) * (r + 1) <= n)
        r++;
    return r;
}

/* Division entiere a / d (d < 2^32). Pour a < 2^52 le quotient flottant
   arrondi puis tronque est exact (l'ecart a l'entier superieur vaut au
   moins 1/d, plus que la demi-precision) et bien plus rapide que la
   division entiere 64 bits ; da doit valoir (double)a. */
#define LIM_DIV (1ull << 52)
static inline u64 quotient(u64 a, double da, u64 d)
{
    if (a < LIM_DIV)
        return (u64)(i64)(da / (double)(i64)d);
    return a / d;
}

static u64 min64(u64 a, u64 b)
{
    return a < b ? a : b;
}

static u64 max64(u64 a, u64 b)
{
    return a > b ? a : b;
}

/* ------------------------------------------------------------------ */
/* tables dependant de y                                               */

static u32 *prem;  /* prem[1..a] premiers <= y ; prem[0] = 0 ; prem[a+1] = y+1 */
static u64 na;     /* a = pi(y) */
static u16 *fm;    /* fm[m] = 0 si m a un facteur carre, sinon
                      2 * min(indice de ppf(m), PLAF) + (1 si mu(m) = -1) */
static u64 *pibit; /* table de pi : par tranche de 128 nombres, un mot de bits */
static u64 *picum; /* (impairs ; le bit de 1 tient lieu de 2) et un cumul */
static u64 masque_pi[128];

static inline u64 PI(u64 v) /* pi(v) pour v <= y */
{
    if (v < 2)
        return 0;
    return picum[v >> 7] + popc(pibit[v >> 7] & masque_pi[v & 127]);
}

static void construire_tables(u64 y)
{
    /* crible des impairs jusqu'a y */
    u64 nb = y / 2 + 1; /* indice i <-> 2i+1 */
    unsigned char *cr = xmalloc(nb);
    memset(cr, 1, nb);
    cr[0] = 0;
    for (u64 i = 1; (2 * i + 1) * (2 * i + 1) <= y; i++)
        if (cr[i])
            for (u64 j = 2 * i * (i + 1); j < nb; j += 2 * i + 1)
                cr[j] = 0;
    u64 n = y >= 2;
    for (u64 i = 1; i < nb; i++)
        if (cr[i] && 2 * i + 1 <= y)
            n++;
    na = n;
    prem = xmalloc((n + 2) * sizeof *prem);
    prem[0] = 0;
    n = 0;
    if (y >= 2)
        prem[++n] = 2;
    for (u64 i = 1; i < nb; i++)
        if (cr[i] && 2 * i + 1 <= y)
            prem[++n] = (u32)(2 * i + 1);
    prem[na + 1] = (u32)(y + 1);

    /* table de pi */
    u64 nt = (y >> 7) + 1;
    pibit = xmalloc(nt * sizeof *pibit);
    picum = xmalloc(nt * sizeof *picum);
    memset(pibit, 0, nt * sizeof *pibit);
    pibit[0] = 1; /* le bit du nombre 1 represente le premier 2 */
    for (u64 i = 1; i < nb; i++)
        if (cr[i] && 2 * i + 1 <= y)
            pibit[i >> 6] |= 1ull << (i & 63);
    u64 cum = 0;
    for (u64 t = 0; t < nt; t++) {
        picum[t] = cum;
        cum += popc(pibit[t]);
    }
    for (int r = 0; r < 128; r++) {
        int k = (r + 1) >> 1; /* nombre d'impairs <= r dans la tranche */
        masque_pi[r] = k == 64 ? ~0ull : (1ull << k) - 1;
    }
    free(cr);

    /* mu et plus petit facteur */
    fm = xmalloc((y + 1) * sizeof *fm);
    for (u64 m = 0; m <= y; m++)
        fm[m] = PLAF << 1;
    fm[0] = 0;
    for (u64 i = 1; i <= na; i++) {
        u64 p = prem[i];
        u16 idx = (u16)(i < PLAF ? i : PLAF);
        for (u64 m = p; m <= y; m += p) {
            u16 v = fm[m];
            if (v) {
                if ((v >> 1) == PLAF)
                    v = (u16)((idx << 1) | (v & 1));
                fm[m] = v ^ 1;
            }
        }
        if (p * p <= y)
            for (u64 m = p * p; m <= y; m += p * p)
                fm[m] = 0;
    }
}

static void liberer_tables(void)
{
    free(prem);
    free(fm);
    free(pibit);
    free(picum);
}

/* ------------------------------------------------------------------ */
/* tables dependant de c : phi(., c) et motif de pre-criblage          */

static u16 *phi_tab[CMAX + 1]; /* phi_tab[c][r] = phi(r, c), r < P_c */
static u64 phi_per[CMAX + 1];  /* P_c = p_1 ... p_c */
static u64 phi_tot[CMAX + 1];  /* phi(P_c, c) */
static u64 *motif[CMAX + 1];   /* crible des impairs par p_2..p_c : periode */
static u64 motif_n[CMAX + 1];  /* de motif_n[c] mots de 64 bits */

static void construire_c(int c)
{
    static const int pp[CMAX + 1] = {0, 2, 3, 5, 7, 11, 13};
    if (phi_tab[c])
        return;
    u64 P = 1, Q = 1;
    for (int i = 1; i <= c; i++) {
        P *= pp[i];
        if (i > 1)
            Q *= pp[i];
    }
    unsigned char *co = xmalloc(P);
    memset(co, 1, P);
    for (int i = 1; i <= c; i++)
        for (u64 j = 0; j < P; j += pp[i])
            co[j] = 0;
    u16 *t = xmalloc(P * sizeof *t);
    u64 s = 0;
    for (u64 r = 0; r < P; r++) {
        s += co[r];
        t[r] = (u16)s;
    }
    free(co);
    phi_tab[c] = t;
    phi_per[c] = P;
    phi_tot[c] = s;
    /* motif : bit i <-> nombre 2i+1, de periode Q bits donc Q mots */
    u64 *mo = xmalloc(Q * sizeof *mo);
    memset(mo, 0xff, Q * sizeof *mo);
    for (int i = 2; i <= c; i++)
        for (u64 j = (pp[i] - 1) / 2; j < 64 * Q; j += pp[i])
            mo[j >> 6] &= ~(1ull << (j & 63));
    motif[c] = mo;
    motif_n[c] = Q;
}

/* remplit le segment commencant a bas (multiple de 128) avec le motif */
static void poser_motif(u64 *w, u64 nmots, u64 bas, int c)
{
    u64 Q = motif_n[c], k = (bas >> 7) % Q, fait = 0;
    while (fait < nmots) {
        u64 n = min64(nmots - fait, Q - k);
        memcpy(w + fait, motif[c] + k, n * sizeof *w);
        fait += n;
        k = 0;
    }
}

/* ------------------------------------------------------------------ */
/* P2(x, y) : nombre d'entiers <= x produits de deux premiers > y      */

/* premiers impairs de ]A, B] (A >= 2) : tampon t, t[j] <-> f0 + 2j ;
   rend le nombre de cases et f0. */
static u64 crible_intervalle(u64 A, u64 B, unsigned char **tamp, u64 *cap, u64 *pf0)
{
    u64 f0 = (A + 1) | 1;
    *pf0 = f0;
    if (B < f0)
        return 0;
    u64 n = (B - f0) / 2 + 1;
    if (n > *cap) {
        free(*tamp);
        *cap = n + n / 2 + 64;
        *tamp = xmalloc(*cap);
    }
    unsigned char *t = *tamp;
    memset(t, 1, n);
    for (u64 i = 2; i <= na; i++) {
        u64 p = prem[i];
        if (p * p > B)
            break;
        u64 d = (f0 + p - 1) / p * p;
        if (d < p * p)
            d = p * p;
        if (!(d & 1))
            d += p;
        for (u64 j = (d - f0) / 2; j < n; j += p)
            t[j] = 0;
    }
    return n;
}

/* Une tranche de segments [bas, fin[ du crible de P2, criblee a partir de
   rien : somme des (survivants de la tranche <= x/p) sur les K premiers p
   concernes, et nombre total de survivants. L'appelant ajoute a chaque
   terme le compte au debut de la tranche. */
typedef struct {
    i128 somme;
    u64 K, surv;
} res_p2;

static void tranche_P2(u64 x, u64 y, u64 z, int c, u64 rx, u64 bas, u64 fin, res_p2 *r)
{
    u64 S = taille_segment, nbits = S / 2, nmots = S / 128;
    u64 *w = xmalloc((nmots + 1) * sizeof *w);
    w[nmots] = 0;
    u64 kmax = c; /* premiers c+1..kmax en service */
    u64 nk = PI(min64(isqrt64(fin + S), y)) + 2;
    u32 *suiv = xmalloc(nk * sizeof *suiv);
    unsigned char *tamp = NULL;
    u64 cap = 0, K = 0, cpt = 0;
    i128 somme = 0;
    for (; bas < fin && bas <= z; bas += S) {
        u64 haut = bas + S;
        poser_motif(w, nmots, bas, c);
        while (kmax < na && (u64)prem[kmax + 1] * prem[kmax + 1] < haut) {
            u64 p = prem[++kmax], d = p * p;
            if (d < bas) {
                d = (bas + p - 1) / p * p;
                if (!(d & 1))
                    d += p;
            }
            suiv[kmax] = (u32)((d - bas - 1) / 2);
        }
        for (u64 k = c + 1; k <= kmax; k++) {
            u64 p = prem[k], i = suiv[k];
            for (; i < nbits; i += p)
                w[i >> 6] &= ~(1ull << (i & 63));
            suiv[k] = (u32)(i - nbits);
        }
        /* premiers p de ]y, sqrt(x)] avec bas <= x/p < haut */
        u64 B = bas ? min64(x / bas, rx) : rx;
        u64 A = max64(x / haut, y);
        u64 cw = 0, cc = 0;
        if (B > A) {
            u64 f0, n = crible_intervalle(A, B, &tamp, &cap, &f0);
            for (u64 j = n; j-- > 0;) {
                if (!tamp[j])
                    continue;
                u64 v = x / (f0 + 2 * j);
                u64 stop = (v - bas + 1) >> 1, tw = stop >> 6;
                while (cw < tw)
                    cc += popc(w[cw++]);
                somme += cpt + cc + popc(w[tw] & ((1ull << (stop & 63)) - 1));
                K++;
            }
        }
        while (cw < nmots)
            cc += popc(w[cw++]);
        cpt += cc;
    }
    free(w);
    free(suiv);
    free(tamp);
    r->somme = somme;
    r->K = K;
    r->surv = cpt;
}

static i128 calcul_P2(u64 x, u64 y, u64 z, int c)
{
    u64 rx = isqrt64(x);
    if (y >= rx)
        return 0;
    u64 S = taille_segment;
    u64 bas = y / S * S;
    /* cpt = pi(bas - 1) ; depuis 0, le crible garde 1 et perd p_1..p_c */
    u64 cpt = bas ? PI(bas - 1) : 0;
    i128 corr = bas ? 0 : (i128)c - 1;
    /* tranches independantes, par lots ; les comptes de depart sont
       reportes ensuite dans l'ordre */
    u64 nseg = segments_par_tranche(z / S + 1, 32), pas = nseg * S;
    int nt = NB_FILS * 8;
    res_p2 *res = xmalloc(nt * sizeof *res);
    u64 K = 0;
    i128 somme = 0;
    while (bas <= z) {
        int n = 0;
        while (n < nt && bas + (u64)n * pas <= z)
            n++;
#ifdef _OPENMP
#pragma omp parallel for schedule(dynamic, 1)
#endif
        for (int t = 0; t < n; t++)
            tranche_P2(x, y, z, c, rx, bas + (u64)t * pas, bas + (u64)(t + 1) * pas, &res[t]);
        for (int t = 0; t < n; t++) {
            somme += res[t].somme + (i128)res[t].K * ((i128)cpt + corr);
            cpt += res[t].surv;
            K += res[t].K;
        }
        bas += (u64)n * pas;
    }
    free(res);
    /* moins la somme des pi(p) - 1 = i - 1 pour i = a+1 .. a+K */
    i128 b = (i128)na + K;
    return somme - (b * (b - 1) - (i128)na * (na - 1)) / 2;
}

/* ------------------------------------------------------------------ */
/* S1 : feuilles ordinaires                                            */

static i128 calcul_S1(u64 x, u64 y, int c)
{
    const u16 *t = phi_tab[c];
    u64 P = phi_per[c], tot = phi_tot[c];
    i128 s = 0;
    for (u64 m = 1; m <= y; m++) {
        u16 v = fm[m];
        if ((u64)(v >> 1) > (u64)c) {
            u64 q = x / m;
            u64 f = q / P * tot + t[q % P];
            if (v & 1)
                s -= f;
            else
                s += f;
        }
    }
    return s;
}

/* ------------------------------------------------------------------ */
/* S2, feuilles triviales et faciles (cas B, sans crible)              */

static i128 calcul_S2_facile(u64 x, u64 y, u64 z, u64 b0)
{
    i128 s = 0;
#ifdef _OPENMP
#pragma omp parallel
#endif
    {
    i128 sl = 0; /* somme propre a chaque fil */
#ifdef _OPENMP
#pragma omp for schedule(dynamic, 64) nowait
#endif
    for (u64 b = b0; b < na; b++) {
        u64 p = prem[b], xp = x / p;
        double dxp = (double)xp;
        /* l > lt : n = xp / p_l < p, phi = 1 */
        u64 lt = max64(PI(min64(xp / p, y)), b);
        sl += na - lt;
        /* l <= ls : n >= y, feuilles du crible */
        u64 ls = max64(PI(min64(z / p, y)), b);
        if (lt <= ls)
            continue;
        /* l > lc (p_l > sqrt(xp), donc n < p_l) : plusieurs l consecutifs
           donnent le meme k = pi(n) ; on parcourt les k croissants, le
           groupe de k etant l'ensemble des l avec xp/p_(k+1) < p_l <= xp/p_k */
        u64 lc = PI(min64(isqrt64(xp), y));
        if (lc < ls)
            lc = ls;
        if (lc > lt)
            lc = lt;
        u64 l = lt, t = 0;
        if (l > lc) {
            u64 k = PI(quotient(xp, dxp, prem[l]));
            while (l > lc) {
                u64 l2 = PI(quotient(xp, dxp, prem[k + 1]));
                if (l2 < lc)
                    l2 = lc;
                t += (k - b + 2) * (l - l2);
                l = l2;
                k++;
            }
        }
        for (; l > ls; l--)
            t += PI(quotient(xp, dxp, prem[l])) - b + 2;
        sl += t;
    }
#ifdef _OPENMP
#pragma omp critical
#endif
    s += sl;
    }
    return s;
}

/* ------------------------------------------------------------------ */
/* S2, feuilles lues dans le crible                                    */

static u64 masque65[65]; /* masque65[e] : les e bits de poids faible */
static u64 un_bit[64];   /* un_bit[e] = 2^e (evite les decalages variables) */

/* nombre de bits a 1 d'indice < stop : cumul des blocs precedents, puis
   les 2^k1 mots du bloc courant, masques, sans branchement */
static inline __attribute__((always_inline)) u64
compte(const u64 *w, const u32 *cum, int k1, u64 stop)
{
    u64 blk = stop >> (6 + k1), base = blk << k1;
    i64 e = (i64)(stop - (base << 6));
    u64 r = cum[blk];
    for (u64 j = 0; j < (1ull << k1); j++, e -= 64) {
        i64 f = e < 0 ? 0 : e;
        f = f > 64 ? 64 : f;
        r += popc(w[base + j] & masque65[f]);
    }
    return r;
}

/* cum[k] = nombre de survivants dans les blocs de compteurs < k */
static void cumuler(u32 *cum, const u32 *c1, u64 n1)
{
    u32 t = 0;
    for (u64 k = 0; k < n1; k++) {
        cum[k] = t;
        t += c1[k];
    }
    cum[n1] = t;
}

/* donnees communes a toutes les tranches du crible de S2 */
typedef struct {
    u64 x, y, z, b0, bmax, nA, nl;
    int c;
    const u32 *lm; /* cas (A) : liste croissante des m utiles, lm[0] = 0 */
    const u16 *lv; /* et leur code fm[m] */
    const u64 *masq;
} ctx_s2;

/* resultat d'une tranche, criblee a partir de rien (phi(b) = 0 au depart) */
typedef struct {
    i128 somme; /* somme des feuilles avec ces phi locaux */
    u64 nb;     /* b va de c+1 a nb */
    u64 *tot;   /* tot[b] : survivants, avant p_b, sur toute la tranche */
    i64 *cnt;   /* cnt[b] : somme des signes des feuilles de b */
} res_s2;

static void tranche_S2(const ctx_s2 *g, u64 bas, u64 fin, res_s2 *r)
{
    u64 x = g->x, y = g->y, z = g->z, b0 = g->b0, bmax = g->bmax;
    u64 c = (u64)g->c;
    const u32 *lm = g->lm;
    const u16 *lv = g->lv;
    r->somme = 0;
    r->nb = 0;
    r->tot = NULL;
    r->cnt = NULL;
    /* b n'a de feuille n >= bas que si p_b^2 <= x / bas */
    while (bmax > c && (u128)prem[bmax] * prem[bmax] * bas > x)
        bmax--;
    if (bmax <= c || bas > z)
        return;
    u64 nb0 = bmax;
    u64 S = taille_segment, nbits = S / 2, nmots = S / 128;
    int k1 = dec1;
    u64 B1 = 1ull << k1;
    u64 n1 = (nmots >> k1) + 1; /* blocs de compteurs, le dernier incomplet */
    u64 *w = xmalloc((nmots + B1 + 1) * sizeof *w);
    u32 *c1 = xmalloc(n1 * sizeof *c1), *cum = xmalloc((n1 + 1) * sizeof *cum);
    memset(w, 0, (nmots + B1 + 1) * sizeof *w);
    u64 *phi = xmalloc((bmax + 1) * sizeof *phi);
    i64 *cnt = xmalloc((bmax + 1) * sizeof *cnt);
    u32 *suiv = xmalloc((bmax + 1) * sizeof *suiv);
    u64 nA = min64(g->nA, bmax + 1);
    u64 *pos = xmalloc((nA + 1) * sizeof *pos);
    for (u64 b = c + 1; b <= bmax; b++) {
        /* premier multiple impair de p_b a partir de bas ; p_b lui-meme
           est retire aussi */
        u64 p = prem[b], d = (bas + p - 1) / p * p;
        if (!(d & 1))
            d += p;
        suiv[b] = (u32)((d - bas - 1) / 2);
        phi[b] = 0;
        cnt[b] = 0;
    }
    for (u64 b = c + 1; b < nA; b++) {
        /* pos[b] = nombre de m de la liste <= mmax du premier segment */
        u64 mmax = bas ? min64(x / prem[b] / bas, y) : y;
        u64 lo = 0, hi = g->nl;
        while (lo < hi) {
            u64 mi = (lo + hi + 1) / 2;
            if (lm[mi] <= mmax)
                lo = mi;
            else
                hi = mi - 1;
        }
        pos[b] = lo;
    }
    i128 s2 = 0;
    for (; bas < fin && bas <= z; bas += S) {
        u64 haut = bas + S;
        while (bmax > c && (u128)prem[bmax] * prem[bmax] * bas > x)
            bmax--;
        if (bmax <= c)
            break;
        poser_motif(w, nmots, bas, g->c);
        memset(c1, 0, n1 * sizeof *c1);
        u64 total = 0; /* survivants du segment */
        for (u64 j = 0; j < nmots; j++) {
            u32 v = (u32)popc(w[j]);
            c1[j >> k1] += v;
            total += v;
        }
        for (u64 b = c + 1; b <= bmax; b++) {
            u64 p = prem[b], xp = x / p, ph = phi[b];
            double dxp = (double)xp;
            if (b < b0) {
                cumuler(cum, c1, n1);
                /* (A) m quelconque, bas <= xp / m < haut */
                u64 mmax = bas ? min64(xp / bas, y) : y;
                u64 mmin = max64(xp / haut, y / p);
                u16 seuil = (u16)((b << 1) | 1);
                i128 plus = 0, moins = 0;
                u64 np = 0, nm = 0;
                u64 j = pos[b];
                while (lm[j] > mmax)
                    j--;
                for (; lm[j] > mmin; j--) {
                    u16 v = lv[j];
                    if (v > seuil) {
                        u64 n = quotient(xp, dxp, lm[j]);
                        u64 f = ph + compte(w, cum, k1,
                                            (n - bas + 1) >> 1);
                        if (v & 1) {
                            plus += f;
                            np++;
                        } else {
                            moins += f;
                            nm++;
                        }
                    }
                }
                pos[b] = j;
                s2 += plus - moins;
                cnt[b] += (i64)np - (i64)nm;
            } else {
                /* (B) m = p_l, l > b, p_l <= z / p */
                u64 vmax = min64(z / p, y);
                if (bas)
                    vmax = min64(vmax, xp / bas);
                u64 vmin = max64(xp / haut, p);
                i128 plus = 0;
                u64 l = PI(vmax), l0 = l;
                if (prem[l] > vmin) /* sinon aucune feuille ici */
                    cumuler(cum, c1, n1);
                for (; prem[l] > vmin; l--) {
                    u64 n = quotient(xp, dxp, prem[l]);
                    plus += ph + compte(w, cum, k1,
                                        (n - bas + 1) >> 1);
                }
                s2 += plus;
                cnt[b] += (i64)(l0 - l);
            }
            phi[b] = ph + total;
            /* retrait des multiples impairs de p_b, compteurs tenus a jour */
            u64 i = suiv[b];
            if (p < 64) {
                /* plusieurs multiples par mot : masques periodiques */
                const u64 *mq = g->masq + 64 * p;
                u64 f = i, r64 = 64 % p;
                for (u64 j = 0; j < nmots;) {
                    u64 fj = min64((j | (B1 - 1)) + 1, nmots), k = j >> k1;
                    u32 d = 0;
                    for (; j < fj; j++) {
                        u64 v = w[j], m = mq[f];
                        d += (u32)popc(v & m);
                        w[j] = v & ~m;
                        f = f >= r64 ? f - r64 : f + p - r64;
                    }
                    c1[k] -= d;
                    total -= d;
                }
                suiv[b] = (u32)f;
            } else if (p < 32 * B1) {
                /* plusieurs multiples par bloc de compteurs */
                while (i < nbits) {
                    u64 k = i >> (6 + k1);
                    u64 fi = min64((k + 1) << (6 + k1), nbits);
                    u32 d = 0;
                    for (; i < fi; i += p) {
                        u64 *q = &w[i >> 6], v = *q, m = un_bit[i & 63];
                        d += (v & m) != 0;
                        *q = v & ~m;
                    }
                    c1[k] -= d;
                    total -= d;
                }
                suiv[b] = (u32)(i - nbits);
            } else {
                for (; i < nbits; i += p) {
                    u64 *q = &w[i >> 6], v = *q, m = un_bit[i & 63];
                    u32 la = (v & m) != 0;
                    *q = v & ~m;
                    c1[i >> (6 + k1)] -= la;
                    total -= la;
                }
                suiv[b] = (u32)(i - nbits);
            }
        }
    }
    free(w);
    free(c1);
    free(cum);
    free(suiv);
    free(pos);
    r->somme = s2;
    r->nb = nb0;
    r->tot = phi;
    r->cnt = cnt;
}

static i128 calcul_S2_crible(u64 x, u64 y, u64 z, int c, u64 b0)
{
    u64 bmax = PI(min64(isqrt64(z), y));
    if (bmax + 1 > na)
        bmax = na ? na - 1 : 0;
    if (bmax <= (u64)c)
        return 0;
    u64 S = taille_segment;
    for (int e = 0; e <= 64; e++)
        masque65[e] = e == 64 ? ~0ull : (1ull << e) - 1;
    for (int e = 0; e < 64; e++)
        un_bit[e] = 1ull << e;
    /* masq[64 p + f] : bits t < 64 avec t = f modulo p, pour p < 64 */
    u64 *masq = xmalloc(64 * 64 * sizeof *masq);
    memset(masq, 0, 64 * 64 * sizeof *masq);
    for (u64 p = 3; p < 64; p += 2)
        for (u64 t = 0; t < 64; t++)
            masq[64 * p + t % p] |= 1ull << t;
    /* cas (A) : liste croissante des m <= y sans carre dont le plus petit
       facteur est d'indice >= c + 2 (les seuls utiles) ; chaque tranche y
       tient, pour chaque b, le nombre d'elements encore a traiter (les m
       vont en decroissant d'un segment au suivant) */
    u64 nl = 0;
    u16 seuil0 = (u16)((c + 2) << 1);
    for (u64 m = 2; m <= y; m++)
        nl += fm[m] >= seuil0;
    u32 *lm = xmalloc((nl + 1) * sizeof *lm);
    u16 *lv = xmalloc((nl + 1) * sizeof *lv);
    lm[0] = 0; /* sentinelle */
    lv[0] = 0;
    nl = 0;
    for (u64 m = 2; m <= y; m++)
        if (fm[m] >= seuil0) {
            lm[++nl] = (u32)m;
            lv[nl] = fm[m];
        }
    ctx_s2 g = {x, y, z, b0, bmax, min64(b0, bmax + 1), nl, c, lm, lv, masq};
    /* phi[b] = survivants < bas apres retrait de p_1..p_(b-1) : report,
       dans l'ordre, des totaux des tranches calculees independamment */
    u64 *phi = xmalloc((bmax + 1) * sizeof *phi);
    memset(phi, 0, (bmax + 1) * sizeof *phi);
    /* plus aucune feuille au-dela de x / p_(c+1)^2 */
    u64 pc = prem[c + 1], zmax = min64(z, x / (pc * pc));
    u64 nseg = segments_par_tranche(zmax / S + 1, 16), pas = nseg * S;
    int nt = NB_FILS * 8;
    res_s2 *res = xmalloc(nt * sizeof *res);
    i128 s2 = 0;
    for (u64 bas = 0; bas <= zmax;) {
        int n = 0;
        while (n < nt && bas + (u64)n * pas <= zmax)
            n++;
#ifdef _OPENMP
#pragma omp parallel for schedule(dynamic, 1)
#endif
        for (int t = 0; t < n; t++)
            tranche_S2(&g, bas + (u64)t * pas, bas + (u64)(t + 1) * pas, &res[t]);
        for (int t = 0; t < n; t++) {
            i128 s = res[t].somme;
            for (u64 b = c + 1; b <= res[t].nb; b++) {
                s += (i128)phi[b] * res[t].cnt[b];
                phi[b] += res[t].tot[b];
            }
            s2 += s;
            free(res[t].tot);
            free(res[t].cnt);
        }
        bas += (u64)n * pas;
    }
    free(res);
    free(phi);
    free(lm);
    free(lv);
    free(masq);
    return s2;
}

/* ------------------------------------------------------------------ */
/* pi(x)                                                               */

/* alpha regle empiriquement (optimum tres plat) : 14 pour 10^15, puis
   un facteur 1,3 par decade */
static double alpha_auto(u64 x)
{
    double a = 14.0 * pow(1.3, log10((double)x) - 15.0);
    return a < 1 ? 1 : a;
}

static u64 pi_lmo(u64 x)
{
    static const unsigned char petits[] = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41,
                                           43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97};
    if (x < 100) {
        u64 n = 0;
        while (n < sizeof petits && petits[n] <= x)
            n++;
        return n;
    }
    double t0 = chrono();
    double alpha = alpha_force > 0 ? alpha_force : alpha_auto(x);
    u64 x3 = icbrt64(x), x2 = isqrt64(x);
    double yd = alpha * (double)x3;
    u64 y = yd >= (double)x2 ? x2 : (u64)yd;
    if (y < x3)
        y = x3;
    if (y > x2)
        y = x2;
    if (y > 1000000000ull) {
        fprintf(stderr, "alpha trop grand (y = %llu > 10^9)\n", (unsigned long long)y);
        exit(1);
    }
    u64 z = x / y;
    construire_tables(y);
    int c = na < CMAX ? (int)na : CMAX;
    construire_c(c);
    /* premier b du cas (B) : p_b^2 >= y */
    u64 b0 = c + 1;
    while (b0 < na && (u64)prem[b0] * prem[b0] < y)
        b0++;
    double t1 = chrono();
    i128 P2 = calcul_P2(x, y, z, c);
    double t2 = chrono();
    i128 S1 = calcul_S1(x, y, c);
    double t3 = chrono();
    i128 S2f = calcul_S2_facile(x, y, z, b0);
    double t4 = chrono();
    i128 S2c = calcul_S2_crible(x, y, z, c, b0);
    double t5 = chrono();
    i128 r = S1 + S2f + S2c + (i128)na - 1 - P2;
    if (bavard) {
        fprintf(stderr, "alpha = %.3f  y = %llu  z = %llu  a = pi(y) = %llu  c = %d  fils = %d\n",
                alpha, (unsigned long long)y, (unsigned long long)z,
                (unsigned long long)na, c, NB_FILS);
        fprintf(stderr, "tables        : %8.2f s\n", t1 - t0);
        fprintf(stderr, "P2            : %8.2f s  %.6Le\n", t2 - t1, (long double)P2);
        fprintf(stderr, "S1            : %8.2f s  %.6Le\n", t3 - t2, (long double)S1);
        fprintf(stderr, "S2 faciles    : %8.2f s  %.6Le\n", t4 - t3, (long double)S2f);
        fprintf(stderr, "S2 crible     : %8.2f s  %.6Le\n", t5 - t4, (long double)S2c);
    }
    liberer_tables();
    return (u64)r;
}

/* ------------------------------------------------------------------ */
/* k-ieme nombre premier                                               */

#define K_MAX 200000000000000000ull /* p_K < 2^63 pour K <= 2.10^17 */

static u64 fenetre_max = 1ull << 32; /* nombres par fenetre de crible local */
static long double biais_x0 = 1.0L;  /* les tests faussent le point de depart */

/* logarithme integral li(x), x > 1 : gamma + ln ln x + somme des
   (ln x)^n / (n n!) */
static long double li(long double x)
{
    long double l = logl(x), t = 1, s = 0;
    for (int n = 1; n < 500; n++) {
        t *= l / n;
        s += t / n;
        if (t / n < 1e-22L * s)
            break;
    }
    return 0.57721566490153286061L + logl(l) + s;
}

/* debut du developpement de Riemann R(x) : bien plus pres de pi(x) que li(x) */
static long double riemann(long double x)
{
    return li(x) - li(sqrtl(x)) / 2 - li(cbrtl(x)) / 3 - li(powl(x, 0.2L)) / 5 +
           li(powl(x, 1 / 6.0L)) / 6;
}

/* Crible des nb impairs lo, lo + 2, ... (lo impair >= 3) : rend un tableau
   de bits, bit j <-> lo + 2j, a 1 pour les premiers. Les petits premiers
   (< 2^16) sont retires par segments de la fenetre ; les autres, jusqu'a la
   racine du haut de la fenetre, sont produits par un crible segmente et
   n'ont que quelques multiples chacun. */
static u64 *crible_fenetre(u64 lo, u64 nb)
{
    u64 nm = (nb + 63) / 64, hi = lo + 2 * (nb - 1), r = isqrt64(hi);
    u64 *w = xmalloc(nm * sizeof *w);
    memset(w, 0xff, nm * sizeof *w);
    if (nb & 63)
        w[nm - 1] = (1ull << (nb & 63)) - 1;
    /* premiers impairs < 2^16 */
    enum { LIM = 65536 };
    unsigned char *cr = xmalloc(LIM);
    u32 *pp = xmalloc(6600 * sizeof *pp);
    u64 np = 0;
    memset(cr, 1, LIM);
    for (u64 i = 3; i < LIM; i += 2)
        if (cr[i]) {
            pp[np++] = (u32)i;
            for (u64 j = i * i; j < LIM; j += 2 * i)
                cr[j] = 0;
        }
    free(cr);
    /* 1. petits premiers, par segments de 2^21 bits (mots disjoints) */
    const u64 SB = 1ull << 21;
    u64 nseg = (nb + SB - 1) / SB;
#ifdef _OPENMP
#pragma omp parallel for schedule(static)
#endif
    for (u64 s = 0; s < nseg; s++) {
        u64 j0 = s * SB, j1 = min64(nb, j0 + SB);
        u64 base = lo + 2 * j0, haut = lo + 2 * (j1 - 1);
        for (u64 k = 0; k < np; k++) {
            u64 p = pp[k], d = p * p;
            if (d > haut)
                break;
            if (d < base) {
                d = (base + p - 1) / p * p;
                if (!(d & 1))
                    d += p;
            }
            for (u64 j = j0 + (d - base) / 2; j < j1; j += p)
                w[j >> 6] &= ~(1ull << (j & 63));
        }
    }
    /* 2. premiers de [2^16, r], par blocs de 2^18 impairs */
    if (r >= LIM) {
        const u64 BB = 1ull << 18;
        u64 nblk = ((r - (LIM + 1)) / 2 + BB) / BB;
#ifdef _OPENMP
#pragma omp parallel
#endif
        {
            unsigned char *t = xmalloc(BB);
#ifdef _OPENMP
#pragma omp for schedule(dynamic, 4)
#endif
            for (u64 b = 0; b < nblk; b++) {
                u64 s0 = LIM + 1 + 2 * BB * b; /* t[i] <-> s0 + 2i */
                u64 n = min64(BB, (r - s0) / 2 + 1), fin = s0 + 2 * (n - 1);
                memset(t, 1, n);
                for (u64 k = 0; k < np; k++) {
                    u64 q = pp[k], d = q * q;
                    if (d > fin)
                        break;
                    if (d < s0) {
                        d = (s0 + q - 1) / q * q;
                        if (!(d & 1))
                            d += q;
                    }
                    for (u64 i = (d - s0) / 2; i < n; i += q)
                        t[i] = 0;
                }
                for (u64 i = 0; i < n; i++) {
                    if (!t[i])
                        continue;
                    u64 p = s0 + 2 * i, d = p * p;
                    if (d < lo) {
                        d = (lo + p - 1) / p * p;
                        if (!(d & 1))
                            d += p;
                    }
                    if (d > hi)
                        continue;
                    for (u64 j = (d - lo) / 2; j < nb; j += p) {
                        u64 m = ~(1ull << (j & 63));
#ifdef _OPENMP
#pragma omp atomic
#endif
                        w[j >> 6] &= m;
                    }
                }
            }
            free(t);
        }
    }
    free(pp);
    return w;
}

/* p_K : une evaluation exacte de pi en x0 ~ R^-1(K), puis un crible local
   de x0 vers p_K. Le resultat est exact quel que soit x0 : seule la longueur
   du trajet en depend. */
static u64 kieme_premier(u64 K)
{
    static const unsigned char petits[] = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41,
                                           43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97};
    if (K < 1 || K > K_MAX) {
        fprintf(stderr, "K hors limites (1 <= K <= 2*10^17, soit p_K < 2^63)\n");
        exit(2);
    }
    if (K <= sizeof petits)
        return petits[K - 1];
    double t0 = chrono();
    /* x0 : Newton sur R(x) = K, R'(x) ~ 1 / ln x */
    long double xr = (long double)K * logl((long double)K);
    for (int n = 0; n < 100; n++) {
        long double d = (riemann(xr) - (long double)K) * logl(xr);
        xr -= d;
        if (!(xr > 100))
            xr = 100;
        if (fabsl(d) < 0.25L)
            break;
    }
    xr *= biais_x0;
    if (!(xr > 100)) /* y compris si xr n'est pas un nombre */
        xr = 100;
    if (xr > 9.2e18L)
        xr = 9.2e18L;
    u64 x0 = (u64)xr;
    u64 c = pi_lmo(x0);
    double t1 = chrono();
    double lnx = log((double)x0);
    u64 res = 0, trajet = 0;
    if (c < K) {
        /* monter : le (K - c)-ieme premier > x0 */
        u64 reste = K - c, lo = (x0 + 1) | 1;
        while (!res) {
            double W = (double)reste * lnx * 1.01 + 100000;
            u64 nb = (u64)(W < (double)fenetre_max ? W : (double)fenetre_max) / 2;
            if (nb < 64)
                nb = 64;
            u64 *w = crible_fenetre(lo, nb), nm = (nb + 63) / 64;
            for (u64 i = 0; i < nm; i++) {
                u64 v = w[i], pc = (u64)popc(v);
                if (reste > pc) {
                    reste -= pc;
                    continue;
                }
                while (--reste)
                    v &= v - 1;
                res = lo + 2 * (64 * i + (u64)__builtin_ctzll(v));
                break;
            }
            free(w);
            lo += 2 * nb;
            trajet += 2 * nb;
        }
    } else {
        /* descendre : le (c - K + 1)-ieme premier <= x0 en venant du haut */
        u64 reste = c - K + 1, top = x0 & 1 ? x0 : x0 - 1;
        while (!res) {
            if (top < 3) { /* impossible : p_K > 97 */
                fprintf(stderr, "erreur interne (p_K)\n");
                exit(1);
            }
            double W = (double)reste * lnx * 1.01 + 100000;
            u64 nb = (u64)(W < (double)fenetre_max ? W : (double)fenetre_max) / 2;
            if (nb < 64)
                nb = 64;
            nb = min64(nb, (top - 3) / 2 + 1);
            u64 lo = top - 2 * (nb - 1);
            u64 *w = crible_fenetre(lo, nb), nm = (nb + 63) / 64;
            for (u64 i = nm; i-- > 0;) {
                u64 v = w[i], pc = (u64)popc(v);
                if (reste > pc) {
                    reste -= pc;
                    continue;
                }
                while (--reste)
                    v &= ~(1ull << (63 - __builtin_clzll(v)));
                res = lo + 2 * (64 * i + 63 - (u64)__builtin_clzll(v));
                break;
            }
            free(w);
            top = lo - 2;
            trajet += 2 * nb;
        }
    }
    if (bavard)
        fprintf(stderr, "x0 = %llu  pi(x0) = %llu  ecart = %lld premiers\n"
                        "pi(x0)        : %8.2f s\ncrible local  : %8.2f s  (%llu nombres)\n",
                (unsigned long long)x0, (unsigned long long)c,
                (long long)(K - c), t1 - t0, chrono() - t1, (unsigned long long)trajet);
    return res;
}

/* ------------------------------------------------------------------ */
/* tests                                                               */

static int tests(int nmax)
{
    int ok = 1;
    /* 1. contre un crible, en variant alpha, la taille des segments et
          celle des blocs de compteurs et le decoupage en tranches */
    u64 N = 6000000;
    unsigned char *s = xmalloc(N + 1);
    memset(s, 1, N + 1);
    s[0] = s[1] = 0;
    for (u64 i = 2; i * i <= N; i++)
        if (s[i])
            for (u64 j = i * i; j <= N; j += i)
                s[j] = 0;
    u32 *cum = xmalloc((N + 1) * sizeof *cum);
    u32 t = 0;
    for (u64 v = 0; v <= N; v++)
        cum[v] = t += s[v];
    static const double alphas[] = {1, 1.3, 2, 3.5, 6, 10, 17, 40, 1e9};
    static const u64 segs[] = {128, 256, 1024, 8192, 1 << 19};
    static const int decs[] = {0, 1, 3, 5, 2};
    static const u64 tranches[] = {0, 1, 2, 5}; /* segments par tranche */
    u64 seg0 = taille_segment, vus = 0, combi = 0;
    int d1 = dec1, ok1 = 1;
    double af = alpha_force;
    for (u64 v = 0; v <= N; v++) {
        int pris = v < 4000 || v % 4099 == 0 || v + 2 > N;
        if (!pris && v > 1) {
            /* voisinage des carres et des cubes de premiers */
            for (u64 d = 0; d <= 1 && !pris; d++) {
                u64 r2 = isqrt64(v + d), r3 = icbrt64(v + d);
                pris = (r2 * r2 == v + d && s[r2]) || (r3 * r3 * r3 == v + d && s[r3]);
            }
        }
        if (!pris)
            continue;
        for (int rep = 0; rep < (v < 4000 ? 1 : 3); rep++) {
            combi++;
            alpha_force = alphas[combi % 9];
            taille_segment = segs[(combi / 9) % 5];
            dec1 = decs[(combi / 45) % 5];
            tranche_forcee = tranches[(combi / 7) % 4];
            vus++;
            u64 r = pi_lmo(v);
            if (r != cum[v]) {
                printf("ERREUR pi(%llu) = %llu, obtenu %llu (alpha %g, segment %llu)\n",
                       (unsigned long long)v, (unsigned long long)cum[v],
                       (unsigned long long)r, alpha_force,
                       (unsigned long long)taille_segment);
                ok1 = 0;
            }
        }
    }
    /* tous les reglages sur quelques x */
    for (u64 v = N - 40; v <= N; v += 8)
        for (int ia = 0; ia < 9; ia++)
            for (int is = 0; is < 5; is++)
                for (int id = 0; id < 5; id++) {
                    alpha_force = alphas[ia];
                    taille_segment = segs[is];
                    dec1 = decs[id];
                    tranche_forcee = tranches[(ia + is + id + v / 8) % 4];
                    vus++;
                    if (pi_lmo(v) != cum[v]) {
                        printf("ERREUR pi(%llu) (alpha %g, segment %llu, blocs %d)\n",
                               (unsigned long long)v, alpha_force,
                               (unsigned long long)taille_segment, dec1);
                        ok1 = 0;
                    }
                }
    taille_segment = seg0;
    dec1 = d1;
    tranche_forcee = 0;
    alpha_force = af;

    /* p_K contre le crible : tous les K <= 2000, puis un sur 97, en faussant
       le point de depart et en limitant la fenetre du crible local */
    static const long double biais[] = {1.0L, 0.7L, 1.4L, 1.0005L, 0.9995L};
    static const u64 fens[] = {1ull << 32, 512, 4096};
    u64 kk = 0, vusk = 0;
    int okk = 1;
    for (u64 v = 0; v <= N && kk < 100000; v++) {
        if (!s[v])
            continue;
        kk++;
        if (kk > 2000 && kk % 97)
            continue;
        biais_x0 = biais[vusk % 5];
        fenetre_max = fens[(vusk / 5) % 3];
        vusk++;
        u64 r = kieme_premier(kk);
        if (r != v) {
            printf("ERREUR p_%llu = %llu, obtenu %llu\n", (unsigned long long)kk,
                   (unsigned long long)v, (unsigned long long)r);
            okk = 0;
        }
    }
    biais_x0 = 1.0L;
    fenetre_max = 1ull << 32;
    free(s);
    free(cum);
    printf("pi contre crible, %llu calculs pour x <= %llu : %s\n",
           (unsigned long long)vus, (unsigned long long)N, ok1 ? "OK" : "ERREUR");
    printf("p_K contre crible, %llu valeurs de K <= %llu : %s\n",
           (unsigned long long)vusk, (unsigned long long)kk, okk ? "OK" : "ERREUR");
    printf("fils d'execution : %d\n", NB_FILS);
    ok &= ok1 & okk;

    /* 2. valeurs publiees */
    static const u64 pi10[] = {0, 4, 25, 168, 1229, 9592, 78498, 664579,
                               5761455, 50847534, 455052511, 4118054813ull,
                               37607912018ull, 346065536839ull, 3204941750802ull,
                               29844570422669ull, 279238341033925ull,
                               2623557157654233ull, 24739954287740860ull,
                               234057667276344607ull};
    printf("\n  n   pi(10^n)             temps(s)\n");
    u64 x = 1;
    for (int n = 1; n <= nmax; n++) {
        x *= 10;
        double t0 = chrono();
        u64 v = pi_lmo(x);
        t0 = chrono() - t0;
        printf(" %2d   %-18llu  %8.2f  %s\n", n, (unsigned long long)v, t0,
               v == pi10[n] ? "OK" : "ERREUR");
        fflush(stdout);
        ok &= v == pi10[n];
    }
    /* 3. p_(10^n) publies ; p_(10^n) coute a peu pres pi(10^(n+1,6)) */
    static const u64 pk10[] = {2, 29, 541, 7919, 104729, 1299709, 15485863,
                               179424673, 2038074743, 22801763489ull,
                               252097800623ull, 2760727302517ull,
                               29996224275833ull, 323780508946331ull,
                               3475385758524527ull, 37124508045065437ull,
                               394906913903735329ull, 4185296581467695669ull};
    printf("\n  n   p_(10^n)             temps(s)\n");
    u64 k = 1;
    for (int n = 0; n <= nmax - 2 && n <= 17; n++) {
        double t0 = chrono();
        u64 v = kieme_premier(k);
        t0 = chrono() - t0;
        printf(" %2d   %-19llu %8.2f  %s\n", n, (unsigned long long)v, t0,
               v == pk10[n] ? "OK" : "ERREUR");
        fflush(stdout);
        ok &= v == pk10[n];
        k *= 10;
    }

    /* 4. coherence : pi(p_K) = K et pi(p_K - 1) = K - 1 */
    static const u64 ks[] = {123456789012ull, 3141592653589ull, 100000000000037ull};
    for (int i = 0; i < 3; i++) {
        u64 p = kieme_premier(ks[i]);
        int bon = pi_lmo(p) == ks[i] && pi_lmo(p - 1) == ks[i] - 1;
        printf("K = %llu : p_K = %llu, pi(p_K) = K et pi(p_K - 1) = K - 1 : %s\n",
               (unsigned long long)ks[i], (unsigned long long)p, bon ? "OK" : "ERREUR");
        ok &= bon;
    }
    printf("\n%s\n", ok ? "TOUT EST CORRECT" : "DES ERREURS");
    return !ok;
}

/* ------------------------------------------------------------------ */

static u64 lire(const char *s)
{
    char *fin;
    u64 b = strtoull(s, &fin, 10);
    if (fin == s)
        goto mauvais;
    if (*fin == '^') {
        const char *e0 = fin + 1;
        u64 e = strtoull(e0, &fin, 10), r = 1;
        if (fin == e0)
            goto mauvais;
        while (e--) {
            if (b && r > UINT64_MAX / b) {
                fprintf(stderr, "nombre trop grand : %s\n", s);
                exit(2);
            }
            r *= b;
        }
        b = r;
    }
    if (*fin)
        goto mauvais;
    return b;
mauvais:
    fprintf(stderr, "nombre illisible : %s\n", s);
    exit(2);
}

int main(int argc, char **argv)
{
    const char *prog = argv[0];
    while (argc >= 2 && argv[1][0] == '-') {
        if (!strcmp(argv[1], "-v")) {
            bavard = 1;
            argv++;
            argc--;
        } else if (!strcmp(argv[1], "-a") && argc >= 3) {
            alpha_force = atof(argv[2]);
            argv += 2;
            argc -= 2;
        } else
            break;
    }
    if ((argc == 2 || argc == 3) && !strcmp(argv[1], "test")) {
        int n = argc == 3 ? atoi(argv[2]) : 15;
        if (n < 1 || n > 19)
            n = 15;
        return tests(n);
    }
    if (argc == 3 && !strcmp(argv[1], "pi")) {
        u64 x = lire(argv[2]);
        double t = chrono();
        u64 v = pi_lmo(x);
        t = chrono() - t;
        printf("%llu\n", (unsigned long long)v);
        fprintf(stderr, "temps : %.2f s\n", t);
        return 0;
    }
    if (argc == 3 && !strcmp(argv[1], "pk")) {
        u64 k = lire(argv[2]);
        double t = chrono();
        u64 v = kieme_premier(k);
        t = chrono() - t;
        printf("%llu\n", (unsigned long long)v);
        fprintf(stderr, "temps : %.2f s\n", t);
        return 0;
    }
    fprintf(stderr, "usage : %s [-v] [-a alpha] pi X | pk K | test [N]\n", prog);
    return 2;
}
