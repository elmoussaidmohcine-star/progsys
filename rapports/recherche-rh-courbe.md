# Recherche — RH démontrée : que sait-on de π(x) après moins de √x opérations ?

Date : 5 décembre 2026
Objet : la courbe « travail T ↦ incertitude sur π(x) », pour T de 1 à √x, en trois versions : garantie pour tout x, garantie pour presque tout x, typique. Puis ce que nos bits exacts sous √x (parité en x^(3/7), classes, paires) ajoutent à chacune.

Hypothèse de travail : l'hypothèse de Riemann pour ζ (notée RH) est annoncée démontrée en Lean et certifiée (Alpöge, 20–21 novembre 2026). Je la traite comme un théorème, **vérifié par machine, pas encore publié en revue**. « Sous RH » ci-dessous veut dire : théorème, sous cette réserve. Seule RH pour ζ sert ; aucune hypothèse sur les fonctions L.

Notations : L = ln x ; T = hauteur des zéros utilisés = travail ; λ = largeur relative du lissage ; W = λx ; θ défini par T = x^θ ; ρ = ½ + iγ.

Étiquettes : **[prouvé]** (théorème classique, ou démonstration donnée ici), **[connu]** (publié ; « de mémoire » si la source n'a pas été relue dans cette session), **[vérifié]** (contrôle numérique, script indiqué), **[dérivé ici]** (calcul de ma main, non relu par un tiers), **[heuristique]**, **[inconnu]**.

---

## 1. Résultat

**Avec RH pour théorème, la courbe garantie pour tout x reste plate jusqu'à √x. La courbe garantie pour presque tout x, elle, descend : après x^θ opérations, π(x) est connu à x^((1−θ)/2) près. C'est le seul énoncé nouveau, et il ne donne π(x) exact pour aucun x.**

Après T opérations (les zéros jusqu'à la hauteur T, sans corriger la fenêtre), l'incertitude sur π(x) est :

| version | incertitude après T = x^θ opérations, θ < ½ | exposant | état |
|---|---|---|---|
| (a) tout x | √x · ln x / (4π) valeurs : rien de mieux que li(x) | ½, plat | **[prouvé]** sous RH (Schoenfeld) ; aucune borne meilleure connue |
| (b) presque tout x | C · ε^(−1/2) · √(x/T) · (ln x)^(1/4), hors d'un ensemble de mesure εX dans [X, 2X] | (1 − θ)/2 | **[prouvé]** sous RH (Selberg 1943) ; constante publiée 202, constante plus fine **[dérivé ici]** |
| (c) typique | écart-type 0,48 · √(W · ln(x/W)) / ln x avec W = 6,5 x/T ; loi gaussienne | (1 − θ)/2 | **[heuristique]** ; **[vérifié]** jusqu'à 10¹⁸ dans ce rapport |

Les trois courbes tombent à zéro en T ≈ √x : là, on a le temps de cribler la fenêtre.

**Chiffre principal.** Après x^(3/7) opérations (le coût de notre bit de parité), nombre de valeurs de π(x) encore possibles :

| x | (a) tout x | (b) 99 % des x | (c) typique, ± 6 écarts-types | sans aucun calcul, (a) |
|---|---|---|---|---|
| 10¹⁶ | 2,9 · 10⁸ (28,1 bits) | 9 · 10⁵ (19,8 bits) | 5,5 · 10⁴ (15,7 bits) | 28,1 bits |
| 10²⁰ | 3,7 · 10¹⁰ (35,1 bits) | 1,3 · 10⁷ (23,6 bits) | 6,9 · 10⁵ (19,4 bits) | 35,1 bits |
| 10²⁴ | 4,4 · 10¹² (42,0 bits) | 1,8 · 10⁸ (27,4 bits) | 8,9 · 10⁶ (23,1 bits) | 42,0 bits |

- (a) : le calcul des zéros jusqu'à x^(3/7) **n'apporte rien de garanti**. Zéro bit.
- (b) : pour 99 % des x, il reste 19,8 / 23,6 / 27,4 bits au lieu de 23,5 / 29,8 / 36,2 sans zéros (même niveau de garantie). Gain : 4 à 9 bits, avec la constante dérivée ici.
- (c) : en pratique il reste 15,7 / 19,4 / 23,1 bits au lieu de 22,7 / 29,1 / 35,4. Gain : 7 à 12 bits, sans garantie.
- **Le bit de parité enlève exactement un bit dans chaque colonne.** En version (a), c'est le **seul** gain garanti connu sous √x : les zéros n'en donnent aucun, la parité en donne un.
- Les parités par classe et les bits de paires n'enlèvent rien de plus à π(x).

**Ce calcul des zéros à T = x^(3/7) n'est pas programmé chez nous.** Notre prototype s'arrête à 2000 zéros (T = 2515). Il faudrait les zéros, ou ζ sur une droite verticale, jusqu'à la hauteur x^(3/7) : 4 · 10⁸ à 10²⁰ (environ 10⁹ zéros), par la méthode d'Odlyzko–Schönhage ou à partir de tables publiques. Les nombres des colonnes (b) et (c) décrivent ce que ce calcul laisserait d'incertitude ; je l'ai mesuré sans zéros, par crible (section 5).

**Mesure (section 5).** J'ai mesuré la loi du terme de fenêtre D(x) à 10¹², 10¹⁴, 10¹⁶ et 10¹⁸, sur 23 configurations. Résumé :

- **Écart-type** : observé / prédit entre 0,94 et 1,06 sur les 18 cases de 100 points ou plus. Aucune dérive de 10¹² à 10¹⁸. Le rapport précédent s'arrêtait à 10⁸.
- **Loi** : gaussienne aussi loin qu'on peut voir. Sur les deux plus grosses cases (96 305 et 174 136 points) : aplatissement −0,01 ; 4,5 % des points au-delà de 2 écarts-types et 0,27 % au-delà de 3 (gaussienne : 4,55 % et 0,27 %) ; maximum 4,7 écarts-types (attendu : 4,4).
- **Borne (b)** dérivée ici : 8 à 12 fois l'écart-type observé.

**Peut-on en tirer π(x) exact, ou p_k exact ?** Non (section 8). L'énoncé (b) ne dit rien d'un x donné, et l'intervalle restant contient des centaines de milliers de valeurs ; un bit n'en choisit pas une.

---

## 2. Le cadre : ce que T opérations donnent

Rappel de `recherche-analytique.md`, sections 3 à 5.

- Avec les zéros jusqu'à la hauteur T, on calcule exactement un compte **lissé** : Π*(x) = Σ_p Φ(p/x), où Φ passe de 1 à 0 sur une largeur relative λ = c/T. Noyau gaussien : Φ(t/x) = ½ erfc(ln(t/x) / (λ√2)) ; c = 6,5 suffit en pratique.
- Sans la correction exacte de la fenêtre, l'erreur sur π(x) est le **terme de fenêtre** :

      D(x) = Σ_p (Φ(p/x) − [p ≤ x]) − ∫ (Φ(t/x) − [t ≤ x]) dt / ln t

- Toute la question est la taille de D(x). Deux écritures utiles.

**Par les premiers [prouvé]** (sommation d'Abel). Avec k la densité gaussienne d'écart-type λ :

    D(x) = ∫ k(u) · [ (π − li)(x e^u) − (π − li)(x) ] du

D(x) est la moyenne gaussienne des écarts « nombre de premiers entre x et x e^u, moins le nombre attendu ». Les intervalles sont de largeur **relative** : (x, x + δx] avec δ = e^u − 1 de l'ordre de λ. Pas de largeur fixe h.

**Par les zéros [prouvé]** (formule explicite ; la transformée de Mellin de Φ(t/x) − [t ≤ x] est x^s (e^(λ²s²/2) − 1)/s). Pour la version pondérée par ln p :

    D_ψ(x) = − Σ_ρ a_ρ · x^ρ + (négligeable),      a_ρ = (e^(λ²ρ²/2) − 1) / ρ

Les zéros bas (γ ≪ 1/λ) ont un poids presque nul : ils sont déjà dans Π*(x). Les zéros hauts (γ ≫ 1/λ) ont le poids 1/ρ : ce sont eux qui manquent. Et D(x) = D_ψ(x) / ln x, à un terme près qui est plus petit d'un facteur λ/ln x en moyenne quadratique (section 4).

**Lien travail–largeur.** T zéros ⇔ λ = 6,5/T ⇔ W = 6,5 x/T. La fenêtre complète (là où Φ diffère de 0 et de 1) fait environ 17 λx = 110 x/T.

Les puissances de premiers (p², p³, …) ne changent rien : leur contribution se calcule exactement en x^(1/3) au plus.

---

## 3. Version (a) : garanti pour tout x

### Énoncé

| travail | incertitude garantie sur π(x) | état |
|---|---|---|
| T = 1 (li seul) | 2 · √x ln x / (8π) valeurs | **[prouvé]** sous RH : Schoenfeld 1976, x ≥ 2657 |
| 1 < T ≤ √x, sans regarder la fenêtre | la même | constat : aucune borne connue ne fait mieux ; Brun–Titchmarsh contrôlé sur 12 cases, `rh_fenetre.py` C |
| T ≈ √x, avec la fenêtre criblée | 0 | Lagarias–Odlyzko |

**La courbe garantie est plate à √x · ln x / (4π) de T = 1 jusqu'à T ≈ √x, puis tombe à 0.**

### Pourquoi RH ne donne rien sur la fenêtre

- La fenêtre a une largeur totale W′ = 110 x/T. Il faut borner l'écart entre le nombre de ses premiers (pondérés) et le nombre attendu.
- **Sans hypothèse** : 0 ≤ π(y + W′) − π(y) ≤ 2W′ / ln W′ (Brun–Titchmarsh, forme de Montgomery–Vaughan). **[connu]** C'est de l'ordre de x^(1−θ), plus grand que √x pour θ < ½.
- **Sous RH** : π(y + h) − π(y) = h/ln y + O(√y ln y). **[prouvé]** L'erreur est en √x quelle que soit h. Pour h < √x elle dépasse le terme principal : RH ne dit plus rien, ni minoration ni majoration. La meilleure conséquence connue est « un premier dans tout intervalle de longueur c √x ln x » (Cramér 1920 ; c = 22/25 chez Carneiro–Milinovich–Soundararajan, **de mémoire**).
- Pour h > √x, RH dit quelque chose, mais avec une erreur √x ln x : celle de Schoenfeld. On retombe sur li(x).
- Par les zéros : |D_ψ(x)| ≤ √x Σ |a_ρ|, et Σ_{γ > 1/λ} 1/γ diverge. L'inégalité triangulaire ne donne rien. La somme ne converge que par compensation entre zéros, et RH ne dit rien de cette compensation.

Chiffres **[vérifié]** partie C : à T = x^(3/7), Brun–Titchmarsh laisse 33,5 bits à 10¹⁶, 40,8 à 10²⁰, 48,2 à 10²⁴, contre 28,1, 35,1 et 42,0 pour Schoenfeld. C'est la réserve n° 2 de `recherche-analytique.md`, section 5, maintenant sans condition.

### Précisions

- **« Aucune borne connue » n'est pas « aucune borne possible ».** Un théorème du type « sous RH, π(x + h) − π(x) = h/ln x + O(h^(1−δ)) pour h = x^(1/2−ε) » rendrait la courbe (a) décroissante. Il est conjecturé (c'est la version (c) en plus faible) et hors de portée : il dépasse RH.
- **Juste avant √x.** Les zéros donnent aussi le nombre exact de premiers de la fenêtre (différence de deux comptes lissés). On peut donc encadrer π(x) par deux comptes lissés décalés : largeur ≈ W′/ln x = 110 x/(T ln x). C'est mieux que Schoenfeld seulement pour T > 0,65 √x (à 10²⁰). Gain : moins d'un bit, et à ce prix on crible la fenêtre.

---

## 4. Version (b) : garanti pour presque tout x

### Le théorème de Selberg

**[connu]** Selberg 1943, sous RH. Énoncé relu dans cette session, tel que cité par Cully-Hugill et Dudek (J. Aust. Math. Soc. 2024, arXiv 2206.00433) :

    J(x, δ) = ∫_1^x |θ(y + δy) − θ(y) − δy|² dy ≪ δ x² ln² x          pour 1/x ≤ δ ≤ 1

- **Forme.** L'intervalle est (y, y + δy] : largeur **proportionnelle** à y, δ fixé. C'est exactement la forme dont D(x) a besoin (section 2). Aucune conversion vers une largeur fixe h n'est nécessaire.
- **Version explicite [connu]**, même article, Théorème 1 : pour x ≥ 10⁸ et 0 < δ ≤ 10⁻⁸, J(x, δ) < 202 · δ x² ln² x.
- **Raffinements [connu, de mémoire]**. Saffari–Vaughan 1977 : même borne avec ln²(2/δ) au lieu de ln² x (leur lemme 5, par la formule explicite et une moyenne), et passage à la largeur fixe : ∫_X^{2X} (ψ(x + h) − ψ(x) − h)² dx ≪ h X ln²(2X/h) (leur lemme 6). Goldston–Montgomery 1987 : sous RH, l'asymptotique J(x, δ) ~ ½ δ x² ln(1/δ), uniforme pour x^(−1+ε) ≤ δ ≤ x^(−ε), **équivaut** à la conjecture de corrélation des paires de zéros sous sa forme forte.
- Donc la vérité conjecturée a **un logarithme de moins** que la borne de Selberg. Ce logarithme est le prix de RH seule.

### Conséquence pour D(x)

**Proposition 1 [prouvé sous RH].** Pour 1/X ≤ λ ≤ ½ :

    (1/X) ∫_X^{2X} D(x)² dx ≤ C · λX                              (à partir de Selberg, énoncé relu)
    (1/X) ∫_X^{2X} D(x)² dx ≤ C · λX · ln²(2/λ) / ln² X          (forme de Saffari–Vaughan, de mémoire ; ou calcul direct plus bas)

La seconde est plus fine d'un facteur θ² environ en variance (ln(1/λ) ≈ θ ln X) ; la première suffit pour l'exposant.

Preuve, à partir de Selberg, en trois lignes.

1. D_θ(x) = ∫ k(u) Δ(x, u) du, avec Δ(x, u) = θ(x e^u) − θ(x) − x(e^u − 1). Pour u < 0, on pose y = x e^u : c'est −Δ(y, −u), et le changement de variable coûte un facteur e^|u|.
2. Inégalité de Minkowski : la norme quadratique de D_θ sur [1, X] est au plus ∫ k(u) ‖Δ(·, u)‖ du ≤ √(C′ λ) · X ln X · E|v|^(1/2), avec v gaussien réduit ; E|v|^(1/2) = 0,822. La queue gaussienne (|u| > 6λ) se borne trivialement.
3. Passage de θ à π, par parties : π(y) − π(x) − (li y − li x) = Δ/ln y + ∫_x^y Δ(x, ·) dt / (t ln² t). Le premier terme est D_θ/ln x à un facteur 1 + O(λ/ln x) près ; le second est plus petit d'un facteur λ/ln x. Minkowski de nouveau.

Avec la constante publiée 202 : **(1/X) ∫_X^{2X} D² ≤ 546 · λX**, pour X ≥ 10⁸ et 5λ ≤ 10⁻⁸. Soit une moyenne quadratique ≤ 23,4 √W. **[dérivé ici à partir du théorème publié]**

**Proposition 2 [prouvé sous RH].** Soit ε > 0. L'ensemble des x de [X, 2X] où

    |D(x)| > ε^(−1/2) · √(C λ X) · ln(2/λ) / ln X

est de mesure au plus εX. (Inégalité de Tchebychev.) « Presque tout x » au sens strict : on prend ε → 0 lentement.

### Constante plus fine [dérivé ici, non relu]

La constante 202 est très large pour notre usage : elle porte ln² x au lieu de ln²(1/λ), et le noyau gaussien se traite mieux directement. Calcul direct :

1. Sous RH, D_ψ(e^y) = −e^(y/2) S(y), S(y) = Σ_γ a_γ e^(iγy).
2. On majore l'indicatrice de [ln X, ln 2X], multipliée par e^(2(y − ln X)), par une gaussienne C(s) e^(−(y − Y)²/(2s²)), avec C(s) = exp((ℓ + 2s²)²/(2s²)), ℓ = ½ ln 2.
3. ∫ |S|² × gaussienne = s√(2π) Σ_{γ,γ′} a_γ ā_γ′ e^(i(γ−γ′)Y) e^(−s²(γ−γ′)²/2) ≤ s√(2π) Σ_γ |a_γ|² N_s(γ), où N_s(γ) = Σ_γ′ e^(−s²(γ−γ′)²/2) compte les zéros voisins de γ.
4. N_s(t) ≤ ln(t/2π) / (s√(2π)) + 2 R(t), où R borne le reste de la formule de Riemann–von Mangoldt : R(t) = 0,112 ln t + 0,278 ln ln t + 3,385 (Trudgian 2014 ; constantes lues dans un tableau d'un article postérieur, **original non relu**).
5. D'où (1/X) ∫_X^{2X} D_ψ² ≤ X · min_s C(s) · s√(2π) · 2 Σ_{γ>0} |a_γ|² N_s(γ). Puis D = D_ψ / ln x.

- C'est la preuve de Selberg dans la variante de Saffari–Vaughan (formule explicite), avec le noyau gaussien. **Le logarithme en trop vient de l'étape 3** : sur un intervalle [X, 2X], on ne sépare pas deux zéros distants de moins de 1/ln 2, et il y en a ln γ / 2π par unité.
- Valeur : la borne vaut **8 à 12 fois l'écart-type mesuré** (section 5), au lieu de 400 à 700 fois avec la constante 202.
- Contrôles **[vérifié]** partie A : N_s(γ) est sous sa majoration pour les zéros 51 à 1900 ; partie B : la borne est au-dessus de la moyenne quadratique observée dans toutes les cases.
- Je n'ai pas borné l'erreur des étapes numériques (somme sur 2000 zéros, puis intégrale avec la densité moyenne). À prendre comme une constante indicative, pas comme un énoncé certifié.

### Borne inférieure

Sous RH, la moyenne quadratique est aussi **minorée** par l'ordre conjecturé, c λX ln(1/λ) / ln² X (Goldston–Gonek 1990 pour la quantité côté zéros ; **de mémoire** pour la traduction côté premiers, domaine exact non vérifié). Donc l'exposant (1 − θ)/2 de la courbe (b) est le bon pour cette méthode : on ne peut pas espérer mieux « pour presque tout x » avec T zéros et sans fenêtre. La mesure de la section 5 le confirme.

### Remarque : le logarithme en trop disparaît sur une longue plage [esquisse, non relue]

Si l'on moyenne sur une plage multiplicative longue, x ∈ [X, X^(1+η)] avec la mesure dx/x, l'étape 3 ne compte plus que les zéros distants de moins de 1/(η ln X). Le théorème de Montgomery (sous RH, partie démontrée de la corrélation des paires) borne leur nombre en moyenne par une constante. La moyenne quadratique de D/√(λx) serait alors ≤ C · ln(1/λ)/ln² x : l'ordre de la version (c), à une constante près. Je n'ai pas rédigé la preuve. Portée pratique : un facteur 3 à 4 sur l'écart-type garanti.

---

## 5. Version (c) : typique. Mesure à grand x

### Prédiction [heuristique]

Si les phases γ ln x sont indépendantes (équivalent : Goldston–Montgomery ; il faut la partie **non démontrée** de la corrélation des paires, α = ln x / ln T > 1) :

    Var D(x) = (2x / ln² x) · Σ_{γ>0} |a_γ|² = 0,2337 · W · (ln(1/(2πλ)) + 1,202) / ln² x

- 0,2337 = (√2 − 1)/√π. La constante 1,202 est calculée dans `rh_fenetre.py`, partie A **[vérifié]** : accord à mieux que 2 % avec la somme sur les zéros pour λ ≤ 10⁻³.
- Loi conjecturée : gaussienne (Montgomery–Soundararajan 2004, **de mémoire**).

### Méthode de mesure

- D(x) ne dépend que des premiers à ± 5W de x. Aucun zéro n'est nécessaire : on crible.
- `rapports/c/fenetre.c` : crible segmenté d'une longue plage, qui rend le nombre de premiers par cellule. `rapports/scripts/rh_fenetre.py` : calcule D(x_j) en des points x_j espacés de W, avec au moins 32 cellules par largeur W.
- Une seule plage par x sert toutes les largeurs.
- Deux réglages de la largeur : c = 6,5 (λ = 6,5/T : celui où T zéros suffisent vraiment) et c = 1 (λ = 1/T, soit W = x/T). La loi ne dépend que de x et λ.
- Contrôles **[vérifié]** : total de chaque plage = π(fin) − π(début) par `lmo` ; résultat inchangé avec des cellules 4 fois plus fines ; crible comparé à un crible par divisions.

Plages criblées (version complète) :

| x | plage | premiers trouvés | contrôle `lmo` | durée du crible |
|---|---|---|---|---|
| 10¹² | [10¹², 2 · 10¹²] | 35 693 984 121 | conforme | 260 s |
| 10¹⁴ | [10¹⁴, 10¹⁴ + 2 · 10¹²] | 62 022 906 681 | conforme | 950 s |
| 10¹⁶ | [10¹⁶, 10¹⁶ + 2 · 10¹²] | 54 286 595 647 | conforme | 1 278 s |
| 10¹⁸ | [10¹⁸, 10¹⁸ + 2 · 10¹²] | 48 254 952 342 | conforme | 1 698 s |

Total : 7 · 10¹² entiers criblés, 70 minutes sur 4 cœurs.

### Résultats [vérifié] `rh_fenetre.py complet`, partie B

N = nombre de points x_j. σ(c) = prédiction. z = D/σ(c). « max attendu » = maximum de |z| pour N tirages gaussiens indépendants. Aplatissement = excès par rapport à 3. Corrélation = entre deux points voisins (distants de W).

| x | T = x^θ | c | W | N | écart-type | σ(c) | observé / σ(c) | aplatissement | max \|z\| | max attendu | au-delà de 2σ | au-delà de 3σ | corrélation | borne (b) / observé |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 10¹² | θ = 1/4 | 1,0 | 1,4 · 10⁹ | 679 | 1658 | 1636 | 1,00 | −0,19 | 2,98 | 3,18 | 4,42 % | 0,00 % | −0,10 | 8,0 |
| 10¹² | θ = 1/4 | 6,5 | 9,5 · 10⁹ | 93 | 3390 | 3510 | 0,95 | −0,55 | 2,62 | 2,55 | 2,15 % | 0,00 % | −0,33 | 7,7 |
| 10¹² | θ = 1/3 | 1,0 | 1,4 · 10⁸ | 6 917 | 613 | 604 | 1,01 | +0,03 | 3,65 | 3,80 | 4,71 % | 0,27 % | −0,15 | 8,7 |
| 10¹² | θ = 1/3 | 6,5 | 9,4 · 10⁸ | 1 052 | 1388 | 1363 | 1,01 | −0,15 | 3,24 | 3,30 | 4,09 % | 0,19 % | −0,13 | 8,1 |
| 10¹² | θ = 3/7 | 1,0 | 1,0 · 10⁷ | 96 305 | 187 | 185 | 1,00 | −0,01 | 4,72 | 4,41 | 4,51 % | 0,28 % | −0,15 | 9,5 |
| 10¹² | θ = 3/7 | 6,5 | 6,8 · 10⁷ | 14 803 | 433 | 431 | 1,00 | +0,01 | 4,47 | 3,98 | 4,55 % | 0,32 % | −0,15 | 9,0 |
| 10¹² | θ = 0,45 | 1,0 | 5,7 · 10⁶ | 174 136 | 142 | 141 | 1,00 | −0,01 | 4,44 | 4,54 | 4,59 % | 0,26 % | −0,15 | 9,7 |
| 10¹² | θ = 0,45 | 6,5 | 3,7 · 10⁷ | 26 773 | 333 | 331 | 1,00 | +0,04 | 4,59 | 4,12 | 4,55 % | 0,29 % | −0,15 | 9,1 |
| 10¹⁴ | θ = 1/4 | 1,0 | 3,2 · 10¹⁰ | 53 | 7309 | 7299 | 1,00 | +0,10 | 2,74 | 2,35 | 5,66 % | 0,00 % | −0,20 | 8,3 |
| 10¹⁴ | θ = 1/3 | 1,0 | 2,2 · 10⁹ | 909 | 2160 | 2223 | 0,97 | +0,32 | 4,16 | 3,26 | 4,84 % | 0,22 % | −0,12 | 9,3 |
| 10¹⁴ | θ = 1/3 | 6,5 | 1,4 · 10¹⁰ | 132 | 4790 | 5117 | 0,94 | −0,12 | 3,21 | 2,67 | 3,03 % | 0,76 % | −0,14 | 9,1 |
| 10¹⁴ | θ = 3/7 | 1,0 | 1,0 · 10⁸ | 19 794 | 552 | 547 | 1,01 | +0,02 | 3,95 | 4,05 | 4,56 % | 0,31 % | −0,16 | 9,8 |
| 10¹⁴ | θ = 3/7 | 6,5 | 6,6 · 10⁸ | 3 021 | 1300 | 1292 | 1,01 | +0,10 | 4,08 | 3,59 | 4,24 % | 0,43 % | −0,12 | 9,4 |
| 10¹⁴ | θ = 0,45 | 1,0 | 5,1 · 10⁷ | 39 805 | 399 | 397 | 1,00 | −0,04 | 4,41 | 4,21 | 4,42 % | 0,23 % | −0,14 | 10,0 |
| 10¹⁴ | θ = 0,45 | 6,5 | 3,3 · 10⁸ | 6 051 | 942 | 942 | 1,00 | +0,01 | 3,87 | 3,77 | 4,71 % | 0,31 % | −0,14 | 9,6 |
| 10¹⁶ | θ = 1/3 | 1,0 | 4,6 · 10¹⁰ | 34 | 8123 | 9647 | 0,84 | −0,31 | 2,32 | 2,18 | 8,82 % | 0,00 % | +0,01 | 11,3 |
| 10¹⁶ | θ = 3/7 | 1,0 | 1,4 · 10⁹ | 1 419 | 1865 | 1904 | 0,98 | −0,12 | 3,18 | 3,39 | 4,65 % | 0,14 % | −0,11 | 10,6 |
| 10¹⁶ | θ = 3/7 | 6,5 | 9,0 · 10⁹ | 214 | 4831 | 4545 | 1,06 | +0,93 | 3,40 | 2,83 | 4,67 % | 1,40 % | −0,19 | 9,3 |
| 10¹⁶ | θ = 0,45 | 1,0 | 6,3 · 10⁸ | 3 116 | 1329 | 1316 | 1,01 | −0,06 | 3,54 | 3,60 | 4,33 % | 0,22 % | −0,14 | 10,5 |
| 10¹⁶ | θ = 0,45 | 6,5 | 4,1 · 10⁹ | 481 | 3113 | 3152 | 0,99 | +0,17 | 3,40 | 3,08 | 4,78 % | 0,21 % | −0,18 | 10,3 |
| 10¹⁸ | θ = 3/7 | 1,0 | 1,9 · 10¹⁰ | 93 | 6422 | 6707 | 0,96 | −0,20 | 3,07 | 2,55 | 4,30 % | 1,08 % | −0,29 | 11,3 |
| 10¹⁸ | θ = 0,45 | 1,0 | 7,9 · 10⁹ | 241 | 4232 | 4412 | 0,96 | −0,10 | 3,33 | 2,87 | 3,73 % | 0,41 % | −0,10 | 11,5 |
| 10¹⁸ | θ = 0,45 | 6,5 | 5,2 · 10¹⁰ | 29 | 9966 | 10648 | 0,94 | +1,94 | 3,10 | 2,11 | 6,90 % | 3,45 % | −0,13 | 11,3 |

Lecture :

- **Le modèle des zéros donne le bon écart-type de 10¹² à 10¹⁸**, à 6 % près dès que N ≥ 100, pour W de 6 · 10⁶ à 2 · 10¹⁰. Les cases à N < 100 sont compatibles (erreur statistique 10 à 15 %).
- **La loi est gaussienne au niveau mesurable.** Aplatissement nul à 0,01 près sur les deux plus grosses cases ; proportions au-delà de 2 et 3 écarts-types conformes ; maximum conforme à celui de N tirages gaussiens (au plus 1 de plus que l'attendu, sur 23 cases).
- **Moyenne nulle** aux erreurs près : pas de biais.
- **Deux points distants de W sont anticorrélés** (−0,15). Normal : D(x) est une moyenne locale moins la valeur en x.
- **La borne (b) dérivée ici** vaut 8 à 12 fois l'observé, et ce facteur croît lentement avec x : c'est le logarithme en trop de Selberg (√(4,4 ln(1/λ)) attendu), plus les constantes.
- **La borne (b) publiée** (23,4 √W) vaudrait 400 à 700 fois l'observé. Ces cases sont d'ailleurs hors de son domaine (δ ≤ 10⁻⁸).
- **Cas du titre** (T = x^(3/7), c = 6,5) : écart-type 433 à 10¹², 1 300 à 10¹⁴, 4 831 à 10¹⁶. Prédit : 431, 1 292, 4 545. À 10¹⁸ ce cas demanderait 1,5 · 10¹² entiers par point : non mesuré ; les cases voisines (c = 1, et θ = 0,45) donnent 0,94 à 0,96.

### Ce que la mesure ne dit pas

- **La queue lointaine.** Avec N ≤ 174 136 points par case, on voit jusqu'à 4 écarts-types. La règle « ± 6 écarts-types » (probabilité 2 · 10⁻⁹ pour une gaussienne) est extrapolée.
- **Les cases à grande fenêtre.** T = x^(1/4) n'est mesuré qu'à 10¹² (et à 10¹⁴ avec c = 1, 53 points) ; T = x^(1/3) s'arrête à 10¹⁶ (34 points) ; à 10¹⁸, T = x^(3/7) n'est mesuré qu'avec c = 1 (93 points). Au-delà, chaque point demande plus de 10¹² entiers criblés.
- Les points voisins ne sont pas indépendants (corrélation −0,1 à −0,25) : les barres d'erreur sont un peu plus larges que 1/√(2N).

---

## 6. Table de synthèse

**[vérifié]** `rh_fenetre.py`, partie C. Nombre de valeurs de π(x) encore possibles, en bits (log₂), après T opérations, avec λ = 6,5/T.

- (a) tout x, sous RH : Schoenfeld (Brun–Titchmarsh est toujours pire ici).
- (b) 99 % des x de [x, 2x], sous RH : 2 × 10 × (borne en moyenne quadratique). Deux colonnes : constante publiée 202 (« hors » quand la fenêtre sort du domaine δ ≤ 10⁻⁸ de l'énoncé publié), et constante dérivée ici. Plafonnée par la valeur à T = 1.
- (c) typique : 12 σ. **Ce n'est pas une garantie.**
- T = 1 : aucun zéro ; (b) et (c) utilisent l'écart-type 0,215 √x / ln x de π(x) − R(x) (pour (b) : théorème de Cramér sous RH, si les zéros sont simples ; sinon la constante est plus grande).

| x | T | (a) tout x | Brun–Titchmarsh seul | (b) publié | (b) ici | (c) typique | σ(c) | valeurs (c) = 12 σ |
|---|---|---|---|---|---|---|---|---|
| 10¹⁶ | 1 (li ou R seul) | 28,1 | — | — | 23,5 | 22,7 | 5,8 · 10⁵ | 7,0 · 10⁶ |
| 10¹⁶ | x^(1/4) | 28,1 | 42,6 | hors | 23,5 | 20,0 | 8,7 · 10⁴ | 1,0 · 10⁶ |
| 10¹⁶ | x^(1/3) | 28,1 | 38,4 | hors | 21,9 | 18,0 | 2,2 · 10⁴ | 2,7 · 10⁵ |
| 10¹⁶ | **x^(3/7)** | 28,1 | 33,5 | hors | 19,8 | 15,7 | 4,5 · 10³ | 5,5 · 10⁴ |
| 10¹⁶ | x^0,45 | 28,1 | 32,4 | hors | 19,3 | 15,2 | 3,1 · 10³ | 3,8 · 10⁴ |
| 10²⁰ | 1 (li ou R seul) | 35,1 | — | — | 29,8 | 29,1 | 4,7 · 10⁷ | 5,6 · 10⁸ |
| 10²⁰ | x^(1/4) | 35,1 | 52,3 | hors | 28,7 | 24,9 | 2,5 · 10⁶ | 3,0 · 10⁷ |
| 10²⁰ | x^(1/3) | 35,1 | 46,9 | hors | 26,4 | 22,3 | 4,5 · 10⁵ | 5,3 · 10⁶ |
| 10²⁰ | **x^(3/7)** | 35,1 | 40,8 | hors | 23,6 | 19,4 | 5,8 · 10⁴ | 6,9 · 10⁵ |
| 10²⁰ | x^0,45 | 35,1 | 39,4 | hors | 22,9 | 18,7 | 3,6 · 10⁴ | 4,3 · 10⁵ |
| 10²⁴ | 1 (li ou R seul) | 42,0 | — | — | 36,2 | 35,4 | 3,9 · 10⁹ | 4,7 · 10¹⁰ |
| 10²⁴ | x^(1/4) | 42,0 | 62,1 | hors | 33,7 | 29,7 | 7,5 · 10⁷ | 9,0 · 10⁸ |
| 10²⁴ | x^(1/3) | 42,0 | 55,6 | hors | 30,8 | 26,7 | 8,9 · 10⁶ | 1,1 · 10⁸ |
| 10²⁴ | **x^(3/7)** | 42,0 | 48,2 | 33,0 | 27,4 | 23,1 | 7,4 · 10⁵ | 8,9 · 10⁶ |
| 10²⁴ | x^0,45 | 42,0 | 46,5 | 32,1 | 26,6 | 22,3 | 4,2 · 10⁵ | 5,0 · 10⁶ |

**Avec le bit de parité : un bit de moins dans chaque case.** Exemple à 10²⁰, T = x^(3/7) : (a) 35,1 → 34,1 bits ; (b) 23,6 → 22,6 ; (c) 19,4 → 18,4.

Lecture :

- **Colonne (a)** : identique sur toutes les lignes. Sous √x, le travail analytique n'achète rien de garanti.
- **Colonne (b)** : avec la constante dérivée ici, x^(3/7) opérations achètent 4 à 9 bits pour 99 % des x (par rapport à T = 1, même garantie). La constante publiée ne s'applique qu'à partir de 10²⁴ pour T = x^(3/7) (domaine δ ≤ 10⁻⁸) ; elle y laisse 33,0 bits, contre 27,4 avec la constante dérivée ici. L'exposant est le même ; seule la constante diffère.
- **Colonne (c)** : environ (2/7) log₂ x + 0,4 bits restent à T = x^(3/7), contre ½ log₂ x + log₂ ln x − 3,7 au départ.
- Pente du modèle (c) entre 10²⁰ et 10²⁴ : 0,368 / 0,325 / 0,277 pour θ = 1/4, 1/3, 3/7. C'est (1 − θ)/2 = 0,375 / 0,333 / 0,286, moins l'effet du logarithme.

---

## 7. Ce que RH démontrée change

### Ce qui devient un théorème

| énoncé | avant | maintenant |
|---|---|---|
| \|π(x) − li(x)\| < √x ln x / (8π), x ≥ 2657 | conditionnel | théorème (réserve : preuve machine) |
| un premier dans [x, x + c √x ln x] | conditionnel | théorème |
| moyenne quadratique de Selberg, propositions 1 et 2 | conditionnel | théorème |
| **théorème A ci-dessous** | conditionnel | théorème |
| la version (c) : variance exacte, loi gaussienne | conjecture | **toujours conjecture** (corrélation des paires, non impliquée par RH) |
| borne garantie pour tout x en dessous de √x | rien | **toujours rien** |

Sans RH, le mieux connu en moyenne était sans gain de puissance : J(x, δ) = o(δ²x³) pour δ ≥ x^(−5/6−ε), soit D(x) = o(W/ln x) pour presque tout x dès que W ≥ x^(1/6) (densité de zéros ; Zaccagnini, d'après la même source secondaire). Exposant 1 − θ, contre (1 − θ)/2 maintenant.

### Théorème A [prouvé sous RH ; dépendances ci-dessous]

> Soit 0 < θ < ½, X assez grand, T = X^θ. Il existe un algorithme qui, pour tout x de [X, 2X], calcule en temps T^(1+o(1)) = x^(θ+o(1)) un nombre P(x) tel que
>
>     mesure { x ∈ [X, 2X] : |π(x) − P(x)| > ε^(−1/2) · C · √(X/T) · (ln X)^(1/4) } ≤ εX      pour tout ε > 0.
>
> Autrement dit : **pour tout x sauf une proportion ε, on calcule en temps x^a un intervalle de longueur x^b · (ln x)^(1/4) · 2C/√ε qui contient π(x), avec b = (1 − a)/2, pour tout a < ½.**

| temps x^a | longueur de l'intervalle x^b |
|---|---|
| a = 0 | b = 1/2 (li(x) ; vrai pour tout x) |
| a = 1/4 | b = 3/8 |
| a = 1/3 | b = 1/3 |
| a = 3/7 | b = 2/7 |
| a → 1/2 | b → 1/4 |
| a = 1/2 | π(x) exact, pour tout x (Lagarias–Odlyzko) |

Preuve.

1. **Algorithme** : la moitié analytique de Lagarias–Odlyzko, sans la fenêtre. P(x) = Π*(x) − (terme régulier) − (puissances de premiers), avec le noyau gaussien de largeur λ = c/T, c = √(6 ln X). Π*(x) est une intégrale de ln ζ contre x^s e^(λ²s²/2)/s sur une droite verticale à droite de 1 (aucun zéro à localiser, donc aucune hypothèse de simplicité), tronquée à la hauteur T avec une erreur < 1/X (le facteur e^(−c²/2) = X⁻³ compense x^s). Les T ln X valeurs de ζ coûtent T^(1+o(1)) par Odlyzko–Schönhage. Cette partie est **sans hypothèse**.
2. **Erreur** : π(x) − P(x) = −D(x) + O(1/X).
3. **Taille** : propositions 1 et 2 (première forme), avec λ = c/T : √(λX) = √(X/T) · (6 ln X)^(1/4).

Dépendances exactes :

| ingrédient | rôle | état |
|---|---|---|
| RH pour ζ | étape 3 | théorème, vérifié par machine, non publié en revue |
| Selberg 1943 (ou Saffari–Vaughan, lemme 5) | étape 3 | **[connu]** ; énoncé relu dans une source secondaire |
| formule explicite, inégalités de Minkowski et de Tchebychev | étapes 2, 3 | **[prouvé]** |
| Lagarias–Odlyzko 1987, Odlyzko–Schönhage 1988 | étape 1, temps T^(1+o(1)) | **[connu, de mémoire]** |
| noyau gaussien dans cette méthode (Galway 2004) | étape 1, troncature | **[connu, de mémoire]** ; je n'ai pas refait l'analyse d'erreur |
| corrélation des paires, simplicité des zéros, GRH | — | **non utilisés** |

Ce que le théorème ne dit pas :

- **Rien sur un x donné.** L'ensemble exceptionnel n'est pas décrit. Savoir si x en fait partie revient à calculer D(x), donc à examiner la fenêtre.
- **Il n'est pas optimal en constante** : l'écart-type mesuré est 8 à 12 fois plus petit que la borne (le logarithme en trop), et Tchebychev est plus large qu'une queue gaussienne.
- **Il est optimal en exposant pour cette méthode** (borne inférieure de la section 4). Il ne dit rien d'autres méthodes.
- Il compte des x réels ; pour les x entiers c'est le même énoncé, Π* variant de moins de 1 entre deux entiers.

### Ce que cela change pour nous

- **Nouveau, et favorable à notre bit** : en version garantie pour tout x, le calcul analytique sous √x ne donne rien, et la parité donne un bit. C'était vrai sous RH ; c'est maintenant vrai tout court.
- **Nouveau, sans effet pratique** : le théorème A. Il décrit une incertitude ; il ne calcule pas π(x).
- **Inchangé** : le mur √x. RH borne chaque onde de la formule explicite ; elle ne dit pas comment les sommer plus vite, ni comment les ondes hautes se compensent pour un x donné.

---

## 8. « Presque tout x » plus la parité : pas de π(x) exact, pas de p_k exact

**Non, pour quatre raisons indépendantes.**

1. **Un énoncé en mesure ne certifie aucun x.** Le théorème A dit : π(x) ∈ I(x) sauf pour x dans un ensemble E de mesure ≤ εX. Pour un x donné, on ne sait pas si x ∈ E. Un résultat exact demande une borne valable pour ce x. La seule borne valable pour tout x est (a), qui ne voit pas le travail T.

2. **Même hors de E, il reste trop de valeurs.** L'intervalle I(x) a une longueur x^(2/7) à T = x^(3/7) : 10⁵ à 10⁶ valeurs à 10²⁰. La parité en retire la moitié. Pour conclure il faudrait |D(x)| < 1.

3. **|D(x)| < 1 est rare, et on ne sait pas le reconnaître.** La moyenne quadratique de D est minorée sous RH (section 4) : D n'est pas petit en général. Mesure **[vérifié]** partie B : la proportion des x avec |D(x)| < 1 est 0,8/σ, comme pour une gaussienne (0,575 % observé contre 0,561 % attendu à 10¹², θ = 0,45, c = 1, sur 174 136 points ; rapport entre 0,94 et 1,11 sur six cases). À 10²⁰ et T = x^(3/7) : un x sur 70 000 environ. Ces x existent, mais rien ne les signale : D(x) saute de −1 à chaque premier et remonte lentement, donc le voisinage de 0 n'a aucune marque visible sans la liste des premiers de la fenêtre.

4. **Plus de parités ne comble pas l'écart.** On peut calculer la parité de π(y) en d'autres points y de la fenêtre, x^(3/7) chacun. K parités donnent K bits **linéaires modulo 2** sur les premiers de la fenêtre. D(x) est une somme pondérée réelle de ces premiers. Pour la connaître à 1 près il faut localiser presque chaque premier : W/ln x premiers, ln W parités chacun par dichotomie. Coût : plus que W, donc plus que le crible. C'est l'argument de `recherche-analytique.md`, section 6, appliqué aux intervalles au lieu des classes.

**Pour p_k.** p_k est le plus petit x avec π(x) ≥ k. Une incertitude U sur π donne p_k à U ln x près : un intervalle de longueur x^(2/7) ln x pour presque tout k, après x^(3/7) opérations. Dans cet intervalle, `parite trouver` exhibe un premier certifié ; son rang est connu modulo 2 seulement. Pour le rang exact il faut π exact en un point : √x.

**Le seul pont connu** entre une incertitude et une valeur exacte est celui de `recherche-analytique.md`, section 5 : connaître π(x) modulo m avec m > 12 σ. À T = x^(3/7) il faut environ 19 bits à 10²⁰ ; nous en avons un, et `recherche-barrieres.md` (théorème D) explique pourquoi notre famille n'en donnera pas d'autre.

---

## 9. Ce que nos bits exacts ajoutent à chaque version

| information (coût) | (a) tout x | (b) presque tout x | (c) typique |
|---|---|---|---|
| parité de π(x) (x^(3/7)) | −1 bit ; **seul gain garanti connu sous √x** | −1 bit | −1 bit |
| parités de π(x; q, a), q divisant 24 | rien de plus : leur somme redonne la parité | rien de plus | rien de plus |
| bits de paires (rapport n° 8) | rien : ils ne portent pas sur π(x) | rien | rien |
| parité de π(y) en K autres points | K bits sur les premiers voisins, 0 sur π(x) | idem | idem ; voir section 8, point 4 |
| contrôle d'un calcul analytique complet | détecte une erreur une fois sur deux | idem | idem |

- Le bit de parité et le calcul des zéros sont **complémentaires** : les zéros donnent les bits de poids fort (pour presque tout x), la parité donne le bit de poids faible (pour tout x). Entre les deux il reste, à 10²⁰ et pour le même coût x^(3/7), environ 18 bits typiques que personne ne sait obtenir sous √x.
- Les deux calculs ont le même exposant de coût 3/7 par coïncidence de notre choix ; rien ne les relie.

---

## 10. Ce qui n'est pas vérifié

- **RH elle-même** : prise comme théorème sur la foi de l'annonce (preuve Lean certifiée, non publiée en revue). Tout ce qui est marqué « sous RH » en dépend.
- **Sources citées de mémoire** : Schoenfeld 1976 (constante 1/(8π), seuil 2657) ; Brun–Titchmarsh avec la constante 2 ; Carneiro–Milinovich–Soundararajan (22/25) ; Saffari–Vaughan (lemmes 5 et 6) ; Goldston–Montgomery ; Goldston–Gonek ; Montgomery–Soundararajan ; Lagarias–Odlyzko et Odlyzko–Schönhage (exposants) ; Galway ; résultats sans RH en x^(1/6+ε).
- **Relu dans cette session** (première pages de l'article de Cully-Hugill et Dudek, arXiv 2206.00433) : l'énoncé de Selberg sous la forme J(x, δ) ≪ δx² ln² x pour 1/x ≤ δ ≤ 1, et la version explicite avec 202. Je n'ai pas relu l'article de Selberg.
- **Constantes de Trudgian** pour N(T) (0,112 ; 0,278 ; 3,385) : lues dans le résumé d'un tableau d'un article postérieur, pas dans l'original. Une erreur signalée dans la preuve d'origine est dite sans conséquence sur la borne.
- **La constante « dérivée ici » de la version (b)** : calcul de ma main. Étapes 2 à 5 de la section 4 non relues ; la somme sur les zéros est évaluée avec 2000 zéros puis une densité moyenne, sans borne d'erreur ; le passage de D_ψ à D est traité au premier ordre. Les nombres de la colonne « (b) ici » sont **indicatifs**. La colonne « (b) publié » ne dépend que du théorème publié et de l'inégalité de Minkowski.
- **La remarque sur la longue plage** (fin de la section 4) : esquisse.
- **La borne inférieure sous RH** de la moyenne quadratique : citée de mémoire, domaine de validité non vérifié.
- **Le théorème A** : l'étape 1 (coût et troncature avec le noyau gaussien sur une droite à droite de 1) repose sur la littérature, sans analyse refaite. Le « o(1) » de l'exposant n'est pas explicité.
- **La version (c) au-delà de 10¹⁸** et au-delà de 4 écarts-types : extrapolée.
- **Le calcul des zéros à T = x^(3/7) n'est pas programmé.** Les colonnes (b) et (c) disent ce qu'il laisserait d'incertitude, d'après la loi de D(x) mesurée par crible. Tables publiques de zéros : jusqu'à une hauteur de l'ordre de 3 · 10¹⁰ (LMFDB, Platt ; **de mémoire**), ce qui couvrirait T = x^(3/7) jusqu'à x ≈ 10²⁴.
- **Mesures** : une seule plage par valeur de x, toutes commençant à 10^k exactement.

---

## 11. Fichiers

| fichier | contenu | durée |
|---|---|---|
| `rapports/c/fenetre.c` | crible segmenté : nombre de premiers par cellule sur une plage. `gcc -O2 -Wall -Wextra -fopenmp -o fenetre fenetre.c -lm` ; `./fenetre test` | 1 s |
| `rapports/scripts/rh_fenetre.py` | sans argument : version réduite (plages de 2 · 10¹⁰ et moins) ; A : constantes ; B : loi de D(x) ; C : table de synthèse | 1 min |
| `python3 rh_fenetre.py complet [dossier]` | version complète : plages de 10¹² et 2 · 10¹² ; garde les comptes par cellule dans le dossier | 70 min de crible, puis 80 s d'analyse |

Le script affiche des lignes OK / ERREUR puis `BILAN : OK` (24 contrôles en version réduite, 26 en version complète, aucun échec). Il demande numpy et gcc ; il compile `fenetre` au besoin et appelle `lmo` pour le contrôle des plages. `fenetre` n'est pas dans le `Makefile`, et ce document n'est pas dans `LISEZ-MOI.md` : je n'ai modifié aucun fichier existant.
