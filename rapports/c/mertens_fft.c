/*
 * mertens_fft.c - fonction de Mertens M(y) en BEAUCOUP de points a la fois :
 *                 une seule transformee de Fourier, puis une courte
 *                 correction exacte par point.
 *
 *   ./mertens_fft [-v] [-e E] un Y           M(Y)
 *   ./mertens_fft [-v] [-e E] [-u U] lot X MMAX
 *                                            M(floor(sqrt(X/m))) pour m = 1..MMAX
 *                                            (affiche le nombre de points, la
 *                                            somme des valeurs et les temps)
 *   ./mertens_fft test                       verifications
 *
 * Methode : Hirsch, Kessler, Mendlovic (arXiv 2212.09857), sections 5.4.2 et 5.5.
 * Pour tout T >= sqrt(y) :
 *
 *     M(y) = 2 M(T) - G(y),   G(y) = somme_{m1 m2 n <= y ; m1, m2 <= T} mu(m1) mu(m2).
 *
 * 1. Chaque entier n est range dans la case kb(n) = floor(log2(n) / D).
 *    a[k] = somme des mu(m), m <= T, de case k ; b[k] = nombre d'entiers de case k.
 *    C = a * a * b (produit de polynomes, par transformee sur un corps fini :
 *    entiers exacts). S[k] = C[0] + ... + C[k] est la somme des mu(m1) mu(m2)
 *    sur les triplets dont la SOMME DES CASES est <= k.
 *    Ce tableau S ne depend pas de y : il sert a tous les seuils.
 * 2. Pour un seuil y de case K, S[K] contient tous les triplets de produit
 *    <= y, plus des triplets de produit P un peu plus grand que y (P dans les
 *    cases K, K+1, K+2). Correction : on factorise les entiers P de ce court
 *    intervalle et on retire exactement les triplets en trop.
 *      - P dans la case K (P > y) : tous ses triplets sont en trop, et leur
 *        somme vaut -mu(P) (meme identite que ci-dessus) : pas d'enumeration ;
 *      - P dans les cases K+1 et K+2 : enumeration des triplets.
 *
 * Exactitude. Elle ne demande pas que kb soit calcule sans erreur d'arrondi :
 *   - kb est une fonction croissante, la meme partout (tableaux et correction) ;
 *   - pres des frontieres de cases (a moins de `marge` entiers), on ne suppose
 *     rien : on enumere les triplets et on teste la condition sur les cases,
 *     des deux cotes de y.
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
/* Arithmetique modulo Q = 29 * 2^57 + 1 (copie de racine.c)            */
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
/* Cases logarithmiques (copie de racine.c)                             */
/* ------------------------------------------------------------------ */
static long double invD_l; /* 1 / D */
static double invD_d;

/* Definition de reference de la case d'un entier n >= 1. */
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
/* Plus petit entier n >= 1 de case >= m, a partir d'une estimation n. */
static u64 seuil_depuis(u64 m, u64 n)
{
    if (n < 1)
        n = 1;
    while (n > 1 && kb(n - 1) >= m)
        n--;
    while (kb(n) < m)
        n++;
    return n;
}
static u64 seuil(u64 m)
{
    return seuil_depuis(m, (u64)ceill(exp2l((long double)m / invD_l)));
}

/* ------------------------------------------------------------------ */
/* Table de mu et de M jusqu'a U, par crible lineaire (copie de parite.c) */
/* ------------------------------------------------------------------ */
static signed char *mu;
static int32_t *Mtab;
static u64 U;

static void crible_mu(u64 borne)
{
    free(mu);
    free(Mtab);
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

/* ------------------------------------------------------------------ */
/* Preparation commune a tous les seuils                                */
/* ------------------------------------------------------------------ */
#define MAXF 16

static u64 mf_N, mf_Kmax, mf_T, mf_Ymax;
static i64 *mf_S;     /* S[k] pour k <= Kmax */
static u32 *mf_kbT;   /* kb(m) pour m <= T */
static double *mf_uT; /* log2(m) / D pour m <= T */
static u32 *mf_prem;  /* premiers <= T */
static u64 mf_np;
static double mf_t_fft, mf_t_corr; /* temps cumules */
static u64 mf_nb_corr, mf_nb_entiers, mf_nb_triplets;

static inline u64 mf_marge(u64 y)
{
    return 2 + (y >> 30);
}

/* Y peut-il etre traite par la transformee ? (sinon : table) */
static int mf_possible(u64 Ymax)
{
    return Ymax >= 64 && Ymax < ((u64)1 << 44);
}

/*
 * Prepare le tableau S pour les seuils y <= Ymax, avec 2^e cellules de
 * transformee, et la table de mu jusqu'a max(T, Umin).
 */
static void mf_preparer(u64 Ymax, int e, u64 Umin)
{
    double t0 = chrono();
    if (!mf_possible(Ymax)) {
        fprintf(stderr, "mf_preparer : Ymax = %llu hors domaine\n", (unsigned long long)Ymax);
        exit(1);
    }
    if (e < 8)
        e = 8;
    if (e > 27)
        e = 27;
    init_mod();
    u64 N = 1ull << e, Kmax, T = 0;
    /* cases : Ymax au milieu de la case Kmax ; il faut 2 kb(T) + Kmax < N
     * pour que le produit cyclique ne se replie pas sur les indices <= Kmax */
    for (Kmax = N / 2 - 8;; Kmax -= Kmax / 8 + 1) {
        if (Kmax < 3) {
            fprintf(stderr, "erreur interne : pas de decoupage en cases\n");
            exit(1);
        }
        invD_l = ((long double)Kmax + 0.5L) / log2l((long double)Ymax);
        invD_d = (double)invD_l;
        if (kb_exact(Ymax) != Kmax || kb(Ymax) != Kmax)
            continue;
        u64 hi = seuil(Kmax + 3) + mf_marge(Ymax) + 1;
        T = isqrt64(hi) + 1;
        if (2 * kb(T) + Kmax < N)
            break;
    }
    mf_N = N, mf_Kmax = Kmax, mf_T = T, mf_Ymax = Ymax;

    if (!mu || U < T || U < Umin || U > 4 * (T > Umin ? T : Umin))
        crible_mu(T > Umin ? T : Umin);

    /* premiers <= T, cases des entiers <= T */
    free(mf_prem);
    free(mf_kbT);
    free(mf_uT);
    free(mf_S);
    mf_prem = xmalloc((size_t)(1.3 * T / (log((double)T + 2) - 1) + 100) * sizeof(u32));
    mf_np = 0;
    for (u64 p = 2; p <= T; p++)
        if (mu[p] == -1 && Mtab[p] - Mtab[p - 1] == -1) {
            int premier = 1; /* mu(p) = -1 : p premier ou produit de 3, 5... premiers */
            for (u64 k = 0; k < mf_np && (u64)mf_prem[k] * mf_prem[k] <= p; k++)
                if (p % mf_prem[k] == 0) {
                    premier = 0;
                    break;
                }
            if (premier)
                mf_prem[mf_np++] = (u32)p;
        }
    mf_kbT = xmalloc((T + 1) * sizeof(u32));
    mf_uT = xmalloc((T + 1) * sizeof(double));
    mf_kbT[0] = 0, mf_uT[0] = 0;
    for (u64 m = 1; m <= T; m++) {
        mf_kbT[m] = (u32)kb(m);
        mf_uT[m] = log2((double)m) * invD_d;
    }

    if (taille_rac != N) {
        free(rac);
        free(irac);
        init_racines(N);
    }
    u64 *a = xmalloc(N * sizeof(u64)), *b = xmalloc(N * sizeof(u64));
    memset(a, 0, N * sizeof(u64));
    memset(b, 0, N * sizeof(u64));
    for (u64 m = 1; m <= T; m++) {
        if (mu[m] > 0)
            a[mf_kbT[m]] = madd(a[mf_kbT[m]], UN);
        else if (mu[m] < 0)
            a[mf_kbT[m]] = msub(a[mf_kbT[m]], UN);
    }
    /* b[k] = nombre d'entiers de case k = seuil(k+1) - seuil(k) */
    u64 s = 1;
    double pasD = 1.0 / invD_d;
    for (u64 k = 0; k <= Kmax; k++) {
        u64 s2 = seuil_depuis(k + 1, (u64)ceil(exp2((double)(k + 1) * pasD)));
        if (s2 > s)
            b[k] = vers_mont(s2 - s);
        s = s2;
    }
    ntt(a, N);
    ntt(b, N);
    for (u64 i = 0; i < N; i++)
        a[i] = mmul(mmul(a[i], a[i]), b[i]);
    intt(a, N);
    free(b);
    mf_S = xmalloc((Kmax + 1) * sizeof(i64));
    u64 cum = 0;
    for (u64 k = 0; k <= Kmax; k++) {
        cum = madd(cum, mmul(a[k], 1));
        mf_S[k] = cum > Q / 2 ? -(i64)(Q - cum) : (i64)cum;
    }
    free(a);
    double t = chrono() - t0;
    mf_t_fft += t;
    if (bavard)
        fprintf(stderr, "  transformee : 2^%d cellules, Kmax = %llu, T = %llu   %7.2f s\n", e,
                (unsigned long long)Kmax, (unsigned long long)T, t);
}

__attribute__((unused)) static void mf_liberer(void)
{
    free(mf_prem), free(mf_kbT), free(mf_uT), free(mf_S);
    mf_prem = NULL, mf_kbT = NULL, mf_uT = NULL, mf_S = NULL;
    free(rac), free(irac);
    rac = irac = NULL;
    taille_rac = 0;
}

/* ------------------------------------------------------------------ */
/* Correction pour un seuil                                             */
/* ------------------------------------------------------------------ */
/* Enumeration des triplets (m1, m2, n), m1 m2 n = P, m1 et m2 sans facteur
 * carre et <= T. Ajoute mu(m1) mu(m2) a en_acc si la somme des cases est
 * <= K (en_mode 0) ou > K (en_mode 1). */
static u32 en_p[MAXF];
static unsigned char en_e2[MAXF];
static int en_w, en_mode;
static u64 en_P, en_K;
static double en_uP;
static i64 en_acc;

static void enumerer(int i, u64 m1, u64 m2, int sg)
{
    if (i == en_w) {
        double u = en_uP - mf_uT[m1] - mf_uT[m2];
        double fl = floor(u), fr = u - fl;
        u64 kn;
        if (fr > 1e-4 && fr < 1 - 1e-4)
            kn = (u64)fl;
        else
            kn = kb_exact(en_P / (m1 * m2));
        u64 tot = mf_kbT[m1] + mf_kbT[m2] + kn;
        if (en_mode ? tot > en_K : tot <= en_K)
            en_acc += sg;
        mf_nb_triplets++;
        return;
    }
    u64 p = en_p[i], a = m1 * p, b = m2 * p;
    enumerer(i + 1, m1, m2, sg);
    if (a <= mf_T)
        enumerer(i + 1, a, m2, -sg);
    if (b <= mf_T) {
        enumerer(i + 1, m1, b, -sg);
        if (en_e2[i] && a <= mf_T)
            enumerer(i + 1, a, b, sg);
    }
}

static u64 *cr_reste;
static u32 (*cr_fac)[MAXF];
static unsigned char *cr_nf;
static unsigned short *cr_e2;
static u64 cr_cap;

/* M(y), pour T < y <= Ymax (apres mf_preparer). */
static i64 mf_mertens(u64 y)
{
    if (y <= U)
        return Mtab[y];
    if (y > mf_Ymax || y <= mf_T) {
        fprintf(stderr, "mf_mertens : seuil %llu hors domaine\n", (unsigned long long)y);
        exit(1);
    }
    double t0 = chrono();
    u64 T = mf_T, K = kb(y);
    u64 s1 = seuil(K + 1), s3 = seuil(K + 3), marge = mf_marge(y);
    u64 hi = s3 + marge, lo = y + 1;
    u64 sur = s1 > marge ? s1 - marge : 1; /* en dessous : case <= K sans doute possible */
    if (sur < lo)
        lo = sur;
    if (hi > T * T || K > mf_Kmax) {
        fprintf(stderr, "erreur interne : intervalle critique\n");
        exit(1);
    }
    u64 len = hi - lo + 1;
    if (len > cr_cap) {
        free(cr_reste), free(cr_fac), free(cr_nf), free(cr_e2);
        cr_cap = len + len / 4 + 1024;
        cr_reste = xmalloc(cr_cap * sizeof(u64));
        cr_fac = xmalloc(cr_cap * sizeof *cr_fac);
        cr_nf = xmalloc(cr_cap);
        cr_e2 = xmalloc(cr_cap * sizeof(unsigned short));
    }
    /* factorisation des entiers de [lo, hi] */
    for (u64 j = 0; j < len; j++)
        cr_reste[j] = lo + j;
    memset(cr_nf, 0, len);
    memset(cr_e2, 0, len * sizeof(unsigned short));
    for (u64 i = 0; i < mf_np; i++) {
        u64 p = mf_prem[i];
        if (p * p > hi)
            break;
        for (u64 x = (lo + p - 1) / p * p; x <= hi; x += p) {
            u64 j = x - lo, r = cr_reste[j] / p;
            int c = 1;
            while (r % p == 0)
                r /= p, c++;
            cr_reste[j] = r;
            int w = cr_nf[j]++;
            if (w >= MAXF - 1) {
                fprintf(stderr, "erreur interne : trop de facteurs premiers\n");
                exit(1);
            }
            cr_fac[j][w] = (u32)p;
            if (c >= 2)
                cr_e2[j] |= (unsigned short)(1u << w);
        }
    }
    i64 corr = 0; /* G(y) = S[K] - corr */
    for (u64 j = 0; j < len; j++) {
        u64 P = lo + j, q = cr_reste[j];
        int w = cr_nf[j];
        if (P > y && P < sur) {
            /* case K sans doute possible : la somme de tous les triplets vaut -mu(P) */
            if (!cr_e2[j])
                corr += ((w + (q > 1)) & 1) ? 1 : -1;
            continue;
        }
        for (int i = 0; i < w; i++) {
            en_p[i] = cr_fac[j][i];
            en_e2[i] = (unsigned char)(cr_e2[j] >> i & 1);
        }
        if (q > 1 && q <= T) { /* dernier facteur premier, s'il peut entrer dans m1 ou m2 */
            en_p[w] = (u32)q;
            en_e2[w] = 0;
            w++;
        }
        en_w = w, en_P = P, en_K = K;
        en_uP = log2((double)P) * invD_d;
        en_acc = 0;
        if (P <= y) {
            en_mode = 1; /* triplets oublies par S[K] (aucun, sauf arrondi a la frontiere) */
            enumerer(0, 1, 1, 1);
            corr -= en_acc;
        } else {
            en_mode = 0; /* triplets en trop dans S[K] */
            enumerer(0, 1, 1, 1);
            corr += en_acc;
        }
    }
    mf_nb_corr++;
    mf_nb_entiers += len;
    mf_t_corr += chrono() - t0;
    return 2 * (i64)Mtab[T] - (mf_S[K] - corr);
}

/*
 * Choix du nombre de cellules : equilibre entre la transformee (~ 0,25 us
 * par cellule) et la correction (~ 2,5 cases d'entiers par seuil, chacun
 * coutant ~ tau_3 triplets de quelques ns). somme_y = somme des seuils a corriger.
 */
static int mf_choisir_e(double somme_y, u64 Ymax)
{
    double l = log((double)Ymax);
    double c3 = 2.5 * somme_y * 2 * l * (20 + 0.5 * l * l) * 4e-9; /* correction = c3 / N */
    double n = sqrt(c3 / 2.5e-7);
    int e = (int)lround(log2(n + 1));
    if (e < 10)
        e = 10;
    if (e > 26)
        e = 26;
    return e;
}

#ifndef MERTENS_FFT_SANS_MAIN
/* ------------------------------------------------------------------ */
/* Reference : M aux seuils demandes (tries par ordre croissant), par   */
/* crible de mu par blocs.                                              */
/* ------------------------------------------------------------------ */
static void mertens_crible(const u64 *seuils, u64 ns, i64 *res)
{
    if (!ns)
        return;
    u64 ymax = seuils[ns - 1], r = isqrt64(ymax);
    unsigned char *c = xmalloc(r + 1);
    memset(c, 1, r + 1);
    u32 *pr = xmalloc((r + 2) * sizeof(u32));
    u64 np = 0;
    for (u64 i = 2; i <= r; i++) {
        if (!c[i])
            continue;
        pr[np++] = (u32)i;
        for (u64 j = i * i; j <= r; j += i)
            c[j] = 0;
    }
    free(c);
    u64 B = 1u << 20, is = 0;
    u64 *prod = xmalloc(B * sizeof(u64));
    signed char *mb = xmalloc(B);
    i64 M = 0;
    for (u64 lo = 1; lo <= ymax; lo += B) {
        u64 len = ymax - lo + 1 < B ? ymax - lo + 1 : B, hi = lo + len - 1;
        for (u64 j = 0; j < len; j++) {
            prod[j] = 1;
            mb[j] = 1;
        }
        for (u64 k = 0; k < np; k++) {
            u64 p = pr[k], p2 = p * p;
            if (p2 > hi)
                break;
            for (u64 j = (p - lo % p) % p; j < len; j += p) {
                prod[j] *= p;
                mb[j] = -mb[j];
            }
            for (u64 j = (p2 - lo % p2) % p2; j < len; j += p2)
                mb[j] = 0;
        }
        for (u64 j = 0; j < len; j++) {
            int m = mb[j];
            if (m && prod[j] < lo + j)
                m = -m;
            M += m;
            while (is < ns && seuils[is] == lo + j)
                res[is++] = M;
        }
    }
    free(prod);
    free(mb);
    free(pr);
}

static int cmp_u64(const void *a, const void *b)
{
    u64 x = *(const u64 *)a, y = *(const u64 *)b;
    return x < y ? -1 : x > y;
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

/* Lot des seuils floor(sqrt(X/m)), m = 1..mmax ; renvoie la somme des M. */
static i64 lot(u64 X, u64 mmax, int e, u64 Umin, u64 *nfft)
{
    u64 Ymax = isqrt64(X);
    if (!mf_possible(Ymax)) {
        crible_mu(Ymax);
        Umin = Ymax;
    } else {
        if (!e) {
            double sy = 0;
            for (u64 m = 1; m <= mmax; m++) {
                u64 y = isqrt64(X / m);
                if (y <= Umin)
                    break;
                sy += (double)y;
            }
            e = mf_choisir_e(sy, Ymax);
        }
        mf_preparer(Ymax, e, Umin);
    }
    i64 s = 0;
    *nfft = 0;
    for (u64 m = 1; m <= mmax; m++) {
        u64 y = isqrt64(X / m);
        if (y > U)
            ++*nfft;
        s += mf_mertens(y);
    }
    return s;
}

static int tests(void)
{
    int ok = 1;
    /* 1. tous les seuils d'un petit domaine, plusieurs finesses de cases */
    {
        static const u64 ym[] = {64, 100, 1000, 4096, 30000, 200000};
        static const int es[] = {8, 9, 11, 14, 17};
        u64 vus = 0;
        int ok1 = 1;
        for (int a = 0; a < 6; a++)
            for (int b = 0; b < 5; b++) {
                u64 Y = ym[a];
                mf_preparer(Y, es[b], 0);
                i64 *ref = xmalloc((Y + 1) * sizeof(i64));
                /* reference independante : crible par blocs */
                u64 *th = xmalloc((Y + 1) * sizeof(u64));
                for (u64 y = 1; y <= Y; y++)
                    th[y - 1] = y;
                mertens_crible(th, Y, ref);
                u64 pas = Y > 30000 ? 7 : 1;
                for (u64 y = U + 1; y <= Y; y += pas) {
                    vus++;
                    i64 v = mf_mertens(y);
                    if (v != ref[y - 1]) {
                        if (ok1)
                            printf("ERREUR M(%llu) = %lld, calcule %lld (Ymax %llu, e %d)\n",
                                   (unsigned long long)y, (long long)ref[y - 1], (long long)v,
                                   (unsigned long long)Y, es[b]);
                        ok1 = 0;
                    }
                }
                free(ref);
                free(th);
            }
        printf("petits domaines (Ymax <= 200000, 5 finesses), %llu seuils : %s\n",
               (unsigned long long)vus, ok1 ? "OK" : "ERREUR");
        ok &= ok1;
    }
    /* 2. lots y = floor(sqrt(X/m)) contre un crible de mu jusqu'a sqrt(X) */
    {
        static const u64 Xs[] = {1000000000000ull, 100000000000000ull, 10000000000000000ull,
                                 1000000000000000000ull, 1000000000000000000ull,
                                 1000000000000000000ull};
        static const u64 mm[] = {3000, 3000, 3000, 3000, 300, 300};
        static const int es[] = {0, 0, 0, 0, 18, 25};
        printf("\n  X       points  dont FFT  2^e   transformee(s) correction(s)  crible(s)\n");
        for (int a = 0; a < 6; a++) {
            u64 X = Xs[a], mmax = mm[a], Y = isqrt64(X);
            u64 *th = xmalloc((mmax + 400) * sizeof(u64));
            u64 ns = 0;
            for (u64 m = 1; m <= mmax; m++)
                th[ns++] = isqrt64(X / m);
            /* quelques seuils quelconques en plus */
            u64 g = 88172645463325252ull;
            for (int i = 0; i < 300; i++) {
                g ^= g << 13, g ^= g >> 7, g ^= g << 17;
                th[ns++] = Y / 50 + g % (Y - Y / 50);
            }
            qsort(th, ns, sizeof(u64), cmp_u64);
            i64 *ref = xmalloc(ns * sizeof(i64));
            double t0 = chrono();
            mertens_crible(th, ns, ref);
            double tc = chrono() - t0;
            double sy = 0;
            for (u64 i = 0; i < ns; i++)
                sy += (double)th[i];
            int e = es[a] ? es[a] : mf_choisir_e(sy, Y);
            mf_t_fft = mf_t_corr = 0;
            mf_nb_corr = 0;
            mf_preparer(Y, e, 0);
            int ok2 = 1;
            for (u64 i = 0; i < ns; i++) {
                i64 v = mf_mertens(th[i]);
                if (v != ref[i]) {
                    if (ok2)
                        printf("ERREUR M(%llu) = %lld, calcule %lld\n",
                               (unsigned long long)th[i], (long long)ref[i], (long long)v);
                    ok2 = 0;
                }
            }
            printf("  %-7.0e %6llu  %6llu    %2d    %8.2f      %8.2f     %8.2f  %s\n",
                   (double)X, (unsigned long long)ns, (unsigned long long)mf_nb_corr, e,
                   mf_t_fft, mf_t_corr, tc, ok2 ? "OK" : "ERREUR");
            fflush(stdout);
            ok &= ok2;
            free(th);
            free(ref);
        }
    }
    /* 3. valeurs publiees de M(10^n) (OEIS A084237, citees de memoire) */
    {
        static const i64 M10[] = {1, -1, 1, 2, -23, -48, 212, 1037, 1928, -222, -33722, -87856,
                                  62366};
        printf("\n  n   M(10^n)     attendu    temps(s)\n");
        u64 y = 100;
        for (int n = 3; n <= 12; n++) {
            y *= 10;
            double t0 = chrono();
            mf_preparer(y, mf_choisir_e((double)y, y), 0);
            i64 v = mf_mertens(y);
            printf(" %2d   %-10lld  %-10lld %7.2f  %s\n", n, (long long)v, (long long)M10[n],
                   chrono() - t0, v == M10[n] ? "OK" : "ERREUR");
            fflush(stdout);
            ok &= v == M10[n];
        }
    }
    printf("\n%s\n", ok ? "TOUT EST CORRECT" : "DES ERREURS");
    return !ok;
}

int main(int argc, char **argv)
{
    int e = 0;
    u64 Umin = 0;
    while (argc >= 2 && argv[1][0] == '-') {
        if (!strcmp(argv[1], "-v")) {
            bavard = 1;
            argv++, argc--;
        } else if (!strcmp(argv[1], "-e") && argc >= 3) {
            e = atoi(argv[2]);
            argv += 2, argc -= 2;
        } else if (!strcmp(argv[1], "-u") && argc >= 3) {
            Umin = lire(argv[2]);
            argv += 2, argc -= 2;
        } else
            break;
    }
    if (argc == 2 && !strcmp(argv[1], "test"))
        return tests();
    if (argc == 3 && !strcmp(argv[1], "un")) {
        u64 y = lire(argv[2]);
        double t = chrono();
        i64 v;
        if (!mf_possible(y)) {
            crible_mu(y < 2 ? 2 : y);
            v = Mtab[y];
        } else {
            mf_preparer(y, e ? e : mf_choisir_e((double)y, y), 0);
            v = mf_mertens(y);
        }
        printf("%lld\n", (long long)v);
        fprintf(stderr, "temps : %.2f s (transformee %.2f, correction %.2f, %llu entiers, %llu triplets)\n",
                chrono() - t, mf_t_fft, mf_t_corr, (unsigned long long)mf_nb_entiers,
                (unsigned long long)mf_nb_triplets);
        return 0;
    }
    if (argc == 4 && !strcmp(argv[1], "lot")) {
        u64 X = lire(argv[2]), mmax = lire(argv[3]), nfft;
        double t = chrono();
        i64 s = lot(X, mmax, e, Umin, &nfft);
        printf("%llu points, dont %llu par transformee ; somme des M = %lld\n",
               (unsigned long long)mmax, (unsigned long long)nfft, (long long)s);
        fprintf(stderr, "temps : %.2f s (transformee %.2f, correction %.2f, %llu entiers, %llu triplets)\n",
                chrono() - t, mf_t_fft, mf_t_corr, (unsigned long long)mf_nb_entiers,
                (unsigned long long)mf_nb_triplets);
        return 0;
    }
    fprintf(stderr, "usage : %s [-v] [-e E] [-u U] un Y | lot X MMAX | test\n", argv[0]);
    return 2;
}
#endif
