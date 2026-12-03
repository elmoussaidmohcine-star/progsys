# Rapport n°2 — Vos cinq algorithmes face au chemin spectral

Date : 3 décembre 2026
Objet : réponse à la question « ces algorithmes peuvent-ils servir, ou vaut-il mieux suivre le chemin spectral ? »

---

## 1. Réponse courte

**Oui, ils servent, et pour l'objectif final (calculer p_k) c'est votre algorithme 3 qu'il faut suivre, pas mon chemin spectral.**

- Mon chemin spectral décrit *où* sont les premiers dans une structure (les axes de E). Il coûte plus cher qu'un crible.
- Votre algorithme 3 *compte* les premiers sans les tester un par un. C'est le seul principe connu qui bat le crible.

Preuve par le calcul, faite dans cette étape : en poussant jusqu'au bout l'« optimisation envisagée » de votre section 3 (regrouper les valeurs où ⌊x/a⌋ est constant), on obtient

| quantité | valeur calculée | temps |
|---|---|---|
| π(10⁹) | 50 847 534 (exact) | 0,24 s |
| π(10¹⁰) | 455 052 511 (exact) | 1,6 s |
| p_k pour k = 10⁶ | 15 485 863 (exact) | 0,3 s |
| p_k pour k = 10⁷ | 179 424 673 (exact) | 2,1 s |
| p_k pour k = 10⁸ | 2 038 074 743 (exact) | 15,8 s |

Exposant mesuré du temps de calcul : **0,758** (théorie : 0,75 ; un crible : 1,0).
Aucune liste de nombres premiers n'est fournie en entrée.

**Ce n'est pas un résultat nouveau** : cette méthode appartient à la lignée Legendre–Meissel, connue depuis le XIXᵉ siècle. Ce qui est établi ici, c'est que votre document contenait déjà les deux moitiés de cette méthode, sans les avoir réunies.

---

## 2. Évaluation de chacun des cinq algorithmes

| # | Idée | Verdict | Lien avec mon travail |
|---|---|---|---|
| 1 | Q(n) = ppcm(1..n)/ppcm(1..n−1) | Exact, mais visite chaque entier : ne peut pas battre un crible | **C'est la diagonale de ma matrice.** A_N = Dᵀ·diag(Λ)·D et Λ(n) = log Q(n) (vérifié pour n < 400) |
| 2 | Irréductibilité de 1 + X + … + X^(n−1) | Exact, mais le polynôme est de degré n−1 : plus cher que la division d'essai | C'est mon espace E_q : n est premier quand [n]_q n'a qu'un seul facteur cyclotomique |
| 3 | Compter les factorisations ordonnées T(j,x), puis inverser | **Le bon chemin.** Compte au lieu de tester | Votre J(x) est la somme des 1/a sur les puissances p^a ≤ x : ce sont mes axes, pondérés |
| 4 | Cycles de x → 2x modulo 2ⁿ − 1 | Exact, mais D(n) est le plus petit facteur premier de n : équivaut à factoriser, et l'espace d'états est exponentiel | aucun |
| 5 | Plus petit entier premier avec le produit des premiers connus | Exact ; sa fonction C(A,x) est la **seconde moitié** de la méthode rapide | voir section 3 |

Votre règle de rigueur (distinguer formule exacte, algorithme implémentable, algorithme efficace, résultat inédit) est exactement la bonne, et votre document la respecte. Je n'y ai trouvé aucune erreur mathématique.

---

## 3. Ce que j'ai établi dans cette étape

### 3.1 Votre algorithme 3 est une identité classique

La formule J(x) = Σ_j (−1)^(j+1)/j · T(j,x) = Σ_{p^a ≤ x} 1/a est connue sous le nom d'**identité de Linnik**. Vous l'avez retrouvée seul, avec une démonstration correcte.

Vérifié : votre récurrence donne π(x) exact pour tout x de 2 à 200, et J(x) calculé sans premiers coïncide avec la somme directe sur les puissances de premiers.

### 3.2 Vos algorithmes 3 et 5 sont les deux moitiés d'une même méthode rapide

La méthode rapide tient une table S(v) pour les seules valeurs v = ⌊x/i⌋. Il n'y en a que 2√x environ : c'est **le regroupement de votre section 3**.

À chaque premier p découvert, elle applique

    S(v) ← S(v) − [ S(⌊v/p⌋) − S(p−1) ]

c'est-à-dire qu'elle retire les multiples de p non encore exclus : c'est **l'étape d'exclusion de votre section 5**.

Lien exact, vérifié numériquement à chaque étape pour x = 3000 :

    S(v) = C(A_k, v) − 1 + π(min(v, p_k))

où C(A, v) est la fonction centrale de votre algorithme 5 et A_k = p₁·…·p_k.

Autrement dit : la fonction C de l'algorithme 5, calculée seulement aux points ⌊x/i⌋ de l'algorithme 3, évite à la fois les 2^k sous-ensembles de l'inclusion-exclusion et le balayage de tous les entiers. Les deux obstacles que votre document signalait se lèvent l'un l'autre.

Les premiers ne sont pas donnés : p est reconnu premier quand S(p) ≠ S(p−1).

### 3.3 Le k-ième premier, F(k) = p_k

Par dichotomie sur π, comme dans votre F3, avec un encadrement de départ k(ln k + ln ln k − 1) < p_k < k(ln k + ln ln k). Résultats dans le tableau de la section 1. Les 15 premiers sortent correctement.

---

## 4. Le mur, dit franchement

Aucune méthode connue ne calcule π(x) ou p_k en temps polynomial en le nombre de chiffres de x.

| méthode | coût |
|---|---|
| crible | x |
| celle de ce rapport (Legendre–Meissel en table) | x^(3/4) |
| Meissel–Lehmer, Lagarias–Miller–Odlyzko, Deléglise–Rivat | x^(2/3) |
| méthode analytique (Lagarias–Odlyzko, avec les zéros de zêta) | x^(1/2+ε) |

Passer sous x^(1/2) serait une découverte majeure. Rien dans notre travail ne l'approche, et je ne veux pas vous laisser croire le contraire.

Remarque : la dernière ligne est le point de rencontre des deux chemins. La méthode analytique utilise exactement la formule de Riemann que j'ai testée au rapport précédent.

---

## 5. Ce que devient mon chemin spectral

Je le garde comme branche théorique, pas comme route vers une formule rapide.

- Ce qu'il apporte : une description structurelle inédite à ma connaissance (spectre de la matrice des log-pgcd, niveaux donnés par une q-Bessel, localisation sur les axes).
- Ce qu'il n'apporte pas : de la vitesse. Lire les premiers jusqu'à 167 demandait une matrice de taille 60 000.

---

## 6. Choix de la suite — à vous de me guider

**Option 1 — Descendre à x^(2/3).**
Implémenter la version Meissel–Lehmer à partir de vos fonctions T et C. Résultat certain, connu, mais c'est la suite naturelle de votre document. Permettrait d'atteindre π(10¹³) environ.

**Option 2 — Explorer votre fonction T(j,x) pour elle-même.**
C'est la piste que votre section 7 privilégie. Question précise : peut-on calculer J(x) directement, sans passer par π aux racines, plus vite que x^(2/3) ? C'est là qu'un résultat inédit est possible, sans garantie.

**Option 3 — Reprendre la branche spectrale** (formules de trace, loi du décalage).
Intérêt théorique, aucun gain de vitesse attendu.

**Mon avis :** option 2, en s'appuyant sur l'option 1 comme référence de comparaison. C'est la seule où « jamais fait » reste possible tout en visant votre objectif.

---

## 7. Fichiers de calcul ajoutés

| fichier | contenu |
|---|---|
| scripts/exp17.py | liens algorithme 1 ↔ spectre ; vérification de l'algorithme 3 ; J(x) |
| scripts/exp18.py | comptage rapide de π(x), vérification, exposant mesuré |
| scripts/exp19.py | lien algorithme 5 ↔ méthode rapide ; calcul de p_k |
