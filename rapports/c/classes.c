/*
 * classes.c - parite de pi(x; q, a) (nombre de premiers p <= x, p = a mod q)
 *             pour chaque classe a inversible modulo q, en temps ~ x^(3/7),
 *             donc SOUS la racine de x.   q = 3, 4, 6 (et aussi 2, 8, 12, 24).
 *
 *   ./classes [-v] [-a A] [-u B] [-t T] Q X   affiche pi(X; Q, a) mod 2 pour chaque classe a
 *        -a, -u : constantes des seuils D0 et U ; -t : taille maximale de la table
 *   ./classes test [long]    verifications (long : ajoute 10^13 exact et 10^21)
 *
 * Identite (rapports/recherche-modulo.md, section 2). Pour a premier a q :
 *
 *     S_a(x) = somme_{n <= x, n = a mod q} 2^omega(n)
 *            = [a = 1] + 2 * #{puissances de premiers p^k <= x, p^k = a mod q}   (mod 4)
 *
 *     S_a(x) = somme_{(d, q) = 1} mu(d) * A_{a/d^2}(x / d^2),
 *     A_b(y) = somme_{m <= y, m = b mod q} tau(m)
 *            = nombre de couples (u, v), uv <= y, uv = b mod q.
 *
 * On se limite aux q qui divisent 24 : alors d^2 = 1 mod q pour tout d premier a q,
 * donc A_{a/d^2} = A_a et la somme sur d n'a pas besoin d'etre decoupee selon la
 * classe de d (une seule fonction de Mertens, restreinte aux d premiers a q).
 *
 * Meme decoupage que parite.c, au seuil D0 ~ x^(2/7) :
 *   - d <= D0 : A_a(x/d^2) = somme sur les classes (r, s), rs = a, du nombre de points
 *               (u, v) = (r, s) mod q sous l'hyperbole uv <= x/d^2 ; chaque comptage
 *               est une marche de Stern-Brocot sur le bord convexe, en (y/q^2)^(1/3) ;
 *   - d >  D0 : on regroupe par m = n/d^2 <= x/D0^2, m = a mod q :
 *               somme_m tau(m) * ( M_q(sqrt(x/m)) - M_q(D0) ),
 *               M_q(y) = somme des mu(d), d <= y, (d, q) = 1 ; table jusqu'a U ~ x^(2/5),
 *               et au-dela la recurrence  somme_{(k, q) = 1} M_q(y/k) = 1 ;
 *   - puissances p^k, k >= 2 : k pair, p^k = 1 mod q, il suffit de pi(x^(1/k)) (table) ;
 *               k impair, p^k = p mod q, crible ordinaire jusqu'a x^(1/3).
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

#define NCL 8 /* au plus 8 classes inversibles (q = 24) */

static int bavard = 0;
static double reglage = 1.0;   /* D0 = reglage * x^(2/7) */
static double reglage_u = 1.0; /* U = reglage_u * x^(2/5), plafonne par table_max, au moins D0 */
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
    if (x < 1)
        return 0;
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

/* ---------- le module q et ses classes inversibles ---------- */

static u64 Q;             /* module courant */
static int nun;           /* nombre de classes inversibles */
static int un[NCL];       /* leurs representants, 1 <= a < q (a = 1 d'abord) */
static int indice[24];    /* indice[a mod q] : rang de la classe, ou -1 */
static u64 cumul_cop[25]; /* cumul_cop[t] = nombre d'entiers de [1, t] premiers a q, t <= q */

static int pgcd(int a, int b)
{
    while (b) {
        int t = a % b;
        a = b;
        b = t;
    }
    return a;
}

static int choisir_module(u64 q)
{
    if (q < 2 || 24 % q)
        return 0;
    Q = q;
    nun = 0;
    cumul_cop[0] = 0;
    for (int a = 0; a < (int)q; a++)
        indice[a] = -1;
    for (int a = 1; a <= (int)q; a++) {
        int c = pgcd(a, (int)q) == 1;
        cumul_cop[a] = cumul_cop[a - 1] + (u64)c;
        if (c) {
            indice[a] = nun;
            un[nun++] = a;
        }
    }
    return 1;
}

/* nombre d'entiers de [1, n] premiers a q */
static inline u64 copremiers(u64 n)
{
    return n / Q * (u64)nun + cumul_cop[n % Q];
}

/* ---------- comptage sous l'hyperbole, par classes ---------- */

/*
 * Coordonnees : u = q(a-1) + r, v = q(b-1) + s, a, b >= 1, 1 <= r, s <= q.
 * ligne(N, q, r, V) = nombre de a >= 1 tels que (q(a-1) + r) * V <= N.
 */
static inline u64 ligne(u128 N, u64 q, u64 r, u64 V)
{
    if (!(N >> 64))
        return ((u64)N / V + q - r) / q;
    return (u64)((N / V + q - r) / q);
}

/* plus grand b >= 0 tel que V(b) V(b+1) <= N, ou V(b) = q(b-1) + s */
static u64 rang_diagonal(u128 N, u64 q, u64 s)
{
    u64 t = racine_j(N, 2);
    u64 b = t >= s ? (t - s) / q + 1 : 0;
#define VV(b) ((u128)(q * ((b)-1) + s))
    while (b > 0 && VV(b) * VV(b + 1) > N)
        b--;
    while (VV(b + 1) * VV(b + 2) <= N)
        b++;
#undef VV
    return b;
}

/*
 * marche(N, q, r, s, B) = somme_{b = 1..B} ligne(b), modulo 2^64, ou ligne(b) est le
 * nombre de a >= 1 avec (q(a-1) + r)(q(b-1) + s) <= N.
 * Hypothese : V(B) V(B+1) <= N (B = rang_diagonal ou moins) ; alors la longueur des
 * lignes croit strictement quand b decroit a partir de B+1, et le point de depart
 * (ligne(B), B+1) est hors de la region.
 * Parcours de l'enveloppe convexe des points exterieurs par descente dans l'arbre de
 * Stern-Brocot des pentes (comme D dans parite.c) : environ (N/q^2)^(1/3) etapes.
 * On suit (u, v) = (q(a-1) + r, q(b-1) + s) plutot que (a, b).
 */
static _Thread_local u64 *px, *py; /* pile de pentes, agrandie au besoin */
static _Thread_local int cap_pile;

static u64 marche(u128 N, u64 q, u64 r, u64 s, u64 B)
{
    if (B < 1)
        return 0;
    u64 w = racine_j(N / (q * q), 3);
    u64 x = ligne(N, q, r, q * (B - 1) + s), y = B + 1, ret = 0;
    u64 u = q * (x - 1) + r, v = q * B + s; /* coordonnees du point (x, y) */
    int h = 0;
    if (!cap_pile) {
        cap_pile = 1024;
        px = xmalloc(cap_pile * sizeof(u64));
        py = xmalloc(cap_pile * sizeof(u64));
    }
    px[h] = 1, py[h++] = 0;
    px[h] = 1, py[h++] = 1;
/* le point (x + a, y - b) est-il hors de la region ? (jamais si y - b < 1) */
#define DEHORS(a, b) ((b) < y && (u128)(u + q * (a)) * (v - q * (b)) > N)
    for (;;) {
        u64 lx = px[--h], ly = py[h];
        while (DEHORS(lx, ly)) {
            ret += x * ly + (ly + 1) * (lx - 1) / 2;
            x += lx, y -= ly;
            u += q * lx, v -= q * ly;
        }
        if (y <= w + 1)
            break;
        u64 rx = lx, ry = ly;
        for (;;) {
            lx = px[h - 1], ly = py[h - 1];
            if (DEHORS(lx, ly))
                break;
            rx = lx, ry = ly;
            h--;
        }
        for (;;) {
            u64 mx = lx + rx, my = ly + ry;
            if (DEHORS(mx, my)) {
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
                /* pente de la courbe en u + q mx : test (u + q mx)^2 ly >= N lx ;
                 * un debordement a gauche vaut << vrai >> */
                u128 g, uu = (u128)(u + q * mx);
                if (__builtin_mul_overflow(uu * uu, (u128)ly, &g) || g >= N * lx)
                    break;
                rx = mx, ry = my;
            }
        }
    }
#undef DEHORS
    for (u64 b = 1; b < y; b++)
        ret += ligne(N, q, r, q * (b - 1) + s);
    return ret;
}

/*
 * compte(N, q, r, s) = nombre de couples (u, v), u = r, v = s mod q, u, v >= 1, uv <= N
 * (1 <= r, s <= q), modulo 2^64.
 * Lignes b <= B par une marche, colonnes a <= A par une autre, moins le rectangle
 * A x B (entierement dans la region), plus les rares points avec a > A et b > B :
 * ils sont tous sur la ligne B+1 ou la colonne A+1, car U(A+2) et V(B+2) depassent
 * la racine de N.
 */
static u64 compte(u128 N, u64 q, u64 r, u64 s)
{
    if (N < (u128)r * s)
        return 0;
    u64 B = rang_diagonal(N, q, s);
    u64 lb = ligne(N, q, r, q * B + s); /* ligne B+1 */
    if (r == s) {
        u64 t = 2 * marche(N, q, r, s, B) - B * B;
        if (lb > B)
            t += 2 * (lb - B) - 1; /* ligne B+1 et colonne B+1, le point (B+1, B+1) une seule fois */
        return t;
    }
    u64 A = rang_diagonal(N, q, r);
    u64 ca = ligne(N, q, s, q * A + r); /* colonne A+1 */
    u64 t = marche(N, q, r, s, B) + marche(N, q, s, r, A) - A * B;
    if (lb > A)
        t += lb - A;
    if (ca > B + 1)
        t += ca - B - 1;
    return t;
}

/* ---------- pi(n) et pi(n; q, a) pour n modeste ---------- */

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

/* nombre de premiers <= n dans chaque classe inversible modulo Q, par crible ordinaire */
static void pi_classes_crible(u64 n, u64 *res)
{
    for (int i = 0; i < nun; i++)
        res[i] = 0;
    if (n < 2)
        return;
    unsigned char *c = xmalloc(n + 1);
    memset(c, 1, n + 1);
    for (u64 i = 2; i * i <= n; i++)
        if (c[i])
            for (u64 j = i * i; j <= n; j += i)
                c[j] = 0;
    for (u64 p = 2; p <= n; p++)
        if (c[p] && indice[p % Q] >= 0)
            res[indice[p % Q]]++;
    free(c);
}

/* ---------- table de mu et de M_q jusqu'a U, par crible lineaire ---------- */

static signed char *mu; /* mu(d), mis a 0 si d n'est pas premier a q */
static int32_t *Mtab;   /* M_q */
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
    for (u64 i = 1; i <= U; i++) {
        if (indice[i % Q] < 0)
            mu[i] = 0;
        Mtab[i] = Mtab[i - 1] + mu[i];
    }
}

/*
 * M_q(y) par la relation  somme_{k >= 1, (k, q) = 1} M_q(y / k) = 1  (table sous U).
 * tampon[k] = M_q(y / k) pour k <= y / U.
 */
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
        u64 avant = 1; /* copremiers(i - 1) */
        for (u64 i = 2, j; i <= v; i = j + 1) {
            u64 t = v / i;
            j = v / t;
            u64 apres = copremiers(j);
            if (apres != avant)
                s -= (i64)(apres - avant) * (t <= U ? Mtab[t] : tampon[k * i]);
            avant = apres;
        }
        tampon[k] = s;
    }
    return tampon[1];
}

/*
 * Parites de pi(x; q, a) pour chaque classe inversible a = un[i] : bits[i].
 * Le module doit avoir ete choisi par choisir_module.
 */
static void parites(u128 x, int *bits)
{
    for (int i = 0; i < nun; i++)
        bits[i] = 0;
    if (x < 2)
        return;
    double t0 = chrono(), t1;
    const u64 q = Q;
    u64 rx = racine_j(x, 2);
    /* D0 ~ x^(2/7) : autant d'hyperboles (cout x^(1/3) D0^(1/3)) que de valeurs de m (x/D0^2) */
    u64 D0 = (u64)(reglage * pow((double)x, 2.0 / 7.0));
    if (D0 < 1)
        D0 = 1;
    if (D0 > rx)
        D0 = rx;
    /* table de M_q jusqu'a U ~ x^(2/5) : le crible (U) equilibre les recurrences (x/U^(3/2)) ;
     * toujours U >= D0 (D0 est petit : 2 10^5 pour x = 10^19) */
    double bd = reglage_u * pow((double)x, 0.4);
    if (bd > table_max)
        bd = table_max;
    u64 borne = (u64)bd;
    if (borne > rx)
        borne = rx;
    if (borne < D0)
        borne = D0;
    if (borne < 2)
        borne = 2;
    crible_mu(borne);
    t1 = chrono();
    if (bavard)
        fprintf(stderr, "  crible de mu jusqu'a %llu          %7.2f s\n",
                (unsigned long long)U, t1 - t0);
    t0 = t1;

    /* petits d : somme mu(d) A_a(x/d^2), A_a = somme des comptages (r, s), rs = a mod q */
    u64 F[NCL] = {0};
#pragma omp parallel for schedule(dynamic, 4) reduction(+ : F[:NCL])
    for (u64 d = 1; d <= D0; d++) {
        if (!mu[d])
            continue;
        u128 N = x / ((u128)d * d);
        u64 sg = (u64)(i64)mu[d];
        for (int i = 0; i < nun; i++)
            for (int k = 0; k < nun; k++) {
                /* (r, s) et (s, r) donnent le meme nombre : on ne compte que r <= s */
                u64 r = (u64)un[i], s = r * (u64)un[k] % q;
                if (r > s)
                    continue;
                u64 c = compte(N, q, r, s);
                F[k] += sg * (r == s ? c : 2 * c);
            }
    }
    t1 = chrono();
    if (bavard)
        fprintf(stderr, "  d <= %-10llu (hyperboles)        %7.2f s\n",
                (unsigned long long)D0, t1 - t0);
    t0 = t1;

    /* grands d : somme_{m = a mod q} tau(m) (M_q(sqrt(x/m)) - M_q(D0)) */
    u64 mmax = (u64)(x / ((u128)(D0 + 1) * (D0 + 1)));
    if (mmax) {
        taille_tampon = rx / U + 2;
        i64 M0 = Mtab[D0];
        const u64 B = 1u << 20;
        /* les m < 2^20 (recurrences de Mertens couteuses) par tranches de 256, le reste par blocs de B */
        const i64 petits = (i64)(B / 256);
        i64 nblocs = mmax < B ? (i64)(mmax / 256 + 1) : (i64)(mmax / B) + petits;
#pragma omp parallel reduction(+ : F[:NCL])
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
                memset(tau, 0, hi - lo + 1);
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
                    int c = indice[m % q];
                    if (c < 0)
                        continue;
                    u64 y = (u64)sqrt((double)x / (double)m);
                    while ((u128)y * y * m > x)
                        y--;
                    while ((u128)(y + 1) * (y + 1) * m <= x)
                        y++;
                    F[c] += (u64)tau[m - lo] * (u64)(mertens(y) - M0);
                }
            }
            free(tau);
            free(tampon);
            tampon = NULL;
        }
    }
    t1 = chrono();
    if (bavard)
        fprintf(stderr, "  d >  %-10llu (%llu valeurs de m)  %7.2f s\n",
                (unsigned long long)D0, (unsigned long long)mmax, t1 - t0);
    t0 = t1;
    free(mu);
    free(Mtab);

    /* S_a = [a = 1] + 2 #{p^k <= x, p^k = a mod q}  (mod 4) */
    for (int i = 0; i < nun; i++) {
        u64 un1 = un[i] == 1;
        if ((F[i] & 1) != un1) {
            fprintf(stderr, "erreur interne : mauvaise parite de S_%d\n", un[i]);
            exit(1);
        }
        bits[i] = (int)((F[i] - un1) / 2 & 1);
    }
    /* retirer les p^k, k >= 2 : p^k = 1 si k est pair, p^k = p si k est impair */
    for (int j = 2; j < 128; j++) {
        u64 r = racine_j(x, j);
        if (r < 2)
            break;
        if (j % 2 == 0) {
            u64 c = pi_table(r); /* moins les premiers qui divisent q */
            for (u64 p = 2; p <= 3; p++)
                if (q % p == 0 && p <= r)
                    c--;
            bits[indice[1]] ^= (int)(c & 1);
        } else {
            u64 c[NCL];
            pi_classes_crible(r, c);
            for (int i = 0; i < nun; i++)
                bits[i] ^= (int)(c[i] & 1);
        }
    }
    if (bavard)
        fprintf(stderr, "  puissances p^k, k >= 2              %7.2f s\n", chrono() - t0);
}

/* ---------- reference independante : pi(n; q, a) exact en n^(3/4) ---------- */

/*
 * Tous les caracteres modulo q (q divise 24) sont reels. Pour chaque caractere chi,
 * somme_{p <= n} chi(p) par la methode a table (comme pi_table, avec le poids chi) ;
 * puis pi(n; q, a) = (1/phi) somme_chi chi(a) somme_p chi(p).
 * Aucun rapport avec l'identite en 2^omega : sert de controle.
 */
static void pi_classes_ref(u64 n, u64 *res)
{
    const u64 q = Q;
    for (int i = 0; i < nun; i++)
        res[i] = 0;
    if (n < 2)
        return;
    /* caracteres : les fonctions multiplicatives de (Z/q)* dans {1, -1} */
    int chi[NCL][24], nchi = 0;
    for (int masque = 0; masque < 1 << nun; masque++) {
        int bon = 1;
        for (int i = 0; i < nun && bon; i++)
            for (int k = 0; k < nun; k++) {
                int p = indice[un[i] * un[k] % (int)q];
                if (((masque >> i) ^ (masque >> k) ^ (masque >> p)) & 1) {
                    bon = 0;
                    break;
                }
            }
        if (!bon)
            continue;
        for (int a = 0; a < (int)q; a++)
            chi[nchi][a] = indice[a] < 0 ? 0 : (masque >> indice[a] & 1 ? -1 : 1);
        nchi++;
    }
    u64 r = racine_j(n, 2);
    i64 *petit[NCL], *grand[NCL], somme[NCL];
    for (int c = 0; c < nchi; c++) {
        i64 cum[25], tot;
        cum[0] = 0;
        for (int t = 1; t <= (int)q; t++)
            cum[t] = cum[t - 1] + chi[c][t % (int)q];
        tot = cum[q];
        petit[c] = xmalloc((r + 2) * sizeof(i64));
        grand[c] = xmalloc((r + 2) * sizeof(i64));
        petit[c][0] = 0;
        for (u64 i = 1; i <= r; i++) { /* somme de chi sur [2, v] */
            u64 v = n / i;
            petit[c][i] = (i64)(i / q) * tot + cum[i % q] - 1;
            grand[c][i] = (i64)(v / q) * tot + cum[v % q] - 1;
        }
    }
    for (u64 p = 2; p <= r; p++) {
        if (indice[p % q] < 0 || petit[0][p] == petit[0][p - 1])
            continue; /* p divise q, ou p compose */
        u64 p2 = p * p, imax = n / p2 < r ? n / p2 : r;
        for (int c = 0; c < nchi; c++) {
            i64 s = petit[c][p - 1], f = chi[c][p % q];
            i64 *pe = petit[c], *gr = grand[c];
            for (u64 i = 1; i <= imax; i++) {
                u64 d = i * p;
                gr[i] -= f * ((d <= r ? gr[d] : pe[n / d]) - s);
            }
            for (u64 t = r; t >= p2; t--)
                pe[t] -= f * (pe[t / p] - s);
        }
    }
    for (int c = 0; c < nchi; c++) {
        somme[c] = grand[c][1];
        free(petit[c]);
        free(grand[c]);
    }
    for (int i = 0; i < nun; i++) {
        i64 t = 0;
        for (int c = 0; c < nchi; c++)
            t += chi[c][un[i]] * somme[c];
        res[i] = (u64)(t / nchi);
    }
}

/* ---------- entrees, sorties, tests ---------- */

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
    if (*fin || fin == s) {
        fprintf(stderr, "nombre illisible : %s\n", s);
        exit(1);
    }
    return a;
}

static void ecrire(u128 v)
{
    char buf[64];
    int k = 0;
    if (!v)
        buf[k++] = '0';
    for (; v; v /= 10)
        buf[k++] = (char)('0' + (int)(v % 10));
    while (k)
        putchar(buf[--k]);
}

/* nombre de premiers divisant q et <= x */
static int premiers_de_q(u128 x)
{
    return (Q % 2 == 0 && x >= 2) + (Q % 3 == 0 && x >= 3);
}

static int tests(int longs)
{
    int ok = 1;
    double tdeb = chrono();
    setvbuf(stdout, NULL, _IOLBF, 0);

    /* 1. comptage par classes contre la somme directe */
    {
        int bon = 1;
        u64 nb = 0, graine = 12345;
        static const u64 qs[] = {1, 2, 3, 4, 5, 6, 7, 8, 12, 24};
        for (int iq = 0; iq < 10; iq++) {
            u64 q = qs[iq];
            for (u64 r = 1; r <= q; r++)
                for (u64 s = 1; s <= q; s++)
                    for (int e = 0; e < 760; e++) {
                        u64 N;
                        if (e < 700)
                            N = (u64)e + 1;
                        else {
                            graine = graine * 6364136223846793005ull + 1442695040888963407ull;
                            N = (graine >> 33) % (e < 755 ? 300000 : 5000000) + 1;
                        }
                        u64 brut = 0;
                        for (u64 v = s; v <= N; v += q)
                            brut += (N / v + q - r) / q;
                        nb++;
                        if (compte(N, q, r, s) != brut) {
                            if (bon)
                                printf("ERREUR compte(%llu, %llu, %llu, %llu)\n",
                                       (unsigned long long)N, (unsigned long long)q,
                                       (unsigned long long)r, (unsigned long long)s);
                            bon = 0;
                        }
                    }
        }
        /* quelques grands N, y compris au-dela de 2^64 : D(N) = compte(N, 1, 1, 1) decoupe en classes */
        static const char *grands[] = {"10^12", "999999999989", "10^15", "123456789012345678",
                                       "2^64", "36893488147419103233"};
        for (int g = 0; g < 6; g++) {
            u128 N = lire(grands[g]);
            u64 tout = compte(N, 1, 1, 1);
            for (int iq = 1; iq < (g < 3 ? 10 : 6); iq++) {
                if (g >= 4 && qs[iq] != 3 && qs[iq] != 4)
                    continue;
                i64 q = (i64)qs[iq];
                u64 som = 0;
#pragma omp parallel for collapse(2) schedule(dynamic, 1) reduction(+ : som)
                for (i64 r = 1; r <= q; r++)
                    for (i64 s = 1; s <= q; s++)
                        som += compte(N, (u64)q, (u64)r, (u64)s);
                nb++;
                if (som != tout) {
                    printf("ERREUR decoupage de D(%s) en classes modulo %lld\n", grands[g],
                           (long long)q);
                    bon = 0;
                }
            }
        }
        /* D(10^12) = 27785452449086 (somme directe) */
        {
            u64 s = 0, N = 1000000000000ull;
            for (u64 i = 1; i <= 1000000; i++)
                s += N / i;
            s = 2 * s - 1000000ull * 1000000ull;
            if (compte(N, 1, 1, 1) != s) {
                printf("ERREUR D(10^12)\n");
                bon = 0;
            }
        }
        printf("%s comptage (u, v) = (r, s) mod q sous l'hyperbole, %llu cas\n",
               bon ? "OK    " : "ERREUR", (unsigned long long)nb);
        ok &= bon;
    }

    /* 2. parites contre un crible, pour plusieurs reglages des seuils */
    {
        u64 M = 300000;
        unsigned char *c = xmalloc(M + 1);
        memset(c, 1, M + 1);
        c[0] = c[1] = 0;
        for (u64 i = 2; i * i <= M; i++)
            if (c[i])
                for (u64 j = i * i; j <= M; j += i)
                    c[j] = 0;
        static const double regl[] = {0.3, 1.0, 2.5, 8.0, 1.0, 0.6};
        static const double regu[] = {2.0, 2.0, 2.0, 2.0, 2.0, 0.2};
        static const double tmax[] = {1.2e9, 1.2e9, 1.2e9, 1.2e9, 0, 1.2e9}; /* 0 : table reduite a D0 */
        static const u64 qs[] = {4, 3, 6, 2, 8, 12, 24};
        for (int iq = 0; iq < 7; iq++) {
            choisir_module(qs[iq]);
            int bon = 1, bits[NCL];
            u64 cum[NCL] = {0}, vus = 0, nx = 0;
            for (u64 x = 0; x <= M; x++) {
                if (c[x] && indice[x % Q] >= 0)
                    cum[indice[x % Q]]++;
                if (x > 3000 && x % (iq < 3 ? 53 : 211))
                    continue;
                nx++;
                for (int i = 0; i < 6; i++) {
                    reglage = regl[i];
                    reglage_u = regu[i];
                    table_max = tmax[i];
                    vus++;
                    parites(x, bits);
                    for (int k = 0; k < nun; k++)
                        if (bits[k] != (int)(cum[k] & 1)) {
                            if (bon)
                                printf("ERREUR parite pi(%llu; %llu, %d), reglage %d\n",
                                       (unsigned long long)x, (unsigned long long)Q, un[k], i);
                            bon = 0;
                        }
                }
            }
            reglage = 1.0;
            reglage_u = 1.0;
            table_max = 1.2e9;
            printf("%s q = %-2llu : parites de toutes les classes contre un crible, %llu valeurs"
                   " de x <= %llu, 6 reglages (%llu calculs)\n",
                   bon ? "OK    " : "ERREUR", (unsigned long long)Q, (unsigned long long)nx,
                   (unsigned long long)M, (unsigned long long)vus);
            ok &= bon;
        }
        /* la reference en n^(3/4) contre le meme crible */
        for (int iq = 0; iq < 7; iq++) {
            choisir_module(qs[iq]);
            int bon = 1;
            u64 cum[NCL] = {0}, ref[NCL];
            for (u64 x = 0; x <= M; x++) {
                if (c[x] && indice[x % Q] >= 0)
                    cum[indice[x % Q]]++;
                if (x > 300 && x % 997 && x != M)
                    continue;
                pi_classes_ref(x, ref);
                for (int k = 0; k < nun; k++)
                    bon &= ref[k] == cum[k];
            }
            if (!bon)
                printf("ERREUR reference pi(x; %llu, a) contre le crible\n", (unsigned long long)Q);
            ok &= bon;
        }
        free(c);
        choisir_module(4);
        u64 ref[NCL];
        pi_classes_ref(100000000000ull, ref);
        int bon = ref[0] == 2059020280ull && ref[1] == 2059034532ull;
        printf("%s reference en n^(3/4) : contre le crible (x <= %llu), et pi(10^11; 4, 1) = %llu,"
               " pi(10^11; 4, 3) = %llu (attendu 2059020280, 2059034532)\n",
               bon && ok ? "OK    " : "ERREUR", (unsigned long long)M,
               (unsigned long long)ref[0], (unsigned long long)ref[1]);
        ok &= bon;
    }

    /* 3. bits individuels contre le compte exact (methode independante) */
    {
        static const struct {
            u64 q;
            const char *x;
            int lg;
        } cas[] = {{4, "10^7", 0},  {3, "10^7", 0},  {6, "30000001", 0}, {8, "10^8", 0},
                   {12, "10^8", 0}, {24, "10^8", 0}, {4, "10^9", 0},     {3, "10^9", 0},
                   {6, "10^9", 0},  {4, "10^10", 0}, {3, "10^10", 0},    {6, "10^10", 0},
                   {24, "10^10", 0}, {4, "10^11", 0}, {3, "10^11", 0},   {6, "10^11", 0},
                   {4, "98765432101", 0}, {3, "31415926535", 0}, {4, "10^12", 0},
                   {3, "10^12", 0}, {6, "10^12", 0}, {4, "10^13", 1}, {3, "10^13", 1}};
        printf("\n  q   x             classe : parite calculee / compte exact\n");
        for (unsigned i = 0; i < sizeof cas / sizeof *cas; i++) {
            if (cas[i].lg && !longs)
                continue;
            choisir_module(cas[i].q);
            u64 x = (u64)lire(cas[i].x), ref[NCL];
            int bits[NCL], bon = 1;
            double t = chrono(), t2;
            parites(x, bits);
            t = chrono() - t;
            t2 = chrono();
            pi_classes_ref(x, ref);
            t2 = chrono() - t2;
            printf("%s %-2llu %-12s", "", (unsigned long long)Q, cas[i].x);
            for (int k = 0; k < nun; k++) {
                bon &= bits[k] == (int)(ref[k] & 1);
                printf("  %d : %d / %llu", un[k], bits[k], (unsigned long long)ref[k]);
            }
            printf("   (%.2f s, reference %.2f s)  %s\n", t, t2, bon ? "OK" : "ERREUR");
            ok &= bon;
        }
    }

    /* 4. somme des bits contre la parite des valeurs publiees de pi(10^n) */
    {
        /* pi(10^20) = 2220819602560918840, pi(10^21) = 21127269486018731928 : pairs */
        static const u64 pi10[] = {0, 4, 25, 168, 1229, 9592, 78498, 664579, 5761455,
                                   50847534, 455052511, 4118054813ull, 37607912018ull,
                                   346065536839ull, 3204941750802ull, 29844570422669ull,
                                   279238341033925ull, 2623557157654233ull,
                                   24739954287740860ull, 234057667276344607ull, 0, 0};
        static const u64 qs[] = {4, 3, 6};
        int nmax = longs ? 21 : 20;
        printf("\n  somme des bits des classes + premiers divisant q, contre pi(10^n) mod 2\n");
        printf("  n   attendu   q = 4 : bits  temps(s)   q = 3 : bits  temps(s)   q = 6 : bits  temps(s)\n");
        u128 x = 1;
        for (int n = 1; n <= nmax; n++) {
            x *= 10;
            int att = (int)(pi10[n] & 1), bon = 1;
            printf(" %2d      %d   ", n, att);
            for (int iq = 0; iq < 3; iq++) {
                choisir_module(qs[iq]);
                int bits[NCL];
                double t = chrono();
                parites(x, bits);
                t = chrono() - t;
                bon &= ((bits[0] + bits[1] + premiers_de_q(x)) & 1) == att;
                printf("       %d, %d   %8.2f   ", bits[0], bits[1], t);
            }
            printf(" %s\n", bon ? "OK" : "ERREUR");
            fflush(stdout);
            ok &= bon;
        }
    }
    printf("\n%s   (%.0f s)\n", ok ? "TOUT EST CORRECT" : "DES ERREURS", chrono() - tdeb);
    return !ok;
}

int main(int argc, char **argv)
{
    const char *prog = argv[0];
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
    if (argc >= 2 && !strcmp(argv[1], "test"))
        return tests(argc >= 3 && !strcmp(argv[2], "long"));
    if (argc == 3) {
        u128 q = lire(argv[1]), x = lire(argv[2]);
        if (q > 24 || !choisir_module((u64)q)) {
            fprintf(stderr, "Q doit valoir 2, 3, 4, 6, 8, 12 ou 24\n");
            return 1;
        }
        if (x >> 84) {
            fprintf(stderr, "X trop grand\n");
            return 1;
        }
        int bits[NCL];
        double t = chrono();
        parites(x, bits);
        t = chrono() - t;
        for (int i = 0; i < nun; i++) {
            printf("pi(");
            ecrire(x);
            printf("; %llu, %d) mod 2 = %d\n", (unsigned long long)Q, un[i], bits[i]);
        }
        fprintf(stderr, "temps : %.2f s\n", t);
        return 0;
    }
    fprintf(stderr, "usage : %s [-v] [-a reglage] [-u reglage] [-t table] Q X | test [long]\n",
            prog);
    return 2;
}
