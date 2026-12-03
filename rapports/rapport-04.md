# Rapport n°4 — La méthode en √N, programmée et mesurée

Date : 3 décembre 2026
Objet : suite du rapport n°3. La méthode de Hirsch, Kessler et Mendlovic est lue, programmée et comparée au programme en N^(2/3).

---

## 1. Résultat

**La méthode en √N fonctionne chez nous et donne des valeurs exactes jusqu'à π(10¹⁶).**
**Elle ne bat pas encore le programme en N^(2/3) en temps : elle le rattrape vers 10¹⁵.**
**Elle va plus loin en mémoire : 10¹⁶ est hors de portée de `premiers`, pas de `racine`.**

| N | π(N) calculé | `racine` (√N) | `premiers` (N^(2/3)) |
|---|---|---|---|
| 10¹¹ | 4 118 054 813 | 0,55 s | 0,19 s |
| 10¹² | 37 607 912 018 | 2,2 s | 1,0 s |
| 10¹³ | 346 065 536 839 | 8,2 s | 4,3 s |
| 10¹⁴ | 3 204 941 750 802 | 44 s | 24 s |
| 10¹⁵ | 29 844 570 422 669 | 155 s | 130 s |
| 10¹⁶ | 279 238 341 033 925 | 1 212 s | refusé (21 Go nécessaires) |

Toutes les valeurs coïncident avec les valeurs publiées. Un seul cœur, 15 Go de mémoire.

Exposant mesuré du temps entre 10¹¹ et 10¹⁵ :

- `racine` : **0,61** (théorie : 0,5 à des logarithmes près) ;
- `premiers` : **0,71** (théorie : 0,67).

L'écart entre 0,61 et 0,5 vient des logarithmes et de la mémoire cache : les grands tableaux ralentissent la transformée de Fourier.
Le temps à 10¹⁶ n'est pas représentatif : la taille des tableaux y est plafonnée par la mémoire disponible.

---

## 2. La méthode, en quatre étapes

L'article est arXiv 2212.09857. Je l'ai lu en entier pour les sections 1 à 3 et 6.

1. **Cases logarithmiques.** Chaque entier n est rangé dans la case ⌊log₂ n / Δ⌋. Un produit d'entiers devient, à une case près par facteur, une somme d'indices de cases.
2. **Un seul polynôme pour tout le crible.** Retirer les multiples de tous les premiers p ≤ √N revient à former le produit des (1 − x^case(p)). Ce produit se calcule par une transformée de Fourier rapide, en entiers exacts (modulo un nombre premier).
3. **Somme approchée.** On combine ce polynôme avec le nombre d'entiers par case. On obtient π(N) − π(√N) + 1, plus une erreur.
4. **Correction exacte.** L'erreur ne vient que d'entiers situés dans un court intervalle ]N, N + S]. On les crible et on retire exactement les termes en trop.

Le nombre de cases K règle l'équilibre : l'étape 2 coûte environ K, l'étape 4 environ N·ln N / K. Les deux s'égalisent pour K proche de √N.

---

## 3. Ce que ma version change par rapport à l'article

| point | article | `racine.c` |
|---|---|---|
| calcul du polynôme | identités de Newton, coefficient par coefficient dans l'espace de Fourier, premiers découpés par taille | une seule exponentielle de série formelle : ∏(1 − x^k) = exp(−Σ x^(rk)/r) |
| convolution finale | une transformée de plus | remplacée par un simple produit scalaire |
| petits premiers | options de la section 6.2 | premiers ≤ 17 retirés d'avance par une table de 510 510 entrées |
| erreurs d'arrondi | « il suffit que la case soit croissante » | N placé au milieu de sa case : aucun produit ≤ N ne peut être mal classé |
| tables de consultation (section 3.8) | oui | non programmées |
| économie de mémoire (section 4) | oui | non programmée |

Les deux premières lignes sont des simplifications de programmation. Elles ne changent pas l'ordre de grandeur du coût, et je ne les présente pas comme des résultats nouveaux.

Le programme fait 650 lignes de C, sans bibliothèque externe.

---

## 4. Vérifications

`make test` dans `rapports/c/` :

- `racine` comparé à un crible pour 5 870 calculs (N jusqu'à 4 000 000, plusieurs tailles de cases) : correct.
- π(10ⁿ) pour n = 6 à 13 : identiques aux valeurs publiées.
- Hors test : π(10¹⁴), π(10¹⁵) et π(10¹⁶) identiques aux valeurs publiées.

Le programme a donné des valeurs exactes dès sa première exécution.

---

## 5. Limites

1. **Mémoire.** Environ 80 octets par case : 5,4 Go pour 2²⁶ cases. C'est le plafond actuel, atteint dès 10¹⁵.
2. **Au-delà de 10¹⁵.** Le plafond déséquilibre le calcul : la correction domine (1 136 s sur 1 212 s à 10¹⁶).
3. **Constante.** La transformée de Fourier est écrite simplement. Une version soignée irait plusieurs fois plus vite.
4. **p_k.** `racine` ne calcule que π(N). Le calcul de p_k reste dans `premiers`.

---

## 6. Où en est l'objectif

| méthode | coût | état chez nous |
|---|---|---|
| table du rapport n°2 | N^(3/4) | fait |
| table + arbre (rapport n°3) | N^(2/3) | fait |
| cases logarithmiques + Fourier (ce rapport) | N^(1/2) | **fait** |
| en dessous de N^(1/2) | inconnu | — |

Nous sommes à la frontière connue. **L'objectif « formule simple et rapide » n'est pas atteint au sens strict** : aucune méthode connue n'est polynomiale en le nombre de chiffres, et celle-ci non plus.

---

## 7. Suite possible — à vous de me guider

**Option 1 — Rendre `racine` réellement plus rapide que `premiers`.**
Réduire la mémoire (section 4 de l'article) et accélérer la transformée de Fourier. Résultat certain, travail d'ingénierie.

**Option 2 — Brancher p_k sur `racine`.**
Travail court : une évaluation de π plus un crible local, comme au rapport n°3.

**Option 3 — Chercher sous √N.**
Question ouverte. L'article relie sa méthode à la méthode analytique (section 7) ; c'est aussi le point où votre branche spectrale touche les zéros de zêta. Aucune garantie.

**Mon avis :** l'option 2 d'abord (une heure de travail), puis une décision de votre part entre 1 et 3.

---

## 8. Fichiers

| fichier | contenu |
|---|---|
| `rapports/c/racine.c` | π(N) par la méthode en √N, tests |
| `rapports/c/Makefile` | construit `premiers` et `racine` ; `make test` lance les deux séries de tests |

Utilisation :

    cd rapports/c && make
    ./racine pi 10^13
    ./racine -v pi 10^13      (détail des temps par étape)
    ./racine test
