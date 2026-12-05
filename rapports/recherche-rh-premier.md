# Recherche — Avec l'hypothèse de Riemann, trouve-t-on un premier > x en temps x^(1/2−c) ?

Date : 5 décembre 2026
Objet : le problème de Polymath4 (trouver un nombre premier de façon déterministe sous √x), repris avec deux outils : l'hypothèse de Riemann, rapportée prouvée en novembre 2026, et notre calcul de la parité de π(y) en y^(3/7).
Suite de `rapports/rapport-07.md` (section 4), `rapports/recherche-generalisation.md` (section 5.1) et `rapports/recherche-barrieres.md`.

Notations : π(y) = nombre de premiers ≤ y. « Parité » = π(y) mod 2. « Cellule » = intervalle ]a, b]. RH = hypothèse de Riemann pour ζ. θ = exposant du calcul de parité (3/7 chez nous).

Étiquettes : **[prouvé]** (démonstration donnée ici), **[connu, lu]** (énoncé lu à la source dans cette session), **[connu, résumé]** (vu par extrait ou résumé), **[connu, mémoire]** (cité de mémoire, non relu), **[vérifié]** (contrôle numérique, script indiqué), **[heuristique]**, **[inconnu]**.

Statut de RH : traitée ici comme un théorème **vérifié par machine, non encore publié ni relu par des pairs**. Je n'ai pas vérifié la preuve. Détail des sources en section 9.

---

## 1. Réponse directe

**Non. Je n'ai pas d'algorithme. L'hypothèse de Riemann ne change rien au point qui bloque.**

Trois faits :

1. **RH n'apporte rien à cette stratégie.** Polymath4 savait déjà, sans RH, isoler en temps x^(1/2−c) un intervalle de longueur x^(1/2+c) qui contient un premier. RH raccourcit cet intervalle à 0,88·√x·ln x. Ce n'était pas l'étape manquante. **[connu, lu]**
2. **L'étape manquante est la même qu'en 2012.** Il faut exhiber un intervalle qui contient un nombre *impair* de premiers. Polymath4 l'écrit : « we do not know of a method to quickly and deterministically locate an interval with an odd number of primes ». RH est un énoncé à ±√x près sur π. La parité est un énoncé à ±1 près. La proposition 5 montre que le premier ne peut rien dire du second. **[prouvé]**
3. **Ce qu'on obtient est un théorème conditionnel**, exposant 3/7, sous une conjecture explicite C (section 6). Il n'utilise pas RH. RH ne sert que de filet : elle borne le pire cas à √x·ln x.

**Le lemme manquant, exactement :**

> **(M)** Donner un ensemble explicite Y(x) d'au plus x^(1/14−ε) entiers de [x, 2x], calculable en temps x^(1/2−c), sur lequel π(y) mod 2 n'est provablement pas constant.

Sous sa forme générale, (M) est équivalent au problème lui-même (section 2.3). Il n'a de contenu que pour un Y(x) précis, par exemple Y(x) = {x + j·⌈√x⌉ : 0 ≤ j ≤ (ln x)²}.

| piste | verdict | état |
|---|---|---|
| 1. budget | x^(1/14−ε) calculs de parité permis ; il en faut 2 en moyenne, aucun nombre n'est garanti | **[prouvé]** (réduction), **[vérifié]** (moyenne) |
| 2. découpage dyadique + crible | cellule impaire garantie seulement à l'échelle Δ < (ln x)/32 : plus de √x cellules, aucun gain | **[prouvé]** à partir d'une borne de crible citée de mémoire |
| 3. parités par classe, polynôme sur F₂ | un couple (q, r) impair existe avec q ≤ 1,82·√L ; mais il y a autant de couples que d'entiers dans l'intervalle | **[prouvé]**, **[vérifié]** |
| 4. borne inférieure ? | en boîte noire : M − 1 questions linéaires, optimal. Pour le vrai problème : aucune, et une borne prouverait P ≠ NP | **[prouvé]** |
| 4. conjecture C | énoncé de type Cramér pour les parités ; rien de connu | **[heuristique]**, **[inconnu]** |
| 5. gagnant–gagnant | algorithme toujours correct sous RH, rapide sauf « conspiration » ; valeur faible | **[prouvé]** |
| 6. divers | RH ne certifie aucune parité ; pas d'ensemble de moins de √x candidats ; une remarque positive en version probabiliste | sections 7 et 8 |
| 7. littérature | pas d'algorithme déterministe sous √x connu, y compris après novembre 2026 | recherche courte, section 9 |
| 8. expérience | 2 essais en moyenne, 22 au pire sur 1,2 million d'essais | **[vérifié]** |

**En une phrase : le problème n'est pas de savoir qu'il y a des premiers (RH le dit), ni de calculer une parité (on sait), mais de prouver qu'une parité précise vaut 1 ; aucune technique connue ne prouve cela.**

---

## 2. Cadre et budget

### 2.1 La réduction **[prouvé]**

**Lemme 1.** Soient y < z avec π(y) ≢ π(z) mod 2. Alors ⌈log₂(z − y)⌉ calculs de parité donnent un premier de ]y, z].

Preuve. ]y, z] contient un nombre impair de premiers. On coupe en m = ⌊(y+z)/2⌋. Si π(m) ≢ π(y), on garde ]y, m] ; sinon ]m, z]. La cellule gardée contient encore un nombre impair de premiers. Quand elle est réduite à un entier, cet entier est premier. ∎

C'est la commande `./parite trouver A B`. Aucun test de primalité n'intervient.

### 2.2 Le budget

Un calcul de parité en y ≈ x coûte x^(θ+ε). Pour rester sous x^(1/2−c), on peut en faire x^(1/2−θ−c−ε).

| exposant θ de la parité | source | état | calculs permis |
|---|---|---|---|
| 1/2 − c₀, c₀ non précisé | Polymath4, théorème 1.2 | **[connu, lu]** | x^(c₀−c) |
| 7/15 | Lelechenko, arXiv 1305.1639, théorème 2 | **[connu, lu]** (énoncé) | x^(1/30−ε) |
| 3/7 | `rapports/c/parite.c`, rapport n°7 | décompte et mesure jusqu'à 10²⁵ ; non publié, non relu par un tiers | x^(1/14−ε) |

| x | x^(1/14) | 2·log₂ x |
|---|---|---|
| 10²⁰ | 27 | 133 |
| 10³⁰ | 139 | 199 |
| 10⁵⁰ | 3 700 | 332 |
| 10¹⁰⁰ | 1,4·10⁷ | 664 |

La colonne de droite est le nombre de points qui suffit d'après le modèle aléatoire (section 6.2). Le budget dépasse ce besoin à partir de x ≈ 10³³.

Tout le problème tient donc en ceci : **désigner, par un procédé déterministe, x^(1/14−ε) points de [x, 2x] dont deux ont des parités différentes.** La dichotomie fait le reste en log₂ x calculs.

### 2.3 Le lemme (M) général est équivalent au problème **[prouvé]**

- (M) ⇒ algorithme : on calcule la parité aux points de Y(x), on trouve deux points voisins de parités différentes, lemme 1.
- Algorithme ⇒ (M) : si un algorithme déterministe rend un premier p de ]x, 2x] en temps x^(1/2−c), alors Y(x) = {p − 1, p} convient.

L'outil « parité » ramène donc le problème à lui-même, sauf si un théorème de structure fournit Y(x). Toute la suite cherche ce théorème.

---

## 3. Piste 2 — Découpage en cellules et bornes de crible

### 3.1 Énoncé

Fenêtre F = ]X, X + H]. N = nombre de premiers de F. On découpe F en cellules de longueur Δ. P₂(Δ) = nombre de paires de premiers p < p′ de F avec p′ − p < Δ.

**Lemme 2a [prouvé].** Le nombre de cellules contenant exactement un premier est au moins N − 2·P₂(Δ). En particulier, si toutes les cellules sont paires, N ≤ 2·P₂(Δ).

Preuve. Un premier qui n'est pas seul dans sa cellule appartient à une paire à distance < Δ. Une paire contient deux premiers. Donc au plus 2·P₂(Δ) premiers ne sont pas seuls. ∎

**Lemme 2b [connu, mémoire].** Crible de Selberg, valable dans tout intervalle (Halberstam–Richert, « Sieve Methods », théorèmes 3.11 et 5.7) : pour h pair,

    #{n ∈ F : n et n + h premiers} ≤ 4·S(h)·H / ln²H · (1 + o(1))

où S(h) est la série singulière de Hardy–Littlewood. La vraie valeur conjecturée est S(h)·H / ln²X. La somme des S(h) pour h < Δ vaut Δ − ½·ln Δ + O(1). Donc P₂(Δ) ≤ 4·Δ·H / ln²H · (1 + o(1)).

**Lemme 2c [connu, mémoire].** Sous RH, |π(y) − li(y)| < √y·ln y / (8π) pour y ≥ 2657 (Schoenfeld, 1976). Donc N = (1 + o(1))·H / ln X dès que H / (√X·ln²X) → ∞.

**Proposition 2 [prouvé à partir de 2b et 2c].** Sous RH, soit H = X^η avec 1/2 < η ≤ 1, et ε > 0. Si Δ ≤ (η²/8 − ε)·ln X, alors pour X assez grand au moins (4ε/η²)·N cellules de F contiennent exactement un premier.

Preuve. Lemme 2a : cellules à un seul premier ≥ N − 8·Δ·H / (η²·ln²X)·(1 + o(1)) = N·(1 − 8Δ/(η²·ln X)) − o(N) ≥ (8ε/η²)·N − o(N). ∎

### 3.2 Ce que cela prouve

| fenêtre | échelle où une cellule impaire est garantie | nombre de cellules |
|---|---|---|
| ]X, 2X] (η = 1) | Δ < (ln X)/8 | > 8X / ln X |
| ]X, X + X^(1/2+δ)] | Δ < (ln X)/32 environ | > 32·X^(1/2+δ) / ln X |
| fenêtre de RH, H = 0,88·√X·ln X (on sait seulement N ≥ 1) | Δ ≤ 2 | 0,44·√X·ln X |

- **Aucun gain.** L'échelle garantie est de l'ordre de ln X. Le nombre de cellules reste supérieur à √X.
- **Améliorer le crible ne suffit pas [heuristique].** Avec la vraie constante (1 au lieu de 4), l'argument donne Δ < (ln X)/2. Au-delà, il y a réellement plus de paires que de premiers : le comptage des paires ne peut plus rien exclure.
- **Une proportion ne suffit pas [prouvé].** La proposition 2 dit qu'une proportion ρ > 0 des cellules est impaire. Un procédé déterministe qui examine J cellules n'est sûr de réussir que si J dépasse (1 − ρ) fois le nombre de cellules. Il faudrait un énoncé du type « parmi J cellules *consécutives*, une est impaire », pour tout x. C'est un énoncé d'écart, pas de densité.
- Pour la dernière ligne : deux entiers consécutifs > 2 contiennent au plus un premier ; quatre entiers consécutifs peuvent en contenir deux (premiers jumeaux).

Illustration **[vérifié]** (`rh_recherche_premier.py`, bloc 8, près de 10⁹ où ln x = 20,7) :

| longueur de cellule | premiers par cellule | cellules à exactement un premier | cellules impaires |
|---|---|---|---|
| 4 | 0,19 | 18 % | 18 % |
| 20 | 0,96 | 41 % | 46 % |
| 80 | 3,9 | 5,8 % | 50 % |
| 200 | 9,6 | 0,02 % | 50 % |
| 1 000 | 48 | 0 | 50 % |

Les cellules impaires sont partout, une sur deux. Mais dès Δ > 4·ln x, ce ne sont plus des cellules à un seul premier, et le crible ne les voit plus.

---

## 4. Piste 3 — Parités par classe et polynôme sur F₂

### 4.1 Le théorème

Pour un intervalle I = ]a, a + L], on pose P(t) = Σ_{p ∈ I} t^(p−a−1) dans F₂[t]. Son degré est au plus L − 1. Φ(Q) désigne Σ_{d ≤ Q} φ(d) ≈ 3Q²/π².

**Théorème 3 [prouvé] [vérifié].** Si I contient au moins un premier et si Φ(Q) ≥ L, alors il existe q ≤ Q et une classe r modulo q telle que I contienne un nombre impair de premiers ≡ r mod q.

Preuve.
1. Modulo t^q − 1, t^n ne dépend que de n mod q. Donc P mod (2, t^q − 1) a pour coefficients les parités par classe modulo q (à un décalage près). Si elles sont toutes paires, t^q − 1 divise P.
2. Supposons-le pour tout q ≤ Q. Alors G = ppcm_{q ≤ Q}(t^q − 1) divise P dans F₂[t].
3. Degré de G. Écrivons q = 2^k·m, m impair. Sur F₂ : t^q − 1 = (t^m − 1)^(2^k) = Π_{d | m} Φ_d(t)^(2^k), où Φ_d est le polynôme cyclotomique réduit modulo 2. Pour d impair, les Φ_d sont deux à deux premiers entre eux et sans facteur carré, car t^n − 1 est premier à sa dérivée n·t^(n−1) quand n est impair. Donc G = Π_{d impair ≤ Q} Φ_d^(e(d)), où e(d) est la plus grande puissance de 2 inférieure ou égale à Q/d.
4. Si e(d) = 2^K : φ(d)·2^K = φ(d) + Σ_{k=1..K} φ(2^k·d). Donc deg G = Σ_{d ≤ Q} φ(d) = Φ(Q).
5. P ≠ 0 et deg P ≤ L − 1 < Φ(Q) = deg G : contradiction. ∎

Compléments :

- **Constantes.** Φ(Q) ~ 3Q²/π². Il suffit donc de Q ≈ π·√(L/3) ≈ 1,82·√L. Avec les seuls q impairs, le degré est Σ_{d impair} φ(d) ~ 2Q²/π², soit Q ≈ 2,23·√L.
- **Optimalité [prouvé] [vérifié].** Les exposants de G forment un ensemble non vide, contenu dans Φ(Q) + 1 entiers consécutifs, dont toutes les classes modulo tout q ≤ Q sont paires. Pour des ensembles quelconques, le théorème ne s'améliore pas.
- **Réponse à une phrase de Polymath4.** Ils écrivent qu'il est « a priori conceivable (but quite unlikely) that an interval [a, b] might contain a non-zero number of primes, but have an even number of primes in every residue class mod q with q = O(N^(c/10)) ». Le théorème 3 dit que c'est impossible pour q jusqu'à 1,82·√L, et ne dit rien pour q plus petit.
- Contrôle : degré du ppcm calculé sur F₂ pour Q = 1 à 60 (Φ(60) = 1102) ; 3000 intervalles réels de longueur 200 à 2000 près de 10⁷ : le plus petit q à classe impaire vaut 1 (51 %), 3, 4, 5 ou 7, jamais plus.

### 4.2 Le compte des coûts : aucun gain **[prouvé]**

Pour la fenêtre de RH, L ≈ 0,88·√x·ln x, donc Q ≈ 1,7·x^(1/4)·√(ln x).

| quantité | valeur |
|---|---|
| couples (q, r), q ≤ Q, r premier à q | Φ(Q) ≈ L : autant que d'entiers dans l'intervalle |
| coût d'une parité par classe modulo q (rapport `recherche-generalisation.md`, décompte) | q^(4/3)·x^(3/7) |
| coût de P mod (2, g) chez Polymath4, deg g = m | m·x^(1/2−c) |
| coût total, même à une opération par couple | L ≥ √x |

Le théorème 3 est vrai et inutile : il remplace L tests de primalité par L tests de parité, chacun bien plus cher. Il ne donnerait un gain que si L ≤ x^(1/14), c'est-à-dire si on connaissait déjà un intervalle très court contenant un premier.

**Ce n'est pas un défaut de la famille (t^q − 1).** Soit g₁, …, g_k des polynômes quelconques de F₂[t]. Si Σ deg gᵢ < L, leur ppcm est un polynôme non nul de degré < L, nul modulo chaque gᵢ. Donc une famille de tests « P ≡ 0 mod gᵢ » qui certifie P ≠ 0 pour *tout* P non nul de degré < L a un degré total ≥ L, et ses réponses font au moins L bits. La section 5.1 généralise.

### 4.3 Évaluer P en un élément α de F_(2^m)

- P(α) = 0 si et seulement si le polynôme minimal g de α divise P. Évaluer en α, c'est calculer P mod (2, g). **[prouvé]**
- Si α est d'ordre r, P(α) est une combinaison linéaire sur F₂ des r parités par classe modulo r (rapport `recherche-generalisation.md`, 5.1). On obtient m bits, alors que r peut valoir 2^m − 1.
- **Coût.** La méthode de l'hyperbole, terme à terme, coûte √y pour α quelconque. Polymath4 fait mieux, et c'est le contenu de leur théorème 1.3 **[connu, lu]** :

> « Theorem 1.3. Suppose that [a, b] is an interval in [N, 2N] of size at most N^(1/2+c) for some sufficiently small c. Then the polynomial P_{a,b}(t) mod 2 has circuit complexity O(N^(1/2−c+o(1))). »

  Le gain vient de leur lemme 3.1 : une somme Σ_{m<q} t^(am²+bm+c) s'écrit tr(ABC) pour trois matrices de taille q^(1/3), et se calcule par multiplication rapide de matrices (Strassen) en q^(1−c₀). La constante c n'est pas explicitée (« We have not attempted to optimise the exponent savings »).
- Conséquences énoncées par Polymath4 **[connu, lu]** : P mod (2, g) en temps N^(1/2−c/2+o(1)) pour deg g ≤ N^(c/4) ; la parité de π(x; a, q) pour q = O(N^(c/10)) en temps N^(1/2−c/4+o(1)).
- Je ne connais rien de plus rapide pour α général. **[inconnu]** Le travail annoncé « Croot, Hollis, and Lowry (in preparation) » n'a pas été retrouvé (recherche courte).

### 4.4 Ce que Polymath4 conjecture et ce qui leur manque **[connu, lu]**

L'article contient une seule conjecture numérotée. Je n'y ai pas trouvé d'énoncé appelé « conjecture forte » ; ce nom vient peut-être du wiki du projet, inaccessible depuis cette session.

> « Conjecture 1.1. There exists an absolute constant c > 0, such that one can (deterministically) decide whether a given interval [a, b] in [N, 2N] of length at most N^(1/2+c) contains a prime in time O(N^(1/2−c+o(1))). »

Leur diagnostic, section 4 :

> « it is a priori conceivable (though very unlikely) that the degree O(N) polynomial P_{a,b}(t) mod 2 is divisible by as many as O(N^(1−c/4)) irreducible polynomials g ∈ F₂[t] of degree O(N^(c/4)), so it is not yet clear to us how to use this sort of test to deterministically settle the decision problem […]. One possibility would be to find a relatively small set of g for which it was not possible for P_{a,b}(t) mod 2 to be simultaneously divisible by, without vanishing entirely. »

C'est le lemme (M) sous forme polynomiale. La section 4.2 montre qu'un tel « petit ensemble de g » ne peut pas exister pour des polynômes quelconques : il doit utiliser que P est le polynôme *des premiers*.

---

## 5. Piste 4 — Y a-t-il une borne inférieure ?

### 5.1 En boîte noire : oui, et elle est maximale **[prouvé]**

Cadre. S est un sous-ensemble inconnu, non vide, d'un ensemble U de M candidats. L'algorithme pose des questions linéaires sur F₂ : « |S ∩ A| est-il impair ? », pour A de son choix. Il doit rendre un élément de S.

Ce cadre contient les parités d'intervalles, les parités par classe, et chaque bit de P mod (2, g). Il ne contient pas les « bits de paires » du rapport n°8, qui sont quadratiques.

**Proposition 4.** Tout algorithme déterministe, même adaptatif, pose au moins M − 1 questions dans le pire cas.

Preuve. L'adversaire répond « pair » à tout. Après k questions, les S compatibles forment un sous-espace V de F₂^M de dimension ≥ M − k. L'algorithme rend un candidat s. Si k ≤ M − 2, le sous-espace des éléments de V qui ne contiennent pas s est de dimension ≥ 1 : il contient un S non vide, compatible, sans s. ∎

Remarques :

- La borne est atteinte : M − 1 questions « s ∈ S ? » suffisent.
- Avec du hasard, O(1) questions suffisent pour *détecter* S ≠ ∅ : une partie A tirée au hasard donne « impair » avec probabilité 1/2. **L'écart entre M − 1 et O(1) est un écart de dérandomisation.** La section 8 en donne la forme concrète.
- Comme dans `recherche-barrieres.md` (énoncé C), ce modèle ne dit rien du vrai problème : pour un ensemble fixé, l'algorithme « rendre le bon premier » ne pose aucune question.

### 5.2 Pour le vrai problème : aucune borne, et on n'en attend pas **[prouvé]**

Polymath4 remarque **[connu, lu]** : si P = NP, on trouve un premier de [N, 2N] en temps polynomial en log N (décider « [a, b] contient un premier » est dans NP, puis dichotomie). Donc toute borne inférieure, même x^c, pour la recherche déterministe d'un premier prouverait P ≠ NP.

**L'obstacle est donc purement un obstacle de preuve.** L'ensemble des premiers est fixé. Un Y(x) qui marche existe (section 2.3). On ne sait pas en *prouver* un.

### 5.3 Pourquoi RH n'y peut rien **[prouvé]**

**Proposition 5.** Soient 3 ≤ y₀ < y₁ < … < y_J des entiers avec y_i − y_(i−1) ≥ 2. Il existe un ensemble d'entiers S tel que :

1. |π_S(y) − π(y)| ≤ 1 pour tout y, où π_S compte les éléments de S ;
2. chaque cellule ]y_(i−1), y_i] contient un nombre pair d'éléments de S ;
3. S et l'ensemble des premiers diffèrent en au plus J points.

Preuve. On parcourt les cellules qui contiennent un nombre impair de premiers, de gauche à droite. Dans la première, on retire un premier. Dans la suivante, on ajoute un entier composé (il y en a un : la cellule a au moins deux entiers > 3). Et ainsi de suite, en alternant. L'écart π_S − π vaut 0 ou −1 partout. ∎

Contrôle **[vérifié]** : construit sur 500 cellules de longueur 7072 près de 5·10⁷ (242 modifications).

Conséquences :

- **RH est aveugle.** RH équivaut à une estimation de π(y) à √y·ln y près. S la vérifie aussi. Or π_S est de parité constante sur Y. Aucun raisonnement qui n'utilise des premiers que leur fonction de comptage à une précision moins bonne que ±1 ne peut prouver que π mod 2 varie sur Y.
- **Il en va de même pour tout ce que l'analyse sait estimer.** S diffère des premiers en J ≤ x^(1/14) points. Toute somme sur les premiers, par classe ou bilinéaire, change d'au plus J fois son plus grand coefficient. Tous les termes d'erreur connus sont plus gros : √x sous RH généralisée.
- **Ce qui échappe à la proposition** : les identités *exactes*. Σ 2^ω(n) est exacte, et S ne la vérifie pas. C'est notre calcul de parité lui-même. Une preuve de (M) devrait donc passer par une identité exacte qui relie les parités en plusieurs points. Je n'en connais pas. **[inconnu]**

L'interprétation « aucune technique actuelle n'y arrive » est **[heuristique]** ; la proposition elle-même est prouvée.

---

## 6. La conjecture C et le théorème conditionnel

### 6.1 Énoncés

**Conjecture C(A).** Il existe x₀ tel que, pour tout entier x ≥ x₀, il existe j avec 1 ≤ j ≤ (ln x)^A et

    π(x + j·⌈√x⌉) ≢ π(x)   (mod 2).

Autrement dit : parmi les (ln x)^A cellules de longueur √x qui suivent x, l'une contient un nombre impair de premiers.

**Forme faible C*(η)** : la même avec j ≤ x^η.

**Théorème 6 (conditionnel) [prouvé].** Supposons :

- (H1) la parité de π(y) se calcule de façon déterministe en temps O(y^(θ+ε)) pour tout ε > 0 ;
- (H2) C*(η) avec θ + η < 1/2.

Alors un algorithme déterministe rend, pour tout x ≥ x₀, un premier de ]x, x + x^(1/2+η) + x^η] en temps O(x^(θ+η+ε)).

Sous C(A), le temps est O(x^(θ+ε)) et le premier est dans ]x, x + 2·√x·(ln x)^A].

Preuve. On calcule π(x + j·⌈√x⌉) mod 2 pour j = 0, 1, 2, … jusqu'au premier changement : au plus x^η + 1 calculs, en des arguments ≤ 2x. Puis lemme 1 : au plus log₂ x calculs. ∎

| hypothèse (H1) | état de (H1) | condition sur η | temps |
|---|---|---|---|
| θ = 3/7 | notre programme ; décompte du rapport n°7, mesuré, non publié | η < 1/14 | x^(3/7+η+ε) ; **x^(3/7+o(1)) sous C(A)** |
| θ = 7/15 | Lelechenko, publié sur arXiv **[connu, lu]** | η < 1/30 | x^(7/15+η+ε) |
| θ = 1/2 − c₀ | Polymath4, publié **[connu, lu]** | η < c₀ | x^(1/2−c₀+η+ε) |

Points à noter :

- **Le théorème 6 n'utilise pas RH.**
- **C(A) ne dit rien de neuf sur les écarts entre premiers.** Elle implique un premier dans ]x, x + 2·√x·(ln x)^A]. Sous RH on sait déjà mieux (0,88·√x·ln x). C n'est donc pas une conjecture de Cramér déguisée. Avec des cellules plus courtes que √x, elle le deviendrait.
- **Le choix de Y(x) est libre.** On peut remplacer les points x + j·⌈√x⌉ par le découpage dyadique de ]x, 2x], ou de la fenêtre de RH. Chaque choix donne une conjecture différente ; aucune n'implique les autres. La plus faible de toutes, « il existe un choix calculable », est le problème lui-même (section 2.3).

### 6.2 Pourquoi C est plausible **[heuristique]**

Une cellule de longueur √x contient environ √x / ln x premiers, avec une dispersion bien supérieure à 1. Sa parité se comporte comme un tirage à pile ou face. Alors :

- la probabilité que J cellules consécutives soient toutes paires est 2^(−J) ;
- avec J = ⌈2·log₂ x⌉, la somme sur x de ces probabilités converge : un nombre fini d'exceptions ;
- C(A) serait donc vraie pour tout A > 1.

C'est le raisonnement de Cramér, appliqué aux parités. Il a les mêmes faiblesses. L'expérience de la section 10 le confirme jusqu'à 10⁹.

### 6.3 Ce qu'on sait démontrer : presque rien

| énoncé | état |
|---|---|
| pour Δ < (ln x)/8, une proportion positive des cellules de ]x, 2x] est impaire | **[prouvé]** (proposition 2, sous RH pour les fenêtres courtes) |
| pour Δ ≤ c·ln x·(facteur lentement croissant), une cellule de ]x, 2x] contient exactement un premier | **[connu, mémoire]** : chaînes de grands écarts consécutifs (Maier, 1981 ; Ford, Maynard, Tao, 2018). Non relu |
| pour Δ = (ln x)² ou Δ = √x, l'une des cellules de ]x, 2x], sur une grille fixée, est impaire | **[inconnu]**, à ma connaissance. Je n'ai pas trouvé de preuve et je n'en vois pas |
| parmi J cellules consécutives après x, l'une est impaire, pour tout x | **[inconnu]** pour tout J < √x / ln x |

La troisième ligne mérite d'être soulignée : **on ne sait même pas prouver que π(x + j·⌈√x⌉) mod 2 n'est pas constant quand j parcourt toutes les √x valeurs possibles.**

### 6.4 Rapport avec le problème de parité du crible

`recherche-barrieres.md` (section 6.2) expliquait que c'est un homonyme. Cela reste vrai, avec deux points de contact :

1. **La constante 4 du lemme 2b.** Un crible majore les paires de premiers avec une perte. Le phénomène de parité de Selberg interdit à un crible pur de descendre sous un facteur 2 **[connu, mémoire]**. Mais même sans perte, la proposition 2 s'arrête à Δ < (ln x)/2.
2. **La nature de l'énoncé.** La parité du nombre N_j de premiers d'une cellule s'écrit (−1)^(N_j) = Π_{n dans la cellule} (1 − 2·1_premier(n)). En développant, on trouve les corrélations des premiers à tous les ordres jusqu'à Δ. La conjecture de Hardy–Littlewood donnerait la moyenne de (−1)^(N_j) pour Δ ≈ λ·ln x : e^(−2λ) (loi de Poisson, Gallagher 1976, **[connu, mémoire]**). Aucun crible ne donne ces corrélations. Et une moyenne ne suffirait pas : C demande un énoncé pour *chaque* x.

C est donc plus forte que tout ce que le crible atteint, et d'une autre nature que RH.

---

## 7. Piste 5 — Formulation « gagnant–gagnant »

**Théorème 7 [prouvé] sous RH**, à partir du théorème de Carneiro, Milinovich et Soundararajan **[connu, lu]** : pour x ≥ 4, il y a un premier dans [x, x + (22/25)·√x·ln x].

Algorithme, pour x et un paramètre J :

1. Calculer π(x + j·⌈√x⌉) mod 2 pour j = 0, …, J. Au premier changement : dichotomie, rendre le premier.
2. Sinon : cribler la fenêtre [x, x + 0,88·√x·ln x] par les premiers ≤ √(2x) et rendre le premier trouvé.

Garanties :

- la sortie est toujours un premier > x ;
- temps O(J·x^(θ+ε)) si l'étape 1 réussit ;
- temps O(√x·ln x·ln ln x) sinon (crible par segment : Σ_{p ≤ √x} (L/p + 1) opérations) ;
- en cas d'échec de l'étape 1, l'algorithme a établi un fait : « π(x + j·⌈√x⌉) a la même parité pour tout j ≤ J ».

**Valeur : faible.** Quatre raisons.

1. **Le pire cas est inchangé** : √x·ln x·ln ln x. C'est le pire cas qui est demandé.
2. **Le certificat d'échec ne contredit rien.** Une conspiration de parité sur J points n'est interdite par aucun théorème ni par aucune conjecture nommée. Ce ne serait pas « un premier, ou bien un contre-exemple à quelque chose ». Ce serait une curiosité, de probabilité heuristique 2^(−J).
3. **« Presque tout x » est déjà trivial sans la parité.** Sous RH, presque tout intervalle [x, x + f(x)·ln²x] contient un premier dès que f → ∞ (Selberg, 1943, **[connu, mémoire]**). Tester les entiers un par un trouve donc un premier en temps polynomial en ln x pour presque tout x. La parité n'ajoute rien en moyenne.
4. **En pratique**, un test de primalité sur les entiers successifs est toujours plus rapide (rapport n°7 : 139 s par la parité à 10¹⁸, une fraction de seconde autrement).

Ce que la formulation apporte tout de même : un algorithme **déterministe, toujours correct**, dont le temps est x^(3/7+ε)·g(x), où g(x) est le rang de la première cellule impaire. Mesuré : g(x) ≤ 22 sur tous les essais. Démontré : g(x) ≤ √x·ln x seulement.

---

## 8. Piste 6 — Autres idées

| idée | résultat | état |
|---|---|---|
| la formule explicite, sous RH, certifie-t-elle la parité d'un comptage dans un intervalle bien choisi ? | Non. RH donne π à √x·ln x/(8π) près ; il faut ±1/2. Proposition 5. Obtenir ±1/2 par les zéros coûte √x (relation fenêtre/zéros, `recherche-analytique.md`) | **[prouvé]** pour RH seule ; **[heuristique]** pour « coûte √x » |
| RH généralisée aux fonctions L de Dirichlet (annoncée dans la même preuve, voir section 9) | Classe a mod q : sous RH généralisée, un premier ≤ x dès que q ≲ √x / ln²x **[connu, mémoire]**. Il reste √x·ln²x candidats. Même mur | **[heuristique]** (compte) |
| ensemble explicite de moins de √x entiers de [x, 2x] contenant provablement un premier | Aucun connu. Les plus minces : intervalles sous RH (√x·ln x), valeurs de a³ + 2b³ (x^(2/3), Heath-Brown, cité par Polymath4). Polymath4 note que n^k + 1 donnerait x^(1/k), sous une hypothèse hors d'atteinte | **[connu, lu]** pour les deux derniers |
| transporter une connaissance exacte à petite échelle (tables) | Aucune identité ne relie la parité de π en y aux valeurs de π en des points petits. Les « bits de paires » sont des sommes sur F₂ des mêmes parités π(x/p) : ils ne certifient rien de plus | **[inconnu]** / constat |
| gagner un facteur logarithmique sous √x·ln x | Sous RH : √x·ln x·ln ln x opérations par crible de la fenêtre, sans test de primalité. C'est le seul gain net dû à RH : avant, x^(1/2+o(1)) (Lagarias–Odlyzko). Descendre à √x / (ln x)^k demanderait une borne d'écart meilleure que celle de RH | **[prouvé]** à partir de Carneiro–Milinovich–Soundararajan |
| liberté « un premier de k chiffres, n'importe où » | Elle élargit le choix de Y(x), donc affaiblit la conjecture nécessaire. Elle ne la démontre pas : la proposition 5 vaut pour tout Y | **[prouvé]** |

### Une remarque positive : la version probabiliste à sortie canonique

**Proposition 8 [prouvé à partir de Polymath4, théorème 1.3 ; c non explicité].** Il existe un algorithme probabiliste qui, pour tout x assez grand, rend en temps x^(1/2−c′) un premier de [x, 2x], **toujours le même** avec probabilité ≥ 2/3. Sous RH, ce premier est le premier qui suit x.

Preuve.
- Polymath4 : pour un polynôme g tiré au hasard de degré ≤ N^(c/4), si P_{a,b} ≠ 0 alors g ne divise pas P_{a,b} avec une probabilité minorée par une constante. Le test « P_{a,b} mod (2, g) ≠ 0 » coûte N^(1/2−c/2+o(1)). Une réponse « non nul » est une certitude. Une réponse « nul », répétée O(log N) fois, est fausse avec probabilité aussi petite qu'on veut.
- Intervalle de départ. Sous RH : [x, x + 0,88·√x·ln x], qui contient le premier suivant. Sans RH : l'intervalle de longueur N^(1/2+c) contenant un premier, que Polymath4 obtient en temps N^(1/2−c+o(1)) par la méthode de Lagarias–Odlyzko. Ce calcul est déterministe.
- Dichotomie vers la gauche : à chaque étape on teste la moitié gauche. On aboutit au plus petit premier de l'intervalle de départ, sauf erreur de probabilité négligeable. ∎

Lecture :

- C'est un algorithme « pseudo-déterministe » au sens de Gat et Goldwasser, valable **pour tout x**, en temps x^(1/2−c′). Le résultat de Chen, Lu, Oliveira, Ren et Santhanam (2023) est en temps polynomial, mais pour une infinité de longueurs seulement.
- RH y a un vrai rôle : elle fait de la sortie une fonction naturelle (le premier suivant), et borne l'intervalle de départ sans calcul.
- Polymath4 énonce le test probabiliste de décision. Je n'ai pas vu cette conséquence écrite sous cette forme ; elle est immédiate, et sans doute connue des auteurs.
- **Elle situe le problème : il reste à dérandomiser le choix de g.** C'est (M), encore.

---

## 9. Littérature

### 9.1 Le problème est-il résolu ?

**Non, d'après ce que j'ai pu lire.** Recherche courte ; plusieurs sites inaccessibles.

| question | réponse | source | certitude |
|---|---|---|---|
| meilleur temps déterministe prouvé | N^(1/2+o(1)), inconditionnel (Lagarias–Odlyzko) ; « did not achieve an unconditional improvement » pour Polymath4 | Chen et al., arXiv 2305.15140v2 (décembre 2025), introduction | **[connu, lu]** |
| sous RH | même exposant 1/2 ; RH donne seulement l'intervalle [N, N + N^(1/2+o(1))] | Polymath4, introduction | **[connu, lu]** |
| constante explicite sous RH | premier dans [x, x + (22/25)·√x·ln x] pour x ≥ 4 | Carneiro, Milinovich, Soundararajan, arXiv 1708.04122, théorème 5 | **[connu, lu]** : la citation de mémoire était exacte |
| parité du nombre de premiers d'un intervalle | N^(1/2−c) (Polymath4) ; x^(max(c, 7/15)+ε) pour un intervalle de longueur ≤ x^(1/2+c) (Lelechenko, théorème 2) | arXiv 1009.3956 ; arXiv 1305.1639 | **[connu, lu]** |
| construction pseudo-déterministe | temps polynomial, probabiliste, pour une infinité de longueurs n | Chen et al., arXiv 2305.15140 | **[connu, lu]** (introduction) |
| progrès déterministe après 2012 | aucun trouvé | trois recherches par moteur | **[connu, résumé]** : absence de résultat, non concluante |
| suite « Croot, Hollis, Lowry » annoncée par Polymath4 | non retrouvée | une recherche | non concluant |
| travaux de fin 2026 tirant de RH un algorithme sous √x | aucun trouvé | deux recherches | non concluant ; délai très court depuis l'annonce |

### 9.2 Statut de l'hypothèse de Riemann

| élément | source | certitude |
|---|---|---|
| preuve en Lean annoncée par Levent Alpöge le 20 novembre 2026 ; version condensée le 25 novembre | fichiers LISEZ-MOI de deux dépôts GitHub tiers (`tamnd/riemann-lean`, `nasqret/riemann-rev`), lus | **[connu, lu]**, sources non officielles |
| énoncés prouvés : RH pour ζ, **et** les zéros des fonctions L de Dirichlet sur la droite critique | `tamnd/riemann-lean`, liste des théorèmes de `Main.lean` | **[connu, lu]**, source non officielle |
| vérification : « accepted by two independent kernels » ; statut « announced, machine-checked, not yet refereed » | `nasqret/riemann-rev` | **[connu, lu]**, source non officielle |
| réserve : l'autre dépôt n'a pas encore refait la compilation complète et écrit « treat the result as a claim » | `tamnd/riemann-lean` | **[connu, lu]** |
| certification par les communautés Lean et Mathlib | article de presse | **[connu, résumé]** : extrait de moteur ; site inaccessible |

Je n'ai lu ni la preuve, ni une déclaration officielle. Tous les énoncés « sous RH » de ce rapport sont à lire avec cette réserve. Aucun résultat de ce rapport n'en dépend de façon essentielle : le théorème 6 n'utilise pas RH ; le théorème 7 et la proposition 2 l'utilisent.

---

## 10. L'expérience

Script : `rapports/scripts/rh_recherche_premier.py`. Sans argument, 4 secondes, 31 contrôles, `BILAN : OK`.
La parité de π est lue dans une table de crible ; elle tient lieu de `./parite`.

g(x) = rang du premier point de la suite dont la parité diffère de celle de π(x). C'est le nombre de calculs de parité avant de tenir une cellule impaire (en plus de celui de π(x)).

| stratégie | points essayés | plage de x | essais | moyenne de g | maximum de g |
|---|---|---|---|---|---|
| A : dyadique sur ]x, 2x] | 2x, 3x/2, 5x/4, 7x/4, … | 10⁶ à 5·10⁷ | 232 000 | 1,9998 | 18 |
| B : cellules de longueur ⌈√x⌉ | x + j·⌈√x⌉ | 10⁶ à 10⁸ | 244 000 | 1,9997 | 18 |
| B | idem | 10⁹ à 1,056·10⁹ | 240 000 | 2,0001 | 22 |
| C : dyadique sur la fenêtre de RH | x + H, x + H/2, x + H/4, … | 10⁶ à 10⁸ | 244 000 | 1,9971 | 19 |
| C | idem | 10⁹ à 1,056·10⁹ | 240 000 | 1,9919 | 17 |
| modèle aléatoire | — | — | n | 2 | ≈ log₂ n = 17,9 |

Répartition, stratégie B près de 10⁹ :

| g | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | > 12 |
|---|---|---|---|---|---|---|---|---|---|---|
| observé | 119 709 | 60 252 | 30 018 | 15 031 | 7 568 | 3 796 | 876 | 257 | 46 | 55 |
| modèle n/2^g | 120 000 | 60 000 | 30 000 | 15 000 | 7 500 | 3 750 | 938 | 234 | 59 | 59 |

- **La loi observée est la loi géométrique de raison 1/2**, pour les trois stratégies. Aucun écart significatif (χ² entre 1,5 et 11 pour 7 degrés de liberté ; indicatif, car les x voisins ne sont pas indépendants).
- **Pire cas observé : 22**, sur 1,2 million d'essais. Le modèle prévoit un maximum voisin de 18 à 22.
- Chaîne complète sur 1000 valeurs de x près de 10⁹ : la sortie est toujours un premier > x ; 17,9 lectures de parité en moyenne, 26 au plus.

**Portée.** Cela soutient la conjecture C par l'expérience, jusqu'à 10⁹. Cela ne prouve rien, et ne dit rien du pire cas pour x grand.

---

## 11. Ce qui est prouvé, connu, heuristique, inconnu

**Prouvé ici :**

- Lemme 1 ; équivalence de (M) et du problème (2.3).
- Lemme 2a ; proposition 2 (à partir d'une borne de crible et de la borne de Schoenfeld, citées de mémoire).
- Théorème 3, avec la valeur exacte Φ(Q) du degré, et son optimalité ; compte des coûts (4.2).
- Proposition 4 (M − 1 questions linéaires en boîte noire).
- Proposition 5 (ensemble à distance 1 des premiers, de parité constante sur Y) et sa conséquence : RH ne peut pas impliquer (M).
- Théorème 6 (conditionnel, sans RH) ; théorème 7 (sous RH, toujours correct).
- Proposition 8 (version probabiliste à sortie canonique, à partir de Polymath4).

**Connu, lu à la source :** Polymath4 en entier (conjecture 1.1, théorèmes 1.2 et 1.3, lemme 3.1, section 4) ; Carneiro–Milinovich–Soundararajan, théorème 5 ; Lelechenko, résumé et théorème 2 ; Chen et al., introduction.

**Connu, de mémoire :** crible de Selberg pour les paires dans un intervalle (Halberstam–Richert) ; somme des séries singulières ; Schoenfeld (1976) ; Selberg (1943) ; Gallagher (1976) ; Maier (1981), Ford–Maynard–Tao (2018) ; plus petit premier d'une progression sous RH généralisée ; Gat–Goldwasser.

**Vérifié numériquement :** degré du ppcm (Q ≤ 60) ; théorème 3 sur 3000 intervalles ; proposition 5 sur un exemple ; lois de g(x).

**Heuristique :** C(A) pour tout A > 1 ; l'idée qu'aucune technique d'estimation n'atteint (M) ; l'impossibilité de certifier une parité par les zéros en moins de √x.

**Inconnu :**

1. Le lemme (M), pour quelque Y(x) explicite que ce soit.
2. Même la forme très faible : une cellule impaire parmi les √x cellules de longueur √x de ]x, 2x].
3. Une identité exacte, calculable sous √x, qui lie les parités de π en plusieurs points.
4. Si la remarque de la proposition 8 est déjà écrite quelque part.
5. La valeur du c de Polymath4.

**Verdict.** Barrière, localisée. Avec RH, on a un algorithme déterministe en √x·ln x·ln ln x. Avec RH et notre parité, on a un algorithme toujours correct, en x^(3/7+ε) fois le rang de la première cellule impaire. Ce rang vaut 2 en moyenne et n'a jamais dépassé 22. On ne sait pas le borner mieux que par √x·ln x. Ce qui manque n'est ni un calcul ni une estimation : c'est un théorème d'existence de parité, d'un type qu'on ne sait pas démontrer aujourd'hui.

---

## 12. Sources

### Lues dans cette session

| référence | ce qui a été lu |
|---|---|
| D.H.J. Polymath, « Deterministic methods to find primes », Math. Comp. 81 (2012), arXiv 1009.3956v4 | tout l'article |
| Carneiro, Milinovich, Soundararajan, « Fourier optimization and prime gaps », Comment. Math. Helv. 94 (2019), arXiv 1708.04122v2 | résumé, introduction, énoncé du théorème 5 |
| Lelechenko, « Parity of the number of primes in a given interval and algorithms of the sublinear summation », arXiv 1305.1639v3 | résumé, introduction, énoncé du théorème 2 |
| Chen, Lu, Oliveira, Ren, Santhanam, « Polynomial-time pseudodeterministic construction of primes », arXiv 2305.15140v2 | début de l'introduction |
| dépôts GitHub `tamnd/riemann-lean` et `nasqret/riemann-rev` | début des fichiers LISEZ-MOI (sources tierces, non officielles) |

### Vues par extrait de moteur de recherche

- Articles de presse sur la certification de la preuve de RH (thenextweb.com et autres).
- Pages du blog Polymath sur le projet « finding primes ».

### Sites inaccessibles

thenextweb.com ; michaelnielsen.org (wiki de Polymath4, déjà signalé dans `recherche-barrieres.md`).

### Citées de mémoire, non relues

Halberstam–Richert, « Sieve Methods » (1974) ; Schoenfeld (1976) ; Selberg (1943) ; Gallagher (1976) ; Maier (1981) ; Ford–Maynard–Tao (2018) ; Gat–Goldwasser (2011) ; Lagarias–Odlyzko (1987) ; Heath-Brown (2001) ; Cramér (1936).

Fichiers créés : ce rapport et `rapports/scripts/rh_recherche_premier.py`. Aucun fichier existant n'a été modifié.
