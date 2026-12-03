# Rapport n°1 — Vers une formule des nombres premiers

Date : 3 décembre 2026
Objet : état des lieux après l'étude du spectre de la matrice des log-pgcd, et choix de la suite.

---

## 1. Où en est-on par rapport à l'objectif final

**L'objectif « formule simple et rapide des nombres premiers » n'est pas atteint**, et rien dans ce travail n'indique qu'il soit atteignable par cette voie.

Ce qui est obtenu est d'une autre nature, et je le crois inédit :

> Une matrice fabriquée **sans aucun nombre premier**, A_N = (log pgcd(i,j)) pour 1 ≤ i,j ≤ N,
> a un spectre qui **énumère les puissances de nombres premiers**, une valeur propre par puissance.
> En lisant ces valeurs propres avec une fonction explicite h, on retrouve les premiers un par un :
> **p = plafond( h⁻¹(valeur propre) )**.

Cette lecture est vérifiée pour tous les premiers de 5 à 3000, **sauf p = 37** (exception expliquée plus bas).
Ce n'est pas une formule rapide : calculer les valeurs propres coûte bien plus qu'un crible.

---

## 2. Rappel de ce qui était acquis

| # | Résultat | Statut |
|---|---|---|
| 1 | Cadre E : N écrit par ses exposants ; axes = puissances de premiers | classique |
| 2 | Théorème B : pgcd des multinomiaux, exposant ⌈(r − s_p(n))⁺/(p−1)⌉ | démontré |
| 3 | Théorème C : ppcm des multinomiaux = ∏ ppcm(1..⌊(n+r−1)/i⌋) / ((n+1)…(n+r−1)), et sa version q | démontré, possiblement nouveau |
| 4 | Rang de A_N = nombre de puissances de premiers ≤ N | démontré |
| 5 | Théorème D : spectre limite de A_N/N ; niveaux donnés par les zéros d'une q-Bessel de Hahn–Exton de base 1/p | démontré, vérifié à 10⁻²⁴ |
| 6 | Théorème E : k·λ_k → 1 équivaut au théorème des nombres premiers | démontré |
| 7 | Trois formules exactes de π(x) (ppcm, rangs, zéros de zêta) | exactes, non rapides |

Notations utilisées ci-dessous :

- λ_k : k-ième valeur propre limite de A_N/N (λ₁ = 0,82409).
- κ_{p,j} : j-ième valeur propre du bloc de l'axe p. **Niveau** : d = log p · κ_{p,j}.
- h(p) = log p · κ_{p,1} : niveau principal du premier p. On a h(p) ≈ log p / p.
- c_j : « charge » d'un niveau (carré de la projection du vecteur de couplage). Σ c_j = −ζ′(2)/ζ(2) = 0,569961 (vérifié).

---

## 3. Résultats nouveaux de cette étape

### 3.1 Théorème F — l'hypothèse de Riemann lue dans le spectre

Soit N_B(t) le nombre de valeurs propres λ_k > t, et y(t) la solution de log y / y = t.

- Sans hypothèse : N_B(t) = π(y(t)) + O(√y(t)).
- **L'hypothèse de Riemann équivaut à : N_B(t) = li(y(t)) + O(y(t)^(1/2+ε)) pour tout ε > 0.**

Preuve : l'entrelacement donne N_B = (nombre de niveaux > t) + 0 ou 1. Les niveaux principaux h(p) > t sont les p ≤ y(t) à O(1) près (bornes 1/p − 1/p² ≤ κ_{p,1} ≤ p/(p²−1)). Les niveaux des carrés, cubes, etc. sont en nombre O(√y).

Statut : démontré. C'est une traduction fidèle, pas une avancée vers la preuve de l'hypothèse.

### 3.2 Formule exacte des valeurs propres et des vecteurs propres

Les valeurs propres λ sont exactement les solutions de l'**équation séculaire**

    Σ_j  c_j / (λ − d_j)  =  1

et le vecteur propre associé a pour composantes √c_j / (λ − d_j) sur les niveaux.
Vérifié : la somme vaut 1,00000000 en λ₁.

Conséquence : le poids du vecteur propre sur son axe principal vaut 1 / (1 + c_k·H_k / G_k²), avec

- G_k = c_k / (λ_k − d_k),
- H_k = Σ_{j≠k} c_j / (λ_k − d_j)².

**Mécanisme de localisation.** G_k contient la somme des 1/p' sur les premiers p' < p, qui diverge comme log log p (Mertens). Donc G_k grandit, lentement, et le vecteur propre se concentre sur un seul axe. **Les vecteurs propres se localisent sur les axes parce que la somme des inverses des premiers diverge.**

Mesures (opérateur limite, 120 premiers tirés au hasard par tranche) :

| tranche de p | poids moyen sur l'axe | poids minimal | G moyen | décalage moyen | décalage max |
|---|---|---|---|---|---|
| 100 – 1 000 | 0,984 | 0,932 | 4,22 | 0,29 | 0,37 |
| 1 000 – 10 000 | 0,990 | 0,972 | 4,31 | 0,27 | 0,32 |
| 10 000 – 100 000 | 0,992 | 0,975 | 4,48 | 0,25 | 0,30 |
| 100 000 – 1 000 000 | 0,996 | 0,982 | 4,66 | 0,23 | 0,28 |

Statut : les formules sont exactes et démontrées. La convergence du poids vers 1 est expliquée et mesurée, **pas démontrée pour tous les p** : il faudrait borner le nombre de premiers très proches de p mieux que ne le font les cribles connus. Pour « presque tous » les p, la preuve me paraît faisable ; elle n'est pas rédigée.

### 3.3 La loi du décalage : lire les premiers dans le spectre

Le « décalage » est l'écart entre la valeur propre et son niveau, converti en unités de p. Il vaut environ 1/G_k, donc moins de 1.

**Conséquence : p = plafond( h⁻¹(λ) )**, où λ est la valeur propre située juste au-dessus du niveau h(p).

- Opérateur limite, tous les premiers 5 ≤ p < 3000 : vrai partout **sauf p = 37** (décalage 1,86).
- Explication de l'exception : le niveau du carré 4 = 2² (0,0914) tombe entre h(41) et h(37) et repousse la valeur propre de 37 vers le haut.
- Échantillons jusqu'à 10⁶ : décalage toujours inférieur à 0,37.

**Test sur la vraie matrice** (N = 60 000, aucun nombre premier en entrée). Valeurs y = h⁻¹(λ_k) lues à partir de la 3ᵉ valeur propre :

    4,79  6,74  10,62  12,68  16,60  18,68  22,63  28,46  30,58  35,17  37,35  40,89  42,83  45,48  46,87  52,76 ...
      5     7     11     13     17     19     23     29     31    (37)   [4]     41     43    [9]     47     53

- Chaque premier p apparaît comme une valeur dans ]p−1, p] : on lit p en arrondissant vers le haut.
- 35,17 est l'exception 37.
- 37,35 et 45,48 sont les « fantômes » des carrés 4 et 9 : **le spectre énumère les puissances de premiers, pas seulement les premiers.** Leur position est prévisible à partir de 2 et 3.
- Avec N = 60 000, tous les premiers de 5 à 167 sont lus correctement (sauf 37). La première erreur due à N fini est en 173. Avec N = 10 000, elle est en 41.

Statut : loi **observée et expliquée**, non démontrée. L'exception 37 montre qu'elle n'est pas universelle telle quelle.

### 3.4 Pas de forme fermée pour les niveaux

Le niveau κ_{p,1} admet un développement à coefficients entiers en x = 1/p :

    κ₁ = x − x² + x³ + x⁵ + x⁷ − x⁸ − 2x¹⁰ + x¹² + 7x¹³ + 10x¹⁴ + 12x¹⁵ − x¹⁶ − 31x¹⁷ − ...

(vérifié : la série en x = 1/7 redonne 0,1254249644). Je n'y reconnais aucun motif. Le niveau reste défini comme premier zéro d'une q-Bessel.

---

## 4. Limites, dites franchement

1. **Coût.** Pour lire les premiers jusqu'à x il faut une matrice de taille N nettement plus grande que x (N = 60 000 pour x = 167). Un crible fait cela instantanément.
2. **Circularité partielle.** La matrice A_N ne contient aucun premier, mais l'opérateur limite qui sert à l'analyser est défini avec eux. La lecture brute sur A_N est la seule partie réellement « sans premiers ».
3. **Rigueur.** L'entrelacement (démontré) garantit seulement que la valeur propre de p tombe entre p et le premier précédent. C'est la loi du décalage (observée) qui donne l'arrondi exact.
4. **Nouveauté.** Les recherches n'ont rien trouvé sur le spectre de (log pgcd) ni sur le lien avec Hahn–Exton, mais arXiv est inaccessible depuis cette session : je n'ai pas pu lire les articles voisins.
5. **Erreur corrigée.** Une version de mon code faussait la diagonale pour p > √N. Les calculs de ce rapport utilisent la version contrôlée contre la matrice complète (écart 10⁻¹⁵).

---

## 5. Choix de la suite — à vous de me guider

**Option A — Démontrer la loi du décalage.**
But : un théorème du type « p = plafond(h⁻¹(λ)) pour tout premier p hors d'un ensemble explicite d'exceptions (les collisions avec un carré ou un cube) ».
Intérêt : transformerait l'observation en vraie formule spectrale. Difficulté : contrôler les premiers voisins de p.

**Option B — Formules de trace.**
But : calculer exactement Σ λ_k^m pour m = 2, 3, 4… On a déjà Σ λ_k² = ζ″(2)/ζ(2). Ces sommes relient le spectre (indexé par les premiers) à des valeurs de zêta.
Intérêt : c'est le chemin naturel vers un lien direct entre ce spectre et les zéros de zêta. Difficulté : modérée, calculatoire.

**Option C — Corriger l'effet de N fini.**
But : comprendre l'écart entre λ_k(A_N)/N et sa limite, pour lire les premiers bien plus loin avec la même matrice.
Intérêt : pratique, rend la lecture utilisable. Difficulté : modérée.

**Mon avis :** B d'abord (résultats certains, et c'est là que zêta entre vraiment), puis A.

---

## 6. Fichiers de calcul

Dans `rapports/scripts/` :

| fichier | contenu |
|---|---|
| exp1.py, exp5.py | théorèmes B et C et leurs versions q |
| exp8.py | spectre limite, q-Bessel, entrelacement |
| exp11.py | lecture de π(x) dans le spectre |
| exp13.py | série de κ₁ |
| exp14.py | localisation des vecteurs propres, décalage |
| exp15.py, exp16.py | exceptions, lecture des premiers sur la vraie matrice |

Ces fichiers et ce rapport sont dans le dossier de travail mais **ne sont pas enregistrés dans git**.
