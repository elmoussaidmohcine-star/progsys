# Recherche — Généralisation de la méthode de parité, et recherche systématique du deuxième bit

Date : 4 décembre 2026
Objet : (1) chercher par ordinateur une route vers π(x) mod 4 ; (2) dire exactement ce que la méthode de `parite.c` calcule sous √x.
Suite de `rapports/recherche-modulo.md`, mêmes notations : ω(n), τ(n), π(x; q, a), D(y) = Σ_{n ≤ y} τ(n), F(x) = Σ_{n ≤ x} 2^ω(n), P₁(x) = nombre de puissances de premiers ≤ x, P₂(x) = nombre de n ≤ x avec ω(n) = 2.

Étiquettes : **[prouvé]** (démonstration élémentaire donnée), **[vérifié]** (contrôle numérique, script indiqué), **[papier]** (décompte de coût non programmé), **[heuristique]**, **[inconnu]**.

---

## 1. Résultat principal

**Le deuxième bit de π(x) reste hors de portée, et c'est maintenant un énoncé prouvé pour toute la famille : aucune combinaison linéaire entière de comptages sous l'hyperbole à poids périodiques ne donne π(x) modulo 4** (section 4).

**Mais la méthode donne plus que des parités de nombres de premiers. Elle donne des bits « quadratiques » : la parité du nombre de produits pq ≤ x dont les deux facteurs sont non-résidus pour un caractère quadratique** (section 3). Exemple : la parité du nombre de n = pq ≤ x avec p ≡ q ≡ 3 mod 4. Je ne l'avais pas vu dans le rapport précédent, et je ne sais pas si c'est connu.

| question | réponse | état |
|---|---|---|
| π(x) mod 4 par une identité linéaire de la famille | impossible | **[prouvé]** section 4 ; confirmé par calcul exact pour 14 modules |
| π(x) mod 4 par une fonction non linéaire des bits bon marché | rien trouvé (degré 1 sur 5 489 bits, degré 2 sur 100 bits, fonctions de deux quantités) | **[vérifié]** recherche nulle, limites en section 2.4 |
| π(x) mod 3 | rien trouvé parmi 877 traits ; retrouvé dès qu'on ajoute la somme à trois variables | **[vérifié]** |
| parité de π(x; q, a), q quelconque | oui, sous √x | **programmé** pour q quelconque (Python), vérifié |
| parité du nombre de paires de non-résidus | oui, sous √x, même coût | **[prouvé]**, **programmé**, vérifié jusqu'à 10⁹ contre un dénombrement direct |
| parité de P₂(x) (toutes les paires) | inaccessible par la famille | **[prouvé]** (même énoncé que la première ligne) |
| objet général calculé par la méthode | la matrice W(x) de la section 3 | **[prouvé]** |
| π(x) mod 4 par la somme à quatre variables | oui, en x^(2/3) : sans intérêt | **programmé**, vérifié jusqu'à 10¹¹ |

La recherche systématique est crédible : le même code retrouve toutes les identités connues (parité de π, parités par classe modulo 3, 4, 5, 7, 8, π + 2P₂ mod 4), et il a trouvé seul les bits quadratiques dès que la bonne famille de quantités a été mise dans la table.

---

## 2. Recherche systématique par ordinateur (but 1)

### 2.1 Ce qui est dans la table

Scripts : `gen_commun.py` (construction), `gen_recherche_lin.py`, `gen_recherche_quad.py`.

- Crible jusqu'à 2 000 000.
- 53 632 valeurs de x : 36 000 pour l'ajustement (16 000 consécutives et 20 000 aléatoires), 17 632 mises de côté pour le contrôle (8 000 consécutives et 9 632 aléatoires).
- 384 quantités exactes C(y) = Σ_{n ≤ y} f(n), évaluées en y = x, x/2, x/3 (et jusqu'à x/6 pour les principales). On garde les bits 0 à 3.

| famille | exemples | nombre |
|---|---|---|
| cœur | F = Σ 2^ω, Σ μ², Σ μ²·2^ω | 3 |
| χ₁ ∗ χ₂ | τ, Σ_{d\|n} χ(d) pour χ réel de conducteur 3, 4, 5, 7, 8, 12, et tous les produits de deux caractères | 55 |
| formes quadratiques | points entiers de u² + kv² ≤ y (k = 1, 2, 3, 5, 6, 7) et de u² + uv + v² ≤ y | 7 |
| poids n | Σ n·τ(n), Σ n·2^ω(n), Σ n·μ²(n), Σ n·r(n) | 4 |
| A (classes) | points (u, v) sous l'hyperbole, u ≡ a, v ≡ b mod q, q = 3, 4, 5, 8 | 67 |
| S (classes) | Σ 2^ω(n) sur n ≡ c mod q, q = 3, 4, 5, 7, 8, 12, 13, 16 | 42 |
| W (classes) | couples (u, v) premiers entre eux, uv ≤ y, u ≡ a, v ≡ b mod q, q = 3, 4, 5, 7, 8, 12 | 92 |
| G réel | Σ Π(1 + ψ(p^k)), ψ réel, au total et par classe de n | 33 |
| G quartique | Σ Π(1 + χ(p^k)), χ d'ordre 4 modulo 5, 13, 16 : parties réelle, imaginaire, et leur somme, au total et par classe de n | 81 |

S'y ajoutent 52 quantités « racine », bon marché par nature car elles ne dépendent que des premiers ≤ √x : π(x^(1/k)), le nombre de puissances p^k (k ≥ 2) par classe, P₂(√x). L'une d'elles est le report de l'addition π + (P₁ − π), produit de deux bits connus.

Deux quantités de la table ne sont bon marché que sur le papier : Σ μ²·2^ω, et le nombre de n ≤ x avec ω(n) = 2 et un facteur carré (x^(7/15), section 5.4). Elles ne servent qu'à relier entre eux les contrôles.

### 2.2 Les tests

1. **Degré 1 sur F₂.** Chaque bit de chaque quantité est un vecteur de F₂ indexé par les x. On calcule le rang sur les x d'ajustement, puis on demande si la cible est dans l'espace engendré. Si oui, on vérifie la relation sur les x de contrôle.
2. **Degré 1 sur F₃**, pour π(x) mod 3 : chiffres en base 3 des quantités modulo 9, et leurs carrés.
3. **Degré 2 sur F₂** : 100 bits indépendants choisis, et leurs 4 950 produits deux à deux.
4. **Fonction quelconque de deux quantités** : pour chaque paire (A mod 16, B mod 16), on apprend la valeur majoritaire de la cible dans chacune des 256 cases, et on mesure le taux de réussite sur le contrôle.

Garde-fous : le nombre de x d'ajustement dépasse largement le rang (36 000 contre 2 990, puis contre 4 967) ; aucune relation vraie sur l'ajustement ne s'est révélée fausse sur le contrôle (compteur affiché, toujours 0) ; une cible de bruit pur n'est jamais trouvée.

### 2.3 Résultats

**Degré 1, F₂ : 5 489 bits, rang 2 990.** (`gen_recherche_lin.py`, 37 s)

| cible | sans les familles W et G (2 825 bits, rang 1 968) | avec |
|---|---|---|
| contrôle : π(x) mod 2 | trouvé | trouvé |
| contrôles : parité de π(x; q, a) pour (q, a) = (4, 1), (4, 3), (3, 1), (5, 2), (7, 3), (8, 5) | trouvés | trouvés |
| contrôle : bit 1 de P₁ + parité de P₂ (c'est F mod 8) | trouvé | trouvé |
| contrôle : bit 1 de π + parité de #{pq ≤ x} | trouvé | trouvé |
| paires de non-résidus modulo 5, 13, 16 (section 3) | absentes | **trouvées** |
| **bit 1 de π(x)** | absent | **absent** |
| bit 1 de P₁(x) | absent | absent |
| **parité de P₂(x)** | absent | **absent** |
| parité de #{pq ≤ x} | absent | absent |
| paires de résidus modulo 5 (contrôle négatif) | absent | absent |
| bruit | absent | absent |

« Trouvé » veut dire : dans l'espace sur l'ajustement, et relation exacte sur tous les x de contrôle.

**Degré 1, F₃ : 877 traits, rang 761, 9 000 x.** π(x) mod 3 est absent. Dès qu'on ajoute le deuxième chiffre de Σ 3^ω (somme à trois variables, pas bon marché), il est trouvé et vrai sur le contrôle.

**Degré 2, F₂ : 5 051 monômes, rang 4 967.** (`gen_recherche_quad.py`, 19 s)

- Contrôles : avec a = π mod 2, b = π(x; 4, 1) mod 2, c = π(x; 5, 2) mod 2, les cibles a·b et ab + ac + bc sont absentes au degré 1 et trouvées au degré 2.
- Bit 1 de π, bit 1 de P₁, parité de P₂, parité de #{pq} : **absents**.

**Fonction de deux quantités : 60 quantités, 1 830 paires, 9 632 x de contrôle.**

| cible | meilleur taux de réussite |
|---|---|
| contrôles (π mod 2 ; bit1(P₁) + P₂ ; bit1(π) + #{pq}) | 1,0000 |
| bit 1 de π | 0,522 |
| parité de P₂ | 0,516 |
| parité de #{pq ≤ x} | 0,518 |
| bruit | 0,514 |

Le hasard donne 0,5 avec un écart-type de 0,005 ; le maximum sur 1 830 paires atteint normalement 0,517. Le 0,522 vient d'une paire différente quand on change le tirage (0,516 avec une autre graine) : c'est du bruit.

### 2.4 Ce que la recherche exclut, et ce qu'elle n'exclut pas

Elle exclut, pour les quantités de la table :

- toute relation « cible = somme modulo 2 de bits » ;
- toute relation de degré 2 entre les 100 bits du jeu réduit ;
- toute dépendance, même partielle, à deux quantités modulo 16.

Elle n'exclut pas :

- une fonction de degré 3 ou plus, ou de degré 2 sur l'ensemble des 5 489 bits (15 millions de produits : hors de portée de l'échantillon) ;
- des quantités absentes de la table : autres modules, arguments x/k avec k grand, bits au-delà du quatrième, sommes à trois variables ;
- une relation qui demanderait un nombre de termes croissant avec x. C'est le cas naturel : #{pq ≤ x} = Σ_p π(x/p) demande les parités de π(x/p) pour tous les p, pas seulement pour x/2, …, x/6.

Pour les relations linéaires à coefficients entiers, la section 4 remplace cette recherche par une preuve.

---

## 3. Ce que la méthode calcule : l'énoncé général (but 2)

### 3.1 L'objet

Pour un module q et deux classes a, b premières à q :

    W[a][b](x) = #{(u, v) : u, v ≥ 1, pgcd(u, v) = 1, uv ≤ x, u ≡ a, v ≡ b mod q}

**Énoncé 1 [prouvé].** Avec A[a][b](y) = #{(u, v) : uv ≤ y, u ≡ a, v ≡ b mod q} :

    W[a][b](x) = Σ_{d premier à q} μ(d) · A[a/d][b/d](x/d²)

Preuve : tout couple (u, v) s'écrit de façon unique (du′, dv′) avec u′, v′ premiers entre eux ; inversion de Möbius. ∎

Chaque A est un comptage de points entiers sous une hyperbole décalée, région convexe, en (y/q²)^(1/3). La somme sur d se coupe comme dans `parite.c`. Comme d² n'est pas ≡ 1 modulo q en général, il faut les sommes de μ(d) **par classe de d** : table, puis récurrence Σ_{k premier à q} M_{c/k}(y/k) = [c = 1].

**Toutes les quantités des rapports précédents sont des combinaisons des W** : F(x), les sommes par classe, Σ χ(n)·2^ω(n), Σ Π(χ₁(p^k) + χ₂(p^k)) pour deux caractères quelconques, réels ou complexes (c'est Σ χ₁(u)χ₂(v) sur les couples premiers entre eux). La méthode calcule donc φ(q)(φ(q)+1)/2 entiers exacts (W est symétrique), et rien d'autre.

### 3.2 Ce que W contient

Un entier n = P₁⋯P_k, produit de k puissances de premiers distincts, contribue à W[a][b] par le nombre de façons de couper {P₁, …, P_k} en deux parties de produits a et b. Notons N_c(x) le nombre de puissances de premiers p^k ≤ x avec p^k ≡ c mod q.

**Énoncé 2 (niveau 1) [prouvé] [vérifié].** Pour toute classe c :

    Σ_{ab = c} W[a][b](x) = Σ_{n ≤ x, n ≡ c} 2^ω(n) ≡ [c = 1] + 2·N_c(x)   (mod 4)

On en tire la parité de π(x; q, c) pour chaque classe. Plus généralement, pour tout poids g périodique : Σ_{p^k ≤ x} g(p^k) mod 2.

**Énoncé 3 (niveau 2) [prouvé] [vérifié].** Soit ψ un caractère quadratique modulo q. Alors

    #{(u, v) premiers entre eux, uv ≤ x, ψ(u) = ψ(v) = −1} ≡ 2·#{n ≤ x : n = P·Q, ψ(P) = ψ(Q) = −1}   (mod 4)

où P, Q sont des puissances de deux premiers distincts. Le membre de gauche est une somme de W[a][b]. La même identité vaut en se restreignant à n ≡ c mod q, pour chaque classe c.

Preuve. Soit n avec k composantes où ψ = −1, et j où ψ = +1. Il faut mettre un nombre impair des k dans u, et il doit en rester un nombre impair dans v : k pair, k ≥ 2. Cela fait 2^(k−1) choix, fois 2^j pour les autres composantes, soit 2^(ω(n)−1). Ce nombre est multiple de 4 dès que ω(n) ≥ 3. Il vaut 2 si ω(n) = 2. ∎

Exemples :

- q = 4 : la parité du nombre de n = pq ≤ x avec p ≡ q ≡ 3 mod 4 (plus les termes p^a q^b) est le deuxième bit de W[3][3](x).
- q = 5 : séparément, la parité du nombre de pq avec {p, q} ≡ {2, 3} mod 5, et celle du nombre de pq avec p ≡ q ≡ ±2 mod 5.
- q = 8 : les parités des nombres de paires de classes {3, 5}, {3, 7}, {5, 7}, chacune séparément.

C'est une information nouvelle sur les nombres premiers, et elle est quadratique : c'est la parité d'un nombre de paires. Elle ne se déduit pas des parités par classe en x, x/2, …, x/6 (section 2.3, colonne « sans »).

**Ce qui reste mêlé [prouvé] [vérifié].** Avec u non-résidu et v résidu, on obtient N₋ + 2·P₊₋ modulo 4 : le deuxième bit du nombre de premiers non-résidus, ajouté à une parité de paires mixtes. Jamais l'un sans l'autre. C'est la même situation que F mod 8.

**Vérification.** `gen_identites.py` lignes 2a, 2b, 2c : tous les x ≤ 200 000, sept caractères réels. `gen_classes_q.py` : contre un dénombrement direct des paires jusqu'à x = 10⁹ (57 417 807 paires pour q = 5).

### 3.3 Les caractères d'ordre 4 n'apportent rien de plus

Soit χ d'ordre 4 (modulo 5, 13, 16, 17), à valeurs dans Z[i], et G(x) = Σ_{n ≤ x} Π_{p^k ‖ n} (1 + χ(p^k)). Chaque facteur vaut 2, 0, 1 + i ou 1 − i : toujours divisible par 1 + i.

- Modulo 2 : G ≡ 1 + (1 + i)·#{p^k : χ(p^k) = ±i}. **[prouvé] [vérifié : 3a]**
- Modulo 2 + 2i : G ≡ 1 + 2N₁ + (1 + i)N_i + (1 − i)N₋ᵢ + 2·P_nn, où P_nn compte les n = P·Q avec χ(P), χ(Q) ∈ {i, −i}. **[prouvé] [vérifié : 3b]**

P_nn est la paire de non-résidus du caractère quadratique χ². C'est l'énoncé 3 pour ψ = χ², rien de plus. J'avais d'abord trouvé le bit quadratique par cette voie ; la recherche systématique a montré qu'il sortait déjà des W modulo 8, sans caractère complexe.

- Caractère d'ordre 3, anneau Z[ω] : 1 + χ(p) est une unité quand χ(p) ≠ 1. Aucun filtrage selon ω(n) modulo 2. Modulo l'idéal premier au-dessus de 3, χ(p) ≡ 1, donc χ₁(p) + χ₂(p) ≡ 2 : jamais nul. **Rien modulo 3 avec deux caractères complexes** : c'est la section 5.1 du rapport précédent, qui vaut dans tout anneau d'entiers.
- Seuls les caractères d'ordre une puissance de 2 filtrent, et ils ne donnent que des projections de W.

---

## 4. Pourquoi le deuxième bit échappe : preuve, et calcul exhaustif

### 4.1 Énoncé

**Énoncé 4 [prouvé].** Soit H(n) = Σ_{uv = n} h(u, v), où h est un poids entier périodique. Soit j ≥ 1. Si H(n) ≡ 0 modulo 2^j pour tous les n produits de deux ou de trois premiers distincts (ne divisant pas la période), alors H(p) ≡ 0 modulo 2^(j−1) pour tout premier p.

Preuve. Posons g(u, v) = h(u, v) + h(v, u), fonction des classes. Pour n = p₁p₂ : H = g(1, n) + g(p₁, p₂) ≡ 0, donc g(a, b) ≡ −g(1, ab). Pour n = p₁p₂p₃ : H = g(1, n) + g(p₁, p₂p₃) + g(p₂, p₁p₃) + g(p₃, p₁p₂) ≡ −2·g(1, n). Donc 2·g(1, ·) ≡ 0 modulo 2^j, et H(p) = g(1, p) ≡ 0 modulo 2^(j−1). ∎

C'est l'énoncé 5.2 du rapport précédent, étendu à ℓ = 2 : pour ℓ impair on perdait tout, pour ℓ = 2 on garde exactement un bit.

**Conséquence [prouvé].** Une identité Σ_{n ≤ x} H(n) ≡ c·π(x) + (termes portés par les entiers ayant un facteur carré, ou au moins quatre facteurs premiers, ou un petit facteur premier) modulo 2^j, vraie pour tout x, impose c ≡ 0 modulo 2^(j−1). On ne lit donc que la parité de π(x).

Portée. Sont couverts, parce qu'ils se ramènent à un tel H :

- toutes les combinaisons entières de comptages sous l'hyperbole à poids périodiques, évalués en x/d² (d quelconque) et en x/k (k borné) : pour n sans facteur carré et sans petit facteur premier, seul le terme en x compte ;
- F, les sommes par classe, les W, les Σ (χ₁ ∗ χ₂), les comptages de cercle et d'ellipse ;
- les sommes à poids n, car n modulo 2^j est périodique.

Si l'on autorise en plus les parités de paires de l'énoncé 3, rien ne change : on les retranche, et on retombe sur l'énoncé 4.

Non couvert : une fonction non linéaire des bits (c'est l'objet de la section 2) ; une méthode qui calculerait autrement les termes à deux et trois facteurs premiers.

### 4.2 Calcul exhaustif pour un module donné

`gen_structure.py` (0,4 s) traite la question comme un problème de réseau. Les inconnues sont les X_m(x) = nombre de n ≤ x de « type » m (les classes des composantes). W = M·X, où M est une matrice d'entiers explicite. Ce qu'on peut lire modulo les puissances de 2 est le saturé 2-adique du réseau des lignes de M. Le calcul est exact. Les types sont tronqués à K composantes, ce qui ne peut qu'agrandir l'accessible : les réponses négatives sont donc rigoureuses.

| q | groupe | K | rang | parités par classe | parités de paires accessibles | 2ᵉ bit de π, ou d'une classe | parité de P₂ |
|---|---|---|---|---|---|---|---|
| 3, 4 | Z/2 | 8 | 3 | 2 | 1 | non | non |
| 5 | Z/4 | 7 | 10 | 4 | 2 | non | non |
| 7 | Z/6 | 6 | 21 | 6 | 3 | non | non |
| 8, 12 | (Z/2)² | 7, 6 | 10 | 4 | 5 | non | non |
| 13 | Z/12 | 5 | 78 | 12 | 6 | non | non |
| 15, 16 | Z/2 × Z/4 | 5 | 36 | 8 | 10 | non | non |
| 17 | Z/16 | 4 | 136 | 16 | 8 | non | non |
| 21 | Z/2 × Z/6 | 4 | 78 | 12 | 15 | non | non |
| 24 | (Z/2)³ | 5 | 36 | 8 | 17 | non | non |
| 40, 60 | Z/2 × Z/2 × Z/4 | 4, 3 | 136 | 16 | 34 | non | non |

- **Dans tous les cas, les parités de paires accessibles sont exactement celles de l'énoncé 3** (paires de non-résidus, par classe de n, pour chaque caractère quadratique). **[vérifié]** pour ces 14 modules ; je n'ai pas de preuve générale de l'égalité, seulement de l'inclusion.
- La dimension ne change pas quand K augmente (testé pour q = 3, 5, 7, 8, 13, 24).
- Les paires où l'une des composantes est dans le noyau de tous les caractères quadratiques (par exemple p ≡ 1 mod q) ne sont jamais accessibles. Comme il y a toujours de tels premiers, **la parité de P₂ est inaccessible pour tout q**.
- Avec r caractères quadratiques indépendants, on obtient de l'ordre de r·2^r parités sur 4^r/2 types de paires : une fraction qui tend vers 0.
- Au niveau 3, pour q = 5, deux bits de plus apparaissent, qui mêlent paires et triplets (par exemple {2, 4} + {2, 2, 2} + {2, 3, 3}). Pour q = 4, il n'y a rien d'autre : W porte exactement trois bits « propres ».

---

## 5. Catalogue : Σ_{p^k ≤ x} g(p^k) mod 2 pour quels poids g ?

Règle de base **[prouvé] [vérifié : ligne 1]** : pour tout poids entier w, Σ_{n ≤ x} w(n)·2^ω(n) ≡ w(1) + 2·Σ_{p^k ≤ x} w(p^k) (mod 4). La question est seulement : pour quels w le membre de gauche se calcule-t-il sous √x ?

| poids g | ce qu'on obtient | coût | nouveau ? |
|---|---|---|---|
| g = 1 | parité de π(x) | x^(3/7) programmé (C) | — |
| g périodique modulo q | parités de π(x; q, c), toutes les classes | x^(3/7) **[papier]** ; programmé en C pour q divisant 24, en Python pour q quelconque | oui : un bit par classe |
| indicatrice d'un intervalle ]y, x] | parité de π(x) − π(y) | deux calculs | non : différence de deux parités |
| classe × intervalle | parité du nombre de premiers de ]y, x] dans une classe | deux calculs | non : combinaison linéaire |
| g(p) = coefficient de t^p modulo (2, G(t)) (Polymath4, théorème 1.3) | Σ t^p dans F₂[t]/(G) | x^(1/2 − c), c non précisé, pour un intervalle court | voir 5.1 |
| caractère réel ψ | Σ ψ(p) mod 2 = parité de π : rien | — | non |
| caractère χ d'ordre 4, dans Z[i] | Σ χ(p^k) mod 2 : les parités de N₁ + N₋₁ et de N_i + N₋ᵢ | comme les classes | non : moins que les classes |
| caractère d'ordre 2^j | parités sur les classes regroupées par ±χ | comme les classes | non |
| caractère d'ordre impair, dans Z[ω] | rien modulo 2 de plus que les classes ; rien modulo 3 | — | non |
| idéaux premiers de Z[i] par norme | π_K(x) mod 4 | comme q = 4 | voir 5.2 |
| **paires** : n = P·Q, ψ(P) = ψ(Q) = −1 | parité du nombre de paires | comme les classes | **oui** (section 3) |

### 5.1 Le polynôme de Polymath4

Si G(t) divise t^m − 1, alors t^p ne dépend que de p modulo m, et **[prouvé] [vérifié : ligne 7]** :

    Σ_{p ≤ x} t^p ≡ Σ_{c mod m} (π(x; m, c) mod 2) · t^c   (mod 2, G)

C'est donc une combinaison linéaire des parités par classe modulo m. Ce qui est nouveau n'est pas l'information, mais l'accès : m peut valoir jusqu'à 2^(deg G) − 1, bien au-delà des q que la méthode par classes atteint. On n'obtient que deg G bits, projection des m parités.

Polymath4 annonce q = O(N^(c/10)) en temps N^(1/2 − c/4). Par les classes, mon décompte donne un coût proportionnel à q^(4/3)·x^(3/7) **[papier]**, donc sous √x tant que q < x^(3/56). Mesuré : à x = 10¹⁰, 0,4 s pour q = 5 et 1,5 s pour q = 13 ; le rapport 3,7 est celui prévu, (13/5)^(4/3) = 3,6.

### 5.2 Corps de nombres

Pour K = Q(i) : π_K(x) = 2·π(x; 4, 1) + [x ≥ 2] + π(√x; 4, 3). **[prouvé] [vérifié : 5a, par un calcul indépendant à partir des coefficients de ζ_K]**

Donc **π_K(x) modulo 4 se calcule sous √x**, à partir de la parité de π(x; 4, 1). Deux bits d'une fonction de comptage de premiers, mais ce n'est que la parité par classe sous un autre nom. De même pour tout corps quadratique, et π_K(x) modulo 2n pour un corps abélien de degré n (mod 6 pour un corps cubique cyclique) **[prouvé, non programmé]**.

La méthode appliquée dans le corps lui-même (2^ω sur les idéaux) demande ζ_K²/ζ_K(2s), donc quatre variables : pas bon marché, et inutile.

### 5.3 Ce qui est « bon marché » : critère

Il faut que la somme à deux variables Σ_{uv ≤ y} w(d²uv) se calcule en y^(1/3). C'est le cas si w(uv) se sépare en un nombre borné de produits α(u)β(v) : poids périodique (au plus q² termes). L'intervalle s'obtient par différence. Le poids t^n n'est pas séparable ; Polymath4 le traite par un autre découpage, avec un gain non précisé.

### 5.4 Le deuxième bit par la force **[papier]**

#{pq ≤ x} = Σ_{p ≤ √x} (π(x/p) − π(p)) + correction. En calculant chaque parité de π(x/p) par la méthode pour p ≤ x^(4/11), et par un crible jusqu'à x^(7/11) pour les autres : **π(x) mod 4 en x^(7/11) ≈ x^0,636**. C'est au-dessus de √x, et sans intérêt pratique. Le même décompte donne x^(7/15) pour les termes p²q (c'était 9/19 dans le rapport précédent, avec l'ancien exposant 4/9).

---

## 6. Module général ℓ

**Énoncé [prouvé] [vérifié : 6a, ℓ = 3, 4, 5, 6].** Pour tout entier ℓ ≥ 2 : Σ_{n ≤ x} ℓ^ω(n) ≡ 1 + ℓ·P₁(x) (mod ℓ²).

**[prouvé] [vérifié : 6b pour ℓ = 4].** ℓ^ω = τ_ℓ ∗ h_ℓ, où h_ℓ est portée par les entiers puissants et a pour facteur local (1 + (ℓ−1)X)(1 − X)^(ℓ−1). Pour ℓ = 4 : h(p²) = −6, h(p³) = 8, h(p⁴) = −3.

Donc π(x) mod ℓ coûte ce que coûte T_ℓ(x) = Σ_{n ≤ x} τ_ℓ(n), somme à ℓ variables. La section 4 montre qu'on ne peut pas faire avec moins de variables.

**Exposant élémentaire [papier].** On fixe les k − 2 plus petites variables et on compte les deux autres par l'hyperbole en y^(1/3). La récurrence e_k = e_(k−1) + (1 − e_(k−1))/k donne **e_k = 1 − 4/(3k)**.

Détail pour k = 4 : Σ_{a ≤ b} (x/(ab))^(1/3) avec b ≤ (x/a)^(1/3), soit x^(5/9)·Σ_{a ≤ x^(1/4)} a^(−5/9) = x^(5/9 + 1/9) = x^(2/3). L'autre découpage, T₄(x) = 2·Σ_{n ≤ √x} τ(n)·D(x/n) − D(√x)², donne aussi x^(1/3)·(√x)^(2/3) = x^(2/3).

| ℓ | somme | élémentaire, D en y^(1/3) | avec D en y^(9/28) (Li) | meilleur connu | état |
|---|---|---|---|---|---|
| 2 | τ, puis Σ_d μ(d) D(x/d²) | 3/7 ≈ 0,429 | 14/33 ≈ 0,424 | 14/33 | programmé (3/7) |
| 3 | τ₃ | 5/9 ≈ 0,556 | 23/42 ≈ 0,548 | 1/2 (Hirsch–Kessler–Mendlovic) | programmé (5/9) |
| 4 | τ₄ | **2/3 ≈ 0,667** | 37/56 ≈ 0,661 | 1/2 (HKM) | programmé (2/3) : `gen_tau4.py` |
| 5 | τ₅ | 11/15 ≈ 0,733 | — | 1/2 (HKM) | papier |

- Pour ℓ = 4, l'exposant élémentaire 2/3 est celui du calcul de π(x) **entier** par la méthode combinatoire. Aucun gain.
- Le 1/2 de HKM pour τ_k, k ≥ 4, est cité d'après ma lecture de leur énoncé général (sommes de fonctions multiplicatives en √x) ; je n'ai pas revérifié le cas k = 4.
- `gen_tau4.py` : π(x) mod 4 contre un crible pour 540 valeurs de x ≤ 30 000, puis contre les valeurs publiées de π(10ⁿ), n = 4 à 11. Tout concorde. 6 s pour 10¹⁰, 55 s pour 10¹¹. La table de D est plafonnée, donc le facteur mesuré (8 à 9 par décade) ne confirme pas 2/3.

---

## 7. Prototype pour q quelconque

`gen_classes_q.py` calcule la matrice W(x) exacte, puis en tire les parités de π(x; q, c) pour toutes les classes, et le bit quadratique quand q a un caractère d'ordre 4 (q = 5, 13, 16). C'est le premier programme du dépôt où d² n'est pas ≡ 1 modulo q.

| contrôle | étendue | résultat |
|---|---|---|
| comptage sous l'hyperbole décalée, non symétrique | 23 433 cas contre la force brute | correct |
| matrice W exacte | q = 5, 7, 8, 13, 16 ; 419 valeurs de x ≤ 10⁵ | correct |
| parités de π(x; q, c), toutes les classes | idem | correct |
| bit quadratique | idem, q = 5, 13, 16 | correct |
| contre un crible complet | q = 5, 7, 13, 16 ; x = 10⁷ à 10⁹ | correct |
| contre `c/classes` (programme C existant) | q = 3, 4, 8, 12 ; x = 10¹² | identique (lancé à la main, pas dans le script) |
| somme des bits = parité publiée de π(x) | q = 5, 7, 13 ; x = 10¹⁰ à 10¹³ | correct |

| x | parités de π(x; 5, c), c = 1, 2, 3, 4 | paires de non-résidus mod 5 : (toutes, p ≡ q) | temps (Python, 1 cœur) |
|---|---|---|---|
| 10¹⁰ | 1, 0, 1, 0 | 1, 0 | 0,4 s |
| 10¹¹ | 0, 0, 0, 0 | 1, 0 | 1,3 s |
| 10¹² | 0, 1, 0, 0 | 0, 0 | 4,2 s |
| 10¹³ | 0, 1, 0, 1 | 1, 1 | 13 s |

- Au-delà de 10⁹, les bits individuels et le bit quadratique ne sont **pas vérifiés** indépendamment : seule leur somme l'est.
- Facteur mesuré : 3,2 par décade, soit un exposant 0,50. Le réglage est le plus simple (seuil x^(1/3), coût x^(4/9) sur le papier, facteur attendu 2,8). **L'exposant 3/7 pour q général n'est donc pas confirmé par la mesure**, seulement décompté : la structure est celle de `parite.c`, avec φ(q)² comptages par d et une table de Mertens par classe.

---

## 8. Ce qui est prouvé, vérifié, non vérifié

**Prouvé** (élémentaire, démonstration dans ce texte) : énoncés 1 à 4 ; la conséquence « pas de deuxième bit par identité linéaire » ; les identités des caractères d'ordre 4 ; Σ ℓ^ω mod ℓ² ; la réduction du polynôme de Polymath4 aux parités par classe ; π_K mod 4.

**Vérifié seulement** : l'égalité « parités de paires accessibles = paires de non-résidus » (14 modules) ; les résultats nuls de la recherche systématique (x ≤ 2·10⁶).

**Papier** : tous les exposants pour q général (3/7, dépendance en q^(4/3)) ; 2/3 pour ℓ = 4 et la formule 1 − 4/(3k) ; 7/11 et 7/15 ; le coût de Σ μ²·2^ω.

**Non vérifié** : les bits par classe et le bit quadratique au-delà de 10⁹ ; le 1/2 de HKM pour τ₄.

**Inconnu** : si les bits quadratiques sont déjà dans la littérature (aucune recherche bibliographique dans cette session) ; s'ils servent à quelque chose ; une méthode pour la parité de P₂ sous √x.

Ce qui reste ouvert, par ordre d'intérêt :

1. Σ τ₃ sous x^(1/2) : toujours la seule piste pour π(x) mod 3.
2. La parité de P₂(x) sous √x par une idée hors de la famille. La section 4 dit qu'elle ne viendra pas d'une identité de comptage sous l'hyperbole.
3. Mettre les bits quadratiques dans `classes.c` : pour q divisant 24, il suffit de garder W[a][b] modulo 4 au lieu de leurs sommes. Non fait.

---

## 9. Fichiers

| fichier | contenu | durée |
|---|---|---|
| `rapports/scripts/gen_commun.py` | construction de la table (quantités, cibles) ; lancé seul : contrôle de 8 quantités contre une force brute | 0,5 s |
| `rapports/scripts/gen_recherche_lin.py` | recherche de degré 1 sur F₂ et F₃, avec contrôles | 37 s |
| `rapports/scripts/gen_recherche_quad.py` | recherche de degré 2, et fonctions de deux quantités | 19 s |
| `rapports/scripts/gen_structure.py` | calcul exact du réseau, 14 modules | 0,4 s |
| `rapports/scripts/gen_identites.py` | identités des sections 3, 5, 6, tous les x ≤ 200 000 | 2 s |
| `rapports/scripts/gen_classes_q.py` | prototype : matrice W, parités par classe, bit quadratique, q quelconque | 54 s |
| `rapports/scripts/gen_tau4.py` | π(x) mod 4 par la somme à quatre variables | 62 s |

Chaque script se lance sans argument et se termine par `BILAN : OK`. Un calcul isolé : `python3 gen_classes_q.py 10^12 5`.
