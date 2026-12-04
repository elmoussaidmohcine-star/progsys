# Recherche — Peut-on prouver qu'aucune méthode rapide n'existe pour π(x) ?

Date : 4 décembre 2026
Objet : ce qu'on sait prouver, et ce qu'on ne sait pas prouver, sur l'impossibilité de calculer π(x) vite.
Suite de `rapports/recherche-modulo.md` et `rapports/recherche-generalisation.md`.

Notations : n = log₂ x est la taille de l'entrée. « Rapide » veut dire : temps polynomial en n, soit (log x)^O(1). Les temps actuels, x^(1/2) et x^(3/7), sont exponentiels en n : 2^(n/2) et 2^(3n/7).

Étiquettes : **[prouvé]** (démonstration donnée ici), **[connu, lu]** (résultat publié, énoncé lu à la source dans cette session), **[connu, résumé]** (énoncé vu seulement dans un résumé ou un extrait de moteur de recherche), **[connu, mémoire]** (cité de mémoire, non relu), **[heuristique]**, **[inconnu]**.

---

## 1. Réponse directe

**Non. Aujourd'hui, on ne peut pas prouver qu'aucune méthode rapide n'existe. Et on ne peut pas non plus s'attendre à le prouver bientôt.**

Trois faits, tous solides :

1. **Une preuve d'impossibilité résoudrait un problème central de l'informatique théorique.** Prouver « π(x) n'est pas calculable en temps polynomial en log x » prouverait P ≠ PSPACE (et même P ≠ PP). Prouver « il faut un temps x^c » aussi. Ces séparations sont ouvertes depuis cinquante ans. (Section 2, démonstrations données.)
2. **Dans l'autre sens, rien n'indique que π(x) soit difficile.** Aucun résultat ne dit que π(x) est « aussi dur que » un problème réputé dur. Une méthode rapide pour π(x) ne contredirait aucune conjecture connue. (Section 3.)
3. **La seule borne inférieure générale connue est triviale** : il faut lire l'entrée, soit log x opérations. L'écart entre ce qu'on sait faire (x^(1/2)) et ce qu'on sait interdire (log x) est entier.

Ce qu'on sait prouver, c'est l'impossibilité **dans des modèles restreints** :

| modèle | ce qui est prouvé | état |
|---|---|---|
| circuits de profondeur bornée, avec portes « modulo p » (AC⁰[p]) | la primalité n'y est pas ; donc π(x) et la parité de π(x) non plus | publié (1999–2001) ; conséquence pour π : **[prouvé]** ici, section 4 |
| algorithme qui ne fait que demander « m est-il premier ? » | il faut x questions pour π(x), et aussi pour sa parité | **[prouvé]** section 6.1 |
| le même, sur ordinateur quantique | x/2 questions pour la parité ; environ x/√(ln x) pour π(x) exact | publié (1998–2000), lu |
| identités de comptage sous l'hyperbole à poids périodiques | un seul bit de π(x) | **[prouvé]** dans `recherche-generalisation.md`, redit section 6.3 |

Aucun de ces modèles ne contient les méthodes réelles (Meissel–Lehmer, Lagarias–Odlyzko, Hirsch–Kessler–Mendlovic). Aucun ne dit donc quoi que ce soit sur x^(1/2).

**Résumé en une phrase : la « loi » des nombres premiers existe et tient en une ligne ; il n'y a aucune barrière d'information. La seule question est le temps de calcul, et sur ce point on ne sait prouver ni que c'est possible, ni que c'est impossible.**

---

## 2. Ce qu'une preuve d'impossibilité impliquerait

### 2.1 Où se place π(x)

| objet | classe | pourquoi | état |
|---|---|---|---|
| x ↦ π(x) | #P | on devine y ≤ x et on teste sa primalité en temps polynomial (Agrawal–Kayal–Saxena, 2004) ; le nombre de y acceptés est π(x) | **[prouvé]**, à partir d'AKS **[connu, mémoire]** |
| parité de π(x) | ⊕P | même machine, nombre de chemins modulo 2 | **[prouvé]** |
| « π(x) ≥ k ? » | PP | section 2.2 | **[prouvé]** |
| x ↦ π(x) | calculable en espace O(n) | un compteur de n bits et des divisions successives | **[prouvé]** |
| k ↦ p_k (k-ième premier) | équivalent à π en temps polynomial | section 2.4 | **[prouvé]** |
| « m est-il premier ? » | se ramène à π : m premier ⟺ π(m) − π(m−1) = 1 | — | **[prouvé]** |

Rappels : #P compte les solutions d'un problème vérifiable en temps polynomial. PP et ⊕P en sont les versions « majorité » et « parité ». On a P ⊆ NP ⊆ PP ⊆ PSPACE et P ⊆ ⊕P ⊆ PSPACE. Aucune de ces inclusions n'est connue stricte.

### 2.2 Énoncé A : « π(x) pas en temps polynomial » ⇒ P ≠ PP ⇒ P ≠ PSPACE **[prouvé]**

Soit L = {(x, k) : π(x) ≥ k}.

- **L est dans PP.** Machine : elle tire un bit, puis un entier z de n bits. Si le bit vaut 0 : elle accepte si z ≤ x et z est premier. Si le bit vaut 1 : elle accepte si z ≥ k (z vu dans [1, 2ⁿ]). Nombre de chemins acceptants : π(x) + 2ⁿ − k + 1, sur 2ⁿ⁺¹ chemins. Il dépasse la moitié si et seulement si π(x) ≥ k.
- **L est dans PSPACE**, directement : on énumère les y ≤ x avec un compteur.
- **Si L est dans P, alors π est calculable en temps polynomial** : recherche dichotomique sur k, n appels.

Donc : si P = PP, ou si P = PSPACE, alors π(x) se calcule en temps polynomial en log x. Par contraposée, une preuve du contraire sépare P de PP et de PSPACE. ∎

### 2.3 Variantes **[prouvé]**

- **Borne x^c.** Un temps x^c = 2^(cn) est super-polynomial en n. « π(x) exige x^c » implique donc aussi P ≠ PP et P ≠ PSPACE. Aucun exposant c > 0 n'est plus facile à établir qu'un autre du point de vue de cette implication.
- **Même une borne très faible.** « π(x) exige plus de n^k opérations pour tout k » suffit. Et π est calculable en espace linéaire : une borne super-polynomiale donnerait un problème explicite d'espace linéaire hors de P.
- **Parité.** « La parité de π(x) n'est pas calculable en temps polynomial » ⇒ P ≠ ⊕P ⇒ P ≠ PSPACE.
- **Circuits.** « π(x) n'a pas de circuits de taille polynomiale en n » ⇒ PP n'a pas de circuits polynomiaux. Ouvert. (On sait seulement, de mémoire, que PP n'a pas de circuits de taille n^k pour k fixé : Vinodchandran, 2005.)

### 2.4 π et le k-ième premier sont équivalents **[prouvé]**

- De π vers p_k : p_k < k(ln k + ln ln k) pour k ≥ 6 (Rosser, **[connu, mémoire]**). On cherche par dichotomie le plus petit x avec π(x) ≥ k : O(log k) appels à π.
- De p_k vers π : on cherche par dichotomie le plus grand k avec p_k ≤ x.

Une borne inférieure pour l'un vaut pour l'autre, à un facteur n près.

### 2.5 Ce que l'implication ne dit pas

- **Elle ne donne pas P ≠ NP.** Si P = NP, on ne sait pas en déduire que π est facile. Le comptage (#P) est au-dessus de NP, pas dedans. Une preuve d'impossibilité pour π serait donc « seulement » P ≠ PP. C'est déjà hors de portée.
- **Elle va dans un seul sens.** P ≠ PSPACE n'implique rien sur π(x). C'est l'objet de la section 3.

---

## 3. La réciproque : π(x) est-il difficile pour quelque chose ?

**Non, rien de connu.** **[inconnu]**

| question | réponse | état |
|---|---|---|
| π(x) est-il #P-difficile ? | aucun résultat | recherche bibliographique sans résultat (limitée) |
| la parité de π(x) est-elle ⊕P-difficile ? | aucun résultat ; la question a été posée sur la liste FOM en 2003 | **[connu, résumé]** : fil vu par extrait seulement, site inaccessible |
| π(x) est-il au moins aussi dur que la factorisation ? | aucune réduction connue, dans aucun sens | **[inconnu]** |
| π(x) est-il au moins aussi dur que la primalité ? | oui, trivialement ; mais la primalité est dans P | **[prouvé]** |
| π(x) est-il dur pour les circuits à seuils de profondeur bornée (TC⁰) ? | oui, par Allender–Saks–Shparlinski | section 4 |

### 3.1 Le bon cadre : le « rang » d'un ensemble

π(x) est le **rang** de x dans l'ensemble des nombres premiers : le nombre d'éléments de l'ensemble inférieurs ou égaux à x. Le rang d'un ensemble décidable en temps polynomial a été étudié en général (Allender ; Goldberg–Sipser, 1985 ; Hemachandra–Rudich, 1990).

- **Il existe des ensembles dans P dont le rang est aussi dur que tout #P.** **[connu, lu]** dans Abascal–Hemaspaandra–Maimon–Rubery (arXiv 1611.01696, preuve du théorème 4.2) : l'ensemble des couples (formule, affectation qui la satisfait), convenablement codé, est dans P, et son rang donne le nombre de solutions d'une formule.
- **Tous les ensembles de P ont un rang calculable en temps polynomial si et seulement si P = P^#P.** **[connu, lu]** dans le même article, qui l'attribue à Hemachandra et Rudich.

Donc : le rang est dur **en général**. Pour l'ensemble **particulier** des nombres premiers, on ne sait rien. Dans l'exemple ci-dessus, l'entrée contient une formule arbitraire : c'est elle qui porte la difficulté. Pour π(x), l'entrée est un seul nombre, et l'ensemble est fixé. On ne voit pas où coder un problème dur. **[heuristique]**

### 3.2 Une méthode rapide ne contredirait rien

Si π(x) était calculable en temps polynomial, on aurait :

- le k-ième premier en temps polynomial ;
- un premier dans [N, 2N] trouvé de façon déterministe en temps polynomial (le problème de Polymath4) ;
- le premier suivant un nombre donné en temps polynomial.

Les deux derniers sont déjà conséquences de la conjecture de Cramér sur les écarts entre premiers (**[connu, lu]** dans Polymath4, introduction). Aucune de ces conséquences n'est jugée invraisemblable. **À ma connaissance, « π ∈ FP » n'entraîne l'effondrement d'aucune classe.** C'est une différence nette avec un problème NP-complet.

### 3.3 L'argument « il faut √x zéros de zêta » n'est pas une preuve

Heuristique courante : π(x) − li(x) est une somme sur les zéros de ζ, et il en faut environ √x pour atteindre une précision inférieure à 1. Donc √x serait un mur.

Cet argument est réfuté, sous sa forme naïve, par notre propre résultat : la parité de π(x) dépend elle aussi de tous ces zéros, et se calcule en x^(3/7). L'heuristique dit quelque chose d'une famille de méthodes, pas du problème. **[heuristique]**

---

## 4. Bornes inférieures inconditionnelles dans des modèles de circuits

Ici l'entrée est la suite des n bits de x. Un circuit de profondeur bornée (AC⁰) a un nombre fixe de couches de portes ET/OU à entrées multiples, et une taille polynomiale en n. AC⁰[p] ajoute des portes « somme modulo p ». TC⁰ ajoute des portes « majorité ».

### 4.1 Énoncés publiés

| résultat | énoncé | source | état |
|---|---|---|---|
| Allender, Saks, Shparlinski, « A lower bound for primality », J. Comput. System Sci. 62 (2001) 356–366 ; ECCC TR99-010 | la fonction majorité se réduit (réduction AC⁰ de Turing) à l'ensemble des premiers écrits en binaire ; donc TC⁰ ⊆ AC⁰[Primes] ; donc la primalité n'est dans AC⁰[p] pour aucun premier p (par Razborov–Smolensky). Idem pour « sans facteur carré » et pour le pgcd | résumé de la revue et commentaire ECCC | **[connu, résumé]** — texte non lu (ECCC inaccessible). Je n'ai pas pu vérifier si la réduction est uniforme |
| Bernasconi, Damm, Shparlinski, « Circuit and decision tree complexity of some number theoretic problems », Inform. and Comput. 168 (2001) 113–124 | taille super-polynomiale nécessaire, en profondeur bornée, pour décider « sans facteur carré » et « premiers entre eux » | résumé | **[connu, résumé]** |
| Bernasconi, Damm, Shparlinski, « The average sensitivity of square-freeness », Comput. Complexity 9 (2000) | formule asymptotique, de terme principal linéaire en n, pour la sensibilité moyenne de « sans facteur carré » ; d'où une borne quadratique sur la taille des formules et une borne linéaire sur la profondeur moyenne des arbres de décision | résumé | **[connu, résumé]** |
| Green, « On (not) computing the Möbius function using bounded depth circuits », Combin. Probab. Comput. 21 (2012) ; arXiv 1103.4991 | Théorème 1 : pour N = 2ⁿ et F : {0, …, N−1} → {−1, 1} calculable par un circuit de profondeur d et de taille n^d, la moyenne de μ(x)F(x) est O(exp(d log n − c·n^(1/(6d)))) | lu | **[connu, lu]** |
| Bourgain, « Möbius–Walsh correlation bounds… » (2013) | borne sur tous les coefficients de Walsh de μ | mentionné en note par Green ; non lu | **[connu, résumé]** |

Je n'ai trouvé **aucun résultat publié portant spécifiquement sur π(x) ou sur sa parité** dans ces modèles. Recherche courte ; le livre de Shparlinski (« Cryptographic Applications of Analytic Number Theory », 2003) n'a pas pu être consulté. D'après sa table des matières, il porte surtout sur le logarithme discret et Diffie–Hellman ; le chapitre 31 traite de « Special Polynomials and Boolean Functions ». L'article de Coppersmith et Shparlinski porte sur l'approximation polynomiale du logarithme discret, pas sur les premiers **[connu, mémoire]**.

### 4.2 Conséquence pour π(x) et pour sa parité **[prouvé]**, à partir du résultat ci-dessus

**Énoncé B.** Ni π(x), ni la parité de π(x), ne sont calculables dans AC⁰[p], pour aucun premier p. De plus la majorité se réduit à la parité de π(x) : celle-ci est donc au moins aussi dure que tout TC⁰ (avec la même uniformité que la réduction d'Allender–Saks–Shparlinski).

Preuve. Soit b(x) la parité de π(x). Alors x est premier si et seulement si b(x) ≠ b(x−1). Le calcul de x−1 et la comparaison de deux bits sont dans AC⁰. Si b était dans AC⁰[p], la primalité y serait aussi. De même, tout circuit qui interroge la primalité se réécrit en circuit qui interroge b, deux fois par question. ∎

C'est, à ma connaissance, **la seule borne inférieure inconditionnelle connue pour la parité de π(x)**. Elle est très faible : elle dit seulement que le calcul n'est pas de profondeur constante avec des compteurs modulo p.

### 4.3 Pourquoi ces modèles ne répondent pas à la question

- Dans tous ces modèles, la mesure est fonction de n = log x. Les bornes obtenues sont au mieux « super-polynomiale en n pour une profondeur fixée ». Elles ne distinguent pas x^(1/2) de (log x)^10.
- Sensibilité, degré, profondeur d'arbre de décision : ces quantités valent au plus n pour toute fonction de n bits. Elles ne peuvent pas exprimer une borne x^c.
- Questions ouvertes, à ma connaissance **[connu, mémoire]** : la primalité est-elle dans TC⁰ ? dans AC⁰[6] ? π(x) est-il dans TC⁰ ? Aucune réponse.
- Autre question ouverte **[connu, mémoire, peu sûr]** : le graphe de π est-il définissable par une formule à quantificateurs bornés (Woods ; Paris–Wilkie, « Counting Δ₀ sets », 1987) ? Cela revient à placer π dans la hiérarchie en temps linéaire. Non vérifié dans cette session.

---

## 5. Pourquoi on ne sait pas prouver plus : les trois barrières

Les trois barrières classiques disent quelles techniques de preuve **ne peuvent pas** séparer P de PSPACE. Comme une borne pour π(x) entraîne cette séparation (énoncé A), elles s'appliquent, avec les nuances suivantes.

### 5.1 Relativisation (Baker, Gill, Solovay, 1975) **[connu, mémoire]**

Il existe un oracle A tel que P^A = PSPACE^A. Un argument qui reste valable quand toutes les machines reçoivent le même oracle (diagonalisation, simulation) ne peut donc pas prouver P ≠ PSPACE.

Application : « π ∉ FP » ne contient pas d'oracle, donc la barrière ne porte pas sur l'énoncé, mais sur la preuve. Toute preuve de « π ∉ FP » doit contenir une étape qui échoue avec oracle. Elle doit donc utiliser une propriété précise du calcul réel ou des nombres premiers. La section 6.1 est l'illustration exacte : dans le monde « relativisé » où la primalité est une boîte noire quelconque, la borne x est vraie et facile. Dans le monde réel, elle est fausse (on fait x^(1/2)).

### 5.2 Preuves naturelles (Razborov, Rudich, 1994) **[connu, mémoire]**

Cette barrière concerne les bornes inférieures sur les **circuits**. Si des fonctions pseudo-aléatoires existent dans une classe de circuits, alors aucune propriété « constructive et large » ne prouve une borne contre cette classe.

Application :

- Elle ne gêne pas AC⁰[p] : c'est pourquoi le résultat de la section 4 existe.
- Elle s'applique à partir de TC⁰, sous hypothèses cryptographiques (Naor–Reingold : fonctions pseudo-aléatoires dans TC⁰ si la factorisation est dure). Prouver « π(x) ∉ TC⁰ » se heurte donc déjà à elle.
- Elle ne concerne pas une borne **uniforme** (sur les algorithmes, pas sur les circuits) obtenue autrement. Mais alors la relativisation s'applique.

Ironie : l'obstacle repose sur la difficulté supposée de la factorisation, donc sur les nombres premiers eux-mêmes.

### 5.3 Algébrisation (Aaronson, Wigderson, 2008) **[connu, mémoire]**

Les techniques qui contournent la relativisation (arithmétisation, preuves interactives : IP = PSPACE) restent valables quand l'oracle est remplacé par son extension polynomiale. Aaronson et Wigderson montrent que de tels arguments ne séparent pas non plus les grandes classes.

Application : pour P contre PSPACE, l'argument est court. On prend pour A un problème PSPACE-complet et pour Ã son extension multilinéaire, qui reste calculable en espace polynomial ; alors PSPACE^Ã = PSPACE = P^A. Une preuve « algébrisante » de P ≠ PSPACE est donc impossible. Argument reconstitué de mémoire à partir de la définition d'Aaronson–Wigderson ; non relu à la source.

### 5.4 Une contrainte propre à π(x) **[prouvé]**, élémentaire

Toute preuve d'une borne inférieure pour π(x) doit **échouer** sur des fonctions très proches qui sont plus faciles :

| fonction | coût connu |
|---|---|
| nombre d'entiers ≤ x, de carrés ≤ x | log x |
| Σ_{n ≤ x} τ(n) | x^(1/3) |
| Σ_{n ≤ x} 2^ω(n), donc π(x) mod 2 | x^(3/7) |
| nombre de premiers ≤ x dans une classe, modulo 2 | x^(3/7) (décompte) |
| π(x) mod 3 | x^(1/2) ; x^(13/27) sur le papier, non démontré |
| π(x) | x^(1/2) |

- Un argument qui prouverait « π(x) exige x^(1/2) » ne doit pas s'appliquer au dernier bit de π(x). Il doit donc distinguer le deuxième bit du premier.
- Un argument fondé seulement sur « les premiers ont l'air aléatoires » ne peut rien donner : il s'appliquerait aussi à la parité.

C'est la raison pour laquelle le deuxième bit (π(x) mod 4) est le bon objet d'étude : c'est le plus petit endroit où une vraie barrière pourrait se trouver.

---

## 6. Bornes inférieures prouvables dans des familles d'algorithmes

### 6.1 Le modèle « boîte noire » : seule question permise, « m est-il premier ? »

Cadre. L'algorithme reçoit x et une boîte noire qui répond à « m ∈ S ? » pour un ensemble S ⊆ {1, …, x}. Il doit rendre |S|, ou sa parité. Il n'a le droit de rien supposer sur S, sauf l'appartenance à une famille F donnée. On compte les questions.

Il faut une famille : pour un seul ensemble fixé (les premiers), l'algorithme « répondre la bonne valeur » ne pose aucune question. C'est la raison pour laquelle ce modèle ne dit rien du problème réel.

**Énoncé C (déterministe) [prouvé].** Soit S₀ un ensemble et M ⊆ {1, …, x}. Supposons que F contienne S₀ et tous les ensembles S₀ △ {m} pour m ∈ M (on ajoute ou on retire m). Alors tout algorithme déterministe qui rend la parité de |S| pour tout S de F pose au moins |M| questions sur l'entrée S₀. A fortiori pour |S| exact.

Preuve. On exécute l'algorithme sur S₀. S'il existe m ∈ M non interrogé, l'exécution sur S₀ △ {m} reçoit les mêmes réponses et rend le même résultat. Or les deux cardinaux diffèrent de 1. ∎

**Énoncé C′ (probabiliste) [prouvé].** Dans le même cadre, un algorithme probabiliste qui se trompe avec probabilité au plus 1/3 pose au moins |M|/3 questions.

Preuve. On tire S₀ avec probabilité 1/2, sinon S₀ △ {m} avec m uniforme dans M. Un algorithme déterministe à q questions voit, sur S₀, un ensemble Q de q positions. S'il répond juste sur S₀, il répond faux sur tous les S₀ △ {m} avec m ∉ Q : erreur au moins (1/2)(1 − q/|M|). S'il répond faux sur S₀ : erreur au moins 1/2. Une erreur ≤ 1/3 impose q ≥ |M|/3. Le principe de Yao étend la borne aux algorithmes probabilistes. ∎

Cas utiles :

| famille F | M | questions nécessaires |
|---|---|---|
| tous les sous-ensembles de {1, …, x} | tout | x |
| ensembles qui coïncident avec les premiers jusqu'à √x et ne contiennent aucun multiple d'un premier ≤ z | les entiers de ]√x, x] sans facteur premier ≤ z | environ 0,56·x / ln z pour z petit devant x (Mertens, **[connu, mémoire]**) |

Même en donnant à l'algorithme tout ce qu'un crible partiel sait, il reste de l'ordre de x / ln z questions.

**Version quantique [connu, lu].**

- Parité de N bits en boîte noire : exactement N/2 questions, même avec erreur bornée (Beals, Buhrman, Cleve, Mosca, de Wolf, 1998, tableau de la section 1 ; obtenu aussi par Farhi et al.).
- Comptage exact de t éléments parmi N : Θ(√((t+1)(N−t+1))) questions (Brassard, Høyer, Mosca, Tapp, arXiv quant-ph/0005055, section 5).

**Ce que cela signifie.** Toute méthode sous x doit utiliser autre chose que des tests de primalité. C'est le cas de toutes les méthodes connues : elles utilisent le fait qu'un composé a un diviseur, et ne testent jamais la primalité d'un entier au-dessus de √x. L'énoncé C n'est donc pas une barrière pour elles. C'est la forme concrète de la relativisation (section 5.1).

### 6.2 Le « problème de parité » de Selberg : un homonyme

Énoncé **[connu, mémoire]** (Selberg, vers 1950 ; Bombieri, « The asymptotic sieve », 1976 ; exposé par Tao, 2007). Un crible ne connaît d'une suite A que des sommes de « type I » : le nombre d'éléments de A divisibles par d, pour d jusqu'à un niveau D, avec un terme d'erreur. Selberg observe que deux suites ont les mêmes données de type I à l'erreur près : les entiers ayant un nombre pair de facteurs premiers, et ceux qui en ont un nombre impair. La seconde contient tous les premiers, la première aucun. Un crible pur ne peut donc pas prouver qu'une suite contient des premiers, ni majorer leur nombre mieux qu'à un facteur 2. Bombieri précise : avec un niveau de distribution maximal, on obtient l'asymptotique pour les entiers à k ≥ 2 facteurs premiers pondérés, pas pour k = 1.

Rapport avec notre résultat :

| | parité de Selberg | parité de π(x) |
|---|---|---|
| la parité de quoi | du nombre de facteurs premiers Ω(n) de chaque entier | du nombre de premiers ≤ x |
| nature | obstruction à une **estimation** à partir d'informations partielles | **calcul exact** d'un bit |
| outil | inégalités, poids de crible | congruences : 2^ω(n) est multiple de 4 sauf pour les puissances de premiers |

**C'est un homonyme.** Le problème de Selberg ne dit rien du coût d'un calcul exact : Meissel–Lehmer est une identité de crible (Legendre) évaluée exactement, sans terme d'erreur.

Il y a une analogie, sans plus **[heuristique]**. Sous √x, nous ne savons calculer que des sommes de convolutions de fonctions lisses ou périodiques (τ, 2^ω, caractères) : des données « de type I ». Dès qu'intervient (−1)^Ω ou μ, le coût remonte à x^(1/2) (`recherche-modulo.md`, section 3). Les données aveugles à la parité de Ω sont celles qui sont bon marché. Par les congruences, elles livrent exactement un bit sur π(x). Je ne sais pas en faire un énoncé.

### 6.3 L'obstruction de la famille « hyperbole », en théorème propre

Repris de `recherche-generalisation.md`, section 4, et de `recherche-modulo.md`, section 5.2. Preuve relue pour ce rapport.

**Théorème D [prouvé].** Soit h(u, v) un poids entier, périodique de période q en chaque variable. Soit H(n) = Σ_{uv = n} h(u, v). Soit T l'ensemble des produits de deux ou de trois premiers distincts ne divisant pas q.

1. Soit j ≥ 1. Si H(n) ≡ 0 mod 2^j pour tout n de T, alors H(p) ≡ 0 mod 2^(j−1) pour tout premier p ne divisant pas q.
2. Soit ℓ un premier impair. Si H(n) ≡ 0 mod ℓ pour tout n de T, alors H(p) ≡ 0 mod ℓ pour tout premier p ne divisant pas q.

Preuve. Posons g(a, b) = h(a, b) + h(b, a), fonction des classes modulo q. Par le théorème de Dirichlet, tout couple ou triplet de classes inversibles est réalisé par des premiers distincts. Pour n = p₁p₂ : H(n) = g(1, n) + g(p₁, p₂), donc g(a, b) ≡ −g(1, ab). Pour n = p₁p₂p₃ : H(n) = g(1, n) + Σᵢ g(pᵢ, n/pᵢ) ≡ −2·g(1, n). Donc 2·g(1, c) ≡ 0 pour toute classe c. Or H(p) = g(1, p). ∎

**Corollaire [prouvé].** Supposons une identité, vraie pour tout x :

    Σ_{n ≤ x} H(n) ≡ c·π(x) + Σ_{n ≤ x} e(n)   (mod m)

où e(n) = 0 pour tout n sans facteur carré, premier à q, ayant au plus trois facteurs premiers. Alors, si m = 2^j, c est multiple de 2^(j−1) : on ne lit que la parité de π(x). Si m est un premier impair, c ≡ 0 : on ne lit rien.

**Ce que le théorème couvre** : toutes les combinaisons entières de comptages à deux variables sous l'hyperbole avec poids périodiques, pris en x/d² et en x/k pour k borné. Donc Σ τ, Σ 2^ω, les sommes par classe, les sommes de deux caractères, les points entiers dans un cercle ou une ellipse.

**Ce qu'il ne couvre pas** :

- une fonction non linéaire de plusieurs de ces sommes (recherche par ordinateur nulle, mais limitée) ;
- des arguments x/k en nombre croissant avec x. Par cette voie, π(x) mod 4 coûte x^(7/11) sur le papier ;
- les sommes à trois variables et plus. Elles donnent π(x) mod 3, au coût connu x^(1/2) ;
- les poids non périodiques ;
- toute méthode qui calculerait séparément les entiers à deux ou trois facteurs premiers ;
- les méthodes analytiques.

Surtout : **c'est un théorème sur des identités, pas sur des temps de calcul.** Il dit qu'une famille de formules ne contient pas le deuxième bit. Il ne dit pas qu'aucun algorithme ne le calcule sous √x.

### 6.4 Remarque : compter les termes d'une formule ne borne pas le temps

Un exemple de fausse piste, pour mémoire.

**Énoncé E [prouvé].** Supposons π(x) = c₀ + Σ_{d ≤ D} c_d·⌊x/d⌋ pour tous les entiers x de [X, 2X], avec D < X et des coefficients fixes. Alors c₁ = 1 et c_p = −1 pour tout premier p de ]√X, √(2X)]. La formule a donc au moins π(√(2X)) − π(√X) ≈ 0,83·√X / ln X termes non nuls.

Preuve. La différence entre x et x−1 donne Σ_{d | x, d ≤ D} c_d = 1 si x est premier, 0 sinon. Pour x premier : seul d = 1 compte, donc c₁ = 1. Pour x = p² dans ]X, 2X] : les diviseurs ≤ D sont 1 et, si p ≤ D, p. Il faut donc p ≤ D (sinon la somme vaut 1, contradiction) et 1 + c_p = 0. En particulier D ≥ √X. ∎

Cela ressemble à une barrière en √x. Ce n'en est pas une. Σ_{n ≤ x} 2^ω(n) s'écrit aussi comme une combinaison d'environ x parties entières ⌊x/d⌋, et se calcule pourtant en x^(3/7) : la méthode de l'hyperbole somme beaucoup de termes à la fois. Le nombre de termes n'est pas une mesure de coût.

---

## 7. Autres modèles de calcul

### 7.1 Quantique

| question | réponse | état |
|---|---|---|
| π(x) exact par comptage quantique | Θ(√(x·π(x))) ≈ x / √(ln x) appels au test de primalité : **pire** que le x^(1/2) classique | **[prouvé]** à partir de Brassard–Høyer–Mosca–Tapp, lu |
| π(x) à Δ près | Θ(√(x/Δ) + √(π(x)·x)/Δ) appels, optimal en boîte noire | Nayak–Wu, théorèmes 1.10 et 1.11, **[connu, lu]** |
| précision √x (l'échelle de l'hypothèse de Riemann) | environ √(x / ln x) appels | **[prouvé]** par substitution |
| algorithme publié | Latorre et Sierra, « Quantum computation of prime number functions », Quantum Inf. Comput. 14 (2014), arXiv 1302.6245 | **[connu, lu]**, section VI |

Ce que Latorre et Sierra annoncent : avec c·x^(1/2) appels à un test de Miller–Rabin quantique, une estimation de π(x) à (2π/c)·x^(1/2) / (ln x)^(1/2) près, en espace O(log x). Ils écrivent que le gain est « exponentiel par rapport aux algorithmes classiques connus, en considérant à la fois le temps et la mémoire ». Ils ne prétendent pas calculer π(x) exactement.

Lecture honnête :

- **En temps, il n'y a aucun gain.** Leur coût est x^(1/2) pour une valeur approchée. La méthode analytique classique donne la valeur exacte en x^(1/2+ε), et une valeur à L près en temps x^(1+o(1))/L (Lagarias–Odlyzko, **[connu, lu]** dans Polymath4). Le comptage quantique donne la précision Δ en temps x/(Δ·√ln x). Les deux courbes « temps × précision ≈ x » coïncident à un facteur logarithmique près. **[prouvé]** par comparaison des deux énoncés.
- Le gain annoncé porte sur la mémoire (log x qubits contre x^(1/4) cases classiques).
- Le comptage quantique est optimal en boîte noire. Un gain quantique devrait donc, comme en classique, utiliser la structure multiplicative.

Quantique + approximation analytique **[heuristique]** : la méthode analytique laisse une correction exacte sur une fenêtre de largeur W = x/T. Compter exactement les premiers d'une fenêtre coûte W/√(ln x) en quantique : pas de gain polynomial. La somme sur T zéros, à précision absolue fixée, ne s'accélère pas non plus par estimation d'amplitude. On reste à x^(1/2). Je ne connais aucun article qui fasse mieux, ni aucun qui prouve qu'on ne peut pas.

Autres points **[inconnu]** : π(x) est-il calculable en temps polynomial quantique ? Rien de connu. L'algorithme de Shor ne donne rien : on ne sait pas ramener π(x) à la factorisation.

### 7.2 Précalcul et conseil : ce qu'achète une table de taille A

| précalcul | taille A | temps par requête | remarque |
|---|---|---|---|
| rien | — | x^(1/2) | Hirsch–Kessler–Mendlovic ; Lagarias–Odlyzko |
| π aux multiples de Δ | x/Δ | Δ·(log x)^O(1) : on teste les entiers depuis le dernier repère | donc A·T ≈ x |
| idem, A = x^(1/2) | x^(1/2) | x^(1/2) | aucun gain sur l'absence de table |
| idem, A = x^(2/3) | x^(2/3) | x^(1/3) | |
| table des zéros de ζ jusqu'à la hauteur T | T | T + x/T, soit x^(1/2) au mieux | la somme sur les zéros reste à faire à chaque requête ; gain pratique seulement |
| table de tous les π(m) | x | 1 | c'est la liste des premiers |

- La courbe connue est donc T ≈ min(x^(1/2), x/A). **Je ne connais aucun point strictement en dessous**, par exemple A = x^(1/3) et T < x^(1/2). **[inconnu]**
- Combiner repères et méthode analytique ne donne rien : calculer π(x) − π(x₀) pour x − x₀ = Δ demande toujours une résolution Δ, donc des zéros jusqu'à x/Δ. **[heuristique]**
- Aucune borne inférieure n'existe dans ce modèle. Prouver que des circuits de taille polynomiale en log x ne calculent pas π(x) est le problème ouvert de la section 2.3.
- Compromis temps–mémoire sans conseil, pour mémoire **[connu, lu]** (résumé de Hirsch–Kessler–Mendlovic) : temps x^(1/2) avec mémoire x^(1/2) ; temps x^(8/15) avec mémoire x^(1/3) ; temps x^(5/9+ε) avec mémoire x^(2/9+ε). Méthode analytique : temps x^(1/2+ε), mémoire x^(1/4+ε).

### 7.3 Coût amorti de nombreuses requêtes

| requêtes | coût total | coût amorti |
|---|---|---|
| tous les m ≤ x | x (un crible) | 1 |
| k requêtes quelconques ≤ x | min(k·x^(1/2), x) | min(x^(1/2), x/k) |
| k requêtes dans un intervalle de longueur Δ | x^(1/2) + Δ | (x^(1/2) + Δ)/k |
| les 2√x valeurs π(⌊x/k⌋) | x^(2/3) par les méthodes combinatoires **[connu, mémoire]** | x^(1/6) |

- Le gain amorti est réel mais ne concerne que des arguments liés (voisins, ou de la forme x/k).
- Je n'ai pas vérifié si l'algorithme de Hirsch–Kessler–Mendlovic fournit toutes les valeurs π(⌊x/k⌋) en x^(1/2).
- Pour k requêtes indépendantes, rien de mieux que k calculs séparés n'est connu tant que k < x^(1/2). **[inconnu]**

---

## 8. Les « formules » qui existent, et pourquoi elles ne sont pas rapides

| formule | ce qu'elle dit | coût réel | état |
|---|---|---|---|
| Wilson : p premier ⟺ (p−1)! ≡ −1 mod p | π(x) = somme sur j ≤ x d'une expression en (j−1)! | x factorielles : pire qu'un crible | **[connu, mémoire]** |
| Willans (1964) | p_n par une double somme jusqu'à 2ⁿ, bâtie sur Wilson | de l'ordre de 4ⁿ factorielles pour le n-ième premier, alors qu'un crible en demande n·ln n | **[connu, mémoire]** |
| Mills (1947) | il existe A ≈ 1,3064 tel que ⌊A^(3^n)⌋ est premier pour tout n | A n'est connu qu'en calculant d'abord ces premiers ; la formule est un codage, pas un calcul | **[connu, mémoire]** |
| Jones, Sato, Wada, Wiens (1976) ; Matiyasevich | un polynôme à 26 variables, de degré 25, dont les valeurs positives sont exactement les premiers | pour obtenir un premier, il faut trouver les 26 entiers : ce sont des témoins énormes, qui codent Wilson. Aucun moyen de les trouver plus vite qu'en connaissant déjà le premier | **[connu, mémoire]** |
| formule explicite de Riemann–von Mangoldt | π(x) = somme sur les zéros de ζ | exacte ; il faut environ √x zéros : x^(1/2+ε) (Lagarias–Odlyzko) | **[connu, lu]** dans Polymath4 |
| Legendre, Meissel–Lehmer | π(x) par inclusion–exclusion | x^(2/3) ; x^(1/2) (Hirsch–Kessler–Mendlovic) | **[connu, lu]** |

Point commun des quatre premières lignes : ce sont des réécritures de la définition. Elles prouvent que les premiers sont **définissables** par une formule, pas qu'ils sont **calculables vite**. La formule explicite est la seule « loi » au sens fort ; elle coûte x^(1/2).

### Il n'y a pas de barrière d'information **[prouvé]**

- La suite des premiers jusqu'à N se décrit par un programme de taille log N + O(1) : « cribler jusqu'à N ». Sa complexité de Kolmogorov est minimale.
- π(x), connaissant x, a une complexité de Kolmogorov bornée par une constante.
- Les premiers ne sont pas pseudo-aléatoires au sens de la cryptographie : un test en temps polynomial (la primalité) les distingue d'un ensemble aléatoire de même densité.

La question posée n'est donc pas « existe-t-il une loi ? » (oui, et elle est courte). C'est « la loi se calcule-t-elle vite ? » : une question de complexité **bornée en temps**. C'est exactement le type de question que les barrières de la section 5 rendent difficile à trancher par la négative.

Résultat récent dans cette direction **[connu, résumé de l'article]** : Chen, Lu, Oliveira, Ren, Santhanam, « Polynomial-time pseudodeterministic construction of primes » (arXiv 2305.15140, 2023). Il existe un algorithme probabiliste en temps polynomial qui, pour une infinité de longueurs n, rend avec forte probabilité **toujours le même** premier de n bits. C'est un résultat positif, inconditionnel, sur la construction de premiers. Il ne dit rien de π(x).

---

## 9. Ce qui est prouvé, connu, inconnu

**Prouvé ici** (démonstrations courtes dans le texte) :

- Énoncé A : π ∉ FP ⇒ P ≠ PP et P ≠ PSPACE ; variantes pour x^c et pour la parité (⇒ P ≠ ⊕P).
- Équivalence de π et de k ↦ p_k.
- Énoncé B : π(x) et sa parité hors de AC⁰[p], et TC⁰-durs, à partir d'Allender–Saks–Shparlinski.
- Énoncés C et C′ : x questions en boîte noire, y compris pour la parité.
- Théorème D et son corollaire (repris et relu).
- Énoncé E, avec l'avertissement qu'il ne borne pas le temps.
- Égalité des compromis temps–précision classique et quantique.

**Connu, lu à la source** : Polymath4 (théorèmes 1.2 et 1.3, introduction, section 4) ; Green (théorème 1) ; Latorre–Sierra (section VI) ; Nayak–Wu (théorèmes 1.10, 1.11) ; Beals et al. (tableau) ; Brassard–Høyer–Mosca–Tapp (comptage exact) ; Abascal et al. (rang et P = P^#P) ; résumé de Hirsch–Kessler–Mendlovic.

**Connu, par résumé seulement** : Allender–Saks–Shparlinski ; les deux articles de Bernasconi–Damm–Shparlinski ; le fil FOM de 2003 ; Chen et al.

**Inconnu** :

1. Si π(x) est difficile pour une classe quelconque au-dessus de TC⁰.
2. S'il existe une réduction entre π(x) et la factorisation.
3. Si la réduction d'Allender–Saks–Shparlinski est uniforme (à lire dans l'article).
4. Si un précalcul de taille inférieure à x^(1/2) permet de passer sous x^(1/2) par requête.
5. Si un ordinateur quantique fait mieux que x^(1/2).
6. Si le théorème D s'étend aux fonctions non linéaires des sommes bon marché.
7. Si la littérature contient une borne inférieure spécifique à π(x) : je n'en ai pas trouvé, mais la recherche a été courte et plusieurs sites étaient inaccessibles.

**Ce que je recommande de retenir pour la question d'ensemble.** Une preuve générale d'impossibilité est hors d'atteinte, pour des raisons qui dépassent les nombres premiers. La seule voie réaliste vers un énoncé négatif est celle déjà suivie : des théorèmes d'obstruction pour des familles précises de méthodes, comme le théorème D. Ils sont démontrables, mais ne valent que pour leur famille.

---

## 10. Sources

### Lues dans cette session (texte extrait du PDF sur arxiv.org)

| référence | ce qui a été lu |
|---|---|
| D.H.J. Polymath, « Deterministic methods to find primes », Math. Comp. 81 (2012), arXiv 1009.3956 | introduction, théorèmes 1.2 et 1.3, section 4 |
| Hirsch, Kessler, Mendlovic, arXiv 2212.09857 | résumé, plan |
| Green, arXiv 1103.4991 | introduction, théorème 1, proposition 1 |
| Latorre, Sierra, arXiv 1302.6245 | section VI, équations 34 et 35 |
| Nayak, Wu, arXiv quant-ph/9804066 | énoncés des théorèmes 1.10 et 1.11 |
| Beals, Buhrman, Cleve, Mosca, de Wolf, arXiv quant-ph/9802049 | tableau des complexités (parité : N/2) |
| Brassard, Høyer, Mosca, Tapp, arXiv quant-ph/0005055 | section sur le comptage exact, tableau final |
| Abascal, Hemaspaandra, Maimon, Rubery, arXiv 1611.01696 | théorème 4.2 et sa preuve ; attribution à Hemachandra–Rudich |
| Chen, Lu, Oliveira, Ren, Santhanam, arXiv 2305.15140 | page de résumé seulement |

### Vues seulement par extrait de moteur de recherche

- Allender, Saks, Shparlinski, « A lower bound for primality », JCSS 62 (2001) ; ECCC TR99-010 et son commentaire.
- Bernasconi, Damm, Shparlinski, Inform. and Comput. 168 (2001) ; Comput. Complexity 9 (2000).
- Liste FOM, avril 2003, fil « Difficult? » (question sur la parité du nombre de premiers et #P).
- Shparlinski, « Cryptographic Applications of Analytic Number Theory » (Birkhäuser, 2003) : table des matières seulement.
- Latorre, Sierra, « There is entanglement in the primes », arXiv 1403.4765 : titre seulement.

### Sites inaccessibles depuis cette session

eccc.weizmann.ac.il, cs.nyu.edu, researchers.mq.edu.au, michaelnielsen.org (wiki de Polymath, page « Oracle counterexample to finding pseudoprimes », citée par Polymath4 en note 2 et non lue).

### Citées de mémoire, non relues

Agrawal–Kayal–Saxena (2004) ; Baker–Gill–Solovay (1975) ; Razborov–Rudich (1994) ; Naor–Reingold (1997) ; Aaronson–Wigderson (2008) ; Razborov (1987) et Smolensky (1987) ; Vinodchandran (2005) ; Goldberg–Sipser (1985) ; Hemachandra–Rudich (1990) ; Rosser (1941) ; Selberg ; Bombieri (1976) ; Tao (blog, 2007) ; Paris–Wilkie (1987) ; Willans (1964) ; Mills (1947) ; Jones–Sato–Wada–Wiens (1976) ; Lagarias–Odlyzko (1987) ; Coppersmith–Shparlinski (2000) ; Bourgain (2013) ; Farhi et al. (1998).

Aucun calcul n'a été fait pour ce rapport. Aucun fichier existant n'a été modifié.
