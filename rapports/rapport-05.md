# Rapport n°5 — Sous √x : un bit de π(x), pas π(x)

Date : 3 décembre 2026
Objet : option 2 du rapport n°4 (p_k par la méthode en √N), puis recherche sous √x.

---

## 1. Résultat

**π(x) entier sous √x : toujours hors de portée. Personne ne sait le faire, et moi non plus.**

**Mais la parité de π(x) se calcule sous √x, et je l'ai programmée :**

| x | π(x) mod 2 | `parite` | π(x) complet (meilleur de nos programmes) |
|---|---|---|---|
| 10¹³ | 1 | 0,05 s | 4,3 s |
| 10¹⁵ | 1 | 0,40 s | 130 s |
| 10¹⁶ | 1 | 1,2 s | 1 212 s |
| 10¹⁷ | 1 | 3,2 s | hors de portée |
| 10¹⁸ | 0 | 9,0 s | hors de portée |
| 10¹⁹ | 1 | 26 s | hors de portée |

Les six parités coïncident avec les valeurs publiées de π(10ⁿ).

- Exposant mesuré du temps entre 10¹⁵ et 10¹⁹ : **0,45**.
- Exposant théorique de ma version : **4/9 ≈ 0,444**.
- Exposant publié que j'ai trouvé pour ce problème : **7/15 ≈ 0,467** (Lelechenko, 2013).

Ma version semble donc améliorer l'exposant publié. Je le dis avec réserve : voir la section 5.

---

## 2. Option 2 : p_k par la méthode en √N

Fait. `./racine pk K` calcule p_k par une évaluation de π en li⁻¹(k), puis un crible local.

| k | p_k | `racine pk` | `premiers pk` |
|---|---|---|---|
| 10¹¹ | 2 760 727 302 517 | 4,2 s | 2,0 s |
| 10¹² | 29 996 224 275 833 | 20 s | 11 s |
| 10¹³ | 323 780 508 946 331 | 80 s | 52 s |

Valeurs exactes. Vérifié aussi contre un crible pour k ≤ 60 000.
Comme pour π, `racine` reste plus lent que `premiers` à ces tailles.

---

## 3. Ce que l'on sait sous √x

| question | meilleur coût connu | source |
|---|---|---|
| π(x) exact | x^(1/2), à des logarithmes près | Lagarias–Odlyzko 1987 ; Hirsch–Kessler–Mendlovic 2022 |
| π(x) mod 2 | x^(1/2 − c), c > 0 non précisé | Polymath4 (Tao, Croot, Helfgott), 2010 |
| π(x) mod 2 | x^(7/15) | Lelechenko, 2013 |
| π(x) mod 2 | x^(4/9) | ce rapport, sous réserve |

Le projet Polymath4 cherchait justement à calculer π(x) sous √x. Il n'y est pas parvenu et n'a obtenu que la parité. C'est l'état de la question.

---

## 4. Comment on obtient la parité

### 4.1 L'idée (Polymath4)

Soit ω(n) le nombre de facteurs premiers distincts de n. Alors 2^ω(n) vaut :

- 1 si n = 1 ;
- 2 si n est une puissance de premier ;
- un multiple de 4 sinon.

Donc, modulo 4 :

    F(x) = Σ_{n ≤ x} 2^ω(n)  ≡  1 + 2·[π(x) + π(x^(1/2)) + π(x^(1/3)) + …]

Les termes π(x^(1/2)), π(x^(1/3))… coûtent peu. Il suffit de connaître F(x) modulo 4.

Et F se calcule **sans aucun nombre premier** :

    F(x) = Σ_d μ(d) · D(x/d²),    où D(y) = Σ_{n ≤ y} τ(n)

D(y) est le nombre de points entiers sous l'hyperbole uv = y. Il se calcule en y^(1/3) opérations, en suivant l'enveloppe convexe de ces points.

Remarque : D est la fonction T(2, ·) de votre algorithme 3, à un décalage près. Votre intuition de compter des factorisations est exactement l'outil qui passe sous √x.

### 4.2 Le découpage qui donne 4/9

On coupe la somme au seuil D₀ = x^(1/3).

- **d ≤ D₀.** On calcule chaque D(x/d²). Coût total : x^(1/3) · D₀^(1/3) = x^(4/9).
- **d > D₀.** On regroupe par m = n/d². Il reste Σ_m τ(m)·[M(√(x/m)) − M(D₀)] pour m ≤ x^(1/3), où M est la fonction de Mertens.
  On dresse **une seule table** de M jusqu'à U = x^(4/9), partagée par toutes les valeurs de m. Chaque M(y) coûte alors y/√U. Coût total : x^(4/9).

Lelechenko calcule chaque M(y) séparément en y^(2/3), ce qui donne 7/15. La table partagée est la seule différence. Cette astuce est classique pour compter les entiers sans facteur carré.

### 4.3 Vérifications

`./parite test` :

- D(n) comparé à la somme directe pour 3 500 valeurs de n : correct.
- Parité comparée à un crible pour 34 420 calculs (x ≤ 300 000, quatre réglages du seuil) : correct.
- Parité de π(10ⁿ) pour n = 1 à 18 : identique aux valeurs publiées. π(10¹⁹) vérifié à part.

---

## 5. Nouveauté : ce que j'affirme et ce que je n'affirme pas

- **Aucun ingrédient n'est nouveau.** L'identité vient de Polymath4, le calcul de D en y^(1/3) est connu, la table partagée de Mertens aussi.
- **L'exposant 4/9 pour la parité de π(x)** : je ne l'ai trouvé dans aucune source. Le seul exposant explicite que j'ai lu est 7/15.
- **Réserve.** Ma recherche a été brève (trois requêtes, deux articles lus). Un article de T. Oliveira e Silva sur ce sujet précis est cité comme « en préparation » en 2012 ; je ne l'ai pas trouvé. Il est possible que 4/9, ou mieux, soit déjà connu.
- **Rigueur.** Le décompte 4/9 est un calcul de coût de ma part, confirmé par la mesure (0,45), pas une démonstration rédigée.

Si c'est nouveau, c'est une amélioration mineure d'un résultat de 2013, pas une percée.

---

## 6. Pourquoi cela ne donne pas π(x)

La méthode donne un bit. Pour reconstituer π(x), il faudrait π(x) modulo 3, 5, 7…

J'ai examiné le cas modulo 3. Il faut remplacer τ par τ₃ (nombre de façons d'écrire n = abc). Le meilleur calcul que je sache faire de Σ τ₃ coûte x^(5/9), **au-dessus** de √x.

Donc, par cette voie :

| information sur π(x) | coût |
|---|---|
| modulo 2 | x^(4/9) : sous √x |
| modulo 3 | x^(5/9) : au-dessus de √x |
| valeur entière | pas mieux que √x |

Ce décompte modulo 3 est de moi et n'est pas vérifié dans la littérature.

**C'est la limite que j'atteins.** Passer sous √x pour π(x) entier demanderait une idée que ni Polymath4 ni les travaux suivants n'ont trouvée.

---

## 7. Où en est l'objectif

| étape | coût | état |
|---|---|---|
| π(x) par table | x^(3/4) | fait (rapport n°2) |
| π(x) par table et arbre | x^(2/3) | fait (rapport n°3) |
| π(x) par cases logarithmiques | x^(1/2) | fait (rapport n°4) |
| parité de π(x) | x^(4/9) | **fait (ce rapport)** |
| π(x) sous x^(1/2) | inconnu | non atteint |

**L'objectif « formule simple et rapide des nombres premiers » n'est pas atteint.** Nous avons trois programmes exacts et courts, situés à la frontière connue, et un point au-delà de cette frontière pour un seul bit.

---

## 8. Suite possible — à vous de me guider

**Option A — Faire vérifier le 4/9.** Rédiger la démonstration du coût et chercher sérieusement la littérature. C'est le seul résultat de ce travail qui puisse être inédit.

**Option B — Rendre `racine` plus rapide que `premiers`.** Travail d'ingénierie, résultat certain.

**Option C — Parité sur un intervalle.** La même méthode dit si un intervalle [a, b] contient un nombre impair de premiers. C'était le but de Polymath4 : trouver un premier de façon déterministe.

**Mon avis :** A. C'est court, et c'est là qu'il y a quelque chose à gagner.

---

## 9. Fichiers

| fichier | contenu |
|---|---|
| `rapports/c/parite.c` | π(x) mod 2 en x^(4/9), tests |
| `rapports/c/racine.c` | ajout de `pk` |
| `rapports/c/Makefile` | construit les trois programmes ; `make test` lance les trois séries de tests |

Utilisation :

    cd rapports/c && make
    ./parite 10^18
    ./parite -v 10^18      (détail des temps par étape)
    ./racine pk 10^11

Sources lues :

- Polymath, *Deterministic methods to find primes*, arXiv 1009.3956 (section 2).
- A. Lelechenko, *Parity of the number of primes in a given interval and algorithms of the sublinear summation*, arXiv 1305.1639.
- Hirsch, Kessler, Mendlovic, arXiv 2212.09857.
