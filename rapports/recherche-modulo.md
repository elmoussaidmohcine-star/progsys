# Recherche — Peut-on obtenir plus d'un bit de π(x) sous √x ?

> **Avertissement (4 décembre 2026).** Trois lignes sont corrigées par des travaux ultérieurs : 23/42 (section 4) est optimiste, 9/19 (section 3) devient 7/15, et à 10²⁰ le degré 14 suffit au lieu des modules premiers jusqu'à 31 (section 6). Voir `rapport-09.md`, section 7.1.

Date : 4 décembre 2026
Objet : π(x) modulo 3, 4, 8, 5… en temps x^c avec c < 1/2, par des identités du type de celle de `parite.c`.

Notations : ω(n) = nombre de facteurs premiers distincts ; τ(n) = nombre de diviseurs ; π(x; q, a) = nombre de premiers p ≤ x avec p ≡ a mod q ; D(y) = Σ_{n ≤ y} τ(n).

Chaque affirmation porte une étiquette : **[prouvé]** (démonstration élémentaire donnée ou évidente), **[vérifié]** (contrôle numérique, script indiqué), **[papier]** (décompte de coût non programmé), **[heuristique]**, **[inconnu]**.

---

## 1. Résultat principal

**Non : je n'obtiens aucun bit supplémentaire de π(x) lui-même sous √x.** π(x) mod 3 et π(x) mod 4 restent hors de portée, et il y a une raison de structure (section 5).

Ce que j'obtiens sous √x, en plus de la parité de π(x) :

| information | coût | état |
|---|---|---|
| parité de π(x; 4, 1) et de π(x; 4, 3) séparément | x^(4/9) | **programmé et vérifié** |
| parité de π(x; 3, 1) et de π(x; 3, 2) séparément | x^(4/9) | **programmé et vérifié** |
| parité de π(x; q, a) pour tout q fixé | x^(4/9) | identité vérifiée ; programme pour q = 3, 4, 6 seulement |
| π(x) + 2·P₂(x) modulo 4, où P₂(x) = nombre de n ≤ x avec ω(n) = 2 (à des termes en p^k, k ≥ 2, près) | x^(4/9) | identité vérifiée |

Conséquences :

- Les parités par classe sont des bits **nouveaux sur les nombres premiers**, mais pas sur π(x) : leur somme redonne seulement la parité de π(x).
- **π(x) mod 4 équivaut à la parité de P₂(x)**, le nombre d'entiers ≤ x ayant exactement deux facteurs premiers distincts. Je ne sais pas calculer cette parité sous √x.
- π(x) mod 3 demande Σ τ₃, donc une hyperbole à trois dimensions. Meilleur coût programmé : x^(5/9). Meilleur coût connu : x^(1/2). Rien en dessous.

La voie « assez de petits modules, puis restes chinois » demande, pour x = 10²⁰, π(x) modulo tous les premiers jusqu'à 31 (35 bits). Elle ne peut pas fonctionner avec cette famille de méthodes : le module premier ℓ exige une hyperbole à ℓ dimensions.

Nouveauté : la parité de π(x; q, a) sous √x est déjà énoncée par Polymath4 (page 5 de l'article, avec un exposant 1/2 − c/4 non précisé). L'identité simple de la section 2 et l'exposant 4/9 pour q fixé : je ne sais pas si c'est connu. L'obstruction de la section 5 est élémentaire ; je ne sais pas si elle est écrite quelque part.

---

## 2. Classes modulo q : un bit nouveau par classe (direction 3)

### Identité

Pour q ≥ 2 et a premier à q, posons

    S_a(x) = Σ_{n ≤ x, n ≡ a mod q} 2^ω(n)

Alors **[prouvé]**, car 2^ω(n) est multiple de 4 dès que ω(n) ≥ 2 :

    S_a(x) ≡ [a = 1] + 2·#{puissances de premiers p^k ≤ x, p^k ≡ a mod q}   (mod 4)

Et **[prouvé]**, car 2^ω(n) = Σ_{d²m = n} μ(d) τ(m) :

    S_a(x) = Σ_{d premier à q} μ(d) · A_{a/d²}(x/d²),    A_b(y) = Σ_{m ≤ y, m ≡ b mod q} τ(m)

A_b(y) est le nombre de points entiers (u, v) sous l'hyperbole uv ≤ y avec uv ≡ b mod q. On le découpe selon les classes de u et v : chaque morceau est un comptage de points entiers sous une hyperbole décalée, région convexe, faisable par la même marche que D en y^(1/3).

Les termes p^k avec k ≥ 2 ne demandent que π(·; q, ·) jusqu'à √x : coût x^(3/8) par la méthode à table.

### Vérification

- `modulo_identites.py`, lignes 2a et 2b : les deux identités, q = 3, 4, 5, 8, 12, tous les x ≤ 200 000 (2a) et un échantillon (2b). **[vérifié]**
- `modulo_classes.py` : prototype complet pour q = 3, 4, 6.
  - Comptage sous l'hyperbole décalée contre la force brute : correct.
  - Parités contre un crible, 1 393 valeurs de x ≤ 30 000, pour chaque q : correct.
  - x = 10⁷ à 10¹¹ contre une méthode indépendante en x^(3/4) : correct. Exemple : π(10¹¹; 4, 1) = 2 059 020 280 et π(10¹¹; 4, 3) = 2 059 034 532, parités (0, 0).
  - x = 10¹² à 10¹⁵ : seule la somme des deux bits a pu être comparée à la parité publiée de π(x) ; elle concorde. Les bits individuels ne sont **pas vérifiés** au-delà de 10¹¹.

| x | parités de π(x; 4, 1), π(x; 4, 3) | temps (Python, 1 cœur) |
|---|---|---|
| 10¹² | 0, 1 | 1,8 s |
| 10¹³ | 1, 1 | 5,5 s |
| 10¹⁴ | 0, 1 | 17 s |
| 10¹⁵ | 0, 0 | 51 s |

### Coût

- Découpage identique à celui du rapport n°5 (seuil x^(1/3), table de Mertens restreinte aux d premiers à q) : **x^(4/9) pour q fixé** **[papier]**.
- Mesuré : facteur 3,0 par décade, soit un exposant 0,48. Le prototype n'est pas équilibré (toute la durée est du côté « petits d ») ; l'exposant 4/9 n'est donc pas confirmé par la mesure, seulement « sous 1/2 ».
- Pour q = 3, 4, 6 il n'y a que deux classes et les comptages sont symétriques. Pour q général il faut des comptages non symétriques : non programmé.

### Ce que donne le cercle de Gauss

r(n) = Σ_{d|n} χ(d) (χ caractère modulo 4) ; le nombre de points du disque u² + v² ≤ x vaut 1 + 4 Σ_{n ≤ x} r(n) et se calcule aussi en x^(1/3).

- r(n) est impair si et seulement si n est un carré ou le double d'un carré. r(n) ≡ 2 mod 4 si et seulement si n = 2^a · p^(4j+1) · m² avec p ≡ 1 mod 4. **[vérifié]** (4b)
- Le nombre d'idéaux sans facteur carré de Z[i] de norme ≤ x, G(x), vérifie G(x) ≡ A(x) + 2B(x) mod 4, où B(x) compte les n = 2^a · p · M² ≤ x avec p ≡ 1 mod 4. **[vérifié]** (4c, 4d)
- B mélange les π(x/(2^a M²); 4, 1) pour tous les M. On en tire la même information que S₁(x), moins directement.

**Verdict : fonctionne sous √x, mais ne donne que des parités par classe.** Le caractère seul, Σ 2^ω(n) χ(n), ne donne rien de neuf modulo 4 (ligne 5) ; c'est la demi-somme avec la somme sans caractère, donc un calcul modulo 8, qui sépare les classes.

---

## 3. Modulo 4 et modulo 8 à partir de 2^ω (direction 2)

### Identité

Avec F(x) = Σ_{n ≤ x} 2^ω(n), P₁(x) = nombre de puissances de premiers ≤ x, P₂(x) = nombre de n ≤ x avec ω(n) = 2 :

    F(x) ≡ 1 + 2·P₁(x) + 4·P₂(x)   (mod 8)        [prouvé] [vérifié : 1b, tous les x ≤ 200 000]

F(x) est calculé **exactement** par `parite.c` (qui n'en garde que le reste modulo 4). Donc P₁(x) + 2·P₂(x) mod 4 est disponible en x^(4/9), sans travail supplémentaire.

### Pourquoi cela ne donne pas π(x) mod 4

- Il faudrait la parité de P₂(x). Son terme principal est le nombre de produits pq ≤ x, soit Σ_p π(x/p). Je ne connais aucun moyen de l'obtenir sous √x. **[inconnu]**
- Changer de fonction ne sépare pas les deux termes. Pour toute fonction multiplicative f à valeurs entières avec f(p^k) = 2c_k :

      Σ_{n ≤ x} f(n) ≡ 1 + 2 Σ c_k·[p^k ≤ x] + 4 Σ c_a c_b·[p^a q^b ≤ x]   (mod 8)     [prouvé] [vérifié : 1d]

  Si c₁ est impair, le terme principal est 2c₁·(π(x) + 2π₁₁(x)), où π₁₁ compte les pq ≤ x : toujours la même combinaison. Si c₁ est pair, il ne reste que la parité de π(x).
- τ(n), τ(n²), les sommes sur les entiers sans facteur carré : tous de cette forme, ou combinaisons de F(x/m²). Aucune information nouvelle.
- (−1)^Ω et (−1)^ω font intervenir 1/ζ : leur somme coûte autant que la fonction de Mertens, x^(1/2) au mieux.
- Obtenir π(x) mod 4 directement demanderait 4^ω modulo 16, donc τ₄ : hyperbole à quatre dimensions.

Les termes de P₂ autres que pq (par exemple pq² ≤ x) me semblent calculables en x^(9/19) environ **[papier, non vérifié]**. Ils ne changent pas le verdict.

**Verdict : un second nombre exact sous √x, mais pas le second bit de π(x). π(x) mod 4 ⟺ parité de P₂(x).**

---

## 4. Modulo 3 par τ₃ (direction 1)

### Identité

T₃(y) = nombre de triplets (a, b, c) avec abc ≤ y. Alors (Polymath4, section 4) :

    Σ_{d ≤ x^(1/3)} μ(d) T₃(x/d³) ≡ 1 + 3 Σ_k k·π(x^(1/k))   (mod 9)       [prouvé] [vérifié : 3a, 3b]

Variante : 3^ω = τ₃ ∗ h avec h portée par les entiers puissants (h(p²) = −3, h(p³) = 2), et Σ 3^ω ≡ 1 + 3P₁ mod 9. **[vérifié : 3c, 3d]**

Même chose pour ℓ = 5 avec τ₅, modulo 25. **[vérifié : 3b]**

La somme sur d converge : **π(x) mod 3 coûte exactement ce que coûte T₃(x).**

### Coût de T₃

| méthode | exposant | état |
|---|---|---|
| hyperbole 3D naïve (Polymath4) | 2/3 | publié |
| Lelechenko, exemple 12 | 3/5 | publié |
| plus petite variable fixée, hyperbole 2D en y^(1/3) pour les deux autres | 5/9 ≈ 0,556 | **programmé** : `modulo_tau3.py` |
| idem avec D en N^(9/28) (Li) | 23/42 ≈ 0,548 | [papier] |
| Hirsch–Kessler–Mendlovic, ou sommation de Voronoï terme à terme | 1/2 | publié / [papier] |
| sous 1/2 | — | **[inconnu]** |

`modulo_tau3.py` : T₃ contre la force brute ; π(x) mod 3 contre un crible pour x ≤ 20 000 ; π(10ⁿ) mod 3 pour n = 6 à 11 contre les valeurs publiées (3,7 s pour 10¹¹). Tout concorde. Facteur mesuré 4 par décade.

### Pourquoi 1/2 semble être un mur pour τ₃ **[heuristique]**

Deux raisonnements indépendants donnent le même exposant (k−1)/(k+1) pour τ_k :

- **Géométrie.** L'enveloppe convexe des points entiers d'une région de volume V en dimension k a de l'ordre de V^((k−1)/(k+1)) sommets. k = 2 : 1/3. k = 3 : 1/2.
- **Analyse.** Lisser sur une largeur H coûte H ; la somme duale de Voronoï pour ζ^k a une longueur x^(k−1)/H^k. L'égalité donne H = x^((k−1)/(k+1)).

Pour k = 2, Li descend sous 1/3 (à 9/28) en accélérant la somme duale. Un analogue pour k = 3 donnerait π(x) mod 3 sous √x. Je n'en connais pas et je n'ai pas essayé de l'établir.

**Verdict : ne fonctionne pas sous √x aujourd'hui ; ouvert, suspendu à un calcul de Σ τ₃ sous x^(1/2).**

---

## 5. Raison de structure (direction 4)

### 5.1 Avec deux caractères, seul le nombre premier 2 est accessible **[prouvé]**

Les sommes calculables en x^(1/3) sont celles de f = χ₁ ∗ χ₂ (deux caractères de Dirichlet : τ, r, fonctions zêta de corps quadratiques). On a f(p) = χ₁(p) + χ₂(p).

La méthode exige f(p) ≡ 0 modulo un idéal premier λ au-dessus de ℓ, pour tous les p. Or il existe des premiers p ≡ 1 modulo le conducteur (Dirichlet), pour lesquels f(p) = 2. Donc λ divise 2 : **ℓ = 2**.

Même argument en degré d : la valeur en ces premiers est d, donc ℓ divise d. **Un module premier ℓ exige une fonction L de degré multiple de ℓ**, donc une hyperbole à ℓ dimensions au moins, de coût heuristique x^((ℓ−1)/(ℓ+1)) ≥ x^(1/2) dès que ℓ ≥ 3.

### 5.2 Même sans multiplicativité **[prouvé] [vérifié]**

Soit h(a, b) un poids quelconque, périodique modulo q, et H(n) = Σ_{ab = n} h(a, b). C'est la famille générale des comptages sous l'hyperbole à deux variables avec poids périodiques.

**Énoncé.** Si H(n) ≡ 0 mod ℓ pour tous les n sans facteur carré ayant deux ou trois facteurs premiers, et si ℓ est impair, alors H(p) ≡ 0 mod ℓ pour tout premier p.

**Preuve.** Posons g(u, v) = h(u, v) + h(v, u). Pour n = p₁p₂ : H = g(1, n) + g(p₁, p₂) = 0, donc g(u, v) = −g(1, uv) pour toutes les classes. Pour n = p₁p₂p₃ : H = g(1, n) + 3·(−g(1, n)) = −2 g(1, n). Donc 2·g(1, ·) = 0, et H(p) = g(1, p) = 0 si ℓ est impair. ∎

`modulo_obstruction.py` résout le système linéaire pour ℓ = 2, 3, 5, 7 et q = 3, 4, 5, 7, 8, 9, 12 : H(p) est forcé à 0 pour ℓ impair, et ne l'est pas pour ℓ = 2. **[vérifié]**

Limite de l'énoncé : il suppose que les termes à deux et trois facteurs premiers s'annulent exactement. Il ne dit rien d'une méthode qui saurait les calculer autrement.

### 5.3 Et les puissances de 2 **[prouvé]**

Section 3 : modulo 8, les entiers à deux facteurs premiers apparaissent toujours avec π(x) dans la même combinaison. Modulo 2^k, il faut les parités des nombres d'entiers à 2, …, k−1 facteurs premiers.

### 5.4 Ce que la famille donne réellement

- Des **nombres exacts** : F(x), les S_a(x), les comptages de cercle. Chacun porte log₂ x bits.
- Sur π(x) : **un seul bit**.
- Sur les nombres premiers en général : beaucoup de bits, tous **linéaires modulo 2** (parités de nombres de premiers dans des classes ; Polymath4 obtient plus généralement le polynôme Σ t^p modulo 2).
- Le deuxième bit de π(x) est une fonction **quadratique** modulo 2 de l'ensemble des premiers (parité du nombre de paires). Des bits linéaires ne la déterminent pas, sauf à connaître presque tout l'ensemble.

Ce n'est pas un théorème d'impossibilité : rien n'exclut une idée hors de cette famille.

---

## 6. Quantité d'information nécessaire, et la voie des restes chinois

Sous l'hypothèse de Riemann, |π(x) − li(x)| < E = √x · ln x / (8π) pour x ≥ 2657 (Schoenfeld, cité de mémoire). Il faut donc un module M > 2E, soit environ ½ log₂ x + log₂ ln x − 3,7 bits.

`modulo_besoin.py` (contrôle la borne sur 12 valeurs publiées de π(10ⁿ), n ≤ 23 : écart observé inférieur à 0,24·E) :

| x | bits à trouver | modules premiers nécessaires | exposant (ℓ−1)/(ℓ+1) du plus grand |
|---|---|---|---|
| 10¹⁶ | 28 | 2, 3, …, 29 (10 modules) | 0,93 |
| 10²⁰ | 35 | 2, 3, …, 31 (11 modules) | 0,94 |
| 10²³ | 40 | 2, 3, …, 37 (12 modules) | 0,95 |
| 10⁵⁰ | 86 | 2, 3, …, 71 (20 modules) | 0,97 |

- Le plus grand module vaut environ ½ ln x. Par les identités de ce rapport, son coût serait x^(1 − 4/ln x) ≈ x/55 : pire qu'un crible. Polymath4 fait la même remarque (« the methods deteriorate extremely rapidly in q »).
- Sans l'hypothèse de Riemann, l'intervalle connu est plus large (x·exp(−c√ln x)) et il faut près de log₂ x bits.
- Une approximation analytique calculée en temps T localise π(x) à x/T près environ **[heuristique]**. Avec T < √x elle est moins précise que li(x) : aucun gain.
- Utiliser des puissances de 2 à la place des petits premiers ne change rien : il faudrait π(x) modulo 2^35, donc les parités des nombres d'entiers à 2, 3, …, 34 facteurs premiers.

**Verdict : même en principe, la voie modulaire demande que le coût du module ℓ reste sous √x pour ℓ jusqu'à ½ ln x. Dans la famille étudiée, seul ℓ = 2 y parvient, et pour un seul bit.**

---

## 7. Ce qui reste ouvert

1. Σ τ₃ sous x^(1/2) (analogue de l'article de Li en degré 3). Donnerait π(x) mod 3 sous √x. C'est la seule piste que je vois pour un vrai progrès.
2. Parité du nombre d'entiers ≤ x à exactement deux facteurs premiers, sous √x. Donnerait π(x) mod 4.
3. L'exposant 4/9 des parités par classe : à confirmer par un programme équilibré (en C), et pour q général.

Je n'ai fait aucune recherche bibliographique nouvelle dans cette session ; les sources sont celles déjà lues (Polymath4, Lelechenko, Hirsch–Kessler–Mendlovic, Li).

---

## 8. Fichiers

| fichier | contenu | durée |
|---|---|---|
| `rapports/scripts/modulo_identites.py` | toutes les identités par force brute, x ≤ 200 000 | 3 s |
| `rapports/scripts/modulo_classes.py` | prototype : parités de π(x; q, ±1), q = 3, 4, 6, sous √x | 30 s |
| `rapports/scripts/modulo_tau3.py` | prototype : π(x) mod 3 en x^(5/9) | 5 s |
| `rapports/scripts/modulo_obstruction.py` | système linéaire de la section 5.2 | 1 s |
| `rapports/scripts/modulo_besoin.py` | bits et modules nécessaires | 1 s |

Chaque script se lance sans argument et affiche des lignes OK / ERREUR puis un bilan. Un calcul isolé : `python3 modulo_classes.py 10^13 4`.
