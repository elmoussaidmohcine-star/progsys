# Recherche — La voie analytique : la loi exacte des nombres premiers, et le mur √x

Date : 4 décembre 2026
Objet : calculer π(x) par les zéros de ζ, hors de notre cadre combinatoire. Où est la barrière √x dans cette voie ? Une information modulaire (parité, classes) permet-elle de la franchir ?

Notations : ρ = ½ + iγ zéro non trivial de ζ ; L = ln x ; T = hauteur jusqu'à laquelle on utilise les zéros ; W = largeur de la fenêtre autour de x ; λ = W/x ; Π(x) = Σ_k π(x^(1/k))/k ; li = logarithme intégral ; Ei = exponentielle intégrale.

Étiquettes : **[prouvé]** (théorème classique, ou démonstration donnée ici), **[connu]** (publié ; « de mémoire » si je n'ai pas relu la source dans cette session), **[vérifié]** (contrôle numérique, script indiqué), **[papier]** (décompte de coût non programmé), **[heuristique]**, **[inconnu]**.

---

## 1. Résultat

**La voie analytique ne passe pas sous √x, et notre bit de parité ne l'y aide pas.**

- La loi exacte existe : π(x) est une somme sur les zéros de ζ (Riemann 1859, démontrée en 1895). C'est un théorème.
- Pour en faire un calcul, on lisse autour de x sur une largeur W, on utilise les zéros jusqu'à la hauteur T, et on corrige exactement la fenêtre. Il faut **T · W ≥ c · x**. Le coût est T + W, donc au moins **√x**. C'est la méthode de Lagarias–Odlyzko ; record : π(10²⁵).
- Cette contrainte T · W ≥ x est un **principe d'incertitude** (temps–fréquence). C'est un théorème sur la méthode, pas sur le problème.
- Sans la correction de fenêtre, la somme sur les zéros donne π(x) à une fluctuation près. Connaître π(x) mod m lève l'ambiguïté si m dépasse cette fluctuation. Bilan : **coût ≈ 220 · x · ln T / (m² ln² x)** (heuristique). Il faut **¼ log₂ x bits pour égaler √x** (17 bits à 10²⁰), et ½ bit de plus par facteur 2 gagné. Mon estimation de départ était juste.
- **Un seul bit ne sert à rien dans ce sens** : avec m = 2 il faudrait T ≈ x. Dans l'autre sens, la parité allège un calcul analytique complet de **1 à 2 %**. Sa vraie valeur est celle d'un contrôle indépendant.
- De façon **prouvable**, l'hybride ne donne rien du tout : la seule borne démontrée sur la fluctuation (Brun–Titchmarsh) demande plus de bits qu'il n'y en a d'inconnus.
- Les parités par classe et les fonctions L ne changent rien : le décompte donne x / ln x au mieux.
- Passer sous √x par l'analyse demanderait de calculer la somme sur les zéros **en bloc**, plus vite qu'un zéro à la fois. Je ne connais aucune méthode. L'obstacle a un nom : la formule explicite utilise ln ζ (ou ζ′/ζ), et les formules courtes n'existent que pour ζ.

| question | réponse | état |
|---|---|---|
| loi exacte de π(x) | formule explicite de Riemann–von Mangoldt | **[prouvé]** ; convergence conditionnelle |
| coût du calcul analytique | x^(1/2+ε) en temps, x^(1/4+ε) en mémoire | **[connu]**, de mémoire pour les exposants |
| mini-programme : π(x) exact par 2000 zéros + fenêtre | fonctionne, x ≤ 10⁸ | **[vérifié]** `analytique_fenetre.py` A |
| contrainte T · W ≥ 3x (noyau gaussien) | observée et prédite | **[vérifié]** B |
| fluctuation sans fenêtre | 0,48 √(W ln(x/W)) / ln x ; plus petite que le modèle de Cramér | **[vérifié]** jusqu'à 10⁸, C ; **[heuristique]** au-delà |
| bits pour égaler √x sans fenêtre | ¼ log₂ x + 0,5 environ | **[heuristique]** D |
| même chose, prouvable | aucun gain | **[prouvé]** à partir de Brun–Titchmarsh |
| parité dans un calcul analytique complet | 1 à 2 % | **[papier]** D |
| classes modulo q + fonctions L | x / ln x au mieux | **[papier]** |
| idée analytique sous √x | aucune ; cas idéal sur le papier x^(1/3) si la somme entière coûtait un seul ζ | **[inconnu]** |

---

## 2. La loi exacte

### Énoncé **[prouvé]** (Riemann 1859 ; von Mangoldt 1895)

Pour x > 1, avec Π₀ et π₀ les fonctions prises à mi-saut aux discontinuités :

    Π₀(x) = li(x) − Σ_ρ Ei(ρ ln x) − ln 2 + ∫_x^∞ dt / (t (t² − 1) ln t)

    π₀(x) = Σ_{n ≥ 1} μ(n)/n · Π₀(x^(1/n))          (somme finie : n ≤ log₂ x)

Forme équivalente, plus simple, pour ψ(x) = Σ_{p^k ≤ x} ln p :

    ψ₀(x) = x − Σ_ρ x^ρ/ρ − ln 2π − ½ ln(1 − x⁻²)

On écrit souvent π(x) = R(x) − Σ_ρ R(x^ρ) + (termes minuscules), avec R(x) = Σ μ(n)/n · li(x^(1/n)). **[connu, de mémoire : Riesel–Göhl 1970]**. C'est la même formule, réordonnée.

### Ce que cela veut dire

- Le terme li(x) (ou R(x)) est la tendance. Chaque zéro ajoute une onde : 2 Re Ei(ρ ln x) ≈ (2√x / (γ ln x)) · cos(γ ln x − phase). Fréquence γ en ln x ; amplitude en 1/γ.
- Les nombres premiers sont exactement l'interférence de ces ondes. Les sauts de π(x) aux premiers apparaissent quand on ajoute tous les zéros.
- Aucune hypothèse : la formule est vraie sans l'hypothèse de Riemann. Sous RH, toutes les ondes ont l'amplitude √x ; sinon certaines seraient plus grosses.

### Statut de la convergence

- La somme sur ρ **n'est pas absolument convergente** (Σ 1/|ρ| diverge). Il faut sommer par |γ| croissant, en appariant ρ et son conjugué. **[prouvé]**
- Tronquée à la hauteur T : ψ(x) = x − Σ_{|γ| ≤ T} x^ρ/ρ + O(x ln²(xT)/T + ln x). **[connu, de mémoire]** La garantie n'est utile que pour T proche de x.
- Conséquence : la formule brute est une loi, pas un algorithme. Pour arrondir à l'entier près il faut monter à une hauteur T de l'ordre de x / ln x (dernière table de cette section), plus cher qu'un crible.

### Illustration **[vérifié]** `analytique_formule.py`

Erreur sur π(x) avec N zéros (les termes π(x^(1/k)), k ≥ 2, sont pris exacts) :

| x | π(x) | N = 0 | N = 10 | N = 50 | N = 100 | N = 200 | N = 2000 |
|---|---|---|---|---|---|---|---|
| 10³ | 168 | +0,22 | +0,08 | −0,35 | −0,39 | −0,13 | −0,04 |
| 10⁴ | 1 229 | −1,65 | +0,86 | +1,07 | +0,62 | +0,81 | −0,18 |
| 10⁵ | 9 592 | −4,65 | −0,07 | −2,76 | −2,54 | −0,80 | +0,29 |
| 10⁶ | 78 498 | +29,74 | +18,90 | +6,21 | +3,70 | +3,20 | +2,23 |
| 10⁷ | 664 579 | +90,41 | +42,77 | +34,39 | +23,54 | +14,32 | +0,13 |
| 10⁸ | 5 761 455 | +95,63 | +54,83 | −16,30 | −46,70 | −16,66 | +1,39 |

Une valeur isolée fluctue. Moyenne quadratique sur 400 valeurs de x dans [X/2, X], observée / prédite :

| X | N = 0 | N = 10 | N = 50 | N = 100 | N = 200 | N = 2000 |
|---|---|---|---|---|---|---|
| 10⁴ | 1,97 / 2,09 | 1,48 / 1,34 | 0,92 / 0,93 | 0,76 / 0,77 | 0,58 / 0,62 | 0,29 / 0,29 |
| 10⁶ | 13,5 / 13,8 | 7,8 / 8,9 | 6,1 / 6,1 | 5,1 / 5,1 | 4,0 / 4,1 | 1,97 / 1,90 |
| 10⁸ | 87,7 / 102,7 | 64,5 / 66,0 | 47,2 / 45,6 | 38,0 / 37,7 | 33,0 / 30,7 | 14,6 / 14,2 |

Prédiction **[heuristique]** (phases γ ln x indépendantes) :

    écart-type ≈ (√x / ln x) · √(2 · Σ_{γ > T} 1/(¼ + γ²)) ≈ (√x / ln x) · √((ln(T/2π) + 1) / (π T))

- Elle tombe juste : rapport observé / prédit entre 0,84 et 1,10 sur les 26 cases contrôlées (celles où x/T ≥ 100 ; en dessous la fenêtre ne contient presque plus de premiers et le modèle ne s'applique plus).
- N = 0 : l'erreur de li (ou de R) est 0,21 · √x / ln x. C'est le « x^(1/2) » attendu.
- Le gain est lent : en 1/√T. Deux cents zéros divisent l'erreur par 3 ; deux mille, par 7.
- À x fixé, les zéros utiles sont ceux de hauteur ≤ x : au-delà, l'onde oscille plus vite que l'écart entre deux entiers.

Hauteur nécessaire pour un écart-type ¼ par troncature brutale (même prédiction, extrapolée : **[heuristique]**) :

| x | T | x/T |
|---|---|---|
| 10⁶ | 3,2 · 10⁵ | 3,2 |
| 10¹² | 1,7 · 10¹¹ | 6,0 |
| 10²⁰ | 1,0 · 10¹⁹ | 9,7 |

Soit x/T ≈ 0,2 ln x : il faut résoudre une fraction de l'écart moyen entre deux premiers.

---

## 3. La version calculable : Lagarias–Odlyzko

### Principe **[connu]**

On ne demande pas aux zéros un saut net en x. On leur demande un compte **lissé** :

    Π*(x) = Σ_{p^k} (1/k) · Φ(p^k / x)

où Φ vaut 1 loin en dessous de x, 0 loin au-dessus, et passe de l'un à l'autre sur une largeur W = λx. Alors :

1. **Côté zéros.** Π*(x) = (terme principal) − Σ_ρ Z(ρ), et le poids du zéro ρ décroît vite dès que γ dépasse 1/λ = x/W. On tronque à T ≈ c · x/W, avec une erreur prouvablement petite. Cette somme-là converge absolument.
2. **Côté fenêtre.** π(x) = Π*(x) − Σ_{p^k dans la fenêtre} (1/k)(Φ(p^k/x) − [p^k ≤ x]) − (termes en √x). Il faut la liste exacte des premiers dans une fenêtre de largeur quelques W autour de x.

Variantes **[connu, de mémoire pour les détails]** :

| auteurs | noyau | côté zéros | résultat |
|---|---|---|---|
| Lagarias–Odlyzko 1987 | à support compact | intégrale de ζ′/ζ ou ln ζ sur une droite verticale | l'algorithme, sans programme |
| Galway 2004 (thèse) | gaussien en ln t | intégrale de contour | premiers essais |
| Büthe–Franke–Jost–Kleinjung 2010 | fonction de Logan | somme sur les zéros | π(10²⁴) sous RH, puis π(10²⁵) |
| Platt 2012 | gaussien | somme sur les zéros, arithmétique d'intervalles | π(10²⁴) sans hypothèse |

Deux façons de faire le côté zéros : sommer sur les zéros eux-mêmes (il faut les connaître tous jusqu'à T, à bonne précision, et savoir qu'il n'en manque pas), ou intégrer numériquement ln ζ sur une droite verticale jusqu'à la hauteur T (pas d'intégration ≈ 1/ln x, donc T ln x valeurs de ζ). Le coût est le même.

### Le mini-programme **[vérifié]** `analytique_fenetre.py`, partie A

Noyau gaussien Φ(t/x) = ½ erfc(ln(t/x) / (λ√2)). Avec lui :

    Z(ρ) = ∫_0^∞ x^(ρ−s) e^(λ²(ρ−s)²/2) / (ρ − s) ds,      |Z(ρ)| ≈ √x · e^(−λ²γ²/2) / (γ ln x)

2000 zéros (T = 2515, écrits en dur dans `analytique_zeros.py`), λ = 6,5/T :

| x | π(x) | zéros + fenêtre − π(x) | entiers examinés dans la fenêtre | zéros seuls − π(x) |
|---|---|---|---|---|
| 10⁵ | 9 592 | +6 · 10⁻¹¹ | 4 394 | −1,17 |
| 10⁶ | 78 498 | +1 · 10⁻¹⁰ | 43 936 | +5,41 |
| 10⁷ | 664 579 | +2 · 10⁻¹⁰ | 439 350 | +15,43 |
| 10⁸ | 5 761 455 | +7 · 10⁻⁹ | 4 393 492 | −5,22 |

Même résultat sur six autres x pris au hasard. **La méthode donne π(x) exactement.** Avec seulement 2000 zéros la fenêtre reste énorme (4 % de x) : ce n'est qu'une démonstration du mécanisme.

### Bilan des coûts

| terme | ce qu'il faut | coût |
|---|---|---|
| zéros jusqu'à T, un par un (Riemann–Siegel) | T ln T zéros, chacun demande quelques ζ(½+it) à t^(1/2) | T^(3/2) |
| zéros jusqu'à T, en bloc (Odlyzko–Schönhage) | évaluation groupée de ζ sur une grille, par transformée de Fourier rapide | T^(1+ε), mémoire T^(1/2+ε) |
| somme Σ Z(ρ) | une exponentielle par zéro | T ln T |
| fenêtre, par crible | premiers de base jusqu'à √x | W + √x |
| fenêtre, par tests de primalité | petit crible, puis un test par candidat (W / ln x candidats) | W · (ln x)^O(1), sans terme √x |
| termes π(x^(1/k)), k ≥ 2 | premiers jusqu'à √x | négligeable (x^(1/3) par nos programmes) |

Contrainte : T · W ≥ c · x (section 4).

- Avec Odlyzko–Schönhage : coût T^(1+ε) + W. Équilibre à T = W = √x. **Temps x^(1/2+ε), mémoire x^(1/4+ε).** **[connu, de mémoire]**
- Avec un ζ à la fois en t^a, peu de mémoire : coût T^(1+a) + x/T, soit x^((1+a)/(2+a)) :

| évaluation de ζ(½+it) | exposant a | état | π(x) en |
|---|---|---|---|
| Riemann–Siegel | 1/2 | classique | x^(3/5) **[connu]** (Lagarias–Odlyzko) |
| Hiary, deuxième méthode | 1/3 | publié (2011), programmé par Bober–Hiary | x^(4/7) ≈ x^0,571 **[papier]** |
| Hiary, troisième méthode | 4/13 | publié (2011) | x^(17/30) ≈ x^0,567 **[papier]** |
| groupée (Odlyzko–Schönhage) | 0 en moyenne | publié (1988) | x^(1/2) |

- **Le terme √x du crible n'est pas la barrière.** Les tests de primalité l'enlèvent (déterministes en temps polynomial : AKS ; plus rapides sous GRH ou avec certificat). Il reste T + W avec T · W ≥ x.
- Les améliorations de Hiary ne font que rapprocher la version « peu de mémoire » de 1/2. Elles ne descendent pas dessous : même gratuit, chaque zéro compte pour un.

Comparaison avec notre cadre : HKM donne aussi x^(1/2) (à des logarithmes près), par des moyens combinatoires. Les deux voies butent au même exposant, pour des raisons différentes.

---

## 4. Où est le mur √x : le principe d'incertitude

### L'argument

- Le poids du zéro ρ est la transformée de Mellin du noyau Φ, c'est-à-dire sa transformée de Fourier en la variable u = ln t.
- Φ fait sa transition sur une largeur λ = W/x en u. Sa transformée ne peut pas être concentrée sur moins de 1/λ. Donc les zéros comptent jusqu'à T ≈ 1/λ = x/W.
- T · W ≥ c · x, et coût ≥ T + W ≥ 2√(c x).

### Constante mesurée **[vérifié]** partie B

T = 2515 fixé, on resserre la fenêtre (λ = c/T). 40 valeurs de x dans [5·10⁷, 10⁸] :

| c = λT | erreur observée (moyenne quadratique) | erreur prédite | arrondis faux |
|---|---|---|---|
| 1 | 4,7 | 4,0 | 35 / 40 |
| 2 | 0,60 | 0,55 | 18 / 40 |
| 3 | 0,036 | 0,032 | 0 / 40 |
| 4 | 8 · 10⁻⁴ | 8 · 10⁻⁴ | 0 / 40 |
| 5 | 8 · 10⁻⁶ | 7 · 10⁻⁶ | 0 / 40 |

Il faut λT ≥ 3, et la fenêtre utile fait environ 6λx de large : **T · (largeur de fenêtre) ≈ 20 x** avec ce noyau. L'erreur décroît en e^(−c²/2) : un calcul certifié à 10²⁴ prend c ≈ 7.

### Statut

- **Théorème sur les noyaux** **[connu, de mémoire ; je n'ai pas vérifié la constante optimale]**. Si la fenêtre est bornée (Φ − saut à support dans |u| ≤ λ), la transformée est une fonction entière de type exponentiel λ. Elle ne peut pas tomber sous ε avant la hauteur ≈ ln(1/ε)/λ. Les noyaux optimaux sont connus (fonctions sphéroïdales, fonction de Logan utilisée par Büthe et al.). On ne gagne qu'une constante sur la gaussienne.
- Donc : **théorème pour toute méthode de la forme « T termes de zéros calculés un par un + W entiers de fenêtre examinés un par un »**.
- **Ce n'est pas une borne inférieure pour π(x).** Rien n'interdit de calculer la somme sur les zéros en bloc en moins de T opérations, ni de compter les premiers d'une fenêtre en moins de W opérations. La section 7 dit pourquoi on ne sait faire ni l'un ni l'autre.
- Ce n'est pas non plus une barrière d'information : π(x) est un seul entier, avec ½ log₂ x bits inconnus. Les zéros jusqu'à √x contiennent bien plus, mais on n'a pas besoin de les connaître ; nos méthodes combinatoires s'en passent.

---

## 5. Hybride avec une information modulaire

### L'idée

On saute la fenêtre. Les zéros jusqu'à T donnent le compte lissé Π*(x). L'erreur sur π(x) est alors le terme de fenêtre

    D(x) = Σ_p (Φ(p/x) − [p ≤ x]) − (sa valeur attendue)

Si l'on connaît π(x) mod m et si |D(x)| < m/2, on retrouve π(x). Coût : T ≈ c · x/W, sans terme W.

### Taille de D(x)

| cadre | borne ou estimation | état |
|---|---|---|
| modèle de Cramér (premiers indépendants) | écart-type √(0,234 · W / ln x) | **[heuristique]**, et **faux d'un facteur 1,3 à 2,2** aux tailles testées |
| modèle des zéros = Goldston–Montgomery | écart-type √(0,234 · W · ln(x/W)) / ln x | **[vérifié]** jusqu'à 10⁸ ; **[connu]** en moyenne sous RH + corrélation des paires (de mémoire) |
| loi de D(x) | gaussienne (conjecture de Montgomery–Soundararajan) | **[heuristique]** |
| sous RH seule | π(x+W) − π(x) = W/ln x + O(√x ln x) : rien pour W < √x | **[prouvé]** |
| sans hypothèse | 0 ≤ π(x+W) − π(x) ≤ 2W / ln W (Brun–Titchmarsh, Montgomery–Vaughan) | **[prouvé]** |

0,234 = (√2 − 1)/√π, constante du noyau gaussien **[vérifié]**.

Mesure **[vérifié]** partie C, 300 valeurs de x par ligne :

| X | W = λX | observé | Cramér | zéros | observé / Cramér | observé / zéros |
|---|---|---|---|---|---|---|
| 10⁶ | 10³ | 2,39 | 3,60 | 2,45 | 0,66 | 0,98 |
| 10⁷ | 10⁴ | 6,70 | 10,52 | 6,62 | 0,64 | 1,01 |
| 10⁷ | 10⁵ | 14,9 | 33,3 | 16,7 | 0,45 | 0,89 |
| 10⁸ | 10⁴ | 6,67 | 9,83 | 6,76 | 0,68 | 0,99 |
| 10⁸ | 10⁵ | 17,7 | 31,1 | 18,3 | 0,57 | 0,97 |
| 10⁸ | 10⁶ | 46,8 | 98,3 | 46,0 | 0,48 | 1,02 |

- La fluctuation est bien en √W, mais **plus petite que ne le dit Cramér**, d'un facteur √(ln(x/W) / ln x). Exemple : X = 10⁸, W = 10⁶ : 0,48² = 0,23 ; ln(x/W)/ln x = 0,25.
- Les premiers sont plus réguliers dans une grande fenêtre que des tirages indépendants. C'est le phénomène de Goldston–Montgomery.
- Contrôle croisé : à x = 10⁸, l'erreur « zéros seuls » calculée par les zéros (−5,22) coïncide avec la fluctuation des premiers calculée par le crible (−5,47 ; l'écart vient du pas de la grille).

### Le compromis

Avec la règle « m > 2 · k écarts-types » et T = c/λ :

    T ≈ 0,94 · c · k² · x · ln T / (m² ln² x)           [heuristique]

Pour c = 6,5 et k = 6 : **T ≈ 220 · x · ln T / (m² ln² x)**. Donc T ∝ x/m², à des logarithmes près.

- Égalité avec √x : m² ≈ 110 √x / ln x, soit **¼ log₂ x + ½ log₂(110 / ln x) bits**.
- Chaque facteur G gagné sur le coût demande ½ log₂ G bits de plus.
- Avec tous les bits inconnus sous RH (½ log₂ x + log₂ ln x − 3,7), T tombe à presque rien : c'est cohérent, li(x) suffit alors.

Table **[heuristique]** partie D :

| x | bits pour T = x^0,50 | pour x^0,45 | pour x^0,40 | pour x^(1/3) | bits inconnus sous RH | ¼ log₂ x |
|---|---|---|---|---|---|---|
| 10¹² | 10,8 | 11,7 | 12,6 | 13,8 | 21,1 | 10,0 |
| 10¹⁶ | 14,0 | 15,2 | 16,4 | 18,0 | 28,1 | 13,3 |
| 10²⁰ | 17,2 | 18,7 | 20,3 | 22,3 | 35,1 | 16,6 |
| 10²⁴ | 20,4 | 22,3 | 24,2 | 26,7 | 42,0 | 19,9 |
| 10³⁰ | 25,2 | 27,6 | 30,0 | 33,2 | 52,3 | 24,9 |

À x = 10²⁰, hauteur nécessaire selon le module :

| m | T | T / √x |
|---|---|---|
| 2 | ≈ 10²⁰ | 10¹⁰ |
| 2⁸ | 5 · 10¹⁵ | 5 · 10⁵ |
| 2¹⁶ | 5 · 10¹⁰ | 5 |
| 2¹⁷ | 1,2 · 10¹⁰ | 1,2 |
| 2²⁰ | 1,5 · 10⁸ | 0,015 |
| 2²⁴ | 4 · 10⁵ | 4 · 10⁻⁵ |

**L'estimation attendue (¼ log₂ x bits pour égaler √x) est confirmée**, avec la correction + 0,5 bit environ due aux constantes.

### Trois réserves

1. **Ce n'est pas une preuve du résultat.** D(x) dépasse 6 écarts-types avec une probabilité que personne ne sait borner. Le calcul hybride rendrait un π(x) probable, non certifié.
2. **Version prouvable : aucun gain** **[prouvé à partir de Brun–Titchmarsh]**. La seule borne sûre est 0 ≤ (premiers de la fenêtre) ≤ 2W′/ln W′, avec W′ la largeur totale. Pour T ≤ √x elle demande plus de bits que les ½ log₂ x + … inconnus sous RH (36,2 contre 35,1 à 10²⁰). Le script le contrôle sur les 20 cases.
3. **Nous n'avons pas ces bits.** Notre famille donne un bit de π(x), pas 17. Et il faut de vrais bits de π(x) : les parités par classe n'en sont pas.

### Dans l'autre sens : que vaut la parité pour un calcul analytique existant ?

- Le calcul complet (avec fenêtre) doit garantir une erreur totale < ½ pour arrondir. Avec la parité, < 1 suffit.
- L'erreur de troncature est en e^(−c²/2), c = λT. Doubler la tolérance change c de 6,95 à 6,85 à 10²⁴ : **1,4 % de zéros en moins, ou 1,4 % de fenêtre en moins** **[papier]**. Un bit de précision en moins dans l'arithmétique.
- Avec les parités par classe : rien de plus, sauf à faire le calcul classe par classe (section 6).
- **Usage réel : contrôle.** Un calcul analytique à 10²⁵ est un très gros calcul (durée exacte non vérifiée) ; `parite.c` donne en 80 minutes un bit indépendant, par une méthode sans rapport. Il détecte une erreur une fois sur deux. Les rapports précédents l'ont fait : parités conformes jusqu'à 10²⁵.

---

## 6. Parités de π(x; q, a) et fonctions L

Formule explicite pour une classe : π(x; q, a) fait intervenir les zéros des φ(q) fonctions L(s, χ) modulo q. **[prouvé]** Le calcul analytique de π(x; q, a) existe sur le même modèle **[connu, de mémoire]** : coût φ(q) fois plus de zéros.

Hybride par classe **[papier]** :

- On connaît la parité de chaque π(x; q, a). Elle ne lève l'ambiguïté que si la fluctuation par classe est inférieure à 1.
- Fluctuation par classe : W / (φ(q) ln x) premiers par classe dans la fenêtre. Il faut W ≲ φ(q) ln x.
- Zéros à calculer : φ(q) fonctions L, chacune jusqu'à x/W. Total ≥ φ(q) · x / W ≥ **x / ln x**, quel que soit q.
- C'est le cas m = 2 de la section 5, réparti sur φ(q) classes. On n'y gagne rien, et le coût des parités croît avec q.

Raison de fond, déjà dans `recherche-modulo.md` : les parités par classe sont des bits linéaires modulo 2 sur l'ensemble des premiers. L'hybride a besoin de bits de poids fort de π(x), ou de π(x) modulo un grand m. Aucune combinaison de bits modulo 2 ne fabrique un module plus grand que 2.

Seul usage que je vois : contrôler un calcul analytique de π(x; q, a), bit par bit.

---

## 7. Peut-on passer sous √x par l'analyse ?

### Ce qu'il faudrait

Si le côté zéros coûtait T^a et le côté fenêtre W^b, avec T · W = x, le total serait x^(ab/(a+b)). Aujourd'hui a = b = 1.

| hypothèse | coût de π(x) | état |
|---|---|---|
| a = 1, b = 1 | x^(1/2) | acquis |
| somme sur les zéros au prix d'un seul ζ par Riemann–Siegel (a = 1/2) | x^(1/3) | **[inconnu]**, aucune méthode |
| même chose au prix d'un ζ de Hiary (a = 1/3) | x^(1/4) | **[inconnu]** |
| compter les premiers d'une fenêtre W en W^b, b < 1 | x^(b/(1+b)) | **[inconnu]** ; c'est le même problème en plus court |

Ces lignes sont un cadre, pas un résultat. Je ne connais aucun travail qui obtienne a < 1.

### Piste 1 : la somme sur les zéros est une somme d'exponentielles

Σ_γ w(γ) · e^(iγ ln x). Les méthodes rapides pour ζ (Riemann–Siegel, Hiary) accélèrent Σ n^(−it) parce que la phase t · ln n est **lisse en n** : on la développe par blocs, on tombe sur des sommes de Gauss.

- Ici la phase est γ_n · ln x. Les zéros ne sont pas lisses : γ_n = (position moyenne) + (écart de l'ordre de l'espacement, d'allure aléatoire — statistiques GUE).
- Cet écart est multiplié par ln x. La phase est brouillée dès le premier ordre. Il faut chaque zéro à mieux que 1/ln x près.
- **Obstacle : pas de structure connue dans les écarts des zéros.** **[heuristique]**

### Piste 2 : l'intégrale de contour sans les zéros

π*(x) = (1/2πi) ∫ ln ζ(s) · x^s · Φ̂(s) ds sur une droite verticale, jusqu'à la hauteur T.

- C'est un coefficient de Fourier de ln ζ(σ + it), à la fréquence ln x. L'intégrande oscille : T ln x points.
- Si l'on développe ln ζ en série de Dirichlet et qu'on intègre terme à terme, on retrouve la somme sur les premiers. Cercle.
- Pour ζ on a mieux : l'équation fonctionnelle approchée donne ζ(½+it) par une somme de longueur √t. Si l'intégrande était ζ, ou ζ², ou ζ^k, on intégrerait terme à terme ces sommes courtes. **C'est exactement la sommation de Voronoï**, et c'est ce qui donne Σ τ en x^(1/3) et notre parité (2^ω vient de ζ²/ζ(2s)).
- Mais la formule explicite demande **ln ζ ou ζ′/ζ**. Ni l'un ni l'autre n'a de formule courte : 1/ζ = Σ μ(n) n^(−s), et calculer μ est aussi dur que le problème de départ.

**Nom de l'obstacle : le logarithme.** Les sommes de τ_k viennent de ζ^k, qui n'a qu'un pôle et pas de zéros visibles : elles se calculent vite. Les premiers viennent de ln ζ, dont les singularités sont les zéros : chaque zéro jusqu'à T doit être payé. La parité de π(x) échappe à cela parce que, modulo 4, 2^ω remplace le logarithme par un carré. C'est la même frontière que celle de `recherche-modulo.md`, section 5, vue de l'autre côté.

### Piste 3 : mieux lisser

Fermée. Le principe d'incertitude est un théorème ; les noyaux optimaux sont connus ; on ne gagne qu'une constante.

### Piste 4 : l'hybride de la section 5

Ouverte sur le papier seulement : il faudrait ¼ log₂ x bits de π(x) à coût inférieur à √x. Nous en avons un.

### Décompte honnête

- Meilleur cas imaginable par cette voie : x^(1/3), si la somme entière sur les zéros coûtait un seul ζ. Rien ne l'indique.
- Meilleur cas appuyé sur quelque chose : x^(1/2).
- Je n'ai trouvé aucune idée analytique qui gagne ne serait-ce qu'un facteur logarithmique de plus que les méthodes publiées.

---

## 8. Ce qui n'est pas vérifié

- **Sources citées de mémoire** : exposants de Lagarias–Odlyzko (1/2 et 1/4 ; 3/5 à mémoire réduite), Odlyzko–Schönhage, Galway, la forme R(x) − Σ R(x^ρ), le terme d'erreur de la formule tronquée, Goldston–Montgomery, Montgomery–Soundararajan, la constante 2 de Brun–Titchmarsh. Confirmé par une recherche rapide dans cette session : les exposants 2/5, 1/3, 4/13 de Hiary ; π(10²⁴) (Büthe et al. sous RH, Platt sans hypothèse) ; π(10²⁵) par Büthe et al.
- **Le principe d'incertitude comme théorème** : je donne l'énoncé qualitatif. Je n'ai pas vérifié la constante optimale ni relu la preuve.
- **Tout ce qui dépasse 1,25 · 10⁸** est extrapolé. La loi de fluctuation est contrôlée de 10⁶ à 10⁸ seulement, sur 300 valeurs par case, avec λ entre 10⁻⁴ et 10⁻².
- **La règle des 6 écarts-types** suppose une loi gaussienne pour D(x). Conjecture.
- **Les décomptes x^(4/7) et x^(17/30)** (Hiary dans Lagarias–Odlyzko à mémoire réduite) sont des calculs d'exposants de ma main. Je ne sais pas s'ils sont écrits quelque part ; ils sont sans intérêt pratique puisque la version groupée fait 1/2.
- **Le décompte par classes** (section 6) est fait à la main, sans programme.
- **La formule du mini-programme** : le terme Z(ρ) est calculé par une série asymptotique, au premier ordre en λ². L'accord à 10⁻⁸ avec π(x) sur dix valeurs la valide en pratique ; je n'ai pas borné l'erreur.
- Les zéros viennent de `mpmath.zetazero` (2000 valeurs). Contrôle : leur nombre suit la formule de Riemann–von Mangoldt, aucun ne manque. Je n'ai pas vérifié indépendamment leurs décimales, sauf γ₁ et γ₁₀₀ contre des valeurs connues de mémoire.

---

## 9. Fichiers

| fichier | contenu | durée |
|---|---|---|
| `rapports/scripts/analytique_zeros.py` | les 2000 premiers zéros en dur (13 décimales) ; lancé seul, contrôle la liste | 1 s |
| `rapports/scripts/analytique_formule.py` | formule explicite tronquée à N zéros, x = 10³ à 10⁸ ; erreur observée contre prédite | 3 s |
| `rapports/scripts/analytique_fenetre.py` | A : π(x) exact par zéros + fenêtre ; B : dualité T · W ; C : fluctuation sans fenêtre ; D : bits nécessaires | 6 s |

Chaque script se lance sans argument, affiche des lignes OK / ERREUR puis `BILAN : OK`. Ils demandent numpy (comme les scripts `gen_*.py`), pas mpmath. 3 + 6 + 13 contrôles, aucun échec.
