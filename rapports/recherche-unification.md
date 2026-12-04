# Recherche — Vue d'ensemble : pourquoi √x résiste, et ce qu'un algorithme sous √x devrait accomplir

Date : 4 décembre 2026
Objet : sortir du cadre construit jusqu'ici. Relier tous nos résultats (parité, classes, modulo 3, modulo 4, Hirsch–Kessler–Mendlovic, Meissel–Lehmer) à une seule identité. Localiser la barrière. Formuler des « lemmes cibles ».
Suite de : `recherche-modulo.md`, `recherche-generalisation.md`, `recherche-tau3.md`, rapports n°7 et n°8.

Notations.
- Π(x) = Σ_k π(x^(1/k))/k (fonction de Riemann). P₁(x) = nombre de puissances de premiers ≤ x. ω(n) = nombre de facteurs premiers distincts. J(x) = max de ω(n) pour n ≤ x (environ ln x / ln ln x).
- t_k(x) = nombre de k-uplets (n₁, …, n_k), tous ≥ 2, de produit ≤ x. T_k(x) = même chose avec n_i ≥ 1 (somme de τ_k).
- u_k(x) = nombre d'**ensembles** de k entiers ≥ 2, deux à deux premiers entre eux, de produit ≤ x.
- « y-rugueux » : sans facteur premier ≤ y. φ(x, y) = nombre de n ≤ x y-rugueux (1 compris).
- HKM = Hirsch–Kessler–Mendlovic. Exposant c : coût x^(c + o(1)).

Étiquettes : **[prouvé]** (démonstration élémentaire donnée), **[vérifié]** (contrôle numérique, script indiqué), **[papier]** (décompte de coût, ni démontré ni programmé), **[heuristique]**, **[inconnu]**.

---

## 1. Conclusion

**Tout ce que nous avons fait est la lecture d'un seul objet : le polynôme z ↦ Σ_{n ≤ x} z^ω(n), ou sa variante z ↦ Σ_{n ≤ x} τ_z(n). Compter les premiers, c'est calculer sa dérivée en z = 0. Nous ne savons l'évaluer à bas coût qu'en z = 1 et z = 2 (et z = 3 sur le papier). Or il est de degré J(x) ≈ ln x / ln ln x.**

L'image en dix lignes :

1. R_x(z) = Σ_{n ≤ x} z^ω(n) est un polynôme à coefficients entiers, de degré J(x). Son coefficient de z est P₁(x), donc π(x) à un terme facile près. **[prouvé]**
2. L'identité de Linnik est la formule « dérivée en 0 par différences finies » de ce polynôme. Elle demande les points z = 1, 2, …, jusqu'au degré. **[prouvé] [vérifié]**
3. La valeur en z entier est une somme d'hyperbole à z variables. z = 1 : gratuit. z = 2 : x^(3/7), c'est `parite.c`. z = 3 : x^(13/27) sur le papier. z ≥ 4 : rien sous x^(1/2).
4. **La parité de π(x) est la lecture 2-adique au premier ordre** : R_x(2) ≡ 1 + 2·R_x′(0) mod 4. Le nombre 2 est « 2-adiquement proche de 0 », donc un seul point suffit. **[prouvé]**
5. π(x) mod ℓ est la même lecture en z = ℓ : il faut le point z = ℓ, donc ℓ variables. π(x) mod 4 est le deuxième ordre en z = 2 : le coefficient de z² (les paires) apparaît. **[prouvé]**
6. π(x) entier demande la dérivée exacte. **Théorème (section 6) : aucune combinaison de moins de J(x) « degrés » ne donne les premiers, et J(x) degrés suffisent.** **[prouvé] [vérifié]**
7. On peut échanger le degré contre une torsion par μ sur une plage longue (nombres rugueux, Meissel–Lehmer, Vaughan, Heath-Brown). Le degré tombe à 1 ou 2, mais la torsion coûte alors au moins √x par tous les moyens connus. **[papier]**
8. La parité échappe aux deux coûts à la fois : degré 2, et torsion μ(d) sur une plage **courte** (d ≤ √x, par d²). C'est le seul cas connu.
9. √x est le point où « fenêtre H à corriger exactement » et « objet dual de taille x/H » s'équilibrent. Cette forme est commune à la méthode analytique, à HKM et à l'hyperbole. Passer dessous exige de calculer l'objet dual en moins d'opérations qu'il n'a de termes. On ne sait le faire que pour ζ² (Li) et, sur le papier, ζ³.
10. Un algorithme sous √x pour π(x) doit donc résoudre l'un des trois lemmes cibles de la section 8. Le plus petit pas nécessaire est connu : la parité du nombre de produits pq ≤ x.

### Tableau des exposants (détail en section 4)

| objet | meilleur exposant connu | état |
|---|---|---|
| R_x(1) = x | 0 | — |
| R_x(2), T₂ avec torsion par μ(d) sur d² | 3/7 ≈ 0,429 | programmé (`parite.c`) |
| T₂ seul | 1/3 ; 9/28 | programmé ; prépublication de Li |
| T₃, et π(x) mod 3 | 5/9 ; 1/2 ; 13/27 | programmé ; publié (HKM, par extension) ; [papier] |
| T₄, et π(x) mod 4 | 2/3 ; 1/2 | programmé ; [papier] ; plancher du schéma de Li : 9/16 |
| T_k, k ≥ 5, un par un | → 1 quand k grandit | [papier] |
| tous les k ≤ log₂ x ensemble, ou φ(x, √x) | 1/2 | publié (HKM) |
| π(x) | 1/2 | publié (Lagarias–Odlyzko ; HKM) |

### Ce qui est prouvé, sur le papier, inconnu

| affirmation | état |
|---|---|
| identité de Linnik, variante rugueuse, forme binomiale, forme « premiers entre eux » à coefficients entiers | **[prouvé]**, **[vérifié]** pour tout x ≤ 20 000 |
| l'identité 2^ω est la réduction modulo 2 de Linnik « premiers entre eux » | **[prouvé]**, **[vérifié]** |
| règle « modulo m, seuls restent les k avec m ∤ (k−1)! » | **[prouvé]**, **[vérifié]** |
| degré minimal exact J(x) pour toute combinaison de fonctions τ_a ∗ h, h portée par les entiers puissants | **[prouvé]**, **[vérifié]** aux seuils 30, 210, 2310, 30030 |
| Linnik rugueux à deux termes = formule de Meissel | **[prouvé]**, **[vérifié]** |
| coûts des T_k, compromis sur y, coût des torsions longues | **[papier]** |
| « √x = équilibre fenêtre / dual » comme explication commune | **[heuristique]** |
| existence d'un algorithme sous √x pour π(x) | **[inconnu]** ; aucune impossibilité n'est démontrée |

Je n'ai fait aucune recherche bibliographique. L'identité de Linnik et sa lecture comme dérivée de ζ^z sont classiques. La forme « premiers entre eux » à coefficients entiers, la règle des factorielles et le théorème du degré minimal sont élémentaires ; je ne sais pas s'ils sont écrits quelque part.

---

## 2. L'identité de Linnik

### 2.1 Énoncé et preuve

Posons f(n) = 1 si n ≥ 2, f(1) = 0. La puissance de convolution f^(∗k)(n) est le nombre de façons d'écrire n comme produit ordonné de k entiers ≥ 2. Elle est nulle dès que k dépasse le nombre de facteurs premiers de n, donc dès que 2^k > n.

**Identité.** Pour tout x ≥ 1 :

    Π(x) = Σ_{k ≥ 1} (−1)^(k+1)/k · t_k(x),        somme finie : k ≤ log₂ x.

**Preuve.** **[prouvé]** Pour s réel ≥ 2, la série de Dirichlet de f est ζ(s) − 1, et 0 < ζ(s) − 1 < 1. La série double Σ_k Σ_n f^(∗k)(n)·n^(−s)/k converge absolument (sa somme est −ln(2 − ζ(s))). On peut donc regrouper par n :

    Σ_n [ Σ_k (−1)^(k+1)/k · f^(∗k)(n) ] n^(−s) = ln(1 + (ζ(s) − 1)) = ln ζ(s) = Σ_p Σ_j p^(−js)/j.

La dernière égalité est le produit d'Euler. Par unicité des coefficients d'une série de Dirichlet, le crochet vaut 1/j si n = p^j et 0 sinon. On somme sur n ≤ x. ∎

**Variante rugueuse.** Soit f_y(n) = 1 si n ≥ 2 est y-rugueux, 0 sinon, et t_k^y(x) le nombre de k-uplets de tels entiers de produit ≤ x. Même preuve avec Π_{p > y} (1 − p^(−s))^(−1) à la place de ζ :

    Σ_{k ≥ 1} (−1)^(k+1)/k · t_k^y(x) = Σ_{p > y} Σ_{j : p^j ≤ x} 1/j,        somme finie : k < ln x / ln y.

C'est le lemme 21 de HKM (avec y = N^(1/t)). **[prouvé]**

### 2.2 Forme binomiale, et le polynôme

Comme 1 = δ + f, on a T_j(x) = Σ_k C(j, k)·t_k(x) (avec t₀ = 1), et inversement t_k = Σ_j (−1)^(k−j) C(k, j) T_j. En reportant, avec Σ_{k=j}^{K} C(k, j)/k = C(K, j)/j :

    Π(x) = −H_K + Σ_{j=1}^{K} (−1)^(j+1) · C(K, j)/j · T_j(x),      pour tout K ≥ log₂ x,   H_K = 1 + 1/2 + … + 1/K.     [prouvé]

Lecture. Posons P_x(z) = Σ_{k ≥ 0} C(z, k)·t_k(x) = Σ_{n ≤ x} τ_z(n). C'est un polynôme en z de degré ⌊log₂ x⌋.

| point | valeur de P_x |
|---|---|
| z = 0 | 1 |
| z = 1 | ⌊x⌋ |
| z = 2 | D(x), points sous l'hyperbole |
| z = j | T_j(x), hyperbole à j variables |
| z = −1 | M(x), fonction de Mertens |
| dérivée en z = 0 | Π(x) |

La dernière ligne vient de d/dz C(z, k) en 0 = (−1)^(k+1)/k. **L'identité de Linnik est la formule de dérivation numérique de Newton ; la forme binomiale est celle de Lagrange aux points 0, 1, …, K.** C'est ζ^z = exp(z·ln ζ) lu coefficient par coefficient.

### 2.3 Forme « premiers entre eux », à coefficients entiers

Le polynôme le plus commode est R_x(z) = Σ_{n ≤ x} z^ω(n) = Σ_j N_j(x)·z^j, où N_j(x) est le nombre de n ≤ x avec ω(n) = j. Il est à coefficients entiers, de degré J(x), et N₁ = P₁.

De z^m = Σ_k S(m, k)·z(z−1)…(z−k+1) (nombres de Stirling) on tire R_x(z) = Σ_k C(z, k)·k!·u_k(x), car k!·S(ω(n), k) est le nombre de façons d'écrire n comme produit ordonné de k entiers ≥ 2 deux à deux premiers entre eux. En dérivant en 0 :

    P₁(x) = Σ_{k ≥ 1} (−1)^(k+1) · (k−1)! · u_k(x),        somme finie : k ≤ J(x).      [prouvé]

Tout est entier. Pour k = 2 : u₂(x) = (F(x) − 2⌊x⌋ + 1)/2, où F(x) = Σ 2^ω(n) est exactement le nombre que calcule `parite.c`.

Passage de P₁ à π : P₁(x) = π(x) + π(√x) + π(x^(1/3)) + … ; les termes après le premier coûtent x^(1/4) au plus.

Variante sans les puissances : avec Q_a(x) = Σ_{n ≤ x} μ²(n)·a^ω(n) et g_a = (−1)^(a+1)·C(J, a)/a,

    π(x) = −H_J + Σ_{a=1}^{J} g_a · Q_a(x),        pour tout J ≥ J(x).      [prouvé]

(Sur les n sans facteur carré, Σ_a g_a·a^ω vaut 1 si ω = 1, H_J si ω = 0, et 0 si 2 ≤ ω ≤ J : c'est l'interpolation de Lagrange.)

### 2.4 Vérification

`linnik_identites.py`, 47 contrôles, arithmétique exacte (sauf 1e, en flottants), **tous les x ≤ 20 000** : **[vérifié]**

- 1a : Linnik ; t₂ et t₃ contre une énumération directe ; dernier k non nul = 14 = ⌊log₂ 20 000⌋.
- 1b : variante rugueuse pour y = 2, 3, 5, 7, 13, 27, 50, 141 ; le nombre de termes observé est celui prévu (9, 6, 5, 4, 3, 2, 2, 1).
- 1c : forme binomiale pour K = 14 et K = 16 ; T₂ et T₃ recalculés directement.
- 1d : P_x(−1) = M(x).
- 1e : identités de Heath-Brown et de Vaughan (section 5.2).
- 2a, 2b : forme entière ; u₂ et u₃ contre une énumération directe d'ensembles ; lien avec F.
- 2d : formule de Lagrange pour P₁ et pour π, J = 5 et J = 7. Avec J = 4 elle casse **exactement** en x = 2310 = 2·3·5·7·11.

---

## 3. Chaque résultat est une ombre de cette identité

### 3.1 La parité **[prouvé] [vérifié : 2c]**

Dans P₁ = u₁ − u₂ + 2u₃ − 6u₄ + 24u₅ − …, le coefficient (k−1)! est pair dès que k ≥ 3. Donc

    P₁(x) ≡ u₁(x) − u₂(x) = (⌊x⌋ − 1) − (F(x) − 2⌊x⌋ + 1)/2   (mod 2).

C'est, à la lettre, F(x) ≡ 1 + 2·P₁(x) mod 4. **Oui : l'identité 2^ω est la réduction modulo 2 de l'identité de Linnik « premiers entre eux ». Tous les termes k ≥ 3 meurent parce que (k−1)! est pair.**

Attention : ce n'est pas vrai de la forme ordinaire Σ (−1)^(k+1) t_k/k. Ses dénominateurs 1/k sont 2-adiquement grands pour k = 2, 4, 8, … ; elle ne se réduit pas modulo 2 terme à terme. Il faut la forme entière.

Autre façon de le dire : R_x(2) = Σ_j N_j·2^j ≡ 1 + 2N₁ mod 4. Développement de Taylor en 0, évalué en un point 2-adiquement petit.

### 3.2 Règle générale : quels termes survivent modulo m **[prouvé] [vérifié : 2c]**

Modulo m, le terme k disparaît dès que m divise (k−1)!. Il reste les k ≤ K(m), où K(m) est le plus petit K avec m | K!.

| module m | termes nécessaires | ce que nous avions trouvé |
|---|---|---|
| 2 | k ≤ 2 | parité par D(x) : `parite.c` |
| 3 | k ≤ 3 | π mod 3 ⟷ T₃ |
| 4 | k ≤ 4 | π mod 4 ⟷ somme à quatre variables |
| 8 | k ≤ 4 | (nouveau : pas besoin de k = 8) |
| 16 | k ≤ 6 | |
| ℓ premier | k ≤ ℓ | π mod ℓ ⟷ somme à ℓ variables |
| K! | k ≤ K | |

Le script confirme, sur x ≤ 20 000, que le dernier terme gardé est nécessaire pour m = 2, 3, 4, 5, 6, 8.

La règle retrouve tous nos « il faut ℓ variables pour le module ℓ ». Elle les précise : avec les termes k ≤ K on obtient P₁ modulo K!, soit log₂ K! bits, pas seulement les modules premiers ≤ K.

### 3.3 Les autres identités du dossier, dans ce langage

| résultat antérieur | lecture |
|---|---|
| F(x) ≡ 1 + 2P₁ + 4P₂ mod 8 (`recherche-modulo.md`, section 3) | R_x(2) au deuxième ordre : N₂ = P₂ apparaît. π mod 4 ⟺ parité de P₂. **[vérifié : 2e]** |
| Σ ℓ^ω ≡ 1 + ℓ·P₁ mod ℓ² | R_x(ℓ) au premier ordre ℓ-adique. **[vérifié : 2e]**, ℓ = 2, 3, 5, 7 |
| Σ_d μ(d) T₃(x/d³) ≡ 1 + 3 Σ_k k·π(x^(1/k)) mod 9 (Polymath4) | ζ^ℓ/ζ(ℓs) = exp(ℓ·Σ_p Σ_{ℓ ∤ a} p^(−as)/a) ≡ 1 + ℓ·Σ_{ℓ ∤ a} (1/a)·[p^a] mod ℓ² pour ℓ impair. Pour ℓ = 3, 1/a ≡ a. **[prouvé] [vérifié : 2f]**, ℓ = 3, 5 |
| parités par classe, matrice W des couples premiers entre eux (rapport n°8) | u₂ découpé selon les classes des deux facteurs : le terme k = 2 avec poids périodiques |
| bits « quadratiques » (paires de non-résidus) | coefficient N₂ restreint par un caractère : visible dans le terme k = 2 seulement quand le caractère annule les autres paires |
| obstruction de `recherche-modulo.md` 5.2 | le terme k = 2 ne peut pas porter l'information du terme k = 3 |
| HKM, lemme 1 | variante rugueuse, y = √x : un seul terme, t₁^y = φ(x, √x) − 1 |
| HKM, lemme 21 (variante à faible mémoire) | variante rugueuse, y = x^(1/t), termes k < t |
| Meissel, Lehmer | variante rugueuse, y ≥ x^(1/3) (deux termes) et y ≥ x^(1/4) (trois termes) : section 5 |
| Mertens | le même polynôme en z = −1 |

Pour ℓ = 2 dans la troisième ligne, le terme d'ordre 2 de l'exponentielle (2²/2! = 2) ne disparaît pas modulo 4 : il fournit les puissances paires p^(2a). C'est pourquoi la parité voit P₁ en entier, alors que le module 3 ne voit pas les cubes.

### 3.4 π(x) entier : combien de degrés ?

Trois décomptes (`linnik_obstruction.py`, O5 ; bits nécessaires repris de `recherche-modulo.md`, section 6, sous l'hypothèse de Riemann) :

| x | bits à trouver | restes chinois : plus grand module premier | forme entière : K avec K! > 2^bits | exact : J(x) | Linnik ordinaire : log₂ x |
|---|---|---|---|---|---|
| 10¹⁶ | 28 | 29 | 12 | 13 | 53 |
| 10²⁰ | 35 | 31 | 14 | 16 | 66 |
| 10²³ | 40 | 37 | 15 | 17 | 76 |
| 10⁵⁰ | 86 | 71 | 26 | 31 | 166 |

- La forme entière est la plus économe : à 10²⁰, degré 14 au lieu de 31. C'est une correction de `recherche-modulo.md` (section 6), qui ne comptait que les modules premiers.
- Cela ne change rien au verdict : il faut des sommes à 12 variables et plus, quand nous ne savons rien faire sous √x au-delà de 3.

**Pourquoi le degré doit grandir avec x.** Un entier n ≤ x peut avoir jusqu'à J(x) facteurs premiers. Pour annuler la contribution de tous les entiers composés, il faut un degré de liberté par valeur possible de ω(n). La section 6 en fait un théorème.

---

## 4. Coût de la somme à k variables, méthode par méthode

Coût de T_k(x) (donc de t_k, qui en est une combinaison). Exposants.

| k | élémentaire : 1 − 4/(3k) | Voronoï terme à terme : (k−1)/(k+1) | Li transposé | plancher du schéma de Li : ((k−1)/k)² | HKM |
|---|---|---|---|---|---|
| 1 | 0 | 0 | — | — | — |
| 2 | 1/3 (programmé) | 1/3 | 9/28 (prépublication, non relue) | 1/4 | 1/2 |
| 3 | 5/9 (programmé) | 1/2 | 13/27 **[papier]** | 4/9 | 1/2 |
| 4 | 2/3 (programmé) | 3/5 | ≈ 0,582 **[papier]** | 9/16 | 1/2 |
| 5 | 11/15 | 2/3 | non étudié | 16/25 | 1/2 |
| k grand | → 1 | → 1 | — | → 1 | 1/2 |
| tous les k ≤ log₂ x | — | — | — | — | 1/2 |

D'où viennent les colonnes.

- **Élémentaire.** On fixe les k − 2 plus petites variables et on compte les deux dernières par l'enveloppe convexe en y^(1/3). Le cas dominant est « toutes les variables ≈ x^(1/k) » : x^((k−2)/k) sommes de taille x^(2/k), soit x^(1 − 4/(3k)). **[papier]** ; conforme aux programmes pour k = 2, 3, 4. Je n'ai pas trouvé mieux par cette voie.
- **Voronoï.** Fenêtre H, somme duale de longueur x^(k−1)/H^k (`recherche-tau3.md`, 3.3, vérifié pour k = 3). Égalité en H = x^((k−1)/(k+1)). **[papier]**
- **Li transposé, et son plancher.** Repris de `recherche-tau3.md`. Le plancher est prouvé pour le schéma « blocs dans une variable », pas pour toute méthode. Il n'est sous 1/2 que pour k = 2 et k = 3. **[vérifié : `linnik_rugueux.py` R5 pour l'arithmétique]**
- **HKM.** Ce que l'article calcule réellement, relu dans le texte :
  - Version rapide (théorème 1 et 2) : **un seul terme**, k = 1 rugueux avec y = √N. Lemme 1 : Σ_{n ≤ N} (1 ∗ μ_{≤√N})(n) = π(N) − π(√N) + 1. La convolution est faite par transformée de Fourier rapide sur une échelle logarithmique de pas Δ, puis corrigée exactement sur un « intervalle critique » de largeur Δ·N. Coût 1/Δ + Δ·N, donc √N.
  - Version à faible mémoire (lemme 21, théorème 3) : y = N^(1/t), termes k < t de la série de ln ζ rugueuse (par exemple A − A∗A/2 pour t = 3). Temps N^(3/5)/M^(1/5) avec une mémoire M < √N : N^(8/15) pour M = N^(1/3) ; la formule rejoint √N quand M approche √N.
  - T_k pour k fixé, non rugueux, n'est pas énoncé dans l'article. La même machinerie le donne en √x (k convolutions du tableau de 1). **[papier]**
  - Donc « 1/2 pour tous les k à la fois » est exact au sens suivant : le coût de HKM ne dépend pas du degré, seulement de l'équilibre 1/Δ contre Δ·N.

**Conclusion du tableau.**

- Sous 1/2, un k à la fois : k = 2 (acquis), k = 3 (sur le papier, marge 1/54). **k ≥ 4 : aucun schéma connu n'a même un plancher sous 1/2.**
- Tous les k ensemble : 1/2, et pas mieux.
- π(x) entier demande k jusqu'à 12 au moins pour x = 10¹⁶ (section 3.4), et jusqu'à J(x) en général (section 6). Les méthodes « un k à la fois » y coûtent presque x.

Remarque sur les torsions. La parité ne calcule pas T₂ seul mais Σ_d μ(d)·D(x/d²). La somme sur d coûte : avec D en y^(1/3), Σ_{d ≤ √x} (x/d²)^(1/3) vaut déjà x^(1/2). C'est la table de Mertens qui ramène à 3/7 (rapport n°7). Pour k = 3 la torsion porte sur d³ et la série converge (`recherche-tau3.md`, 6.2). Une torsion portée par tous les entiers puissants, sans structure, coûterait √x. **[papier]**

---

## 5. Peut-on éviter les grands k ?

### 5.1 Par la rugosité : on retombe sur Meissel–Lehmer

Avec des facteurs y-rugueux, k < ln x / ln y.

| choix de y | termes | ce qu'il faut calculer | coût connu |
|---|---|---|---|
| y = 1 (aucune rugosité) | k ≤ log₂ x | t_k, tous | 1/2 (ensemble) ; → 1 (un par un) |
| y = (ln x)^A | k ≤ ln x / (A·ln ln x) | t_k^y ; torsion de Legendre à x^(1 − 1/A) termes | sous √x seulement si A < 2 : le degré reste ≈ ln x / (2 ln ln x) **[papier]** |
| x^(1/4) ≤ y < x^(1/3) | k ≤ 3 | φ(x, y), couples et triplets rugueux (Lehmer) | — |
| x^(1/3) ≤ y < x^(1/2) | k ≤ 2 | φ(x, y) et P₂(x, y) | combinatoire : max(x/y, y²), minimum 2/3 en y = x^(1/3) ; HKM : 1/2 |
| y ≥ x^(1/2) | k = 1 | φ(x, √x) | HKM : 1/2 |

**Deux termes = Meissel.** Pour x^(1/3) ≤ y < √x, un y-rugueux ≤ x/y est premier. Donc **[prouvé] [vérifié : `linnik_rugueux.py` R1, 30 couples (x, y), x ≤ 10⁶]** :

    t₁^y = φ(x, y) − 1
    t₂^y = Σ_{y < p ≤ x/y} (π(x/p) − π(y)) = 2·P₂(x, y) − (π(√x) − π(y)),     P₂(x, y) = #{y < p ≤ q, pq ≤ x}
    t₁^y − t₂^y/2 = (π(x) − π(y)) + (π(√x) − π(y))/2
    ⟹  π(x) = φ(x, y) − 1 + π(y) − P₂(x, y)       (formule de Meissel)

Trois termes : formule de Lehmer **[vérifié : R2]**.

**Le compromis exact.**

- P₂(x, y) par crible : il faut π(x/p) pour tous les p de (y, √x], donc un crible jusqu'à x/y. Coût x/y ≥ √x tant que y ≤ √x. **Jamais sous √x.** **[prouvé pour cette méthode] [vérifié : R5]**
- φ(x, y) par la voie combinatoire (Lagarias–Miller–Odlyzko, de mémoire) : crible jusqu'à x/y, et de l'ordre de y² feuilles spéciales. Total max(x/y, y²) : x^(2/3) en y = x^(1/3). **[papier]** On retrouve bien l'exposant classique.
- φ(x, y) par HKM : √x pour tout y. En prenant y = √x, P₂ disparaît. On retrouve 1/2.

**Un choix intermédiaire combiné à une méthode sous 1/3 pour les sommes à deux variables ? Non.** Raison précise :

- L'indicatrice des y-rugueux est 1 ∗ μ_y, où μ_y est μ restreinte aux entiers y-friables. Le comptage des couples rugueux est donc D tordu par μ_y ∗ μ_y :

      1 + 2t₁^y + t₂^y = Σ_d (μ_y ∗ μ_y)(d) · D(x/d)        [prouvé] [vérifié : R4]

- La torsion porte sur **tous** les d friables jusqu'à x, pas sur des carrés. Le nombre de termes de la somme de Legendre, mesuré (R3) :

  | x | y = x^(1/4) | y = x^(1/3) | y = x^(2/5) | √x |
  |---|---|---|---|---|
  | 10⁴ | 16 | 165 | 461 | 100 |
  | 10⁵ | 124 | 1 520 | 5 036 | 316 |
  | 10⁶ | 1 174 | 15 850 | 55 985 | 1 000 |

- Pour y ≥ x^(1/3) il y a plus de √x termes. **Même si D était gratuit (exposant 0), cette formule coûterait plus que √x.** Améliorer D de 1/3 à 9/28 ou à 0 ne sert à rien ici : le coût est dans la torsion.
- La voie combinatoire tronque la torsion (feuilles spéciales) ; elle paie alors x/y ou y².

**Le sous-problème exact à résoudre** pour passer sous 1/2 par cette voie : pour un même y dans [x^(1/3), x^(1/2−δ)], calculer **à la fois** φ(x, y) et P₂(x, y) en x^(1/2−δ). État : φ en x^(1/2) (HKM) ; P₂ en x/y > x^(1/2). Les deux sont ouverts. P₂ est un comptage de points à coordonnées **premières** sous une hyperbole ; sa parité est liée au deuxième bit de π(x).

Bilan : la rugosité ne supprime pas la difficulté, elle la déplace. Petit degré ⟺ longue torsion par μ.

### 5.2 Autres décompositions exactes

Les identités de Heath-Brown et de Vaughan sont écrites de mémoire, puis contrôlées numériquement pour tout n ≤ 2 000 (`linnik_identites.py`, 1e : K = 1, 2, 3, 4 et le cas z = 1). **[vérifié]** Les verdicts de coût sont **[papier]**.

| identité | forme | degré | torsion | verdict |
|---|---|---|---|---|
| Λ = μ ∗ ln | Σ_d μ(d)·L(x/d) | 1 (plus μ) | μ sur toute la plage [1, x] | coût de Mertens : 1/2 au mieux. Même avec M gratuit, l'hyperbole utilise 2√x arguments x/n **[papier]** |
| Linnik | Σ (−1)^(k+1) f^(∗k)/k | log₂ x | aucune | degré trop grand |
| Heath-Brown, paramètre K | Λ = Σ_{j ≤ K} (−1)^(j−1) C(K, j)·μ_{≤z}^(∗j) ∗ 1^(∗(j−1)) ∗ ln, valable pour n < (z+1)^K | jusqu'à 2K variables | μ tronquée à z = x^(1/K) | interpole entre les deux lignes précédentes : K = 1, z = x donne μ ∗ ln ; z = 1, K > log₂ x donne Linnik sous forme binomiale (version Λ). Degré 2K contre longueur x^(1/K) |
| Vaughan | Λ = Λ_{≤U} + μ_{≤V} ∗ ln − μ_{≤V} ∗ Λ_{≤U} ∗ 1 + μ_{>V} ∗ Λ_{>U} ∗ 1 | 2 à 3 | dernier terme : coefficients μ et Λ sur de longues plages | le terme bilinéaire, calculé exactement, est un P₂ ; c'est la structure de Meissel–Lehmer |
| Buchstab | φ(x, p_a) = φ(x, p_{a−1}) − φ(x/p_a, p_{a−1}) | arbre | — | c'est la récurrence de Legendre–Meissel–Lehmer |
| Selberg, Λ₂ = μ ∗ ln² = Λ·ln + Λ ∗ Λ | Σ_d μ(d)·L₂(x/d) | 1 (plus μ) | μ sur toute la plage | coûte Mertens, et **mélange premiers et paires** : même phénomène que F ≡ 1 + 2P₁ + 4P₂ |
| Λ_k = μ ∗ ln^k | — | — | idem | porté par ω ≤ k ; n'isole pas les premiers pour k ≥ 2 |

**Aucune ne réduit le comptage exact des premiers à des sommes de degré borné à coefficients bon marché.** Toutes échangent le degré contre la longueur d'une torsion par μ :

    (degré) × ln(longueur de la troncature de μ)  ≈  ln x      [heuristique ; exact pour Linnik, Heath-Brown, μ ∗ ln]

Dans une estimation analytique, les termes à coefficients μ sont **majorés**. Dans un calcul exact, il faut les **évaluer**, et c'est là que le coût se loge. Ces identités ont été conçues pour le premier usage.

### 5.3 Le rôle de μ : quelles fonctions passent sous √x par notre mécanisme

Le mécanisme de `parite.c` : f = (somme d'hyperbole à deux variables) ∗ h, avec h portée par des **carrés** et de sommes partielles calculables (μ(d) sur d ≤ √x, table de Mertens).

| série de Dirichlet de f | exemples | coût de Σ_{n ≤ x} f(n) | état |
|---|---|---|---|
| ζ(s)·(facteurs en 2s, 3s, …) | μ², entiers sans cube | 1/3 | publié (HKM, théorème 8) |
| ζ(s)²·(facteurs en 2s, …), ou L(s, χ₁)L(s, χ₂)·(…) | 2^ω, sommes par classe, W | 3/7 | programmé |
| ζ(s)³/ζ(3s) | lié à 3^ω | 13/27 | [papier] |
| ζ(s)^a, a ≥ 4 | 4^ω, τ₄ | ≥ 1/2 | rien de connu dessous |
| facteur 1/ζ(s) ou ln ζ(s) | μ, λ, Λ, 1_premier | 1/2 | publié (HKM) |

Caractérisation proposée **[papier]** : passent sous √x les fonctions dont la série est ζ(s)^a·G(s) avec a ∈ {0, 1, 2} (a = 3 sur le papier), des caractères étant permis, et G produit de ζ(js)^(b_j) pour j ≥ 2. Le facteur G est la torsion courte. Ce n'est pas un théorème de classification : seuls les cas du tableau sont établis.

**La fonction 1_premier n'est pas de cette forme, même par combinaison : c'est l'objet de la section suivante.**

---

## 6. Théorème du degré minimal

### 6.1 Énoncé

Pour a complexe, τ_a est la fonction de série ζ(s)^a (τ₀ = δ, τ₁ = 1, τ₂ = τ, τ₋₁ = μ). Un entier est *puissant* si tous ses exposants sont ≥ 2 (1 est puissant). Soit 𝓕_a l'ensemble des fonctions τ_a ∗ h, avec h quelconque portée par les entiers puissants. Exemples : 2^ω, τ(n²), μ², λ, ζ^a/ζ(as), toutes les fonctions de la section 5.3 sans caractère.

**Théorème.** Soit A un ensemble fini de nombres complexes, et x ≥ 2.

1. S'il existe une combinaison linéaire finie g de fonctions des 𝓕_a, a ∈ A, telle que g(n) = 1_premier(n) pour tout n **sans facteur carré** ≤ x, alors A contient au moins J(x) éléments non nuls.
2. Réciproquement, pour J = J(x), la combinaison g = −H_J·δ + Σ_{a=1}^{J} g_a·μ²·a^ω de la section 2.3 vaut 1_premier sur **tous** les n ≤ x.

**Le nombre minimal de degrés est exactement J(x) = max ω(n), n ≤ x.**

### 6.2 Preuve **[prouvé]**

Si n est sans facteur carré, son seul diviseur puissant est 1. Donc (τ_a ∗ h)(n) = h(1)·τ_a(n) = h(1)·a^ω(n) (avec 0⁰ = 1).

Une combinaison g vaut donc, sur les n sans facteur carré, G(ω(n)) avec G(j) = Σ_{a ∈ A} c_a·a^j. Il existe des n ≤ x sans facteur carré avec ω(n) = j pour chaque j de 0 à J = J(x) (les produits des j premiers nombres premiers). Les conditions sont :

    G(1) = 1,    G(j) = 0 pour j = 2, …, J.        (G(0) est libre si 0 ∈ A, grâce à δ.)

Notons A′ = A privé de 0, et v_a = (1, a, a², …, a^(J−1)). Les conditions s'écrivent Σ_{a ∈ A′} (c_a·a)·v_a = (1, 0, …, 0) = v₀. Si A′ a moins de J éléments, les vecteurs v₀ et v_a (a ∈ A′) sont au plus J vecteurs de Vandermonde à nœuds distincts dans un espace de dimension J : ils sont libres. Donc v₀ n'est pas combinaison des v_a. Contradiction. ∎ (point 1)

Point 2 : μ²·a^ω a pour série Π_p (1 + a·p^(−s)) = ζ(s)^a·(série portée par les puissants), donc appartient à 𝓕_a. Le reste est l'interpolation de Lagrange de la section 2.3. ∎

### 6.3 Extensions et limites

- **Caractères.** Pour des fonctions χ₁ ∗ … ∗ χ_a ∗ h (caractères de conducteur divisant q), la valeur en un premier p ≡ 1 mod q est a. L'argument s'applique aux n produits de premiers ≡ 1 mod q, donc dès que x dépasse le produit des J plus petits. **[prouvé]** (par Dirichlet, pour x assez grand).
- **Dilatations fixes.** Pour des fonctions n ↦ f(n/m), m dans un ensemble fini fixé : on se restreint aux n premiers à tous les m. Même conclusion. **[prouvé]**
- **Coefficients.** L'énoncé vaut à coefficients complexes, donc aussi entiers ou rationnels.
- **Ce que le théorème ne couvre pas :**
  - un nombre de termes qui grandit avec x par des dilatations générales x/d (torsion longue) : c'est Meissel–Lehmer, Vaughan, HKM. Avec h quelconque tout est possible : 1_premier = 1 ∗ (μ ∗ 1_premier).
  - des poids non multiplicatifs, par exemple ln n (Λ = μ ∗ ln, deux degrés seulement, mais μ long). Une extension à des poids n^c ou ln n à nombre de termes borné me paraît à portée ; je ne l'ai pas écrite. **[non démontré]**
  - une méthode qui ne serait pas une identité entre fonctions arithmétiques.

**Trichotomie.** Une formule exacte pour π(x) doit donc : (i) utiliser au moins J(x) degrés ; ou (ii) utiliser une torsion non portée par les puissants, c'est-à-dire longue ; ou (iii) sortir de la classe. Toutes les méthodes connues sont dans (i) ou (ii).

### 6.4 Vérification

`linnik_obstruction.py`, 14 contrôles, système linéaire exact sur les vraies fonctions : **[vérifié]**

| degrés | représentable jusqu'à | impossible à partir de |
|---|---|---|
| {1, 2} | 29 | 30 = 2·3·5 |
| {1, 2, 3} | 209 | 210 |
| {−1, 1, 2} (avec μ) | 209 | 210 |
| {−1, 1, 2, 3}, {−2, −1, 1, 2} | 2 309 | 2 310 |
| {1, 2, 3, 4, 5}, {−1, 1, 2, 3, 4} | 30 029 | 30 030 |

- Avec A = {1, …, J} la solution est unique et c'est celle de Lagrange (J = 2, 3, 4, 5).
- Quinze fonctions χ_i et χ_i ∗ χ_j, caractères réels modulo 12, n premiers à 6, x = 30 030 : 1_premier hors de l'espace.
- Quinze fonctions δ, 1, τ en n/m, m ∈ {1, 2, 3, 4, 6}, **tous** les n ≤ 3 000 : hors de l'espace.

Ajouter μ ne fait gagner qu'un degré, comme n'importe quel autre a.

---

## 7. Pourquoi √x

Trois décomptes, qui sont le même. **[heuristique]** pour l'unification ; chaque ligne est connue.

| méthode | « fenêtre » à corriger exactement | objet « dual » à calculer | équilibre |
|---|---|---|---|
| analytique (Lagarias–Odlyzko) | premiers à distance H de x | intégrale de ln ζ jusqu'à la hauteur x/H | √x |
| HKM | intervalle critique Δ·N | tableau de 1/Δ cases | √x |
| hyperbole de Dirichlet, Meissel–Lehmer | — | 2√x arguments distincts ⌊x/n⌋ | √x |
| T_k par Voronoï | H | somme duale x^(k−1)/H^k | (k−1)/(k+1) |

- La fenêtre n'est pas l'obstacle. Pour H < √x on teste la primalité de chaque entier de la fenêtre : coût H à des facteurs logarithmiques près (chez Li : factorisation).
- **L'obstacle est le côté dual.** Avec H = x^(1/2−δ), l'objet dual a x^(1/2+δ) termes. Il faut le calculer en x^(1/2−δ) opérations : moins d'opérations que de termes.
- Pour ζ^k, l'équation fonctionnelle raccourcit l'intégrale de hauteur T = x/H en une somme duale de longueur T^k/x. Pour k = 2 elle est courte (1/3), et sa phase 2√(Nm) est lisse en m : Li la compresse par blocs et table (9/28). Pour k = 3 elle a déjà la longueur √x à l'équilibre ; la compression gagne 1/54 sur le papier. Pour k ≥ 4 elle est plus longue que la hauteur.
- Pour ln ζ et 1/ζ il n'y a pas de somme duale lisse. La formule explicite donne Σ_ρ x^ρ/ρ : les phases γ·ln x dépendent des zéros, sans formule. Le mécanisme de Li (phase polynomiale sur un bloc, table commune) n'a pas de prise. Côté HKM, le tableau 1̄ ∗ μ̂ n'a pas de régularité connue.

Lecture par les degrés : la parité est sous √x parce qu'elle ne demande que k = 2, où la géométrie (convexité de l'hyperbole) fait le travail de compression. π(x) demande tous les degrés jusqu'à J(x), ou une torsion longue ; dans les deux cas l'objet dual n'a plus de structure exploitable connue.

Aucune borne inférieure n'est démontrée. Rien ici n'exclut un algorithme sous √x.

---

## 8. Lemmes cibles

Chaque énoncé, s'il était démontré, donnerait π(x) exact en x^(1/2−δ′). La suffisance est prouvée dans chaque cas (par l'identité indiquée).

### Lemme A — tous les degrés

> Calculer T_j(x) pour tous les j ≤ log₂ x en temps total x^(1/2−δ).
> Variante plus faible : Q_a(x) = Σ_{n ≤ x} μ²(n)·a^ω(n) pour a = 1, …, J(x).

- Suffit par la forme binomiale (2.2) ou par Lagrange (2.3). **[prouvé]**
- Par le théorème de la section 6, on ne peut pas demander moins de J(x) degrés sans torsion longue.
- Connu : j = 2 (1/3), j = 3 (13/27 sur le papier), tous ensemble (1/2).
- Difficulté : un par un, le coût tend vers x. Il faut une structure partagée entre les degrés, comme HKM, mais compressée.
- Demande plus que nécessaire : il donnerait tous les N_j(x), pas seulement N₁.

### Lemme B — deux termes rugueux (forme de Meissel)

> Pour un y dans [x^(1/3), x^(1/2−δ)], calculer φ(x, y) et P₂(x, y) = #{y < p ≤ q : pq ≤ x}, chacun en temps x^(1/2−δ).

- Suffit par π(x) = φ(x, y) − 1 + π(y) − P₂(x, y). **[prouvé] [vérifié]**
- Connu : φ en 1/2 (HKM), 2/3 (combinatoire) ; P₂ en x/y > x^(1/2).
- Difficulté : φ est D tordu par μ sur tous les entiers friables (plus de √x termes) ; P₂ est un comptage de couples de premiers sous une hyperbole, sans convexité utilisable.
- Variante à trois termes (Lehmer) pour y ≥ x^(1/4) : mêmes difficultés, plus P₃.

### Lemme C — compression du côté dual (le plus faible que je sache formuler)

> Soit v une coupure lisse valant 1 avant x − H et 0 après x + H, avec H = x^(1/2−δ). Calculer Σ_n κ(n)·v(n) (κ(p^j) = 1/j) à 1/4 près en temps x^(1/2−δ).

- Suffit : la différence avec Π(x) est une somme sur 2H entiers, corrigée par 2H tests de primalité. **[prouvé]**, à des facteurs logarithmiques près.
- Équivalent analytique : intégrer ln ζ(s) contre un noyau lisse jusqu'à la hauteur T ≈ x/H = x^(1/2+δ), en temps T^(1−c) pour un c > 0. Équivalent HKM : obtenir la somme utile d'une convolution à 1/Δ > √x cases en moins de 1/Δ opérations.
- Connu : T^(1+o(1)) (Odlyzko–Schönhage, cité de mémoire ; HKM). Pour ζ² à la place de ln ζ : c'est exactement ce que fait Li. Pour ζ³ : sur le papier.
- Difficulté : pas de phase lisse (section 7).
- C'est le lemme A vu du côté dual : ln ζ = Σ (−1)^(k+1)(ζ − 1)^k/k, et la longueur duale du terme k croît avec k.

### Premier échelon nécessaire

> Calculer la parité de P₂(x) = #{n ≤ x : ω(n) = 2} en temps x^(1/2−δ). De façon équivalente (les autres termes coûtent moins) : la parité de #{p < q : pq ≤ x}.

- **Nécessaire** : tout algorithme sous √x pour π(x) donne π(x) mod 4, donc cette parité, puisque F(x) mod 8 est déjà disponible en x^(3/7). **[prouvé]** (aux termes p^a·q^b près, estimés à x^(9/19) sur le papier dans `recherche-modulo.md`).
- C'est le terme k ≤ 4 de la forme entière, modulo 4 ; c'est aussi la parité du P₂ du lemme B, à des termes faciles près.
- Connu : rien sous 1/2. Obstruction prouvée pour la famille à deux variables (`recherche-generalisation.md`).
- Deuxième échelon du même type : T₃ sous 1/2 **démontré et programmé** (π mod 3).

Ordre de difficulté apparent : échelon mod 3 (piste sur le papier) < échelon mod 4 (aucune piste) < lemmes A, B, C.

---

## 9. Ce qui reste non vérifié ou ouvert

1. Tous les coûts **[papier]** des sections 4 et 5 : non programmés ici ; ceux qui viennent de Li héritent des réserves de `recherche-tau3.md`.
2. Le décompte max(x/y, y²) de la méthode combinatoire et la borne d'Odlyzko–Schönhage : cités de mémoire, non relus. Les identités de Vaughan et de Heath-Brown sont contrôlées numériquement, mais leurs coûts d'évaluation exacte sont des décomptes sur le papier.
3. L'extension du théorème de la section 6 aux poids ln n et n^c : non écrite.
4. La caractérisation de la section 5.3 : conjecturale au-delà des cas du tableau.
5. Le coût réel d'une torsion portée par les puissants pour a = 2 hors du cas μ(d) : non étudié.
6. Bibliographie : aucune recherche. Je ne sais pas si la forme entière (2.3), la règle des factorielles (3.2) ou le théorème (6.1) sont connus. Ils sont élémentaires.
7. Aucune borne inférieure. « √x résiste » décrit les méthodes connues, pas le problème.

---

## 10. Fichiers

| fichier | contenu | contrôles | durée |
|---|---|---|---|
| `rapports/scripts/linnik_identites.py` | Linnik, variante rugueuse, forme binomiale, forme entière, lectures modulo m et ℓ-adiques, tous les x ≤ 20 000 | 47 | 6 s |
| `rapports/scripts/linnik_rugueux.py` | Meissel et Lehmer comme Linnik rugueux, taille de la torsion de Legendre, couples rugueux par torsion de D, arithmétique des exposants | 7 | 1 s |
| `rapports/scripts/linnik_obstruction.py` | théorème du degré minimal sur les vraies fonctions, caractères, dilatations, tableau de la section 3.4 | 14 | 1 s |

Chaque script se lance sans argument et affiche des lignes OK / ERREUR puis `BILAN : OK`. Bilans obtenus : 47, 7 et 14 contrôles, 0 erreur.

Aucun fichier existant n'a été modifié.
