# Recherche — L'algorithme de Li pour D(N) en N^(9/28) : prototype et verdict

Date : 4 décembre 2026
Objet : programmer la méthode de Darren Li (arXiv 2609.29949, non relue, cœur produit par un modèle de langage, sans code) et dire si le gain annoncé sur N^(1/3) existe.

Notations : D(N) = Σ_{n ≤ N} τ(n) ; H = largeur du lissage ; M = longueur de la somme duale ; K = longueur d'un bloc ; e(x) = exp(2πix).

Étiquettes : **[vérifié]** (programme, contrôle indiqué), **[compté]** (décompte d'opérations, sans calcul numérique), **[papier]** (lecture seule).

---

## 1. Verdict

**Verdict (ii) : l'exactitude est reproduite, le gain n'est pas observable aux tailles accessibles.**

- **L'algorithme marche.** Le prototype calcule D(N) exactement par le schéma de Li, avec la somme duale par blocs et table partagée. Vérifié contre la marche convexe (`parite.py`) jusqu'à N = 10¹⁶. Aucune valeur fausse.
- **Je n'ai trouvé aucune erreur dans l'article.** Les formules (1) à (4), le poids W, la périodicité des clés, la restriction du 4ᵉ coefficient et le décompte des blocs sont justes sur tout ce que j'ai testé.
- **L'exposant 9/28 est compatible avec mon décompte**, mais seulement très loin : pente 0,3226 entre 10³² et 10⁴⁸, une fois ôté un facteur ln M. **[compté]**
- **Aucun gain entre 10⁸ et 10²⁰.** Même en comptant comme l'article (un bloc = 1 opération, une entrée de table = 1 opération), la version accélérée coûte 1,2 à 1,4 fois **plus** que la somme terme à terme. Le croisement est vers N ≈ 10³⁶ à 10⁴⁴.
- **Avec le vrai coût d'un bloc** (d + 1 ≈ 21 évaluations), pas de gain jusqu'à 10⁴⁴ au moins : rapport 2,9.
- **Les constantes écrites dans l'article sont inutilisables** (coupure 3·10¹³ fois trop longue, degré ~10⁸). Le prototype les remplace par des constantes mesurées. L'article est purement asymptotique.

Mes données **ne séparent pas** 1/3 de 9/28 aux tailles calculables (10⁸ à 10¹⁶) : l'écart N^(1/84) y vaut 1,2 à 1,6, et il est mangé par un facteur ln M ≈ 7 à 13. Le test qui a un sens est le rapport « somme duale accélérée / somme duale directe » au même H. Il est > 1 partout où j'ai pu calculer.

### Tableau de synthèse

| étape | ce qui est fait | état |
|---|---|---|
| A. formule lissée, somme duale terme à terme | D(N) exact, 2 × 64 valeurs de N de 10⁴ à 10¹², plus 10¹⁴, 10¹⁵, 10¹⁶ | **[vérifié]** |
| A. budget d'erreur | réel avant arrondi à moins de 1,1·10⁻³ d'un entier | **[vérifié]** |
| A. équilibre H + N/H² | minimum intérieur ; pente 0,341 (10⁸ à 10²⁰) | **[vérifié]** / **[compté]** |
| B. blocs + table partagée, K ≤ 8 | D(N) exact, 23 calculs (21 valeurs de N de 10⁷ à 10¹⁶) | **[vérifié]** |
| B. blocs longs isolés K = 64, 256 | table = somme directe à 4·10⁻⁸ près | **[vérifié]** |
| B. gain sur la somme duale | rapport accéléré / direct = 1,6 à 2,0 (pas de gain) | **[vérifié]** |
| B. exposant | 0,340 mesuré (10⁸ à 10¹⁶) ; 0,3226 corrigé du logarithme (10³² à 10⁴⁸) | **[vérifié]** puis **[compté]** |
| constantes de l'article (2³⁶, 2²⁰, degré log² N) | non suivies : impossibles | section 6 |

---

## 2. L'algorithme, écrit concrètement

Tout vient des sections 2 à 6 de l'article. Les écarts du prototype sont en section 6.

**Lissage.** En coordonnée racine : u(t) = (√N + L·t)², L = H/(4√N), δ = H/(4N), t ∈ [−1, 1]. Densité η paire sur [−1, 1].

- S = ∫ η(t)·D(u(t)) dt = Σ τ(n)·v(n), avec v(n) = ∫ de t_n à 1 de η, t_n = (√n − √N)/L.

**Fenêtre (exacte).** D(N) − S = Σ τ(n)·(1{n ≤ N} − v(n)). Seuls les n avec |n − N| ≤ H/2 + H²/(16N) comptent : H entiers. Le prototype obtient τ(n) par un crible avec les premiers ≤ √N.

**Terme principal.** J = ∫ η(t)·A(u) dt, A(u) = u(ln u + 2γ − 1) + 1/4. Forme close :

- J = 1/4 + (ln N + 2γ − 1)·N·(1 + δ²m₂) + 2N·(3δ²m₂/2 − δ⁴m₄/12), où m₂, m₄ sont les moments de η.
- Calculé en décimal à 60 chiffres (N ln N dépasse la double précision).

**Somme duale.** Voronoï, puis un seul terme du développement de Hankel de Y₁ :

- S = J + Re Σ_{m ≤ M} τ(m)·W(m)·e(2√(Nm)) + reste
- W(m) = (1 − i)·N^(1/4)/(2π·m^(3/4)) · F_δ(2L√m), F_δ(ξ) = ∫ η(t)·√(1 + δt)·e(ξt) dt
- Longueur : F_δ(ξ) est négligeable pour ξ > ξ₀, donc M = (ξ₀/2L)² = 4ξ₀²·N/H² = c·N/H².
- Reste : l'article annonce < N^(−1/4)/4 avec un seul terme de Hankel. Un terme suffit donc pour une erreur < 1/2.

**Accélération.** Σ τ(m)·T(m) = Σ_{a ≤ √M} [2·Σ_{b=a}^{M/a} T(ab) − T(a²)]. Chaque ligne a est coupée en blocs b = B + k, k < K.

- Phase du bloc : 2√(Na(B + Kt)) = Σ α_j t^j ; q_j = arrondi de α_j pour j ≤ 4 ; V(t) = phase − Σ q_j t^j.
- f(t) = W(a(B + Kt))·e(V(t)) est lisse. On l'interpole par un polynôme de degré d.
- Somme du bloc = Σ_i f(t_i)·Λ_i(K ; q₁ mod K, q₂ mod K², q₃ mod K³, q₄ mod K⁴). La table Λ ne dépend ni de N, ni de a, ni de B.
- Bloc permis si : K ≤ U_X (plafond de la couronne X ≤ ab < 2X), 8K ≤ B, et courbure (α₅ petit).
- Table : une transformée de Fourier en q₁ pour chaque (q₂, q₃, q₄). Seuls les résidus q₄ utiles sont construits.

---

## 3. Étape A : la formule lissée est exacte **[vérifié]**

Script : `li_etape_a.py` (20 contrôles, 86 s). Deux densités : la bosse de l'article, exp(−1/(1 − t²)), et une gaussienne d'écart type 1/7,5.

| contrôle | bosse (article) | gaussienne |
|---|---|---|
| D(N) exact, 64 valeurs de N de 10⁴ à 10¹² | 64 sur 64 | 64 sur 64 |
| pire écart du réel à l'entier | 1,4·10⁻⁴ | 1,1·10⁻³ |
| reste de Hankel × N^(1/4) (borne de l'article : 0,25) | 0,0073 | 0,0125 |
| reste absolu avec le 2ᵉ terme de Hankel | 5·10⁻¹⁰ | 6·10⁻⁹ |
| constante c dans M = c·N/H² (N = 10¹¹) | 1500 à 4500 | 130 à 166 |
| pente du coût optimal H + M, de 10⁸ à 10²⁰ | 0,362 | 0,341 |

Grandes valeurs, toutes exactes : 10¹⁴ + 31, 10¹⁵ + 37, 10¹⁶ + 61 (gaussienne, 3,4 s pour la dernière) ; 10¹⁴ + 31 (bosse).

Équilibre, N = 10¹¹ + 3, gaussienne. Exact pour les 8 valeurs de H.

| H | fenêtre | M | coût | écart à l'entier |
|---|---|---|---|---|
| 1 500 | 1 505 | 7 656 251 | 7 657 756 | +1,7·10⁻⁵ |
| 4 000 | 4 005 | 1 034 779 | 1 038 784 | +2,0·10⁻⁵ |
| 10 000 | 10 005 | 159 194 | 169 199 | −1,1·10⁻⁵ |
| **25 000** | 25 005 | 24 410 | **49 415** | −2,9·10⁻⁵ |
| 60 000 | 60 005 | 4 053 | 64 058 | −1,8·10⁻⁴ |
| 150 000 | 150 005 | 617 | 150 622 | −9,2·10⁻⁶ |
| 400 000 | 400 005 | 82 | 400 087 | +2,0·10⁻⁴ |
| 1 000 000 | 1 000 005 | 13 | 1 000 018 | −3,7·10⁻⁵ |

Lecture :

- Le coût est bien H + c·N/H², minimal vers H = (2cN)^(1/3). Exposant 1/3 confirmé avec la gaussienne.
- **Avec la bosse de l'article, la pente apparente est 0,36, pas 1/3.** Sa transformée ne décroît qu'en exp(−√(2πξ)). À tolérance fixe, ξ₀ croît comme ln² N et c comme ln⁴ N. L'article le dit (« fourth power of the logarithm »). C'est un facteur caché de plus.
- Le lemme 2 (un seul terme de Hankel) est juste, avec une marge de 20 à 34.
- Avec le 2ᵉ terme de Hankel, la formule tombe juste à 10⁻⁹. La formule (3) et le poids W sont donc corrects, y compris le facteur √(1 + δt).

---

## 4. Étape B : blocs et table partagée **[vérifié]**

Script : `li_etape_b.py` (17 contrôles, 84 s). Degré d = 20, |α₅| ≤ 0,25, K ≤ 8.

### 4.1 Exactitude

- Le découpage couvre chaque couple (a, b) une fois et une seule (157 049 couples comparés un à un).
- Table par transformée de Fourier = moments calculés directement ; clés prises modulo K^j : écart 2·10⁻¹³.
- D(N) exact par blocs dans 23 calculs : 5 valeurs fixes (10⁸ à 10¹²), 10 au hasard (10⁷ à 10¹⁰), 5 au réglage optimal (10⁸ à 10¹⁶), 3 variantes avec la bosse de l'article (même N).
- Pire erreur sur un bloc refait terme à terme : 6·10⁻¹⁰. Écart final à l'entier : toujours < 0,1 (contrôlé) ; au plus 1,2·10⁻⁴ sur les calculs affichés.
- Blocs longs isolés (N = 10¹⁶, K = 64 et 256, clé calculée seule) : erreur relative 4·10⁻⁸, qui est la précision de la phase en flottants 80 bits.
- Courbure violée (K = 1024, |α₅| ≈ 9) : la reconstruction est fausse (erreur 2 %). La condition est nécessaire.

### 4.2 Le test qui compte : somme duale accélérée contre directe, au même H

Décompte au sens de l'article : 1 par bloc, 1 par terme isolé, 1 par entrée de table (hors facteur d + 1). Somme directe : M termes.

| N | H | M (direct) | couples (a, b) | isolés | blocs K = 2 | blocs K = 4 | table | accéléré | rapport |
|---|---|---|---|---|---|---|---|---|---|
| 10⁸ + 7 | 300 | 156 272 | 946 720 | 4 392 | 85 022 | 193 071 | 4 160 | 287 040 | 1,84 |
| 10⁹ + 9 | 800 | 231 492 | 1 447 843 | 8 773 | 82 929 | 318 303 | 4 160 | 414 646 | 1,79 |
| 10¹⁰ + 19 | 1 500 | 702 279 | 4 781 743 | 9 551 | 181 302 | 1 102 397 | 4 224 | 1 298 312 | 1,85 |
| 10¹¹ + 3 | 4 000 | 1 034 779 | 7 246 103 | 9 645 | 388 129 | 1 615 050 | 4 416 | 2 018 257 | 1,95 |
| 10¹² + 39 | 12 000 | 1 196 290 | 8 463 812 | 10 228 | 388 646 | 1 919 073 | 4 736 | 2 323 776 | 1,94 |

Avec le plafond relevé pour forcer K = 8 (10¹⁰ + 19, bosse) : 604 612 blocs de 8, table 541 056, total 1 355 537 pour M = 817 282. Rapport 1,66. Toujours exact.

**Pourquoi il n'y a pas de gain.** La formule (4) remplace M termes par (M/2)·ln M couples (a, b) : 6 à 7 fois plus ici. Des blocs de longueur 4 ou 8 ne rattrapent pas ce facteur. Or le plafond de l'article donne K ≈ N^(1/28) : 2,7 pour 10¹², 3,7 pour 10¹⁶.

### 4.3 Coût total au meilleur réglage (calcul réel, exact)

H et plafond choisis pour minimiser le coût accéléré. Lissage gaussien, K ≤ 8.

| N | H | M | dual accéléré | total accéléré | total direct optimal | rapport |
|---|---|---|---|---|---|---|
| 10⁸ | 4 194 | 687 | 1 514 | 5 713 | 4 660 | 1,23 |
| 10¹⁰ | 19 470 | 3 677 | 8 356 | 27 831 | 21 633 | 1,29 |
| 10¹² | 90 373 | 19 324 | 49 903 | 140 280 | 100 414 | 1,40 |
| 10¹⁴ | 419 476 | 100 010 | 236 627 | 656 108 | 466 084 | 1,41 |
| 10¹⁶ | 1 947 036 | 511 841 | 1 022 136 | 2 969 177 | 2 163 374 | 1,37 |

Pentes mesurées : accéléré 0,340 ; direct 0,333. À comparer à 1/3 = 0,333 et 9/28 = 0,321. **Ces données ne distinguent pas les deux exposants**, et la pente accélérée est du mauvais côté.

---

## 5. Décompte pour de grands N **[compté]**

Script : `li_compte.py` (6 contrôles, 21 s). Même découpage que l'étape B, sans calcul numérique. Lignes échantillonnées (contrôle : 1,0001 fois le décompte complet). Le modèle de table borne bien la table réelle (étape B, contrôle 5).

### 5.1 Somme duale seule, sur la courbe de l'article M = N^(5/14)

| N | M | couples | blocs + isolés | table | dual accéléré | K max | accéléré / M |
|---|---|---|---|---|---|---|---|
| 10⁸ | 7,2·10² | 2,4·10³ | 1,3·10³ | 2,6·10² | 1,6·10³ | 2 | 2,19 |
| 10¹⁶ | 5,2·10⁵ | 3,4·10⁶ | 8,8·10⁵ | 1,5·10⁵ | 1,0·10⁶ | 4 | 1,99 |
| 10²⁴ | 3,7·10⁸ | 3,7·10⁹ | 4,7·10⁸ | 1,1·10⁸ | 5,8·10⁸ | 8 | 1,56 |
| 10³² | 2,7·10¹¹ | 3,5·10¹² | 2,2·10¹¹ | 8,3·10¹⁰ | 3,1·10¹¹ | 16 | 1,15 |
| 10³⁶ | 7,2·10¹² | 1,1·10¹⁴ | 6,8·10¹² | 2,6·10¹¹ | 7,0·10¹² | 16 | 0,98 |
| 10⁴⁰ | 1,9·10¹⁴ | 3,2·10¹⁵ | 1,4·10¹⁴ | 1,6·10¹³ | 1,5·10¹⁴ | 32 | 0,78 |
| 10⁴⁸ | 1,4·10¹⁷ | 2,7·10¹⁸ | 5,4·10¹⁶ | 1,4·10¹⁶ | 6,8·10¹⁶ | 64 | 0,49 |

- Pente du coût accéléré : 0,353 (10⁸ à 10²⁰), 0,334 (10³² à 10⁴⁸). Pente de M : 5/14 = 0,357.
- Divisé par ln M (le facteur de la formule (4)) : **0,3226**. L'article prédit 9/28 = 0,3214.
- Le mécanisme gagne donc bien un exposant, conforme au théorème 11. Mais il part avec un handicap de ln M/2.
- Premier N où l'accéléré passe sous M : vers 10³⁶.

### 5.2 Coût total, optimisé sur H et sur le plafond

| N | direct | accéléré, modèle article | rapport | accéléré, bloc = 21 | rapport |
|---|---|---|---|---|---|
| 10⁸ | 4,7·10³ | 6,0·10³ | 1,29 | 7,2·10³ | 1,54 |
| 10¹² | 1,0·10⁵ | 1,4·10⁵ | 1,37 | 1,7·10⁵ | 1,69 |
| 10¹⁶ | 2,2·10⁶ | 2,8·10⁶ | 1,28 | 4,3·10⁶ | 1,97 |
| 10²⁰ | 4,7·10⁷ | 6,0·10⁷ | 1,28 | 1,7·10⁸ | 3,60 |
| 10²⁸ | 2,2·10¹⁰ | 2,5·10¹⁰ | 1,16 | 7,4·10¹⁰ | 3,40 |
| 10³⁶ | 1,0·10¹³ | 1,0·10¹³ | 1,00 | 3,2·10¹³ | 3,20 |
| 10⁴⁴ | 4,7·10¹⁵ | 4,1·10¹⁵ | 0,88 | 1,3·10¹⁶ | 2,86 |

- Modèle article : pentes 0,332 (10⁸ à 10²⁰) puis 0,326 (10³² à 10⁴⁴). Premier gain de plus de 5 % : 10⁴⁴.
- Modèle « bloc = d + 1 = 21 » : aucun gain jusqu'à 10⁴⁴. Jusqu'à 10¹⁶, l'optimum de ce modèle est de **ne faire aucun bloc**.
- Ces tableaux prennent la gaussienne (c = 150) et un degré fixe. Avec la bosse et le degré log² N de l'article, le croisement recule encore.

Limites de ce décompte : grille en H de pas 1,35 ; constantes de mon découpage, pas celles de l'article ; la marche convexe coûte environ N^(1/3) opérations entières, avec une constante que je n'ai pas comparée.

---

## 6. Où l'article est vague ou impraticable, et ce que j'ai fait à la place

| point de l'article | problème | ce que fait le prototype |
|---|---|---|
| Coupure M* = 2³⁶·N·⌈log₂ N⌉⁴/H² (lemme 5) | pour N = 10¹², H = N^(1/3) : M* = 1,8·10²¹, contre 5,3·10⁷ utiles. Facteur 3·10¹³ | M choisi par une borne de queue calculée sur la vraie transformée de η, tolérance 10⁻³ |
| Décroissance de F : 16·exp(−√ξ/16) (lemme 4) | vraie mais très lâche ; la vraie est exp(−√(2πξ)) | table de F par transformée de Fourier rapide |
| Bosse exp(−1/(1 − t²)) | c croît en ln⁴ N ; c ≈ 5 000 à 20 000 de 10¹² à 10²⁰ | gardée, plus une gaussienne tronquée (c ≈ 150, masse négligée 3·10⁻¹⁴) |
| Degré du polynôme O(log² N) (lemme 7, théorème 8) | avec les constantes écrites, la borne sur l'ellipse est exp(π·2¹⁸·log₂² N/32) : degré ~ 6·10⁷ pour 10¹² | degré fixe 20 (28 pour K = 8), justesse contrôlée bloc par bloc |
| Courbure 2²⁰·N·a·K¹⁰ ≤ B⁹ (condition (9)) | donne \|α₅\| ≤ 5·10⁻⁵ : très prudent ; 3 fois plus de termes isolés | \|α₅\| ≤ 0,25 ; la constante de l'article est aussi testée (exact) |
| Moments T_r en base t^r | mal conditionnés en double précision | base de Lagrange aux nœuds de Tchebychev : même table, mêmes clés, même taille |
| Une table par couronne | — | une table par K, union des résidus q₄ demandés (≤ décompte de l'article) |
| Plafond U_X : C_X·U¹¹ ≤ X | sans constante | C_X·U¹¹ ≤ κX, κ optimisé ; K ≤ 8 en calcul réel (K = 16 : 3,5 Go par résidu q₄) |
| τ(n) dans la fenêtre par factorisation de Lenstra–Pomerance | non programmable simplement | crible avec les premiers ≤ √N |
| Arithmétique à O(log² N) bits | — | flottants 64 bits ; phases en 80 bits ; terme principal en décimal |

Trois remarques.

- **Le crible de la fenêtre coûte √N dans le prototype.** Ce coût (les π(√N) nombres premiers) n'est pas dans mes décomptes : je compte H, comme l'article. Pour H ≥ N^(1/3), le crible de Helfgott cité par l'article suffirait. Pour H = N^(9/28) < N^(1/3), il faut la factorisation, comme le dit l'article.
- **Pas de borne d'erreur prouvée dans le prototype.** Le budget est contrôlé par la mesure : écart à l'entier ≤ 1,1·10⁻³, blocs refaits terme à terme, comparaison finale avec la marche convexe. La phase en 80 bits limite le prototype à N ≈ 10¹⁶ à 10¹⁷.
- **Le polynôme ne peut pas être court.** Les quatre coefficients de V valent jusqu'à 1/2 chacun, donc la phase de e(V) varie jusqu'à π radians par coefficient sur le bloc. Mesuré : il faut d ≈ 20 pour une erreur de 10⁻¹⁰ (d = 12 donne 10⁻⁵), quel que soit N. Un bloc de longueur K ≤ d + 1 coûte donc plus cher par la table que terme à terme. Le gain réel demande K nettement supérieur à 21, soit N^(1/28) > 21 : N > 10³⁷.

Ce qui est confirmé dans l'article, point par point :

| affirmation | état |
|---|---|
| formule de Voronoï (1), formules (2) et (3), poids W, facteur F_δ | **[vérifié]** à 10⁻⁹ |
| reste de Hankel < N^(−1/4)/4 (lemme 2) | **[vérifié]**, mesuré 0,007 à 0,013 × N^(−1/4) |
| fenêtre de H entiers, correction exacte (lemme 6) | **[vérifié]** |
| réarrangement (4) | **[vérifié]** |
| moments périodiques en q_j modulo K^j ; table par transformée de Fourier (lemme 10) | **[vérifié]** |
| absorption de e(V) sous la condition de courbure (théorème 8) | **[vérifié]**, K = 2 à 256 |
| q₄ ne prend que ~ C_X·K⁴ valeurs (section 6) | **[vérifié]** : 1 à 10 résidus observés, sous la borne |
| décompte N^(1/22)·M^(17/22), exposant 9/28 (théorème 11) | **[compté]** : pente 0,3226 après division par ln M |
| vérifications d'exposants de la section 6 (U⁷/X ≤ 1 pour M ≤ N^(2/5), etc.) | **[papier]**, refaites à la main, justes |
| lemmes 3 à 5 avec leurs constantes ; lemme 7 | **[papier]** ; non refaits, constantes inutilisées |

---

## 7. Conséquence pour `recherche-tau3.md`

- Le maillon « blocs + table partagée », que ce rapport appelait le plus faible, **fonctionne** pour k = 2 dans un algorithme complet. Le décompte x^(13/27) pour T₃ garde donc sa base.
- Sa portée pratique reste nulle, comme annoncé en section 8 de ce rapport. Pour k = 2 le croisement est déjà vers 10³⁶ à 10⁴⁴ dans le modèle le plus favorable. L'écart d'exposant pour T₃ (1/54) est du même ordre que pour D (1/84).
- La marche convexe (`parite.c`) reste la bonne méthode pour D(N) à toute taille calculable.

---

## 8. Fichiers

| fichier | rôle | autotest |
|---|---|---|
| `rapports/scripts/li_commun.py` | lissage, terme principal, fenêtre, crible, poids W | — (module) |
| `rapports/scripts/li_etape_a.py` | étape A : D(N) exact, somme duale terme à terme | 20 contrôles, 86 s, `BILAN : OK` |
| `rapports/scripts/li_etape_b.py` | étape B : découpage, table, D(N) exact par blocs, décomptes réels | 17 contrôles, 84 s, `BILAN : OK` |
| `rapports/scripts/li_compte.py` | décompte pour N jusqu'à 10⁴⁸, pentes | 6 contrôles, 21 s, `BILAN : OK` |

Usage : `python3 li_etape_a.py`, `python3 li_etape_b.py`, `python3 li_compte.py` (sans argument). Calcul d'une valeur : `python3 li_etape_a.py 10**14+31` ou `python3 li_etape_b.py 10**12+39 12000`.

## 9. Ce qui reste ouvert

1. Un prototype en C avec arithmétique entière pour les phases : il irait à 10²⁰, sans changer le verdict (rapport 1,28 prévu).
2. Une borne d'erreur prouvée pour le degré fixe et la courbure relâchée.
3. Une variante qui éviterait le facteur ln M de la formule (4) : je n'en vois pas. La table a besoin d'une phase lisse en b, donc de τ(m) déplié en couples.
4. Comparer en temps réel, pas en opérations, avec la marche convexe : non fait. Le prototype Python n'est pas fait pour cela.
