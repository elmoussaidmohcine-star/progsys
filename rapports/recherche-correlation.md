# Parité de C_q(x) sans tableau : essai et résultat

Date : 5 décembre 2026
Origine : chemin 1 du cahier « Dix chemins » (somme décalée C_q).

## 1. Résultat

**On peut calculer la parité de C_q(x) sans tableau, mais pas sous √x : elle se ramène exactement à la somme à quatre variables déjà rencontrée au rapport n°8.**

| quantité | coût | état |
|---|---|---|
| parité de C_q(x), par cette réduction | x^(2/3) par nos moyens ; x^(1/2) au mieux connu | démontré ici, vérifié jusqu'à 300 000 |
| parité de C_q(x) sous √x | non obtenue | même obstacle que π(x) mod 4 |

La somme décalée n'est donc pas une voie nouvelle : c'est la quatrième écriture du même deuxième bit.

## 2. Notations

- Π(t) : nombre de puissances de premiers p^a ≤ t, a ≥ 1.
- q_t = Π(t) mod 2. C'est ce que donne l'hyperbole : q_t = (F(t) − 1)/2 mod 2, avec F(t) = Σ 2^ω(n).
- C_q(x) = Σ_{t ≤ x} q_{t−1}·q_t.
- L = ⌊log₂ x⌋ : nombre de puissances de 2 dans [2, x].

## 3. Première identité : C_q ne contient que Π(x) mod 4

    C_q(x) ≡ (Π − L) + ⌊Π/2⌋ + (Π mod 2)·x   (mod 2),   Π = Π(x)

**Preuve.** Le bit q vaut 1 entre la puissance de rang 2j−1 et celle de rang 2j. Ce plateau contribue s_{2j} − s_{2j−1} − 1 à C_q. Si Π est impair, le dernier plateau est ouvert et contribue x − s_Π. Modulo 2, la somme vaut donc (somme de toutes les puissances) + ⌊Π/2⌋ + (Π mod 2)·x. La somme des puissances a la parité du nombre de puissances impaires, soit Π − L.

**Conséquence.** Connaissant la parité de Π(x) (rapport n°7), la parité de C_q équivaut à ⌊Π(x)/2⌋ mod 2, c'est-à-dire à Π(x) mod 4. Aucune autre information sur les nombres premiers n'entre dans C_q modulo 2.

## 4. Deuxième identité : le calcul direct mène à Σ 4^ω

Posons g(n) = 2^(ω(n)−1) pour n ≥ 2 et G(t) = Σ_{2 ≤ n ≤ t} g(n) = (F(t) − 1)/2. Alors q_t = G(t) mod 2 et

    C_q(x) ≡ Σ_t G(t−1)  +  Σ_t g(t)·G(t−1)   (mod 2)

- **Premier terme.** Σ_t G(t−1) = Σ_n g(n)·(x − n). Modulo 2, il ne demande que les parités de G(x−1) et du nombre de puissances impaires : coût de la parité, x^(3/7).
- **Second terme.** Σ_{m < t} g(m)·g(t) = (G(x)² − Σ g(n)²)/2. Il demande Σ g(n)² modulo 4. Or g(n)² = 4^(ω(n)−1), donc

      Σ_{n ≤ x} 4^ω(n) ≡ 1 + 4·Π(x)   (mod 16)

4^ω(n) compte les écritures de n en quatre facteurs premiers entre eux deux à deux. C'est la somme à quatre variables du rapport n°8 (ligne ℓ = 4) : x^(2/3) par nos moyens, x^(1/2) au mieux connu, rien en dessous.

**Lecture.** Le produit de deux valeurs décalées du signal est une forme quadratique en g. Toute forme quadratique de ce type se ramène à la somme des carrés, et le carré de 2^ω est 4^ω. C'est la règle déjà trouvée au rapport n°9 : un module 4 demande quatre variables.

## 5. Ce que cela règle, ce que cela laisse

- **Réglé.** La somme décalée n'échappe pas à l'obstruction du rapport n°8. Le théorème sur les poids périodiques ne la couvrait pas ; la réduction ci-dessus la couvre.
- **Quatre écritures équivalentes du deuxième bit** : π(x) mod 4 ; parité du nombre d'entiers à deux facteurs premiers distincts ; parité de C_q(x) ; Σ 4^ω mod 16.
- **Laissé ouvert.** Un calcul de la somme à quatre variables modulo 16 sous √x. Rien de connu ; ce serait un résultat nouveau en soi.

## 6. Limites

- Vérification numérique jusqu'à 300 000 seulement ; les preuves sont courtes mais non relues.
- Les coûts x^(2/3) et x^(1/2) sont repris du rapport n°8, sans nouveau décompte.
- Je n'ai pas programmé le calcul de C_q par cette réduction à grande échelle : il n'apporterait rien de plus que `gen_tau4.py`.

## 7. Fichier

`rapports/scripts/correlation_cq.py` : trois contrôles, quelques secondes, `BILAN : OK`.
