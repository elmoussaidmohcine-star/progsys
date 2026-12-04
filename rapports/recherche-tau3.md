# Recherche — Peut-on calculer Σ τ₃ sous √x ? (et donc π(x) mod 3)

Date : 4 décembre 2026
Objet : T₃(x) = #{(a, b, c) : abc ≤ x} en temps x^c avec c < 1/2 ; même question pour la somme à quatre variables dont dépend π(x) mod 4.
Suite de : `recherche-modulo.md` (section 4 et point ouvert n°1).

Notations : τ₃(n) = nombre de triplets (a, b, c) avec abc = n ; T₃(x) = Σ_{n ≤ x} τ₃(n) ; D(y) = Σ_{n ≤ y} τ(n) ; e(t) = exp(2πit) ; H = largeur de lissage ; M = longueur de la somme duale.

Étiquettes : **[prouvé]** (démonstration élémentaire donnée ou évidente), **[vérifié]** (contrôle numérique, script indiqué), **[papier]** (décompte de coût, ni démontré ni programmé), **[heuristique]**, **[inconnu]**.

---

## 1. Résultat principal

**Pour T₃ : oui sur le papier, non en pratique.** La méthode de l'article de Li (D(N) en N^(9/28)) se transpose à τ₃, et mon décompte donne

    T₃(x) en x^(13/27 + o(1)),   13/27 ≈ 0,4815   [papier]

soit un gain de x^(1/54) sur √x. Donc π(x) mod 3 en x^(13/27 + o(1)), sur le papier.

**Ce n'est pas un théorème.** C'est un décompte d'exposants. Il repose sur un article non relu par des pairs, dont l'auteur dit que le cœur vient d'un modèle de langage. Rien n'est programmé, ni par Li ni par moi. L'écart à 1/2 est mince (1/54), et les facteurs cachés dans le « o(1) » l'effacent à toute taille accessible (section 8).

**Pour π(x) mod 4 : non.** Il faut une somme à quatre variables. La même méthode y reste au-dessus de 9/16. Aucune route sous √x.

### Tableau des coûts de la route x^(13/27) pour T₃

| étape | quantité | exposant | état |
|---|---|---|---|
| fenêtre de lissage H | — | 13/27 ≈ 0,481 | choix |
| correction exacte : τ₃(n) pour \|n − x\| ≤ H | H factorisations, ou crible de Helfgott | 13/27 | [papier], méthodes connues |
| terme principal (résidu lissé) | quadrature | 0 | [papier], comme Li |
| longueur de la somme duale M = x²/H³ | — | 15/27 ≈ 0,556 | **[vérifié]** à x ≈ 10⁷ |
| lignes (a, b) de la somme duale, M^(2/3) | — | 10/27 ≈ 0,370 | [prouvé] |
| blocs de longueur K = x^(2/27) dans la variable c | M/K | 13/27 | [papier] |
| table partagée des moments (degré 4, coefficients 3 et 4 restreints) | K · K² · x^(5/27) · x^(2/27) | 13/27 | [papier] ; mécanisme **[vérifié]** sur exemples |
| blocs courts imposés par la courbure | x^(1/15) M^(11/15) | 64/135 ≈ 0,474 | [papier] |
| termes isolés | x^(1/4) | 0,25 | [papier] |
| mémoire | la table | 13/27 | [papier] |
| somme sur d pour π(x) mod 3 | Σ_d (x/d³)^(13/27) | 13/27 | [prouvé] (série convergente) |

**Maillon le plus faible.** L'étape « blocs + table partagée » : c'est elle qui fait passer une somme de x^(15/27) termes en x^(13/27) opérations. Elle est exactement celle de Li. Je l'ai contrôlée sur des blocs isolés (`tau3_blocs.py`), pas dans un algorithme complet. Si le décompte de Li est faux pour k = 2, le mien l'est pour k = 3.

Deuxième maillon faible : la formule de Voronoï lissée pour τ₃ avec **bornes explicites** du reste. Je l'ai vérifiée numériquement à 5·10⁻⁷ près (section 3.2), pas démontrée.

### Tableau des exposants

| problème | méthode | exposant | état |
|---|---|---|---|
| D(N) | enveloppe convexe | 1/3 | programmé (`parite.c`) |
| D(N) | Li, table sans restriction | 10/31 ≈ 0,3226 | prépublication ; arithmétique **[vérifiée]** |
| D(N) | Li, 4ᵉ coefficient restreint | 9/28 ≈ 0,3214 | prépublication ; arithmétique **[vérifiée]** |
| D(N) | plancher de la méthode (une ligne = un bloc au moins) | 1/4 | [prouvé] pour ce schéma |
| T₃(x) | plus petite variable fixée + enveloppe convexe | 5/9 ≈ 0,556 | programmé (`modulo_tau3.py`) |
| T₃(x) | idem avec D « à la Li » | 23/42 ≈ 0,548 | [papier], avec une lacune (section 5) |
| T₃(x) | hybride, limite θ → 1/4 | 1/2 | [papier] |
| T₃(x) | Voronoï terme à terme (H = M = √x) | 1/2 | [papier] |
| T₃(x) | Li transposé, degré 3, table sans restriction | 19/39 ≈ 0,4872 | [papier] |
| T₃(x) | Li transposé, degré 4, table sans restriction | 20/41 ≈ 0,4878 | [papier] |
| **T₃(x)** | **Li transposé, degré 4, coefficients 3 et 4 restreints** | **13/27 ≈ 0,4815** | **[papier]** |
| T₃(x) | plancher de la méthode (M^(2/3) lignes) | 4/9 ≈ 0,444 | [prouvé] pour ce schéma |
| T₄(x) | Voronoï terme à terme | 3/5 | [papier] |
| T₄(x) | Li transposé, blocs à une variable | ≈ 0,582 | [papier] |
| T₄(x) | plancher de la méthode | 9/16 = 0,5625 | [prouvé] pour ce schéma |

Tous les exposants [papier] de ce tableau sont recalculés par `tau3_exposants.py`. Ce script retrouve 10/31 et 9/28 pour k = 2 avec le même modèle, ce qui valide le modèle, pas l'algorithme.

Nouveauté : je ne sais pas si la transposition à τ₃ est déjà écrite quelque part. Je n'ai fait aucune recherche bibliographique. L'article de Li ne parle que de k = 2.

---

## 2. L'article de Li, lu en entier

Référence : Darren Li, *Computing the divisor summatory function in N^(9/28+o(1))*, arXiv 2609.29949v1, 15 pages. Non relu. Mention de l'auteur : « The core contribution is due to LLMs. We simplified the resulting proof. » Aucun programme, aucune expérience numérique dans le texte.

### 2.1 Ce qui est lissé

- Coordonnée racine : u(t) = (√N + Lt)², L = H/(4√N), t ∈ (−1, 1). Dans cette coordonnée la phase de Voronoï 4π√(mu) est **linéaire en t**.
- On moyenne D(u(t)) contre une densité η à support compact, de classe Gevrey 2 (η = exp(−1/(1−t²)) normalisée).
- S = ∫ η(t) D(u(t)) dt = Σ τ(n) v(n), où v vaut 1 avant N − H, 0 après N + H, et passe de 1 à 0 entre les deux.

### 2.2 La correction exacte près de N

**Elle n'est pas obtenue sans payer la fenêtre. Elle coûte H.**

- D(N) − S = Σ_{|n − N| ≤ H} τ(n)·(1_{n ≤ N} − v(n)). C'est une somme finie de 2H termes. **[prouvé]**
- Chaque τ(n) est obtenu en **factorisant n** (Lenstra–Pomerance, aléatoire, temps moyen sous-exponentiel, donc N^(o(1)) par entier).
- Le gain ne vient pas de là. Il vient de ce que H = N^(9/28) est **plus petit** que N^(1/3).
- Un crible ne convient pas : le meilleur crible par segments (Helfgott) demande une longueur N^(1/3). D'où la factorisation entier par entier, et le caractère aléatoire.

### 2.3 La somme duale

- Formule de Voronoï intégrée terme à terme. Noyau de Bessel remplacé par son terme principal de Hankel. Le reste total est < N^(−1/4)/4 (lemme 2).
- La moyenne en t donne une transformée de Fourier F de η. Décroissance de F en exp(−√|ξ|/16) (lemme 4). Coupure à M = 2³⁶·N·⌈log₂ N⌉⁴/H² (lemme 5).
- Il reste : Σ_{m ≤ M} τ(m) W(m) e(2√(Nm)), avec W lisse. Longueur M ≈ N/H². À H = N^(9/28) : M = N^(5/14) > H.

### 2.4 L'accélération de la somme duale

C'est le cœur.

1. τ(m) = Σ_{ab = m}. On somme sur a ≤ √M, puis sur b. Il y a √M lignes.
2. Chaque ligne est coupée en blocs b = B + k, 0 ≤ k < K.
3. Sur un bloc, la phase 2√(Na(B + Kt)) = Σ α_j t^j. On arrondit α_0, …, α_4 à des entiers q_j.
4. Le reste V(t) = phase − Σ q_j t^j est borné (< 32) si le coefficient 5 est petit. C'est la **condition de courbure** : 2²⁰·N·a·K¹⁰ ≤ B⁹.
5. Alors W·e(V) est analytique et borné près du bloc. On l'approche par un polynôme h de degré O(log² N) (interpolation de Tchebychev, lemme 7 et théorème 8).
6. Somme du bloc = Σ_r h_r · T_r(K ; q_1, …, q_4), avec T_r = Σ_k (k/K)^r e(Σ q_j (k/K)^j).
7. **T_r ne dépend de q_j que modulo K^j.** Tous les blocs de même longueur, quels que soient a et B, puisent dans une seule table.
8. La table a K^(1+2+3+4) = K¹⁰ clés. Elle se construit en temps proportionnel à sa taille : une transformée de Fourier rapide en q_1 pour chaque (q_2, q_3, q_4) (lemme 10).
9. Équilibre M/K = K¹⁰ : coût M^(10/11). Avec H = N^(10/31) : exposant 10/31.
10. Raffinement (section 6). Dans une couronne X ≤ ab < 2X, le coefficient α_4 est borné par √N·X^(−3/2)·K⁴. Pour X > N^(1/3) il n'occupe qu'une fraction C_X = √N·X^(−3/2) des K⁴ résidus. La table tombe à K⁶·C_X·K⁴. Coût N^(1/22) M^(17/22). Équilibre avec H : **9/28**.

À l'équilibre : H = N^(9/28), M = N^(5/14), K = N^(1/28), table = K⁹ = nombre de blocs = N^(9/28).

Le degré 3 ne suffit pas : les blocs courts imposés par la courbure coûtent trop (lemme 9).

### 2.5 Aléa et mémoire

- **Aléa** : uniquement dans la factorisation des 2H entiers. Le reste est déterministe. Le temps annoncé est une espérance.
- **Mémoire** : N^(9/28), la taille de la table. C'est beaucoup plus que la marche convexe (mémoire logarithmique).
- Un crible en N^(9/28) rendrait l'algorithme déterministe ; Li dit n'avoir fait aucun progrès là-dessus.

### 2.6 Ce que j'ai pu vérifier, et ce que je n'ai pas vérifié

| point | état |
|---|---|
| arithmétique des exposants (10/31, 9/28, 5/14, 1/28, 11/35, échec du degré 3) | **[vérifié]** : `tau3_exposants.py`, modèle indépendant, mêmes valeurs |
| formule duale lissée avec le seul terme de Hankel, reste < N^(−1/4)/4 | **[vérifié]** avec un lissage gaussien, 5 valeurs de N ≈ 10¹⁰ : reste ≤ 0,05·N^(−1/4) (`tau3_voronoi.py`) |
| périodicité des moments en q_j modulo K^j | **[prouvé]** (une ligne) |
| absorption de e(V) dans un polynôme de petit degré | **[vérifié]** sur des blocs isolés (`tau3_blocs.py`, phase de τ₃) |
| la condition de courbure est nécessaire | **[vérifié]** : hors condition, la reconstruction est fausse |
| lemmes 3 à 5 (densité Gevrey, coupure de la série) | lus ; plausibles ; pas refaits |
| lemme 9 et théorème 11 (décompte des blocs par couronne) | lus ; cohérents avec mon optimiseur ; pas redémontrés ligne à ligne |
| borne d'erreur de Hankel citée de la DLMF, constantes | non contrôlées ; la marge est large (0,14 pour 0,25) |
| algorithme complet | **non vérifié** : aucun programme n'existe |

**Ce qui me paraît solide.** L'idée de la table (points 3 à 8) est simple et juste. La réduction à une somme duale lisse est classique. Les exposants sont cohérents.

**Ce qui me paraît fragile.**

- Les constantes. La coupure contient 2³⁶·log₂⁴ N. Pour N = 10²⁰ cela fait M* ≈ 10¹⁸·N/H² : plus long que la somme directe. Le degré des polynômes est en log² N. L'article est **purement asymptotique**.
- « N^(o(1)) » cache la factorisation sous-exponentielle.
- Le texte est court et non relu. Une erreur dans le décompte des blocs ne se verrait qu'en programmant.
- Détail : la page de titre porte la date du 28 septembre 2026, le tampon arXiv celle du 24.

---

## 3. La même stratégie pour τ₃, pas à pas

### 3.1 Lissage

- Coordonnée racine cubique : u(t) = (x^(1/3) + Lt)³, L = H/(3x^(2/3)). La phase duale 6π(mu)^(1/3) est linéaire en t.
- S = ∫ η(t) T₃(u(t)) dt = Σ τ₃(n) v(n). **[prouvé]**
- T₃(x) − S = Σ_{|n − x| ≤ H} τ₃(n)·(1_{n ≤ x} − v(n)). **[prouvé]**

### 3.2 Formule duale

Par l'équation fonctionnelle de ζ³ :

    S = J + Σ_m τ₃(m)·[ c₁(m, u) cos(6π(mu)^(1/3)) + c₂(m) sin(6π(mu)^(1/3)) + … ]  (moyenné en t)

- J = moyenne de u·(½ ln²u + (3γ − 1) ln u + 3γ² − 3γ − 3γ₁ + 1), plus ζ(0)³ = −1/8.
- Terme dominant : c₁ = u^(1/3)/(π√3·m^(2/3)) (formule classique).
- Terme suivant : c₂ = B/m. **Différence avec k = 2** : ce terme n'est pas absolument sommable (Σ τ₃(m)/m diverge comme ln³). On ne peut pas le jeter comme Li jette le reste de Hankel. Il faut le garder dans le poids W. Cela ne coûte rien de plus : même phase, poids lisse.
- Les termes d'après sont en x^(−1/3) m^(−4/3) : sommables et négligeables.

Contrôle numérique (`tau3_voronoi.py`, 24 valeurs de x près de 10⁷, lissage gaussien d'écart-type 334 entiers, 2,7 millions de termes duaux) :

| contrôle | résultat |
|---|---|
| taille de la somme duale exacte S − J | écart quadratique 1049 |
| reste après le terme dominant | écart quadratique 0,030 ; maximum 0,067 |
| B ajusté sur 12 valeurs de x | −0,0065 ; composante en cosinus nulle à 10⁻⁴ près |
| valeur devinée B = −1/(9√3·π²) | rapport ajusté/deviné = 1,0000 |
| reste après deux termes, sur les 12 autres x | 4,8·10⁻⁷ |

**[vérifié]** : deux termes suffisent, à cette taille. **[non démontré]** : la valeur de B est devinée d'après l'ajustement ; une borne explicite et uniforme du reste est à écrire (développement asymptotique du noyau, classique mais pas fait ici).

### 3.3 Longueur de la somme duale

- La moyenne en t multiplie le terme m par F(3L·m^(1/3)), F transformée de Fourier de η.
- F est négligeable quand L·m^(1/3) dépasse une puissance de ln x. Donc M ≈ 1/L³ = 27x²/H³, à des facteurs logarithmiques près. **[papier]**

Contrôle (`tau3_voronoi.py`) : **[vérifié]**

| coupure | erreur (écart quadratique) |
|---|---|
| m ≤ 1,02·x²/H³ | 5·10⁻⁷ |
| 8 fois plus court | 1,2 |
| 64 fois plus court | 165 |
| H doublé, somme 8 fois plus courte | 1,5·10⁻⁶ |

La somme duale a donc bien besoin de ses x²/H³ termes. Pour H < √x elle est **plus longue que √x**. Tout l'enjeu est de la calculer plus vite que terme à terme.

### 3.4 Blocs

- τ₃(m) = Σ_{abc = m}. On ordonne a ≤ b ≤ c (multiplicités 6, 3, 1).
- Une ligne = un couple (a, b). Nombre de lignes : #{a ≤ b, ab² ≤ M} ≈ M^(2/3). **[prouvé]**
- Sur une ligne : somme sur c de W(abc)·e(3(xabc)^(1/3)). C'est une somme à **une** variable, de phase lisse. Le mécanisme de Li (points 3 à 8 de 2.4) s'applique mot pour mot : il ne dépend pas de k.
- Bloc c = B + k, k < K. Coefficient de t^j : α_j = P·binom(1/3, j)·(K/B)^j, avec P = 3(x·abB)^(1/3).

Contrôle (`tau3_blocs.py`, x = 10¹⁸) : **[vérifié]**

- Bloc a = 300, b = 500, B = 20 000, K = 200 : somme directe et somme par moments de table égales à 6·10⁻¹³ près.
- Six blocs aléatoires de longueur 256, autres x, a, b, B : écart ≤ 10⁻¹⁰.
- K = 4000 (courbure violée) : écart 99. Degré 3 : correct pour K = 100, faux pour K = 1000.

### 3.5 Décompte

Exposants en puissances de x. H = x^h, M = x^μ avec μ = 2 − 3h. Classe centrale a ≈ b ≈ c ≈ M^(1/3) (c'est la pire : P/B^j y est maximal).

- B = x^(μ/3), P = x^((1+μ)/3), K = x^κ.
- Le coefficient j prend min(K^j, 1 + P(K/B)^j) valeurs utiles (analogue de la section 6 de Li). **[vérifié]** sur un échantillon de 20 000 blocs d'une couronne : les coefficients 3 et 4 restent dans l'intervalle prévu (`tau3_blocs.py`).
- Nombre de blocs : M/K.

Équilibre blocs = table = H :

| grandeur | valeur | exposant |
|---|---|---|
| H | | 13/27 |
| M = x²/H³ | | 15/27 |
| B (classe centrale) | M^(1/3) | 5/27 |
| P | (xM)^(1/3) | 14/27 |
| K | | 2/27 |
| valeurs de q₁ | K | 2/27 |
| valeurs de q₂ | K² | 4/27 |
| valeurs de q₃ | P(K/B)³, restreint | 5/27 |
| valeurs de q₄ | P(K/B)⁴, restreint | 2/27 |
| coefficient 5 | P(K/B)⁵ < 1 : courbure respectée | −1/27 |
| **table** | produit | **13/27** |
| **blocs** | M/K | **13/27** |

Forme générale dans ce régime : coût dual x^(2/33)·M^(25/33) (pour k = 2, Li a N^(1/22)·M^(17/22)). Avec M = x²/H³ : H = x^(13/27). **[papier]**

Autres termes, tous plus petits : lignes M^(2/3) = x^(10/27) ; blocs courts dus à la courbure x^(1/15)·M^(11/15) = x^(64/135) ; termes isolés x^(1/4).

`tau3_exposants.py` refait ce décompte par recherche sur grille, sur toutes les classes (taille du produit, taille de la plus grande variable) et tous les K. Il trouve 0,4816. Avec un degré libre jusqu'à 12 : toujours 0,4816. **Dans ce modèle, 13/27 est l'optimum.**

### 3.6 Où cela pourrait casser

Je n'ai trouvé aucune étape qui casse. Les points non démontrés :

1. Le décompte de Li lui-même (section 2.6).
2. Les bornes explicites pour le noyau de τ₃ (section 3.2).
3. L'analogue du lemme 7 : W(ab(B + Kt)) prolongé dans le plan complexe. Il contient m^(1/3) au lieu de √m ; analytique dans le demi-plan droit, même croissance. Pas d'obstacle visible. **[papier]**
4. La coupure : avec la densité Gevrey 2, F décroît en exp(−√ξ), donc M porte un facteur ln⁶ x (ln⁴ pour k = 2). Absorbé par o(1), désastreux en pratique.
5. Le modèle de l'optimiseur traite les classes non centrales de façon simplifiée (une seule longueur de bloc par classe). C'est le modèle qui redonne 9/28 pour k = 2.

Ce qui change vraiment de k = 2 à k = 3 : le nombre de lignes passe de √M à M^(2/3). Le plancher de la méthode passe de 1/4 à 4/9. Il reste sous 1/2 : c'est ce qui laisse une marge.

---

## 4. Le terme de fenêtre Σ_{x−H<n≤x+H} τ₃(n)·w(n)

Question posée : peut-on le calculer en moins de max(H, √x) ?

- **Il coûte H·x^(o(1))**, comme chez Li : on factorise chaque n de la fenêtre et on en tire τ₃(n). Si H < √x, c'est moins que √x. **[papier]**
- Pour k = 3 la situation est **meilleure** que pour k = 2. Ici H = x^(13/27) > x^(1/3). Le crible de Helfgott (segments de longueur x^(1/3) en temps quasi linéaire, d'après le texte de Li, page 8) s'applique. La correction devient **déterministe**, sans Lenstra–Pomerance. **[papier ; énoncé de Helfgott cité de seconde main]**
- En **moins de H** ? C'est un comptage de points entiers dans une couche mince x − H < abc ≤ x + H, avec un poids. Le faire en o(H) reviendrait au problème de départ à plus petite échelle. Je ne connais aucun moyen. **[inconnu]** Ce n'est pas nécessaire : le coût H est déjà le terme d'équilibre.

Un crible ordinaire (premiers jusqu'à √x) coûterait √x + H et annulerait tout le gain. Il faut la factorisation individuelle ou Helfgott.

---

## 5. Schémas hybrides : T₃ par des D(x/a)

### 5.1 Formule

Avec A = ⌊x^(1/3)⌋, tout triplet a une coordonnée ≤ A. Par inclusion-exclusion : **[prouvé]**

    T₃(x) = 3·N₁ − 3·N₂ + A³
    N₁ = Σ_{a ≤ A} D(x/a)
    N₂ = Σ_{a ≤ A} Σ_{b ≤ A} ⌊x/(ab)⌋

### 5.2 Exposant

Avec un algorithme pour D d'exposant θ :

    coût de N₁ = Σ_{a ≤ x^(1/3)} (x/a)^θ ≈ x^θ · x^((1−θ)/3) = x^((1+2θ)/3)     [prouvé]

L'exposant est θ + (1 − θ)/3 = (1 + 2θ)/3.

| θ | (1 + 2θ)/3 |
|---|---|
| 1/3 (enveloppe convexe) | 5/9 ≈ 0,556 |
| 9/28 (Li) | 23/42 ≈ 0,548 |
| 1/4 | 1/2 |
| 0 | 1/3 |

**c < 1/2 exige θ < 1/4.** **[prouvé]**

### 5.3 Deux obstacles

- **Le plancher de Li est exactement 1/4.** Sa somme duale a √M = √N/H lignes, et il paie H. Donc coût ≥ max(H, √N/H) ≥ N^(1/4). Aucune variante « blocs dans une variable » ne donne θ < 1/4. L'hybride plafonne donc **exactement à 1/2**. **[prouvé]** pour ce schéma.
- **N₂ n'est pas un D complet.** Σ_{b ≤ A} ⌊y/b⌋ est une somme d'hyperbole **partielle**. La marche convexe la fait en y^(1/3). La méthode de Li ne calcule que D(y) entier. Le 23/42 de `recherche-modulo.md` suppose ce point réglé ; il ne l'est pas. **[lacune]** Sans lui, N₂ reste à x^(5/9).

### 5.4 Traiter les D(x/a) par lots

- Un par un, avec une fenêtre H_a par valeur de a : coût H_a + √(x/a)/H_a au moins, optimum (x/a)^(1/4), total x^(1/2). Pas de gain. **[papier]**
- Partager la table entre les a : c'est déjà le cas (la table ne dépend que de K). Mais avec Σ_a H_a = x^h, le nombre total de lignes Σ_a √(M_a) vaut au moins x^(1−h), donc plus que x^h dès que h < 1/2. **[prouvé]** pour ce schéma.
- Blocs le long de a (les lignes deviennent les couples (m₁, m₂)) : le plancher redevient 4/9. Mais la somme duale totale a x^(5/3−2h) termes, contre x^(2−3h) pour la route directe. À h = 0,48 il faudrait des blocs de longueur x^(0,23) sur des lignes de longueur x^(1/3) ; la table des coefficients 1 à 4 pèse alors x^(0,83). Ne passe pas. **[papier]**
- **Le bon traitement par lots est la formule de Voronoï de ζ³ elle-même** : elle transforme les trois variables d'un coup, avec **une seule** fenêtre H au lieu d'une par valeur de a, et une somme duale bien plus courte. C'est la route de la section 3. Je ne vois pas d'autre façon d'exploiter la structure des points x/a.

**Verdict : l'hybride ne passe pas sous 1/2. La route directe (section 3) le remplace.**

---

## 6. Seulement le résidu modulo 9 ? Et la somme sur d ?

### 6.1 Modulo 9 au lieu de la valeur exacte

T₃(x) = 6·A₃ + 3·B₃ + C₃, avec A₃ = #{a < b < c, abc ≤ x}, B₃ = #{(a, c) : a ≠ c, a²c ≤ x}, C₃ = ⌊x^(1/3)⌋. **[prouvé]**

- T₃ mod 3 = ⌊x^(1/3)⌋ mod 3 : gratuit.
- B₃ = Σ_a ⌊x/a²⌋ − C₃ : coût x^(1/3).
- **T₃ mod 9 équivaut à A₃ mod 3.** Je ne vois aucun raccourci pour un nombre de triplets non ordonnés modulo 3. **[inconnu]**
- Une méthode analytique donne un réel. Elle ne « voit » pas un résidu. Seul gain : T₃ − C₃ − 3B₃ est multiple de 6, donc une erreur absolue < 3 suffit au lieu de < 1/2. C'est un facteur constant. **[prouvé]**
- Le lissage ne peut pas être relâché : la correction de fenêtre doit être exacte.

**Verdict : le résidu n'est pas plus facile que la valeur exacte, à ma connaissance.**

### 6.2 La somme Σ_d μ(d)·T₃(x/d³)

- Coût : Σ_d (x/d³)^c ≤ ζ(3c)·x^c dès que c > 1/3. Pour c = 13/27 : facteur ζ(13/9) ≈ 2,8. **Elle ne gêne pas.** **[prouvé]**
- **Elle n'aide pas non plus.** Traiter la somme d'un bloc, c'est sommer la fonction de série ζ³(s)/ζ(3s). La correction de fenêtre reste facile (factorisation). Mais la somme duale ferait intervenir 1/ζ(3s), donc les zéros de ζ. Pas de formule de Voronoï propre. **[heuristique]**
- Les grands d (x/d³ petit) se traitent par la méthode élémentaire.
- Aucune compensation entre les termes n'est connue.

---

## 7. La somme à quatre variables (π(x) mod 4)

Rappel (`recherche-modulo.md`, sections 3 et 5.1) : π(x) mod 4 demande une fonction L de degré multiple de 4, par exemple Σ 4^ω mod 16, donc T₄.

- Somme duale de ζ⁴ : longueur M = x³/H⁴. Terme à terme : H = M = x^(3/5).
- Pour H < √x il faut M > x. Somme de plus de x termes à faire en moins de √x.
- Blocs dans une variable : x^(3/4·(3−4h)) lignes au moins. Il faut 9/16 ≤ h. **Plancher 9/16 > 1/2.** **[prouvé]** pour ce schéma. Optimiseur : 0,582.
- Blocs dans deux variables : M^(1/2) lignes, plancher **exactement 1/2**. Pas de gain.
- Blocs dans trois variables : plancher 3/8, mais la table d'un polynôme à trois variables est énorme. Pour gagner il faut K ≥ x^(1/6) ; les seuls coefficients de degré 1 et 2 donnent déjà une table de x² entrées. **[papier]** Mort.
- Hybride T₄ = Σ_{a ≤ b petits} D(x/(ab)) : au moins x^(1/2) évaluations de D, quel que soit θ. **[papier]**
- Parité de P₂(x) directement (entiers à deux facteurs premiers) : rien de nouveau. **[inconnu]**

Règle générale pour τ_k avec des blocs à une variable : plancher ((k−1)/k)². Il est sous 1/2 pour k = 2 (1/4) et k = 3 (4/9) seulement.

**Verdict : aucune route sous √x pour π(x) mod 4.** Au mieux, T₄ passerait de 3/5 à 0,582 sur le papier.

---

## 8. Portée pratique : nulle aujourd'hui

- Gain théorique : x^(1/54). Pour x = 10²⁰ : facteur 2,3. Pour x = 10³⁰ : facteur 3,6.
- Facteurs perdus : ln⁶ x dans la longueur duale avec le lissage de Li (≈ 10¹⁰ pour x = 10²⁰) ; polynômes de degré ln² x par bloc ; une factorisation par entier de la fenêtre ; constante 2³⁶ dans la coupure de Li.
- Ordre de grandeur du point de croisement avec le seul facteur ln⁶ x : ln x ≈ 2600, soit x ≈ 10¹¹⁰⁰. **[heuristique]**
- Un lissage mieux choisi (gaussien tronqué) ramènerait le facteur logarithmique près de 1 : dans mon essai, 1,02·x²/H³ termes suffisent pour une erreur de 5·10⁻⁷. Même ainsi, à x = 10²⁰ : K = x^(2/27) ≈ 30, gain espéré inférieur à 3, avant les coûts fixes.
- Mémoire x^(13/27) : 4·10⁹ entrées de table pour x = 10²⁰.

**Pour le projet : la méthode en x^(5/9) de `modulo_tau3.py` reste la seule utilisable. π(x) mod 3 « sous √x » est un énoncé asymptotique sur le papier, pas un calcul faisable.**

---

## 9. Ce qui reste non vérifié ou ouvert

1. **L'article de Li** : non relu, cœur produit par un modèle de langage, jamais programmé. Tout le présent rapport en dépend.
2. **Le décompte 13/27** : sur le papier. Il faudrait écrire les analogues des lemmes 2, 5, 7, 9 et du théorème 11 pour k = 3.
3. **Le noyau de τ₃** : deux termes vérifiés numériquement à x ≈ 10⁷ ; coefficient B = −1/(9√3π²) deviné ; bornes explicites à démontrer.
4. **Un prototype** : même pour k = 2, programmer Li à petite taille (table de degré 4, K ≈ 16) serait le seul vrai test. Non fait ; estimé à plusieurs jours.
5. **Le crible de Helfgott** pour la fenêtre : cité de seconde main.
6. **N₂ dans le schéma hybride** : sommes d'hyperbole partielles par voie analytique. Inconnu. Corrige à la baisse la ligne 23/42 de `recherche-modulo.md`.
7. **π(x) mod 4** : toujours ouvert, sans piste.
8. **Bibliographie** : aucune recherche faite. Je ne sais pas si la transposition à τ₃ est connue.
9. **Mieux que 13/27 ?** Le plancher de la méthode est 4/9. Des blocs à deux variables ou un autre découpage pourraient s'en approcher. Non étudié.

---

## 10. Fichiers

| fichier | contenu | durée |
|---|---|---|
| `rapports/scripts/tau3_exposants.py` | optimiseur d'exposants : retrouve 10/31 et 9/28 (k = 2), donne 13/27 (k = 3), 0,582 (k = 4), formule de l'hybride | 25 s |
| `rapports/scripts/tau3_voronoi.py` | formule duale lissée pour τ et τ₃ contre le calcul exact ; longueur x²/H³ ; deuxième terme du noyau | 6 s |
| `rapports/scripts/tau3_blocs.py` | mécanisme de blocs et de table sur la phase 3(xabc)^(1/3) ; condition de courbure ; restriction des coefficients 3 et 4 | 1 s |

Chaque script se lance sans argument et affiche des lignes OK / ERREUR puis un bilan. Bilans obtenus : 17, 6 et 6 contrôles, 0 erreur. `tau3_voronoi.py` importe `modulo_tau3.py` (même dossier) et demande numpy.

Aucun fichier existant n'a été modifié.
