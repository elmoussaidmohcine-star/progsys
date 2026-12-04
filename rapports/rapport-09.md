# Rapport n°9 — Vision d'ensemble : où est le mur, et pourquoi on ne peut ni le franchir ni prouver qu'il existe

Date : 4 décembre 2026
Objet : chantier large demandé après le rapport n°8. Quatre fronts hors du cadre précédent, puis relecture critique de tout le travail.

---

## 1. Résultat

**Je n'ai trouvé ni formule rapide pour π(x), ni démonstration qu'il n'en existe pas. Mais on sait maintenant dire précisément pourquoi, des deux côtés.**

| question | réponse | état |
|---|---|---|
| Existe-t-il une loi exacte des nombres premiers ? | Oui : la formule de Riemann, par les zéros de ζ | théorème ; coûte √x à calculer |
| Sait-on calculer π(x) sous √x ? | Non, par aucune des trois familles connues | constat |
| Peut-on démontrer que c'est impossible ? | Non : une telle preuve résoudrait P ≠ PSPACE | démontré (implication) |
| Où est exactement le mur ? | Dans le « degré » : π(x) demande le degré 16 à 10²⁰, on ne sait descendre sous √x que pour le degré 2 | théorème du degré, démontré |
| Que sait-on faire sous √x ? | Un bit de π(x), des bits par classe, des bits de paires | programmé (rapports n°7 et n°8) |
| L'article de Li (degré 2 plus rapide) tient-il ? | Reproduit de bout en bout, aucune erreur trouvée ; aucun gain avant x ≈ 10³⁶ | prototype vérifié |

**En une phrase :** tous nos résultats sont des lectures d'un même polynôme ; π(x) en est la dérivée en 0 ; on sait l'évaluer à bas coût en z = 2 seulement, ce qui donne un bit et pas davantage.

J'ai relancé les douze scripts des quatre fronts : aucun échec. Les énoncés nouveaux sont élémentaires ; je n'ai pas cherché s'ils sont déjà écrits ailleurs.

---

## 2. L'objet unique : le polynôme R(z)

Détail : `recherche-unification.md`.

Pour chaque nombre z, on pose

    R(z) = Σ z^ω(n)   pour n ≤ x,     ω(n) = nombre de facteurs premiers distincts de n

C'est un polynôme en z. Son degré J(x) est le plus grand ω possible : 16 à 10²⁰.

- Le coefficient de z est le nombre de puissances de premiers ≤ x. C'est π(x), à des termes près qui coûtent x^(1/4).
- Autrement dit : **π(x) est la dérivée de R en 0.**

| valeur de z | ce qu'on y lit | nombre de variables | coût connu |
|---|---|---|---|
| 1 | rien : R(1) = x | 1 | gratuit |
| 2 | parité de π(x), car R(2) ≡ 1 + 2·R′(0) mod 4 | 2 | **x^(3/7), programmé** |
| 3 | π(x) mod 3 | 3 | x^(5/9) programmé ; x^(13/27) sur le papier |
| 4 | π(x) mod 4 | 4 | x^(2/3) programmé ; rien sous √x |
| toutes, jusqu'à J(x) | π(x) entier | jusqu'à 16 | √x (une seule transformée de Fourier pour toutes) |

**Lien avec votre document de départ.** Votre « algorithme 3 » du rapport n°2 (compter les factorisations ordonnées, puis inverser) est exactement le calcul de cette dérivée par différences finies. C'est l'identité de Linnik. Tout ce que nous avons fait depuis en est un cas particulier.

### Le théorème du degré (démontré, vérifié)

Une formule exacte pour π(x) construite avec des comptages à a variables exige au moins J(x) valeurs de a différentes. Inversement, J(x) suffisent, et la formule est explicite :

    π(x) = −H_J + Σ_{a=1..J} (−1)^(a+1) · C(J, a)/a · Σ_{n ≤ x sans facteur carré} a^ω(n)

J'ai contrôlé cette formule avec un programme indépendant, pour x jusqu'à 30 000.

### Les trois sorties possibles

Une méthode exacte doit donc :

1. soit payer le degré : comptages à 16 variables. Un par un, leur coût tend vers x ;
2. soit remplacer le degré par une longue somme pondérée par la fonction de Möbius. C'est ce que font Meissel, Lehmer et notre `lmo`. Cette somme coûte au moins √x par tous les moyens connus ;
3. soit sortir de la famille.

**La parité échappe aux deux coûts** : degré 2, et une somme de Möbius courte. C'est le seul cas connu.

---

## 3. Les trois familles butent sur √x pour la même raison

Détail : `recherche-analytique.md`, `recherche-unification.md`.

| famille | principe | coût | notre programme |
|---|---|---|---|
| combinatoire (Meissel, Lagarias–Miller–Odlyzko) | inclusion-exclusion | x^(2/3) | `lmo` : π(10¹⁹) en 117 s |
| transformée de Fourier (Hirsch–Kessler–Mendlovic) | cases logarithmiques | x^(1/2) | `racine` |
| analytique (Riemann, Lagarias–Odlyzko) | zéros de ζ | x^(1/2) | prototype jusqu'à 10⁸ |

Le mécanisme commun : on lisse le comptage sur une fenêtre de largeur W autour de x, on calcule un objet « dual » de taille x/W, puis on corrige la fenêtre exactement. Le coût W + x/W est minimal en √x.

- Dans la voie analytique, c'est une relation d'incertitude entre la largeur de la fenêtre et la hauteur des zéros utilisés. Elle est vérifiée numériquement dans `analytique_fenetre.py`.
- **Passer sous √x demande de calculer l'objet dual en moins d'opérations qu'il n'a de termes.** On ne sait le faire que pour le degré 2 (article de Li) et, sur le papier, pour le degré 3.
- Pour les nombres premiers, l'objet dual est une somme sur les zéros de ζ, qui vient du *logarithme* de ζ. Les raccourcis connus n'existent que pour les puissances de ζ. C'est l'obstacle de fond.

**Les bits modulaires n'aident pas la voie analytique.** Pour qu'une information « π(x) modulo m » fasse gagner du temps, il en faudrait environ ¼·log₂ x bits, soit 17 à 10²⁰. Nous en avons un. Il économiserait 1,4 % d'un calcul analytique complet ; sa vraie utilité est de servir de contrôle indépendant.

---

## 4. Peut-on démontrer que c'est impossible ? Non

Détail : `recherche-barrieres.md`.

**Démontré.** Soit n le nombre de chiffres de x.

- Compter les premiers, c'est compter les solutions d'un test rapide (la primalité se teste en temps polynomial).
- Donc : si π(x) ne se calcule pas en temps polynomial en n, alors P ≠ PP, et donc P ≠ PSPACE. Ce sont de grandes questions ouvertes.
- Une borne du type « il faut au moins x^c » aurait la même conséquence.

**Dans l'autre sens, rien n'interdit une méthode rapide.** Aucune réduction ne montre que π(x) est difficile. La seule borne inférieure générale démontrée est triviale : il faut lire x.

**Pas de barrière d'information.** La suite des premiers se décrit par un programme minuscule. La question porte uniquement sur le temps.

**Contrainte propre à notre résultat.** Toute preuve qu'il faut √x devrait échouer pour le dernier bit, que nous calculons en x^(3/7). L'argument courant « il faut √x zéros, donc √x opérations » est donc faux sous sa forme naïve.

**Ce qu'on peut démontrer : des obstructions famille par famille.**

| famille | énoncé | où |
|---|---|---|
| comptages à deux variables, poids périodiques | seul le module 2 est accessible | rapport n°8 |
| comptages à a variables | il faut au moins J(x) degrés pour π(x) exact | ce rapport, section 2 |
| algorithme qui ne peut que demander « m est-il premier ? » | de l'ordre de x questions, même pour la parité | `recherche-barrieres.md` |

**Calcul quantique.** D'après les articles lus : le comptage exact coûte environ x/√(ln x), pire que √x ; le comptage approché n'apporte aucun gain de temps sur la voie analytique.

---

## 5. Le test de l'article de Li

Détail : `recherche-li.md`. C'était le seul moyen de juger la piste x^(13/27) du rapport n°8.

- **L'algorithme est reproduit de bout en bout** en Python : formule lissée, somme duale, correction de la fenêtre, puis accélération par blocs et table partagée.
- **Les résultats sont exacts** : comparés à notre routine habituelle pour 64 valeurs de N entre 10⁴ et 10¹², et quelques-unes jusqu'à 10¹⁶.
- **Aucune erreur trouvée dans l'article.**
- **Aucun gain aux tailles accessibles.** La version accélérée coûte 1,2 à 1,4 fois plus que la version directe, de 10⁸ à 10¹⁶.
- **D'après un modèle de comptage** (sans calcul numérique) : premier gain vers N ≈ 10³⁶ au mieux, et aucun jusqu'à 10⁴⁴ si l'on compte le vrai coût d'un bloc.

Conséquence : le décompte x^(13/27) pour π(x) mod 3 reste plausible sur le papier, et sans portée pratique. Le prototype ne peut pas distinguer les exposants 1/3 et 9/28.

Écarts par rapport à l'article : ses constantes écrites sont inutilisables telles quelles (une borne 3·10¹³ fois trop longue, un degré de polynôme de 6·10⁷). Le prototype les remplace par des valeurs contrôlées numériquement, sans borne d'erreur démontrée.

---

## 6. Ce qu'il faudrait réussir pour passer sous √x

Trois « lemmes cibles », du plus fort au plus faible. Chacun suffirait ; la suffisance est démontrée.

| cible | énoncé | ce qu'on sait |
|---|---|---|
| A | tous les comptages à j variables, j ≤ log₂ x, en x^(1/2−δ) au total | j = 2 oui ; j = 3 sur le papier ; tous ensemble : √x |
| B | compter en x^(1/2−δ) les paires de premiers pq ≤ x au-dessus d'un seuil, et les entiers sans petit facteur | √x pour l'un, plus que √x pour l'autre |
| C | intégrer le logarithme de ζ contre un noyau lisse jusqu'à la hauteur T en moins de T opérations | rien ; Li le fait pour ζ² |

**Premier échelon obligé.** Tout algorithme sous √x pour π(x) permettrait de calculer sous √x la parité du nombre d'entiers ≤ x ayant exactement deux facteurs premiers. C'est le plus petit problème ouvert sur ce chemin, et c'est exactement π(x) mod 4.

---

## 7. Relecture critique de tout le travail

### 7.1 Erreurs trouvées et corrigées

| où | ce qui était écrit | ce qui est juste |
|---|---|---|
| rapports n°5 et n°6, note en anglais | exposant 4/9 pour la parité | 3/7 (rapport n°7) |
| rapport n°6, section 4 | 3/7 demande un calcul groupé de Mertens | la table seule suffit |
| rapport n°6 | erreur de boucle au-delà de 2⁶⁴ | corrigée dans ce même rapport |
| `recherche-modulo.md`, section 4 | T₃ en x^(23/42) avec l'article de Li | optimiste : il manque une étape ; reste 5/9 |
| `recherche-modulo.md`, section 3 | termes annexes en x^(9/19) | 7/15 |
| `recherche-modulo.md`, section 6 | modules premiers jusqu'à 31 nécessaires à 10²⁰ | le degré 14 suffit ; verdict inchangé |
| rapport n°8 | « seule piste vers π(x) mod 3 » | toujours vrai, mais sans portée avant 10³⁶ |

Un avertissement renvoyant ici est ajouté en tête des documents concernés.

### 7.2 Redondances

| sujet | exemplaires | à retenir |
|---|---|---|
| π(x) entier | `premiers.c`, `racine.c`, `lmo.c`, table Python du rapport n°2 | `lmo.c` ; `racine.c` comme seule méthode en √x |
| k-ième nombre premier | programmé trois fois | `lmo pk` |
| parité de π(x) | `parite.c`, `parite.py`, `parite37.c` | `parite.c` ; `parite.py` pour lire l'algorithme |
| calcul groupé de Mertens | `mertens_fft.c`, `parite37.c` | aucun gain ; archive |
| parités par classe | `modulo_classes.py`, `classes.c`, `gen_classes_q.py` | `classes.c` (q divisant 24), `gen_classes_q.py` (q quelconque) |
| obstruction au deuxième bit | énoncée dans trois documents sous trois formes | la forme de `recherche-barrieres.md`, théorème D |
| tableaux de temps de la parité | recopiés dans les rapports n°5, 6, 7 | celui du rapport n°7 |
| « valeurs publiées citées de mémoire » | répété partout | voir 7.4 |

Je n'ai supprimé aucun fichier. `rapports/LISEZ-MOI.md` indique pour chaque document et chaque programme s'il est à jour, dépassé ou d'archive.

### 7.3 Ce que la relecture change dans la présentation

- **La parité n'était pas une curiosité isolée.** C'est la lecture en z = 2 d'un polynôme dont π(x) est la dérivée. Les rapports n°5 à n°8 exploraient z = 2, puis z = 3 et z = 4, sans le dire ainsi.
- **Le chemin spectral du rapport n°1 et le comptage se rejoignent** : la matrice du rapport n°1 énumère les puissances de premiers, c'est-à-dire le même coefficient de z.
- **L'ordre logique** aurait dû être : identité de Linnik (rapport n°2), polynôme R(z), puis les valeurs de z une par une. Le LISEZ-MOI propose cet ordre de lecture.

### 7.4 Faiblesses qui restent

- Les valeurs publiées de π(10ⁿ) et p(10ⁿ) qui servent de contrôle sont citées de mémoire. Nos quatre programmes indépendants se recoupent entre eux jusqu'à 10¹⁹, ce qui limite le risque ; au-delà, la parité n'est contrôlée que contre ces valeurs.
- Recherche bibliographique courte sur chaque point possiblement nouveau : l'exposant 3/7, l'identité sur les paires, le théorème du degré, la forme entière de l'identité de Linnik, le décompte 13/27.
- Plusieurs résultats classiques de complexité et d'analyse sont cités de mémoire ou d'après des résumés ; quatre sites étaient inaccessibles.
- Les exposants « sur le papier » sont nombreux. Seuls 3/7 (parité), 2/3 et 1/2 (π entier), 5/9 (mod 3) sont programmés et mesurés.

---

## 8. Bilan de l'ensemble du projet

| acquis | valeur |
|---|---|
| π(x) entier, exact | 10¹⁹ en 117 s (`lmo`) |
| k-ième premier | k = 10¹⁷ en 70 s |
| parité de π(x) | exposant 3/7, jusqu'à 10²⁵ |
| parités par classe, bits de paires | sous √x |
| compréhension | polynôme R(z), théorème du degré, trois lemmes cibles |
| impossibilité | une preuve impliquerait P ≠ PSPACE |

**L'objectif initial, une formule simple et rapide, n'est pas atteint, et je ne vois pas de chemin pour l'atteindre.** Ce n'est pas démontré impossible ; c'est un problème ouvert reconnu, dont le plus petit échelon est π(x) mod 4.

---

## 9. Suite possible

**Option A — Faire relire.** Compléter la note en anglais avec : 3/7, l'identité sur les paires, le polynôme R(z) et le théorème du degré. C'est ce que je recommande : c'est là que se trouve ce qui est possiblement nouveau.

**Option B — Attaquer le premier échelon.** La parité du nombre d'entiers à deux facteurs premiers, sous √x. Problème de recherche ouvert ; je n'ai pas d'idée d'attaque aujourd'hui.

**Option C — Ménage.** Supprimer ou déplacer les programmes dépassés, sur votre accord.

---

## 10. Fichiers de ce chantier

| fichier | contenu |
|---|---|
| `rapports/recherche-unification.md` | polynôme R(z), identité de Linnik, théorème du degré, lemmes cibles |
| `rapports/recherche-barrieres.md` | ce qu'une preuve d'impossibilité impliquerait ; modèles restreints ; quantique |
| `rapports/recherche-analytique.md` | formule de Riemann, coût, incertitude fenêtre/zéros, bits nécessaires |
| `rapports/recherche-li.md` | prototype de l'algorithme de Li |
| `rapports/scripts/linnik_*.py`, `analytique_*.py`, `li_*.py` | douze scripts de contrôle |
| `rapports/LISEZ-MOI.md` | index : ce qui est à jour, dépassé, d'archive ; ordre de lecture |
