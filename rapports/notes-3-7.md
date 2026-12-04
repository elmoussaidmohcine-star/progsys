# Notes — variante « 3/7 » avec le calcul groupé de Mertens (Hirsch–Kessler–Mendlovic)

Date : 4 décembre 2026. Travail interrompu avant la fin sur demande (voir section 6).

## 1. Résumé

- `rapports/c/mertens_fft.c` : calcul **exact** de M(y) pour un lot de seuils, avec une seule transformée de Fourier et une correction par seuil. Il fonctionne et passe ses tests.
- `rapports/c/parite37.c` : parité de π(x) qui utilise ce calcul pour les seuils au-dessus de la table. Il fonctionne et passe ses tests.
- **L'exposant 3/7 n'est ni confirmé ni réfuté par mes mesures.** Les temps sont compatibles avec 3/7 comme avec 4/9.
- **Le calcul groupé n'apporte rien ici**, ni en exposant ni en temps : `parite.c` actuel (table partagée, D₀ = x^(2/7), U = x^(2/5)) est un peu plus rapide que `parite37` sur les trois tailles comparées.

## 2. Ce qui est programmé

### 2.1 `mertens_fft.c`

Identité utilisée, pour T ≥ √y :

    M(y) = 2·M(T) − G(y),   G(y) = Σ μ(m₁)μ(m₂) sur les triplets m₁·m₂·n ≤ y, m₁, m₂ ≤ T

Étapes :

1. Crible de μ jusqu'à max(T, U). Un seul T pour tout le lot, T ≈ √(plus grand seuil).
2. Cases logarithmiques (fonction `kb` de `racine.c`). Tableaux a[k] = Σ μ(m) et b[k] = nombre d'entiers de la case k.
3. Une transformée (corps fini, mêmes routines que `racine.c`) donne a·a·b, puis les sommes cumulées S[k]. Ce tableau sert à tous les seuils.
4. Pour chaque seuil y de case K : on factorise les entiers P de l'intervalle critique (cases K, K+1, K+2 au-dessus de y) et on retire de S[K] les triplets en trop.
5. Seuils y ≤ U : lus dans la table.

Usage :

    ./mertens_fft un 10^12
    ./mertens_fft lot 10^18 3000        (M(⌊√(X/m)⌋) pour m = 1..3000)
    ./mertens_fft test

### 2.2 `parite37.c`

Même découpage que `parite.c`. D₀ = A·x^(2/7) (option `-a`), table jusqu'à U = B·x^(2/5) (option `-u`), nombre de cellules 2^E (option `-e`). Les M(y) avec y > U viennent de `mertens_fft.c`, inclus par `#include`. Un seul fil d'exécution.

Compilation (le Makefile n'est pas modifié) :

    gcc -O2 -o mertens_fft mertens_fft.c -lm
    gcc -O2 -o parite37 parite37.c -lm

## 3. Écarts par rapport à l'article

1. **Énumération directe des triplets.** Pas de convolution de sous-ensembles (5.4.3) ni de tables (5.4.4) : j'énumère tous les triplets de chaque P, comme en 5.4.2.
2. **Raccourci pour la case K.** Pour P dans la case de y (P > y), la somme de tous les triplets vaut −μ(P) (même identité). Pas d'énumération dans cette case. Ce raccourci est de moi ; il est couvert par les tests.
3. **Pas de « seuil au milieu de sa case ».** Avec plusieurs seuils, ce n'est plus possible. À la place : à moins de quelques entiers d'une frontière de case, le programme ne suppose rien et teste chaque triplet, des deux côtés de y.
4. **U = x^(2/5) et non x^(3/7).** Le coût de correction par seuil est faible, une table plus petite suffit.
5. **Les intervalles critiques voisins ne sont pas fusionnés.** Chaque seuil crible le sien.
6. **τ(m) est pris modulo 256** (comme dans `parite.c` actuel). F(x) n'est donc exact que modulo 256 ; cela suffit pour la parité.

## 4. Ce qui est vérifié, et comment

Tous les tests ci-dessous ont été lancés et ont réussi (`TOUT EST CORRECT` pour les deux programmes).

`./mertens_fft test` (2 minutes) :

| test | référence | résultat |
|---|---|---|
| 63 364 seuils, domaines jusqu'à 200 000, 5 finesses de cases (2⁸ à 2¹⁷) | crible de μ | OK |
| lots y = ⌊√(X/m)⌋, m ≤ 3000, plus 300 seuils quelconques, X = 10¹², 10¹⁴, 10¹⁶, 10¹⁸ (seuils jusqu'à 10⁹) | crible de μ par blocs jusqu'à 10⁹ | OK |
| même lot à 10¹⁸ avec 2¹⁸ et 2²⁵ cellules | idem | OK |
| M(10ⁿ), n = 3..12 | valeurs publiées, citées de mémoire (OEIS A084237) | OK |

`./parite37 test` (1 min 20) :

| test | référence | résultat |
|---|---|---|
| F(x) mod 256, 60 235 calculs, x ≤ 300 000, 7 réglages ; 38 844 passent par la transformée (4,8 millions de seuils) | Σ 2^ω(n) par crible | OK |
| parité de π(x), mêmes 60 235 calculs | crible d'Ératosthène | OK |
| F(x) mod 256 identique pour 5 réglages, 7 valeurs de x entre 10⁹ et 10¹⁴ | cohérence interne | OK |
| π(10ⁿ) mod 2, n = 1..19, réglage par défaut | parités connues | OK |
| idem avec table réduite (`-u 0.1`), n = 1..17 seulement | parités connues | OK |

Non vérifié :

- x > 10¹⁹ : jamais lancé avec `parite37`.
- La table réduite pour n = 18 et 19 : non lancée (trop long pour un test).

Une fausse alerte en cours de route : mon premier test comparait F modulo 2⁶⁴ entre réglages et signalait des écarts. La cause était le test lui-même (τ modulo 256), pas le calcul. Le test compare maintenant F modulo 256.

## 5. Mesures

**Réserve :** un autre calcul occupait la machine pendant toutes les mesures (charge ≈ 5 sur 4 cœurs). Une seule exécution par ligne. Ces temps sont bruités.

Un fil, réglages par défaut :

| x | `parite37` (s) | rapport | `parite` actuel, `OMP_NUM_THREADS=1` (s) |
|---|---|---|---|
| 10¹⁴ | 0,16 | — | non mesuré |
| 10¹⁵ | 0,40 | 2,5 | non mesuré |
| 10¹⁶ | 1,04 | 2,6 | 0,85 |
| 10¹⁷ | 2,78 | 2,7 | 2,37 |
| 10¹⁸ | 7,5 | 2,7 | 6,61 |
| 10¹⁹ | 21,1 | 2,8 | non mesuré |

- Rapport attendu par décade : 10^(3/7) ≈ 2,68 ; 10^(4/9) ≈ 2,78. Les rapports mesurés (2,5 à 2,8) ne permettent pas de trancher.
- `parite37` est 15 à 20 % plus lent que `parite` sur les trois tailles comparées.

Détail à 10¹⁸ (`./parite37 -v`) :

| étape | temps (s) |
|---|---|
| crible de μ jusqu'à 1,6·10⁷ et transformée (2²³ cellules) | 1,2 |
| hyperboles, d ≤ 138 949 | 5,1 |
| 5,2·10⁷ valeurs de m, dont 3 981 seuils corrigés (0,7 s) | 1,2 |

Les hyperboles dominent. La partie Mertens (transformée et correction, environ 1,9 s) coûte plus que la récurrence de `parite.c` pour le même travail.

Mertens seul : M(10¹²) en 10 s, M(10¹¹) en 2,4 s, un fil. Lot de 3 300 seuils jusqu'à 10⁹ : 2,6 s, contre 12 s pour le crible de référence.

## 6. Ce qui n'a pas marché, ce qui reste ouvert

1. **Pas de gain d'exposant par le calcul groupé.** Pour corriger un seuil isolé y, il faut factoriser un intervalle court près de y. Mon crible parcourt pour cela tous les premiers jusqu'à √y, soit environ √y / ln y opérations par seuil. L'article annonce Õ(Δ·y) par seuil et ne compte pas ce terme. Sur le papier, le coût des seuils au-dessus de U devient x/U^(3/2) (à un logarithme près), comme pour la récurrence de `parite.c`. Ce décompte est de moi et n'a pas été relu.
2. **Le 3/7 ne dépend pas de ce programme.** D'après le coordinateur, `parite.c` atteint déjà 3/7 sur le papier avec la table seule. `parite37` n'ajoute rien à cet argument.
3. **Mesures incomplètes.** La comparaison demandée de 10¹⁴ à 10¹⁹ sur machine libre n'a pas été faite : `parite` n'est mesuré qu'à 10¹⁶, 10¹⁷, 10¹⁸, sous charge. Aucun réglage fin de `-a`, `-u`, `-e`.
4. **Non optimisé.** Pas de symétrie m₁ ↔ m₂ dans l'énumération, pas de fusion des intervalles, un seul fil.
5. **Limites du code.** Seuils y < 2⁴⁴ ; au plus 2²⁷ cellules ; D₀ doit tenir dans la table.

## 7. Fichiers

| fichier | contenu |
|---|---|
| `rapports/c/mertens_fft.c` | Mertens groupé, modes `un`, `lot`, `test` |
| `rapports/c/parite37.c` | parité de π(x) avec ce calcul, mode `test` |
| `rapports/notes-3-7.md` | cette note |

Aucun fichier existant n'a été modifié.
