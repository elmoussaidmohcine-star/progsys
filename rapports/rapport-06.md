# Rapport n°6 — La parité de π(x) jusqu'à 10²⁴, et la limite de la méthode

> **Avertissement (4 décembre 2026).** Les sections 4 et 4 bis sont remplacées par `rapport-07.md` : l'exposant 3/7 est atteint avec la table seule, et les temps ont changé. Voir aussi `rapport-09.md`, section 7.

Date : 4 décembre 2026
Objet : suite du rapport n°5. Le calcul de parité est poussé aussi loin que la machine le permet ; une erreur est trouvée et corrigée ; la limite théorique de la méthode est examinée.

---

## 1. Résultat

**La parité de π(x) est calculée et vérifiée jusqu'à x = 10²⁴.**

| x | π(x) mod 2 calculé | valeur publiée de π(x) | temps (4 cœurs) |
|---|---|---|---|
| 10¹⁹ | 1 | 234 057 667 276 344 607 | 8 s |
| 2⁶⁴ | 1 | 425 656 284 035 217 743 | 11 s |
| 10²⁰ | 0 | 2 220 819 602 560 918 840 | 24 s |
| 10²¹ | 0 | 21 127 269 486 018 731 928 | 69 s |
| 10²² | 0 | 201 467 286 689 315 906 290 | 275 s |
| 10²³ | 1 | 1 925 320 391 606 803 968 923 | 944 s |
| 10²⁴ | 0 | 18 435 599 767 349 200 867 866 | 5 035 s |

Les sept parités coïncident. Le temps de 10²⁴ est gonflé : la machine faisait d'autres calculs en même temps. S'y ajoutent 2⁶⁶, 2⁶⁷ et 2⁶⁸, également conformes.

Les valeurs publiées sont citées de mémoire, d'après les tables usuelles de π(10ⁿ) et π(2ⁿ) ; je ne les ai pas relues à la source dans cette session.

Machine : 4 cœurs, 15 Go. Aucun nombre premier en entrée.

Pour situer : notre meilleur programme pour π(x) complet s'arrête vers 10¹⁶, en vingt minutes.

---

## 2. Une erreur trouvée et corrigée

Le premier calcul de π(10²⁰) mod 2 a donné 1 au lieu de 0.

- **Cause.** La formule utilise π(x^(1/j)) pour tous les j tant que x^(1/j) ≥ 2. Le programme s'arrêtait à j = 63. Dès que x ≥ 2⁶⁴, il manquait des termes, chacun égal à π(2) = 1.
- **Portée.** Seuls les x ≥ 2⁶⁴ étaient touchés. Tous les résultats du rapport n°5 (x ≤ 10¹⁹) restent valables.
- **Détection.** Par comparaison à des valeurs publiées : fausse pour 2⁶⁴, 2⁶⁶ et 10²⁰, juste pour 2⁶⁵, 10²¹ et 10²², exactement comme le prédit le nombre de termes manquants (impair ou pair).
- **Correction.** La boucle va maintenant jusqu'au bout. Deux tests au-delà de 2⁶⁴ sont ajoutés à `./parite test`.

Ce n'était pas une erreur de méthode. Le calcul de D au-delà de 2⁶⁴ a été vérifié à part contre une arithmétique exacte, sur sept valeurs.

---

## 3. Ce qui a changé dans `parite.c`

1. **Entrées sur 128 bits** : x peut dépasser 2⁶⁴.
2. **Plusieurs cœurs** : les hyperboles sont réparties sur les cœurs disponibles.
3. **Mémoire bornée** : la table de M est limitée à 1,2 milliard d'entrées (7 Go). Au-delà, μ(d) vient d'un crible par blocs.

Conséquence du point 3 : à partir de 10²¹, la table ne peut plus avoir sa taille idéale. Le calcul reste exact mais s'écarte de l'exposant 4/9.

| x | temps (4 cœurs) | rapport avec la ligne précédente |
|---|---|---|
| 10²⁰ | 24 s | — |
| 10²¹ | 69 s | 2,9 |
| 10²² | 275 s | 4,0 |
| 10²³ | 944 s | 3,4 |

À 4/9, le rapport attendu est 10^(4/9) ≈ 2,8. On l'observe jusqu'à 10²¹, plus au-delà.

---

## 4. La limite théorique de cette famille de méthodes

J'ai cherché si l'on peut descendre sous 4/9. Voici ce que j'obtiens, **sur le papier seulement**.

### 4.1 On peut sans doute atteindre 3/7

L'article de Hirsch, Kessler et Mendlovic (section 5.5) calcule la fonction de Mertens en beaucoup de points à la fois, avec une seule transformée de Fourier. Avec cet outil, le côté « d grand » de notre somme ne coûte presque plus que le nombre de points, soit x/D₀².

Le bilan devient, avec D₀ = x^a :

| côté | coût |
|---|---|
| d ≤ D₀ : hyperboles une à une | x^((1+a)/3) |
| d > D₀ : un point de Mertens par valeur de m | x^(1−2a) |

L'égalité donne a = 2/7 et un exposant **3/7 ≈ 0,429**, contre 4/9 ≈ 0,444.

Réserves :

- Je ne l'ai pas programmé.
- L'article ne donne qu'une esquisse de ce calcul groupé.
- Le gain serait d'un facteur 2 au mieux à 10¹⁹, probablement mangé par les constantes.

### 4.2 Pourquoi cela bloque à 3/7

Deux coûts sont incompressibles dans ce schéma :

- du côté « d petit », chaque d coûte au moins une hyperbole ;
- du côté « d grand », chaque valeur de m coûte au moins une opération.

Pour passer sous 3/7, il faudrait traiter plusieurs hyperboles voisines d'un seul coup. Je ne connais pas de méthode pour cela.

### 4.3 Et π(x) entier ?

Rien de nouveau depuis le rapport n°5 : la méthode ne donne qu'un bit. Pour π(x) modulo 3, mon meilleur décompte reste x^(5/9), au-dessus de √x.

---

## 4 bis. Le 4/9 existe-t-il déjà ? Recherche du 4 décembre

J'ai cherché plus largement si ce résultat est déjà publié.

**Ce que j'ai fait :**

- huit requêtes sur le web, dont trois approfondies, avec les exposants 4/9, 3/7 et 2/5 ;
- trois requêtes dans le moteur de recherche d'arXiv ;
- lecture de l'introduction et recherche par mots-clés dans quatre articles.

**Ce que j'ai trouvé :**

| source | ce qu'elle contient | exposant pour la parité |
|---|---|---|
| Polymath4, arXiv 1009.3956 (2010) | l'idée, et D(N) en N^(1/3) | 1/2 − c, c non précisé |
| Lelechenko, arXiv 1305.1639 (2013) | le découpage en deux sommes | 7/15 |
| Sladkey, arXiv 1206.3369 (2012) | D(N) en N^(1/3) ; cite un article d'Oliveira e Silva « en préparation » sur la parité | aucun |
| Darren Li, arXiv 2609.29949 (septembre 2026) | D(N) en N^(9/28), méthode analytique | ne parle pas de parité |

**Conclusion : je n'ai trouvé 4/9 nulle part.** Le seul exposant explicite publié reste 7/15.

**Ce que cela ne prouve pas :**

- L'article d'Oliveira e Silva (« Efficient Computation of the Parity of the Prime Counting Function ») a été cherché par son titre exact et par son auteur : aucune version publiée ni prépublication trouvée. Son contenu m'est inconnu.
- Une page du site hexagonmath.org annonce la parité de π(x) en temps x^(o(1)), avec des preuves vérifiées par ordinateur. Je n'ai pas pu la lire (site hors de portée de cette session), le numéro qu'elle porte ne correspond pas à un article d'arXiv, et un tel résultat serait une percée majeure. Je la signale sans m'y fier.
- Une recherche qui ne trouve rien ne démontre pas une absence. Un résultat de ce genre peut figurer dans une thèse, un exposé ou un forum.

**Conséquence de l'article de Li.** Si D(N) se calcule en N^(9/28), le même découpage donne, sur le papier :

| outil pour Mertens | avec D en N^(1/3) | avec D en N^(9/28) |
|---|---|---|
| table partagée (programmé) | 4/9 ≈ 0,444 | 19/43 ≈ 0,442 |
| calcul groupé de Hirsch–Kessler–Mendlovic | 3/7 ≈ 0,429 | 14/33 ≈ 0,424 |

La colonne de droite repose sur un article de deux mois que je n'ai pas vérifié. Je ne l'ai pas programmée.

---

## 5. Où est la limite atteinte

| limite | valeur | nature |
|---|---|---|
| parité de π(x), programme | x = 10²⁴ en 84 minutes | temps et mémoire de la machine |
| parité de π(x), exposant programmé | 4/9 | — |
| parité de π(x), exposant sur le papier | 3/7 | non programmé, non vérifié |
| π(x) entier, programme | 10¹⁶ | mémoire |
| π(x) entier, exposant | 1/2 | frontière connue de la recherche |

**L'objectif « formule simple et rapide des nombres premiers » n'est pas atteint.** Je ne vois plus de progrès possible de ma part sur l'exposant de π(x) entier.

---

## 6. Suite possible — à vous de me guider

**Option A — Faire relire le 4/9 et le 3/7.** C'est le seul résultat possiblement inédit. Il faut un spécialiste de théorie algorithmique des nombres ; je peux préparer une note de deux pages en anglais.

**Option B — Parité sur un intervalle.** Dire si [a, b] contient un nombre impair de premiers, puis trouver un premier par dichotomie. C'était le but de Polymath4.

**Option C — Rendre `racine` plus rapide.** Ingénierie pure.

**Mon avis :** A.

---

## 7. Fichiers

| fichier | changement |
|---|---|
| `rapports/c/parite.c` | 128 bits, plusieurs cœurs, mémoire bornée, correction, tests au-delà de 2⁶⁴ |
| `rapports/c/Makefile` | `parite` est construit avec OpenMP |

Utilisation :

    cd rapports/c && make
    ./parite -v 10^21
    ./parite 2^64
    ./parite test
