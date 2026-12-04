# Rapport n°8 — Le deuxième bit et la généralisation de la méthode

Date : 4 décembre 2026
Objet : suite du rapport n°7. Deux recherches demandées : obtenir un deuxième bit de π(x) sous √x ; généraliser la méthode de la parité.

---

## 1. Résultat

**Deuxième bit : toujours pas, en pratique. Une piste existe sur le papier pour π(x) mod 3, aucune pour π(x) mod 4.**

**Généralisation : un énoncé général est établi, et il donne une information nouvelle : la parité du nombre de certaines *paires* de nombres premiers.**

| question | réponse | état |
|---|---|---|
| π(x) mod 3 sous √x | x^(13/27) ≈ x^0,4815 sur le papier | décompte d'exposants ; ni démontré, ni programmé |
| π(x) mod 4 sous √x | non | obstruction démontrée pour toute cette famille |
| recherche par ordinateur d'une identité cachée | rien trouvé | les identités connues sont toutes retrouvées par le même code |
| parité du nombre de produits pq ≤ x avec p et q non-résidus | oui, au même coût que la parité de π(x) | identité démontrée et vérifiée |
| parités par classe pour un module quelconque (5, 7, 13…) | oui | prototype Python vérifié jusqu'à 10⁹ |

Détail : `rapports/recherche-tau3.md` et `rapports/recherche-generalisation.md`. J'ai relancé les dix scripts de contrôle : aucun échec.

---

## 2. π(x) mod 3 : x^(13/27) sur le papier

### Le raisonnement

- π(x) mod 3 coûte ce que coûte T₃(x), le nombre de triplets (a, b, c) avec abc ≤ x (rapport n°7).
- L'article de Li (septembre 2026) calcule la somme analogue à deux variables en N^(9/28), sous la barrière géométrique N^(1/3). Il lisse la somme, corrige exactement une petite fenêtre, et regroupe la somme duale en blocs lus dans une table commune.
- Transposée à trois variables, la même stratégie ne casse à aucune étape. L'équilibre des coûts donne **x^(13/27)**.

### Pourquoi ce n'est pas un résultat

- C'est un décompte d'exposants. Les lemmes correspondants pour trois variables ne sont pas écrits.
- Tout repose sur l'article de Li : non relu par des pairs, cœur attribué par son auteur à un modèle de langage, aucun programme.
- Le gain sur √x est x^(1/54) : un facteur 2,3 à 10²⁰. Les facteurs logarithmiques l'effacent à toute taille accessible.
- Je ne sais pas si cette transposition est déjà connue.

### Ce qui est vérifié

Trois scripts (`tau3_*.py`, 29 contrôles) : le calcul des exposants retrouve les valeurs de Li pour deux variables ; la formule lissée est comparée à des valeurs exactes jusqu'à 10⁷ ; le mécanisme de table est testé sur des exemples. Ils ne prouvent pas le décompte.

### Corrections à des rapports précédents

- La ligne « 23/42 » de `recherche-modulo.md` était optimiste : il y manque une étape que la méthode de Li ne fournit pas.
- La méthode utilisable pour π(x) mod 3 reste celle en x^(5/9).

---

## 3. π(x) mod 4 : obstruction renforcée

Rappel : π(x) mod 4 équivaut à la parité de P₂(x), le nombre d'entiers ≤ x ayant exactement deux facteurs premiers distincts.

**Démontré cette fois.** Aucune combinaison linéaire à coefficients entiers de comptages sous l'hyperbole à deux variables, avec poids périodiques, ne donne π(x) mod 4 ni la parité de P₂. Cela couvre les arguments x/d² et x/k pour k borné.

**Cherché par ordinateur.** 384 quantités exactes calculables à bas coût, prises en x, x/2, x/3…, soit 5 489 bits ; 36 000 valeurs de x pour l'ajustement, 17 632 pour le contrôle, x ≤ 2·10⁶.

| test | deuxième bit de π, parité de P₂ | identités connues |
|---|---|---|
| combinaisons linéaires modulo 2 | absents | toutes retrouvées |
| combinaisons linéaires modulo 3 (pour π mod 3) | absent | retrouvée quand on ajoute la somme à trois variables |
| produits de deux bits, sur 100 bits | absents | retrouvées |
| fonction quelconque de deux quantités | taux de réussite 0,52 (hasard : 0,51) | 1,00 |

**Ce que cela n'exclut pas :** les relations de degré 3 ou plus ; les quantités hors de la table ; surtout, les relations dont le nombre de termes grandit avec x.

**Par d'autres routes, sur le papier :** la somme à quatre variables coûte x^(2/3) par nos moyens, x^(1/2) au mieux connu, et plus de x^(9/16) par la méthode de Li transposée. Aucune ne passe sous √x.

---

## 4. Généralisation de la méthode

### L'objet général

Pour un module q, la méthode calcule exactement, pour toutes les classes a et b :

    W[a][b](x) = nombre de couples (u, v) premiers entre eux, uv ≤ x, u ≡ a, v ≡ b mod q

Tout ce que nous avions (la somme F, les sommes par classe, les sommes avec caractères) est une combinaison linéaire de ces nombres. Démontré.

### Niveau 1 : les parités par classe

La somme des W[a][b] avec ab ≡ c donne la parité du nombre de premiers ≡ c mod q. C'est ce que fait `classes.c` pour q divisant 24. Le prototype `gen_classes_q.py` le fait pour q quelconque.

### Niveau 2 : des parités de paires (nouveau pour nous)

Pour un caractère quadratique ψ modulo q :

    #{(u, v) premiers entre eux, uv ≤ x, ψ(u) = ψ(v) = −1}  ≡  2 · #{n = P·Q ≤ x : ψ(P) = ψ(Q) = −1}   (mod 4)

où P et Q sont des puissances de premiers distincts.

**Exemple.** La parité du nombre de produits pq ≤ x avec p ≡ q ≡ 3 mod 4 se lit dans W[3][3](x).

- Démonstration élémentaire, en cinq lignes, dans le fichier.
- Vérifié par l'agent contre un crible jusqu'à 10⁹, et par moi, avec un programme indépendant, pour tout x ≤ 20 000 modulo 4.
- La recherche par ordinateur de la section 3 a retrouvé ces bits seule, une fois les W ajoutés à la table.

**Portée.** C'est une information quadratique sur les nombres premiers, alors que tout ce qu'on avait était linéaire. Mais elle ne donne pas le deuxième bit de π(x) : les paires contenant un premier « résidu » restent invisibles. J'ai vérifié qu'en combinant plusieurs caractères on ne les atteint pas : il faudrait un module qui grandit avec x, et le coût explose.

Je ne sais pas si cette identité figure dans la littérature ; aucune recherche bibliographique n'a été faite dessus.

### Catalogue des poids

| poids sur les premiers | ce qu'on obtient | information nouvelle ? |
|---|---|---|
| périodique (classes) | parité par classe | oui, un bit par classe |
| intervalle, classe × intervalle | différence de deux parités | non |
| polynôme de Polymath, Σ t^p modulo 2 | combinaison des parités par classe | non |
| caractère réel | parité de π(x) | non |
| caractère d'ordre 4 (entiers de Gauss) | le bit de paires ci-dessus | non, même bit |
| caractère d'ordre impair | rien de plus | non |
| idéaux premiers des entiers de Gauss | parité de π(x; 4, 1) sous un autre nom | non |

### Module premier ℓ quelconque

π(x) mod ℓ se ramène à une somme à ℓ variables. Démontré et vérifié.

| ℓ | coût par nos moyens | meilleur coût connu | état |
|---|---|---|---|
| 2 | 3/7 | 14/33 sur le papier | programmé |
| 3 | 5/9 | 1/2 ; 13/27 sur le papier | programmé à 5/9 |
| 4 | 2/3 | 1/2 | programmé (`gen_tau4.py`) |
| 5 | 11/15 | 1/2 | décompte |

---

## 5. Limites

- **13/27** : décompte non démontré, dépendant d'un article non vérifié. À ne pas citer comme un résultat.
- **Bits par classe et bits de paires au-delà de 10⁹** : seuls leurs recoupements sont contrôlés.
- **Exposants du prototype général** : il mesure un facteur 3,2 par décade, proche de √x. L'exposant 3/7 pour un module quelconque n'est pas confirmé par la mesure.
- **Recherche par ordinateur** : un résultat nul jusqu'à 2·10⁶ sur une table finie n'est pas une preuve d'impossibilité.
- **Bibliographie** : aucune recherche nouvelle pour ce rapport.

---

## 6. Suite possible

**Option A — Faire relire.** Trois points pour un spécialiste : l'exposant 3/7 (rapport n°7), l'identité sur les paires, et le décompte 13/27. C'est ce que je recommande ; je peux compléter la note en anglais.

**Option B — Programmer l'article de Li pour deux variables.** Ce serait le seul vrai test de cet article, donc du 13/27. Travail long, résultat incertain.

**Option C — Ajouter les bits de paires à `classes.c`.** Facile ; donne ces bits jusqu'à 10²⁰.

---

## 7. Fichiers

| fichier | contenu |
|---|---|
| `rapports/recherche-tau3.md` | somme à trois variables sous √x ; décompte 13/27 |
| `rapports/scripts/tau3_*.py` | trois scripts de contrôle |
| `rapports/recherche-generalisation.md` | énoncé général, obstruction, recherche par ordinateur |
| `rapports/scripts/gen_*.py` | sept scripts : recherche d'identités, structure, classes pour q quelconque, somme à quatre variables |

    cd rapports/scripts
    python3 gen_classes_q.py
    python3 gen_recherche_lin.py
