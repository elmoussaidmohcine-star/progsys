# Rapport n°7 — Parité de π(x) : l'exposant passe de 4/9 à 3/7

Date : 4 décembre 2026
Objet : travail de la nuit. Une erreur de décompte du rapport n°5 est corrigée ; elle était à notre désavantage. Le programme est plus rapide. Trois recherches annexes sont closes.

---

## 1. Résultat

**Le même programme, avec deux seuils changés, calcule la parité de π(x) en x^(3/7) au lieu de x^(4/9).**

- 3/7 ≈ 0,429 ; 4/9 ≈ 0,444 ; le seul exposant publié que je connaisse reste 7/15 ≈ 0,467.
- Aucune idée nouvelle : seulement un décompte plus juste, puis un réglage.
- La mesure suit : le temps est multiplié par 2,7 quand x est multiplié par 10. La valeur prévue pour 3/7 est 2,68.

| x | avant (rapport n°6) | maintenant | parité | conforme à la valeur publiée |
|---|---|---|---|---|
| 10¹⁹ | 8 s | 5,3 s | 1 | oui |
| 10²⁰ | 24 s | 14,7 s | 0 | oui |
| 10²¹ | 69 s | 40 s | 0 | oui |
| 10²² | 275 s | 109 s | 0 | oui |
| 10²³ | 944 s | 298 s | 1 | oui |
| 10²⁴ | 5 035 s | calcul en cours | 0 | oui |
| 10²⁵ | hors de portée | calcul en cours | — | — |
| 10²⁶ | hors de portée | calcul en cours | — | — |

Machine : 4 cœurs, 15 Go. Une seule exécution par ligne. Les valeurs publiées de π(10ⁿ) sont citées de mémoire, comme dans les rapports précédents.

**L'objectif général n'est toujours pas atteint** : on n'obtient qu'un bit de π(x). La section 4 explique pourquoi cette famille de méthodes n'en donnera pas d'autre.

---

## 2. L'erreur de décompte, et sa correction

### Ce que disait le rapport n°5

La somme à calculer se coupe en deux au seuil D₀ :

- d ≤ D₀ : une hyperbole par d ;
- d > D₀ : une valeur de la fonction de Mertens M par entier m ≤ x/D₀².

J'avais compté, pour chaque m, le coût d'un calcul complet de M. L'équilibre donnait D₀ = x^(1/3) et l'exposant 4/9.

### Ce qui était faux

Presque toutes les valeurs de M demandées se lisent directement dans la table. Seuls les m très petits (m < x/U², où U est la taille de la table) demandent un vrai calcul. J'avais donc beaucoup surestimé ce côté.

L'agent chargé de rédiger la note en anglais a trouvé cette erreur en refaisant le calcul. Je l'ai revérifiée.

### Le bon décompte

Avec D₀ = x^a et une table de taille U = x^u :

| poste | coût |
|---|---|
| table de μ et de M | x^u |
| hyperboles, d ≤ D₀ | x^((1+a)/3) |
| une lecture de table par m ≤ x/D₀² | x^(1−2a) |
| calculs complets de M, pour m < x/U² | x^(1−3u/2) |

Le minimum est en a = 2/7, avec u entre 8/21 et 3/7 : tous les postes valent alors au plus **x^(3/7)**.

Conséquence annexe : la mémoire peut descendre à x^(8/21) ≈ x^0,38.

### Ce que cela change au rapport n°6

- Le tableau de la section 4 bis (4/9, 19/43, 3/7, 14/33) se simplifie : la table seule donne déjà 3/7, et 14/33 avec l'article de Li. Le calcul groupé de Hirsch–Kessler–Mendlovic n'est pas nécessaire.
- L'argument « cela bloque à 3/7 » de la section 4.2 reste valable.

---

## 3. Ce qui a changé dans `parite.c`

1. **Seuils** : D₀ = 0,6·x^(2/7) et U = 2·x^(2/5), plafonné à 1,2 milliard d'entrées. Les constantes 0,6 et 2 viennent d'essais à 10²⁰.
2. **τ(m) par blocs** : il y a maintenant des dizaines de milliards de valeurs de m ; τ est calculé bloc par bloc, sans grand tableau.
3. **Tous les cœurs** pour les calculs complets de M.
4. **Options** `-a`, `-u`, `-t` pour régler les deux seuils et la taille de la table.

`./parite test` passe : 51 630 comparaisons à un crible, π(10ⁿ) mod 2 pour n = 1 à 19, π(2⁶⁴), π(10²⁰).

Au-delà de 3·10²², la table est plafonnée par la mémoire. Le programme reste exact mais s'écarte de 3/7.

La version Python `parite.py` garde le réglage simple en x^(4/9).

---

## 4. Trouver un nombre premier par la parité

C'était l'option B du rapport n°6, et le but de Polymath4.

**Principe.** Si [A, B] contient un nombre impair de premiers, on coupe en deux : une des moitiés en contient encore un nombre impair. On recommence jusqu'à un seul entier, qui est alors premier. Aucun test de primalité n'intervient.

    ./parite trouver 10^18 2000000000000000000

| intervalle | premier trouvé | calculs de parité | temps |
|---|---|---|---|
| [10¹², 2·10¹²] | 1 090 033 917 559 | 42 | 1,1 s |
| [10¹⁸, 2·10¹⁸] | 1 408 386 055 787 065 891 | 62 | 367 s |

Les deux nombres ont été confirmés premiers par un test de Miller–Rabin indépendant. Les temps datent d'avant le changement de seuils.

**Portée.** C'est une démonstration, pas un outil : un test de primalité classique trouve un premier de cette taille en une fraction de seconde. L'intérêt est théorique (méthode déterministe, coût garanti).

---

## 5. Peut-on obtenir un deuxième bit ? Non, avec cette famille

Détail dans `rapports/recherche-modulo.md`. J'ai relancé les cinq scripts de contrôle : tous se terminent sans erreur.

| question | réponse | état |
|---|---|---|
| π(x) mod 4 sous √x | non : il faudrait la parité du nombre d'entiers ≤ x à deux facteurs premiers | identité prouvée et vérifiée |
| π(x) mod 3 sous √x | non : il faut une somme à trois variables ; meilleur coût connu x^(1/2), programmé ici x^(5/9) | ouvert |
| parité du nombre de premiers ≡ a mod q | oui, sous √x | programmé pour q = 3, 4, 6 ; vérifié jusqu'à 10¹¹ |
| reconstituer π(x) par restes chinois | non : pour 10²⁰ il faut tous les modules premiers jusqu'à 31 | décompte |

**Raison de structure.** Avec des sommes à deux variables, seul le module 2 est accessible : démonstration élémentaire dans le fichier, section 5. Ce n'est pas un théorème d'impossibilité générale ; une idée hors de cette famille n'est pas exclue.

Les parités par classe sont des informations nouvelles sur les nombres premiers, mais leur somme ne redonne que la parité de π(x). Polymath4 les mentionne déjà.

---

## 6. Le calcul groupé de Mertens : programmé, sans gain

Fichiers `mertens_fft.c`, `parite37.c`, note `rapports/notes-3-7.md`.

- Le calcul fonctionne et passe ses tests d'après l'agent qui l'a écrit. Je ne les ai pas encore relancés moi-même.
- Il est 15 à 20 % plus lent que `parite.c` sur les tailles comparées.
- Il ne change pas l'exposant : corriger chaque valeur coûte autant que le calcul direct.

Je le garde comme référence, sans l'intégrer.

---

## 7. Où en est-on

| limite | valeur | nature |
|---|---|---|
| parité de π(x), programme | x = 10²⁴ au moins ; 10²⁵ et 10²⁶ en cours | temps et mémoire |
| parité de π(x), exposant programmé et mesuré | 3/7 | — |
| parité de π(x), exposant sur le papier | 14/33 ≈ 0,424 | suppose l'article de Li, non vérifié |
| deuxième bit de π(x) sous √x | aucun | obstruction pour cette famille |
| π(x) entier, exposant | 1/2 | frontière connue |

Ce que je ne sais pas :

- si 3/7 est déjà connu. La recherche du rapport n°6 visait 4/9 et 3/7 et n'a rien trouvé ; elle était courte ;
- si le coût x^(1/3) de notre routine pour D est démontré pour cette routine précise. Les mesures le confirment, la preuve s'appuie sur la littérature.

---

## 8. Suite possible

**Option A — Faire relire.** La note `rapports/note-parity.md` (en anglais, trois pages) est prête pour un spécialiste. Elle pose quatre questions précises. C'est la suite que je recommande.

**Option B — Parités par classe en C.** Confirmer l'exposant pour π(x; q, a) avec un programme équilibré.

**Option C — Σ τ₃ sous √x.** Seule piste identifiée vers π(x) mod 3. Problème de recherche ouvert ; je n'ai pas d'idée d'attaque.

---

## 9. Fichiers

| fichier | contenu |
|---|---|
| `rapports/c/parite.c` | seuils en 2/7 et 2/5, τ par blocs, commandes `intervalle` et `trouver` |
| `rapports/note-parity.md` | note en anglais pour relecture |
| `rapports/recherche-modulo.md` | π(x) modulo 3, 4, 8 ; parités par classe ; obstruction |
| `rapports/scripts/modulo_*.py` | cinq scripts de contrôle |
| `rapports/notes-3-7.md` | calcul groupé de Mertens |
| `rapports/c/mertens_fft.c`, `rapports/c/parite37.c` | programmes associés |

    cd rapports/c && make
    ./parite -v 10^22
    ./parite trouver 10^12 2000000000000
    ./parite test
