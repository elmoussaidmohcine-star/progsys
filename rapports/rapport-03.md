# Rapport n°3 — Chemin choisi : compter, pas lire le spectre

> **Avertissement (4 décembre 2026).** Le programme `premiers.c` décrit ici est dépassé par `lmo.c` (`rapport-07.md`, section 6 bis).

Date : 3 décembre 2026
Objet : choix du chemin après lecture des rapports n°1 et n°2, et premier résultat sur ce chemin.

---

## 1. Le choix

**Je suis le chemin du comptage (votre algorithme 3), pas le chemin spectral.**

Raison : l'objectif est de calculer p_k vite. Le rapport n°1 conclut lui-même que le spectre coûte plus cher qu'un crible (matrice de taille 60 000 pour lire les premiers jusqu'à 167). Le comptage est le seul principe des deux rapports qui bat le crible.

Le chemin spectral reste une branche théorique. Je n'y ai pas touché dans cette étape.

---

## 2. Ce qui est fait dans cette étape

Un programme C, `rapports/c/premiers.c`, sans aucune liste de premiers en entrée :

| quantité | valeur calculée | temps | rapport n°2 |
|---|---|---|---|
| π(10¹⁰) | 455 052 511 | 0,04 s | 1,6 s |
| π(10¹²) | 37 607 912 018 | 0,9 s | — |
| π(10¹³) | 346 065 536 839 | 4,9 s | — |
| π(10¹⁵) | 29 844 570 422 669 | 123 s | — |
| p_k, k = 10⁸ | 2 038 074 743 | 0,01 s | 15,8 s |
| p_k, k = 10¹¹ | 2 760 727 302 517 | 2,0 s | — |
| p_k, k = 10¹³ | 323 780 508 946 331 | 52 s | — |

Toutes ces valeurs coïncident avec les valeurs publiées.
Exposant mesuré du temps entre 10¹³ et 10¹⁵ : **0,70** (théorie : 2/3 à un logarithme près ; rapport n°2 : 0,75).

Deux changements expliquent le gain.

### 2.1 De x^(3/4) à x^(2/3)

La table S(v) du rapport n°2 est coupée au seuil y ≈ (x / ln x)^(2/3).

- Pour v > y : on garde la table (il n'y a que x/y valeurs) et la même mise à jour S(v) ← S(v) − [S(⌊v/p⌋) − S(p−1)].
- Pour v ≤ y : plus de table. S(v) est le nombre d'entiers non encore rayés dans [2, v], lu dans un arbre de Fenwick posé sur un crible ordinaire.

C'est l'option 1 du rapport n°2, sous une forme plus courte que Meissel–Lehmer (140 lignes pour π).

### 2.2 p_k en une seule évaluation de π

Le rapport n°2 cherchait p_k par dichotomie, soit une dizaine d'évaluations de π.
Ici : on calcule x₀ = li⁻¹(k), on évalue π(x₀) **une fois**, puis on crible la courte tranche entre x₀ et p_k.
Le coût de p_k est donc celui d'un seul π.

### 2.3 Vérifications

`make test` dans `rapports/c/` :

- π comparé à un crible pour 2 299 valeurs de x jusqu'à 3 000 000 : correct.
- p_k comparé à un crible pour 3 428 valeurs de k jusqu'à 216 816 : correct.
- π(10ⁿ) pour n = 1 à 13 et p_k pour k = 10⁰ à 10¹¹ : identiques aux valeurs publiées.

J'ai aussi relancé `exp18.py` du rapport n°2 : ses résultats et ses temps sont reproduits (π(10¹⁰) en 1,2 s).

---

## 3. Réponse à la question de l'option 2

Question posée : peut-on calculer J(x) directement à partir de T(j,x), plus vite que x^(2/3) ?

**La réponse est connue, et elle est oui.** Ce n'est donc pas là que se trouve l'inédit.

| travail | méthode | coût annoncé |
|---|---|---|
| N. McKenzie, 2011 | J(x) par l'identité de Linnik et les T(j,x) | x^(2/3) en temps, x^(1/3) en mémoire |
| Hirsch, Kessler, Mendlovic, 2022 (arXiv 2212.09857) | élémentaire, sans zêta ni analyse complexe | √x, à des logarithmes près |

- Le premier est exactement votre algorithme 3 mené au bout.
- Le second atteint le coût de la méthode analytique par des moyens élémentaires. Un code public l'accompagne.

Réserve : je n'ai lu que les résumés de ces deux travaux, pas les démonstrations. Le texte de McKenzie n'est pas une publication à comité de lecture.

---

## 4. Le mur, inchangé

| méthode | coût | état chez nous |
|---|---|---|
| crible | x | — |
| table du rapport n°2 | x^(3/4) | fait |
| table + arbre (ce rapport) | x^(2/3) | fait |
| Hirsch–Kessler–Mendlovic ; Lagarias–Odlyzko | x^(1/2) | pas fait |
| en dessous de x^(1/2) | inconnu | — |

**L'objectif « formule simple et rapide » n'est toujours pas atteint au sens strict.** On a un algorithme exact et court, dont le coût croît comme x^(2/3). Aucune méthode connue n'est polynomiale en le nombre de chiffres.

---

## 5. Limites du programme

1. **Mémoire.** Elle croît comme y : environ 5 Go pour x = 10¹⁵. Au-delà, il faudrait cribler par tranches.
2. **Taille.** Le programme refuse x dès que y dépasse 2³¹, soit vers x ≈ 10¹⁶.
3. **Un seul cœur.** Aucun calcul parallèle.
4. **Constante.** Les programmes spécialisés (primecount) sont nettement plus rapides ; celui-ci vise la brièveté.

---

## 6. Suite proposée

**Étape suivante — atteindre √x.**
Étudier puis programmer la méthode de Hirsch–Kessler–Mendlovic. C'est la frontière actuelle des méthodes élémentaires, et elle prolonge votre algorithme 3.
Difficulté : forte (multiplications rapides de polynômes).

**Seule question ouverte restante — passer sous √x.**
Aucune piste connue. Je ne promets rien ici.

**Branche spectrale.** En attente. Elle n'apporte pas de vitesse.

---

## 7. Fichiers ajoutés

| fichier | contenu |
|---|---|
| `rapports/c/premiers.c` | π(x) en x^(2/3), p_k en une évaluation, tests |
| `rapports/c/Makefile` | `make`, `make test`, `make clean` |

Utilisation :

    cd rapports/c && make
    ./premiers pi 10^12
    ./premiers pk 10^10
    ./premiers test
