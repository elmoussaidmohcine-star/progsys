# Rapport n°10 — Ce que l'hypothèse de Riemann démontrée change pour le calcul des nombres premiers

Date : 5 décembre 2026
Objet : exploiter la preuve annoncée de l'hypothèse de Riemann (HR) et pousser notre approche aussi loin que possible ; obtenir une avancée, ou situer la limite.

---

## 1. Résultat

**La limite est atteinte et localisée. HR ne fait descendre aucun algorithme exact sous √x, et on peut dire précisément pourquoi.**

| question | réponse | état |
|---|---|---|
| π(x) exact sous √x grâce à HR | non | la garantie valable pour tout x ne s'améliore pas avant √x d'opérations |
| π(x) approché sous √x | oui, pour presque tout x : erreur en x^((1−a)/2) après x^a opérations | démontré sous HR (assemblage de résultats connus) |
| trouver un nombre premier de façon déterministe sous √x | non | il manque un lemme ; HR ne peut pas le fournir (démontré) |
| même question, sous une conjecture de parité | oui, en x^(3/7) | théorème conditionnel |
| gain concret pour nos résultats | le nombre premier à 21 chiffres du rapport n°7 est maintenant prouvé premier | sous HR généralisée |

Trois réserves générales :

- La preuve de HR est vérifiée par machine, par plusieurs équipes, mais aucun mathématicien ne l'a relue en entier et aucun article n'est paru dans une revue. Nous ne l'avons pas vérifiée nous-mêmes. Formule à employer : « sous HR (preuve formelle de 2026, non encore relue) ».
- L'exposant 3/7 de la parité est notre propre décompte, mesuré mais non publié.
- Plusieurs sources primaires étaient inaccessibles depuis cette session (voir section 7).

Détail : `recherche-rh-etat.md`, `recherche-rh-premier.md`, `recherche-rh-courbe.md`.

---

## 2. Ce qui est démontré, et ce que cela donne

La preuve formelle couvre HR pour ζ et HR généralisée pour les fonctions L de Dirichlet. Elle ne fournit que la position des zéros ; les bornes ci-dessous en découlent par des travaux antérieurs.

| énoncé (sous HR) | domaine | source |
|---|---|---|
| \|π(x) − li(x)\| < √x·ln x/(8π) | x ≥ 2657 | Schoenfeld 1976, lu chez Büthe |
| un nombre premier dans [x, x + (22/25)·√x·ln x] | x ≥ 4 | Carneiro, Milinovich, Soundararajan |
| le test de Miller avec toutes les bases ≤ 2·ln²n est une preuve de primalité | HR généralisée | Bach 1990, de mémoire |

**Dans notre plage de calcul, rien ne change numériquement.** La borne de Schoenfeld était déjà un théorème jusqu'à environ 10²⁵, par vérification directe des zéros. HR supprime seulement ce plafond.

**Un gain concret.** Le nombre 107 988 911 287 502 766 349, trouvé par bissection de parité au rapport n°7, passe le test de Miller pour les 4 254 bases jusqu'à 2·ln²n. Sous HR généralisée, il est prouvé premier.

---

## 3. π(x) : combien de valeurs restent possibles après moins de √x opérations

On fournit un travail T = x^a avec a < 1/2 (zéros de ζ jusqu'à la hauteur T). Trois courbes, à ne pas confondre.

| version | incertitude restante sur π(x) | état |
|---|---|---|
| pour tout x | √x·ln x/(4π) valeurs : la même qu'avec li(x) seul, sans aucun zéro | démontré sous HR ; « rien de mieux » décrit les bornes connues, pas une impossibilité |
| pour presque tout x | de l'ordre de √(x/T) : exposant (1−a)/2 | démontré sous HR (Selberg 1943 et formule explicite) |
| cas typique | loi de Gauss, écart-type ≈ 0,48·√(W·ln(x/W))/ln x avec W = 6,5·x/T | modèle, vérifié par le calcul |

Bits de π(x) encore inconnus après x^(3/7) opérations :

| x | pour tout x | pour 99 % des x | cas typique |
|---|---|---|---|
| 10¹⁶ | 28,1 | 19,8 | 15,7 |
| 10²⁰ | 35,1 | 23,6 | 19,4 |
| 10²⁴ | 42,0 | 27,4 | 23,1 |

La colonne « 99 % » utilise une constante dérivée par l'agent, non relue. Avec la seule constante publiée, elle ne s'applique qu'à 10²⁴ et laisse 33,0 bits.

**L'énoncé net.** Pour 0 < a < 1/2, on calcule en x^(a+o(1)) une valeur approchée de π(x) dont l'erreur est au plus de l'ordre de x^((1−a)/2), sauf pour une proportion ε des x. Pour a = 3/7, l'erreur est en x^(2/7). Avec HR démontrée, cet énoncé ne dépend plus d'aucune hypothèse. C'est un assemblage de résultats connus ; je ne sais pas s'il est écrit sous cette forme.

**Le calcul fait.** Crible de 7·10¹² entiers autour de 10¹², 10¹⁴, 10¹⁶ et 10¹⁸ (70 minutes), totaux recoupés avec `lmo`. L'écart-type mesuré vaut 0,94 à 1,06 fois l'écart-type prédit, sans dérive de 10¹² à 10¹⁸ ; la forme est gaussienne aussi loin qu'on la voit.

**Pourquoi cela ne donne pas π(x) exact.**

- Un énoncé « pour presque tout x » ne certifie aucun x donné. Savoir si x est exceptionnel revient à faire le calcul complet.
- Même hors exceptions, il reste 10⁵ à 10⁶ valeurs à 10²⁰. Notre parité en élimine la moitié, pas plus.
- Dans la version garantie, la parité est le seul gain connu sous √x : les zéros donnent 0 bit, la parité 1.

---

## 4. Trouver un nombre premier sous √x : le lemme manquant

**L'état de l'art.** Trouver de façon déterministe un nombre premier au-delà de x coûte √x à des logarithmes près. Polymath4 (2012) voulait descendre en dessous et n'y est pas parvenu. Rien de mieux n'a été trouvé depuis, d'après un article de 2025 lu à la source.

**Notre moyen.** Deux points où π(x) a des parités différentes encadrent un nombre premier ; une bissection le trouve en une quarantaine d'évaluations de parité, chacune en x^(3/7). Le budget total autorise x^(1/14) évaluations.

**Le lemme manquant.** Il faut un ensemble explicite de moins de x^(1/14) points sur lequel la parité de π n'est pas constante, de façon démontrée. C'est exactement le trou signalé par Polymath4.

**HR est aveugle à ce lemme (démontré).** Pour tout choix de points, on peut modifier l'ensemble des nombres premiers en quelques endroits, sans jamais déplacer π de plus de 1, de sorte que la parité devienne constante sur ces points. Or HR, HR généralisée et toutes les estimations de ce type ne voient pas un écart de ±1. Aucune d'elles ne peut donc prouver le lemme. Seule une identité exacte reliant les parités en plusieurs points le pourrait ; nous n'en connaissons pas.

**Les autres voies essayées.**

| voie | résultat |
|---|---|
| cribles (compter les cellules à un seul premier) | garantie seulement pour des cellules plus courtes que ln x/32 : trop de cellules |
| parités par classe modulo q | une classe impaire existe pour q ≈ 1,8·√L, mais il y a autant de classes à tester que d'entiers dans l'intervalle |
| questions linéaires modulo 2 quelconques | il en faut M − 1 pour M candidats (borne en boîte noire) |
| somme des 2^ω sur un intervalle | la moyenne (≈ 28 à 10²⁰) est très au-dessus du seuil 4 : le certificat ne se déclenche pas |

**Théorème conditionnel (sans HR).** Si, pour tout x, une cellule impaire figure parmi les (ln x)^A premières cellules de longueur √x, alors on trouve un nombre premier de façon déterministe en x^(3/7+o(1)). L'hypothèse est une conjecture.

**Expérience.** 1,2 million d'essais, x de 10⁶ à 10⁹. Le nombre de tests avant une cellule impaire suit la loi d'un tirage à pile ou face : moyenne 2,00, pire cas 22. Cela appuie la conjecture sans la démontrer.

**Pourquoi on ne peut pas démontrer l'impossibilité.** Une borne inférieure prouverait P ≠ NP. L'obstacle est donc de démonstration, pas de calcul : un algorithme aléatoire sous √x existe, ce qui manque est de le rendre déterministe.

---

## 5. L'annonce « parité de π(x) en x^o(1) »

Une page du serveur Hexagon (novembre 2026) annonce la parité de π(x) en temps x^o(1), prouvée en Lean. Si c'était vrai, notre x^(3/7) serait dépassé.

- La page n'a pas pu être lue : l'hôte est bloqué depuis cette session. Tout ce que nous en savons vient d'extraits de moteur de recherche.
- Avis de l'agent, à confirmer : non crédible en l'état comme résultat de complexité. Lean n'a pas de modèle de coût standard ; un article de suite contredit la page ; aucune vérification indépendante n'a été trouvée.
- Test à faire dès qu'un code est accessible : le comparer à `./parite`, dont les valeurs sont recoupées jusqu'à 10²⁵.

---

## 6. Bilan

**Ce qui est acquis par ce chantier.**

1. La courbe complète « travail fourni → incertitude sur π(x) » sous HR, en trois versions, avec des constantes et une vérification jusqu'à 10¹⁸.
2. La démonstration que HR ne peut pas fournir le lemme manquant de Polymath4.
3. Un théorème conditionnel : trouver un nombre premier en x^(3/7) sous une conjecture de parité simple à énoncer.
4. Une preuve de primalité pour notre nombre à 21 chiffres.

**Ce qui n'est pas obtenu.** Aucun algorithme nouveau, aucun exposant amélioré. Les points 2 et 3 sont courts ; je ne sais pas s'ils figurent dans la littérature.

**La frontière, en une phrase.** HR décrit les nombres premiers à √x près ; tout ce qui demande de les connaître à 1 près (π(x) exact, un premier certifié, un bit de plus) exige une identité exacte, et la seule que nous ayons sous √x est celle de la parité.

---

## 7. Limites

- **Preuve de HR** : prise sur annonce. Le communiqué de la communauté Lean, la note de l'auteur et les journaux de vérification n'ont pas été lus (hôtes bloqués).
- **Citations de mémoire** : Schoenfeld, Selberg, Bach, et plusieurs constantes ; la liste est dans chaque fichier.
- **Constante de la colonne « 99 % »** : dérivation de l'agent, étapes numériques sans borne d'erreur.
- **Crible de 70 minutes** : je n'ai pas relancé le calcul complet. J'ai relancé la version réduite (59 s, sans échec) et lu le journal de la version complète.
- **Cas principal à 10¹⁸** (a = 3/7, W = 6,5·x/T) : non mesuré ; seulement 93 points avec un autre réglage.
- **Calcul avec les zéros jusqu'à x^(3/7)** : non programmé. Il demanderait environ 10⁹ zéros à 10²⁰.
- **Bibliographie** : l'absence de résultat déterministe sous √x après 2012 repose sur un article lu et des extraits de recherche.

---

## 8. Suite possible

**Option A — Faire relire (recommandée).** Compléter la note en anglais avec quatre points : l'exposant 3/7, l'identité sur les paires, la cécité de HR au lemme de Polymath4, le théorème conditionnel.

**Option B — Lire la page Hexagon.** Il faut autoriser `hexagonmath.org` et `leanprover-community.github.io` dans les réglages réseau de la session. C'est le seul élément qui pourrait remettre en cause notre 3/7.

**Option C — Chercher une identité exacte entre parités en plusieurs points.** C'est la seule voie que la section 4 laisse ouverte. Issue incertaine.

---

## 9. Fichiers

| fichier | contenu |
|---|---|
| `rapports/recherche-rh-etat.md` | état de la preuve, conséquences avec constantes |
| `rapports/recherche-rh-premier.md` | recherche déterministe d'un premier : lemme manquant, théorèmes |
| `rapports/recherche-rh-courbe.md` | les trois courbes, mesures, énoncé net |
| `rapports/scripts/rh_consequences.py` | 22 contrôles, 30 s |
| `rapports/scripts/rh_recherche_premier.py` | 31 contrôles, 4 s |
| `rapports/scripts/rh_fenetre.py` | 24 contrôles, 1 min ; `complet` : 70 min |
| `rapports/c/fenetre.c` | crible par cellules utilisé par `rh_fenetre.py` (hors Makefile) |

J'ai relancé les trois scripts sans argument : aucun échec.
