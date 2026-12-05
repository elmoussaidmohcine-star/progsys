# Recherche — L'hypothèse de Riemann annoncée démontrée : état exact, et ce que cela change pour nos programmes

Date : 5 décembre 2026
Objet : ce qui est prouvé et vérifié, ce que vaut la page « parité en x^o(1) », les conséquences explicites pour compter et situer les nombres premiers.
Script de contrôle : `rapports/scripts/rh_consequences.py` (sans argument, 14 s, `BILAN : OK`).

Abréviations : HR = hypothèse de Riemann pour ζ. HRG = la même pour toutes les fonctions L de Dirichlet.

Étiquettes : **[lu]** énoncé lu à la source dans cette session (adresse donnée) ; **[extrait]** vu seulement dans un résumé de moteur de recherche, non vérifié ; **[mémoire]** cité de mémoire, non relu ; **[calculé]** obtenu par le script ; **[déduit]** raisonnement fait ici.

---

## 1. Réponse directe

1. **Une preuve formelle de HR et de HRG (Dirichlet) existe, et des machines l'ont acceptée.** L'archive Lean de Levent Alpöge (20 novembre 2026, écrite avec Claude) exporte cinq théorèmes : HR sous la forme officielle de Mathlib, et HRG pour tout module et tout caractère. Plusieurs personnes indépendantes ont refait la vérification, avec deux noyaux écrits séparément. Axiomes : les trois axiomes standards de Lean, rien d'autre. **[lu]** sur trois dépôts et quatre prépublications arXiv.
2. **Aucun mathématicien n'a encore validé l'argument.** Pas d'article de l'auteur, pas d'arbitrage. Les auteurs de la version courte l'écrivent eux-mêmes. **[lu]**
3. **Je n'ai pas pu lire la déclaration officielle du 21 novembre** (site inaccessible d'ici). Son existence et son contenu me viennent d'une prépublication qui la cite **[lu]** et d'extraits de presse **[extrait]**.
4. **La page « parité de π(x) en temps x^o(1) » est inaccessible d'ici.** Ce que j'en sais vient d'extraits. Je la juge **non crédible en l'état** pour un vrai temps de calcul. Elle ne doit pas remplacer notre x^(3/7). Un test simple est possible dès qu'on y a accès (section 3).
5. **Pour nos programmes, HR ne change aucun exposant et aucun résultat numérique.**
   - La borne explicite de Schoenfeld était **déjà un théorème jusqu'à 10²⁵** environ, donc sur toute notre plage. **[lu]** + **[calculé]**
   - Sous HR, li(x) laisse inconnus 28 bits de π(x) à 10¹⁶ et 44 bits à 10²⁵. Notre bit de parité n'y change rien. **[calculé]**
   - HR ne donne ni comptage exact, ni intervalle plus court que √x. Trouver un premier de façon déterministe reste en √x, ce qu'on savait déjà faire sans HR.
6. **Ce que HR et HRG apportent vraiment** : des garanties valables pour tout x, sans plafond ; et, par HRG, un test de primalité déterministe simple au-delà de 2⁶⁴.

---

## 2. Ce qui est prouvé, et avec quel degré de certitude

### 2.1 Les énoncés **[lu]**

Sources : `https://raw.githubusercontent.com/leanprover-community/riemann-hypothesis/main/README.md` (dépôt de la communauté Lean) ; `https://raw.githubusercontent.com/nasqret/riemann-rev/main/README.md` (tableau de bord d'un tiers, qui cite les définitions Lean) ; définition Mathlib lue dans `Mathlib/NumberTheory/LSeries/RiemannZeta.lean` au commit `0df444a3`.

| théorème Lean | contenu |
|---|---|
| `riemannHypothesis` | HR, avec la définition `RiemannHypothesis` de Mathlib : tout zéro de ζ autre que −2, −4, … et que s = 1 a pour partie réelle 1/2 |
| `riemannZeta_eq_zero_re` | le même énoncé, écrit sans la définition de Mathlib |
| `LFunction_ne_zero_of_half_lt_re` | L(s, χ) ≠ 0 pour Re s > 1/2, pour tout module N et tout caractère χ (sauf s = 1 si χ est principal) |
| `LFunction_eq_zero_re` | tout zéro de L(s, χ) avec 0 < Re s < 1 a pour partie réelle 1/2 |
| `LFunction_eq_zero_re_of_isPrimitive` | le précédent, pour les caractères primitifs |

- **C'est donc HR et HRG pour les fonctions L de Dirichlet.** Pas les fonctions zêta de Dedekind, pas les autres fonctions L. **[lu]** (notes de vérification du dépôt miroir).
- **Aucun sous-produit explicite.** Les cinq énoncés disent où sont les zéros, rien d'autre. Aucune constante, aucune borne sur π(x) n'est dans l'archive, à ce que j'ai lu. Les bornes explicites de la section 4 viennent d'articles classiques, qui ne sont pas formalisés.

### 2.2 Les vérifications **[lu]**

| point | état | source lue |
|---|---|---|
| taille de l'archive d'origine | 175 187 fichiers, 17 374 215 lignes, aucun commentaire | notes de vérification, dépôt `Deicyde/riemann-hypothesis` |
| axiomes | `propext`, `Classical.choice`, `Quot.sound` seulement ; aucun `sorry` | les trois dépôts |
| l'énoncé est-il le bon ? | comparé à un fichier écrit à part, qui n'importe que Mathlib ; outil « Comparator » | dépôt de la communauté |
| noyaux | noyau de Lean, et NanoDA (écrit en Rust, indépendant) | tableau de bord |
| reprises indépendantes | S. DeDeo, E. Arledge, A. Sutherland (MIT), S. Teżewski | tableau de bord ; journaux d'origine non lus (sites bloqués) |
| version courte | 25 novembre, L. Sernau « avec mes collègues d'Anthropic, et Claude » : 112 827 lignes, mêmes cinq théorèmes | `https://raw.githubusercontent.com/lsernau/grh-lean/main/README.md` |
| suivi | le dépôt de la communauté construit chaque version et échoue sur tout axiome en plus | dépôt de la communauté |

### 2.3 Réserves

| réserve | détail | état |
|---|---|---|
| pas de lecture humaine | « No mathematician has read it through, and no paper comes with it » (dépôt de la version courte) | **[lu]** |
| pas d'article de l'auteur | une note de 4 pages (`alpo.ge/remark.pdf`) ; rien sur arXiv sous son nom à ce sujet | note non lue (site bloqué) ; liste arXiv de l'auteur **[lu]** |
| version de Lean | l'archive est figée sur Lean 4.33.1, antérieure à deux corrections du noyau ; les vérificateurs ont donc rejoué la preuve avec Lean 4.36.0 et des noyaux indépendants | **[lu]** notes de vérification |
| une critique | J. L. Nielsen : des « certificats géométriques » de l'archive sont triviaux (un prédicat vaut `True`). E. Schiller (arXiv:2611.37492) refait la construction et répond : cela n'invalide pas un terme accepté par le noyau, mais « ce n'est pas une certification » | résumé et conclusion de Schiller **[lu]** ; texte de Nielsen non lu |
| exposés écrits | B. Liu, arXiv:2611.38136 : « preuve écrite complète » de HRG d'après la version courte, non arbitrée. O. Holtz, arXiv:2612.03144 : dérivation courte, où une borne arithmétique « n'est pas démontrée ici » | résumés **[lu]** |
| déclaration du 21 novembre | Lean FRO et Mathlib Initiative, « Lean verification of the Riemann Hypothesis ». Schiller la cite et en résume le contenu : la bibliothèque compile, l'énoncé est comparé par deux outils, une preuve exportée est vérifiée. La phrase « full confidence » et le fait qu'elle ne nomme que HR (pas HRG) | existence et contenu **[lu]** chez Schiller ; phrases exactes **[extrait]** seulement |
| Institut Clay | aucune information trouvée. Le règlement du prix demande une publication et un délai de deux ans | **[mémoire]** |
| annonces concurrentes | un extrait de presse parle d'une preuve de HRG « écrite à la main » par un autre auteur | **[extrait]**, non vérifié, je n'en tiens pas compte |
| article Wikipédia | cité dans la consigne | non lu (site bloqué) |

### 2.4 Mon appréciation

- **Fait établi** : l'archive existe, ses énoncés sont HR et HRG (Dirichlet), des vérifications par machine concordantes sont rapportées par plusieurs parties. Je l'ai lu sur des sources tierces cohérentes entre elles. Je n'ai rien exécuté moi-même.
- **Non établi** : l'acceptation par la communauté mathématique. Les trois risques restants sont connus : un défaut commun aux noyaux, un défaut dans les définitions de Mathlib, une incohérence des fondements.
- **Formule à employer dans nos rapports** : « sous HR (preuve formelle de 2026, vérifiée par machine, non encore relue) ». Ne pas écrire « théorème » sans cette mention.

---

## 3. La page hexagonmath.org/2611.00116

**Je n'ai pas pu la lire.** Le site est bloqué d'ici, ainsi que les archives du Web et alphaxiv.org. Tout ce qui suit sur son contenu est **[extrait]**.

| point | ce que disent les extraits | état |
|---|---|---|
| titre | « The parity of the prime-counting function in time x^o(1) » | **[extrait]** |
| auteur | Vaibhav Tulsyan ; déposé le 5 novembre 2026 ; « arguments, formalisation Lean 4 et texte rédigés par Claude sous ma direction » | **[extrait]** |
| ce n'est pas arXiv | arXiv:2611.00116 est un article de physique sans rapport (acquisition de données à 400 GbE) | **[lu]** `https://arxiv.org/abs/2611.00116` |
| résultat annoncé | la parité de π(x) en x^o(1) ; « deux théorèmes prouvés en Lean 4 » | **[extrait]** |
| limites annoncées par la page | ne donne ni π(x) exact ni la recherche déterministe d'un premier ; pour le comptage exact, une borne inférieure « pour les vérificateurs à arbre de produits » | **[extrait]** |
| bizarrerie | le texte parlerait du « moteur de comptage d'Anthropic » | **[extrait]** |
| suite | Jiayan Ni, « Exact prime counting and deterministic prime finding in time N^o(1) », qui s'appuie sur cette page ; « constantes très grandes, aucun seuil donné » | **[extrait]** ; contredit la limite annoncée par la page elle-même |
| arXiv | aucune prépublication arXiv ne porte ce titre | **[lu]** recherche arXiv, zéro résultat |

**Appréciation : non crédible en l'état, pour quatre raisons.** **[déduit]**

1. **L'ampleur.** La parité de π(x) est la parité de Σ 2^ω(n), n ≤ x, modulo 4 (rapport n°9). La calculer en x^o(1) demanderait de sommer μ(d)·D(x/d²) pour d ≤ √x sans parcourir les d. Personne ne sait même calculer la fonction de Mertens sous √x. Un tel résultat serait plus fort que tout ce qui est publié sur le sujet depuis Lagarias et Odlyzko.
2. **Lean ne dit rien du temps de calcul par lui-même.** Mathlib n'a pas de modèle de coût standard. Un théorème « en temps x^o(1) » vaut ce que vaut la définition de « pas de calcul » choisie par l'auteur. Si un pas est une opération sur des entiers de taille quelconque, le résultat est sans portée : dans ce modèle, on sait depuis les années 1970 factoriser et compter en un nombre polynomial de pas (Shamir 1979 ; Hartmanis et Simon 1974, **[mémoire]**). L'expression « vérificateurs à arbre de produits » va dans ce sens. C'est mon hypothèse, non vérifiée.
3. **La preuve formelle n'a été rejouée par personne**, à ce que j'ai trouvé. Rien de comparable aux vérifications de la section 2.
4. **La suite annoncée (π(x) exact en N^o(1)) contredit la page**, qui dit ne pas l'obtenir.

**Tests à faire dès que la page est lisible :**

- lire l'énoncé Lean : quelle est l'unité de coût ? quelle taille ont les entiers manipulés ?
- s'il y a du code : le lancer à x = 10¹² et x = 10¹⁸, et comparer avec `./parite`. Nous avons les parités exactes jusqu'à 10²⁵ ;
- un algorithme réel en x^o(1) doit répondre à 10³⁰ en quelques secondes. C'est un critère sans appel.

**Conséquence pour le projet : aucune pour l'instant.** Notre x^(3/7) reste le meilleur exposant programmé et mesuré que je connaisse.

---

## 4. Conséquences rigoureuses de HR pour les nombres premiers

Notations : li(x) = ∫₀ˣ dt/ln t ; ψ, θ fonctions de Tchebychev ; p_n le n-ième premier ; ali = fonction réciproque de li.

### 4.1 Compter

| énoncé (sous HR) | constantes | source | état |
|---|---|---|---|
| \|π(x) − li(x)\| < √x·ln x / (8π) | x ≥ 2657 | Schoenfeld 1976 ; cité par Büthe, arXiv:1410.7015, th. 2 | **[lu]** chez Büthe ; article de 1976 non lu |
| \|ψ(x) − x\| ≤ √x·ln² x / (8π) | x > 59 (Schoenfeld : x ≥ 73,2) | Büthe, th. 2 | **[lu]** ; 73,2 **[mémoire]** |
| \|θ(x) − x\| ≤ √x·ln² x / (8π) | x > 599 | Büthe, th. 2 | **[lu]** |
| \|p_n − ali(n)\| < (1/π)·√n·ln^(5/2) n | n ≥ 11 ; équivalent à HR | Arias de Reyna et Toulisse, arXiv:1203.5413, th. 6.2 | **[lu]** |

Le script vérifie la première ligne : sur tout [2657, 2·10⁶] par crible ; sur π(10ⁿ), n = 4 à 25 ; sur cinq x non ronds calculés par `lmo`. Le seuil 2657 est exact : la borne est violée juste avant. **[calculé]**

### 4.2 Ce qui était déjà démontré sans HR

| énoncé | domaine | source | état |
|---|---|---|---|
| les quatre bornes ci-dessus valent si HR est vérifiée jusqu'à la hauteur T, pour 4,92·√(x/ln x) ≤ T | x ≤ 1,4·10²⁵ avec T ≈ 2,445·10¹² (Gourdon) | Büthe, arXiv:1410.7015, th. 2 | **[lu]** ; seuils recalculés par le script |
| idem avec T = 3 000 175 332 800 (Platt et Trudgian 2021) | x ≤ 2,2·10²⁵ | valeur de T | **[mémoire]** ; seuil **[calculé]** |
| \|ψ(t) − t\| ≤ 0,94·√t ; donc li(t) > π(t) | 11 < t ≤ 10¹⁹ | Büthe, arXiv:1511.02032 | **[lu]** (résumé) |

**Donc, jusqu'à 10²⁵, HR n'apporte rien de nouveau sur π(x).** Elle supprime seulement le plafond.

### 4.3 Situer : écarts entre premiers

| énoncé (sous HR) | constantes | source | état |
|---|---|---|---|
| il y a un premier dans [x, x + (22/25)·√x·ln x] | x ≥ 4 | Carneiro, Milinovich, Soundararajan, arXiv:1708.04122, th. 5 | **[lu]** |
| p_(n+1) − p_n ≤ (22/25)·√p_n·ln p_n | p_n > 3 | même article | **[lu]** |
| lim sup (p_(n+1) − p_n)/(√p_n·ln p_n) < 21/25 | — | même article, cor. 4 | **[lu]** |
| un premier dans (x − c√x·ln x, x + c√x·ln x), c = 1/2 + 2/ln x ; au moins √x premiers avec c + 1 | x ≥ 2 | Dudek, Grenié, Molteni, arXiv:1503.05403, th. 1.1 | **[lu]** |
| un premier dans (x − (4/π)·√x·ln x, x] | x ≥ 2 | Dudek, arXiv:1402.6417 | **[lu]** (résumé) |
| p_(n+1) − p_n = O(√p_n·ln p_n) | — | Cramér 1920 | **[lu]** cité par Polymath4 |
| sans HR : p_(n+1) − p_n < ln² p_n | 11 ≤ p_n ≤ 4·10¹⁸, par calcul | Oliveira e Silva et al., cité par Carneiro et al. | **[lu]** |

### 4.4 Intervalles courts en moyenne

| énoncé (sous HR) | source | état |
|---|---|---|
| ∫ de X à 2X de (ψ(x+h) − ψ(x) − h)² dx ≪ h·X·ln²(2X/h), pour 1 ≤ h ≤ X | Selberg 1943, forme de Saffari et Vaughan 1977 | **[mémoire]** ; constante non explicite |
| donc : parmi les x de [X, 2X], ceux pour lesquels (x, x+h] est sans premier ont une mesure ≪ X·ln² X / h | conséquence directe | **[déduit]** |
| Σ (p_(n+1) − p_n)² pour p_n ≤ X est ≪ X·ln³ X | Selberg 1943 | **[mémoire]** |

En clair : presque tous les intervalles de longueur f(x)·ln² x contiennent un premier, si f tend vers l'infini. « Presque tous » ne désigne aucun intervalle précis : inutilisable par un programme déterministe.

### 4.5 Avec HRG (dans l'archive, pas dans la déclaration officielle d'après les extraits)

| énoncé (sous HRG) | source | état |
|---|---|---|
| π(x ; q, a) = li(x)/φ(q) + O(√x·ln(qx)) | classique | **[mémoire]** ; constante non donnée ici |
| n est premier si et seulement s'il passe le test de Miller pour toutes les bases a ≤ 2·ln² n | Bach 1990 | **[mémoire]** |
| le plus petit premier ≡ a mod q est ≤ (φ(q)·ln q)² | Lamzouri, Li, Soundararajan 2015 | **[mémoire]** |

### 4.6 Ce que HR ne donne pas

| question | réponse | état |
|---|---|---|
| un premier dans tout intervalle plus court que √x ? | non. √x·ln x est la limite de la méthode ; même avec la conjecture des corrélations de paires on n'a que o(√x·ln x) | **[lu]** Carneiro et al., Dudek et al. |
| la conjecture de Cramér, écarts en ln² x ? | non, toujours ouverte | **[lu]** Carneiro et al. |
| π(x) exact ? | non. Il reste environ ½·log₂ x bits (section 5.2) | **[calculé]** |
| un algorithme plus rapide pour π(x) ? | non. Lagarias et Odlyzko : x^(1/2+o(1)) avec ou sans HR | **[lu]** Polymath4, arXiv:1009.3956 |
| trouver un premier plus vite ? | non. Sous HR : x^(1/2+o(1)) par balayage. Sans HR : x^(1/2+o(1)) aussi, par Lagarias et Odlyzko | **[lu]** Polymath4 |
| un intervalle contenant un nombre impair de premiers ? | non. C'est ce qui manque à la recherche par parité | **[lu]** Polymath4 ; rien dans HR n'y aide **[déduit]** |
| les classes modulo q ? | pas avec HR seule ; il faut HRG | — |
| le signe de li(x) − π(x) ? | non : il change une infinité de fois (Littlewood), HR ou non | **[mémoire]** |

---

## 5. Ce que cela change pour nos programmes

### 5.1 Le k-ième premier (`lmo pk`) **[calculé]**

Sous HR, p_k est dans ]x₋, x₊], où li(x₋) + E(x₋) = k et li(x₊) − E(x₊) = k, avec E(x) = √x·ln x/(8π).
Largeur : √x·ln² x/(4π). Nombre de premiers dedans : √x·ln x/(4π).

| k | largeur de la fenêtre | premiers candidats | écart réel p_k − li⁻¹(k) | écart réel à R⁻¹(k) | part de la demi-fenêtre utilisée |
|---|---|---|---|---|---|
| 10¹³ | 1,6·10⁹ | 4,8·10⁷ | 1,6·10⁷ | 3,5·10⁶ | 2,0 % |
| 10¹⁵ | 2,2·10¹⁰ | 5,8·10⁸ | 1,9·10⁸ | 1,1·10⁷ | 1,7 % |
| 10¹⁶ | 8,2·10¹⁰ | 2,0·10⁹ | 7,7·10⁸ | 1,1·10⁸ | 1,9 % |
| **10¹⁷** | **299 312 261 312** | **6 980 537 775** | 1,9·10⁹ | 2,1·10⁸ | 1,3 % |
| 10¹⁸ | 1,1·10¹² | 2,4·10¹⁰ | 7,7·10⁹ | 7,0·10⁸ | 1,4 % |
| 10¹⁹ | 3,9·10¹² | 8,2·10¹⁰ | 2,7·10¹⁰ | 4,9·10⁹ | 1,4 % |

Pour k = 10¹⁷ : li⁻¹(k) = 4 185 296 579 523 038 470 ; x₋ = 4 185 296 429 866 910 677 ; x₊ = 4 185 296 729 179 171 989.

- **Ce que cela change : rien en pratique.** `lmo pk` fait déjà un calcul exact de π puis un crible local. HR garantit que ce crible fait au plus 1,5·10¹¹ entiers à k = 10¹⁷ ; le crible réel en fait 2·10⁸. Le coût reste celui de π : x^(2/3) = 2,6·10¹².
- Cette garantie existait déjà pour p_k ≤ 2·10²⁵ (section 4.2). HR l'étend à tout k.
- HR ne permet pas de se passer du calcul exact de π : il reste 7 milliards de candidats.
- p_k pour k = 10¹⁸ et 10¹⁹ : valeurs citées de mémoire ; les autres viennent de `lmo`.

### 5.2 Bits de π(x) que li(x) ne donne pas **[calculé]**

Sous HR, π(x) est l'un des 2·E(x) entiers autour de li(x). Bits inconnus = ½·log₂ x + log₂(ln x/(4π)).

| x | bits de π(x) | valeurs possibles | bits inconnus | bits connus | bits qu'il faudrait vu l'écart réel |
|---|---|---|---|---|---|
| 10¹⁶ | 48,0 | 2,9·10⁸ | 28,1 | 19,9 | 22,6 |
| 10¹⁷ | 51,2 | 9,9·10⁸ | 29,9 | 21,3 | 23,9 |
| 10¹⁸ | 54,5 | 3,3·10⁹ | 31,6 | 22,8 | 25,4 |
| 10¹⁹ | 57,7 | 1,1·10¹⁰ | 33,4 | 24,3 | 27,6 |
| 10²⁰ | 60,9 | 3,7·10¹⁰ | 35,1 | 25,9 | 28,7 |
| 10²¹ | 64,2 | 1,2·10¹¹ | 36,8 | 27,4 | 30,2 |
| 10²² | 67,4 | 4,0·10¹¹ | 38,6 | 28,9 | 31,8 |
| 10²³ | 70,7 | 1,3·10¹² | 40,3 | 30,4 | 33,8 |
| 10²⁴ | 74,0 | 4,4·10¹² | 42,0 | 32,0 | 35,0 |
| 10²⁵ | 77,2 | 1,4·10¹³ | 43,7 | 33,5 | 36,7 |

- **HR donne la moitié haute de π(x), jamais la moitié basse.** L'écart réel vaut 1 à 2 % de la borne, soit 6 bits de moins ; cela ne se démontre pas.
- **Notre bit de parité ne comble pas l'écart** : il en reste 34 à 10²⁰. Même conclusion que `recherche-analytique.md`.
- Pour π(10ⁿ), n ≥ 20, les valeurs sont citées de mémoire. Elles recoupent à l'unité les écarts li − π publiés, cités de mémoire aussi.

### 5.3 Trouver un premier de façon déterministe **[calculé]**

| x | balayage garanti sous HR, (22/25)·√x·ln x | notre parité, x^(3/7) | rapport |
|---|---|---|---|
| 10¹² | 2,4·10⁷ | 1,4·10⁵ | 175 |
| 10¹⁸ | 3,6·10¹⁰ | 5,2·10⁷ | 704 |
| 10²⁰ | 4,1·10¹¹ | 3,7·10⁸ | 1 087 |
| 10²⁵ | 1,6·10¹⁴ | 5,2·10¹⁰ | 3 093 |

- **Référence sous HR** : tester tous les entiers de [x, x + (22/25)·√x·ln x]. Garanti. Coût √x, à des logarithmes près.
- **Cet exposant 1/2 était déjà acquis sans HR**, par la méthode de Lagarias et Odlyzko (Polymath4, **[lu]**). HR ne fait que le rendre élémentaire.
- **Notre recherche par parité reste sous cette référence**, en x^(3/7), mais seulement si l'on part d'un intervalle contenant un nombre impair de premiers. HR ne fournit pas un tel intervalle. Le problème de Polymath4 reste ouvert.
- En pratique les écarts réels sont inférieurs à ln² p, soit moins de 1 840 sous 4·10¹⁸. La borne de HR est 10⁷ fois trop large.

### 5.4 Valeurs record de π(x) : lesquelles dépendaient de HR ?

| valeur | histoire | état |
|---|---|---|
| π(10²⁴) = 18 435 599 767 349 200 867 866 | annoncée en 2010 par Büthe, Franke, Jost, Kleinjung **sous HR** ; recalculée **sans condition** par Platt en 2012, même résultat | **[lu]** Platt, arXiv:1203.5712 |
| π(10²⁵) = 176 846 309 399 143 769 411 680 | Büthe, Franke, Jost, Kleinjung, 2013, sans condition | **[mémoire]** |
| π(10²⁶) à π(10²⁹) | méthodes combinatoires (Staple ; Baugh et Walisch), sans condition | **[mémoire]** |

**Aucun record actuel ne devient un théorème grâce à HR.** La seule valeur conditionnelle, π(10²⁴) en 2010, a été confirmée sans condition dès 2012. Ce que HR change : la variante conditionnelle de la méthode analytique, plus simple, devient rigoureuse. **[déduit]**

### 5.5 Programme par programme

| programme ou résultat | effet de HR | effet de HRG |
|---|---|---|
| `lmo pi` (x^(2/3)), `racine` (√x) | aucun. Un contrôle gratuit en plus : \|π(x) − li(x)\| < E(x), qui ne détecte que les erreurs grossières (bits de poids fort) | aucun |
| `lmo pk` | garantie sur la taille du crible final, pour tout k | aucun |
| `parite` (x^(3/7)) | aucun sur l'exposant. La parité reste un bit que HR ne donne pas | aucun |
| `parite trouver` | référence de comparaison : balayage en √x·ln x | le test de Miller à 2·ln² n bases devient une preuve de primalité au-delà de 2⁶⁴ |
| `classes` (parités par classe) | aucun | borne d'erreur pour le nombre de premiers par classe ; ne donne pas les parités |
| prototype analytique | tous les zéros sont sur la droite : les majorations de troncature se simplifient ; le coût √x est inchangé | — |
| théorème du degré, barrières (rapport n°9) | aucun : ce sont des énoncés sur le coût de calcul, HR n'en dit rien | aucun |

Exemple pour le test de Miller **[calculé]** : le premier 107 988 911 287 502 766 349 trouvé au rapport n°7, au-delà de 2⁶⁴, passe les 4 254 bases de 2 à 4 255 = ⌊2·ln² n⌋. Sous HRG (Bach, **[mémoire]**), c'est une preuve. Le rapport n°7 disait ce contrôle « non rigoureux » avec 13 bases.

---

## 6. Le script de contrôle

`python3 rapports/scripts/rh_consequences.py` : 14 s, 22 lignes OK, `BILAN : OK`.

| partie | contrôle |
|---|---|
| A | borne de Schoenfeld contre π(10ⁿ), n = 4 à 25 ; pire rapport 0,47 (n = 4) ; 1,8 % à 10¹⁹ |
| B | borne vraie sur tout [2657, 2 000 000] ; violée juste avant 2657 ; marge minimale 0,33 en x = 2657 |
| C | `lmo` redonne π(10ⁿ) pour n ≤ 16 ; borne vraie sur cinq x non ronds jusqu'à 3,1·10¹⁶ |
| D | fenêtre de p_k pour k = 10¹³ à 10¹⁹ ; détail pour 10¹⁷ ; comparaison avec la borne d'Arias de Reyna et Toulisse |
| E | tableau des bits inconnus, 10¹⁶ à 10²⁵ |
| F | balayage de Cramér explicite contre x^(3/7) |
| G | les trois seuils imprimés dans l'article de Büthe sont retrouvés : contrôle de ma lecture de son théorème |
| H | test de Miller à 2·ln² n bases |

---

## 7. Ce que je n'ai pas pu vérifier

**Sites inaccessibles depuis cet environnement** (à autoriser dans les réglages réseau de la session) : `leanprover-community.github.io`, `hexagonmath.org`, `en.wikipedia.org`, `www.alphaxiv.org`, `alpo.ge`, `math.mit.edu`, `leanprover.zulipchat.com`, `nasqret.github.io`, `github.com` (pages), `web.archive.org`, `www.claymath.org`, `thenextweb.com`.
**Sites lus** : `arxiv.org`, `raw.githubusercontent.com`.

| point | état |
|---|---|
| texte de la déclaration Lean FRO / Mathlib Initiative du 21 novembre | non lu ; connu par Schiller (arXiv) et par extraits |
| note de 4 pages d'Alpöge ; son annonce d'une extension à d'autres fonctions L | non lue |
| journaux de vérification d'origine (MIT, Zulip) | non lus ; connus par le tableau de bord d'un tiers, lui-même rédigé avec une IA |
| critique de Nielsen | non lue ; connue par la réponse de Schiller |
| page Hexagon 2611.00116 et article de Ni | non lus ; extraits seulement |
| position de l'Institut Clay ; réactions d'experts nommés | rien trouvé |
| article Wikipédia cité dans la consigne | non lu |
| article de Schoenfeld (1976), de Selberg (1943), de Bach (1990) | non lus ; cités d'après des articles lus ou de mémoire |
| forme explicite de la borne pour π(x ; q, a) sous HRG | non cherchée |
| π(10²⁵) sans condition ; T de Platt et Trudgian ; p(10¹⁸), p(10¹⁹) | de mémoire |
| aucune exécution de Lean de ma part | — |

## 8. Suite possible

1. **Autoriser `hexagonmath.org` et `leanprover-community.github.io`**, puis refaire les sections 2.3 et 3 sur pièces. Le test de la section 3 prend une heure.
2. **Ajouter à `parite trouver` le test de Miller à 2·ln² n bases**, avec la mention « preuve sous HRG ». Quelques lignes.
3. **Ne rien changer aux exposants annoncés.** HR ne touche ni x^(2/3), ni x^(1/2), ni x^(3/7).
