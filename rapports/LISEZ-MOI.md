# Index des rapports et des programmes

Mis à jour le 5 décembre 2026 (rapport n°10).

## Pour aller vite

1. `rapport-09.md` : vision d'ensemble et bilan.
2. `rapport-07.md` : les deux résultats pratiques (parité en x^(3/7), π(x) entier jusqu'à 10¹⁹).
3. `rapport-08.md` : deuxième bit et généralisation.
4. `rapport-10.md` : ce que l'hypothèse de Riemann démontrée change.

## Ordre de lecture logique

| étape | document | sujet |
|---|---|---|
| 1 | `rapport-02.md` | les cinq algorithmes de départ ; l'algorithme 3 est l'identité centrale |
| 2 | `recherche-unification.md` | le polynôme R(z) ; π(x) en est la dérivée en 0 |
| 3 | `rapport-07.md` | z = 2 : la parité de π(x) |
| 4 | `recherche-modulo.md`, `recherche-tau3.md` | z = 3 et z = 4 |
| 5 | `recherche-generalisation.md` | classes, paires, obstruction |
| 6 | `recherche-analytique.md` | la voie des zéros de ζ |
| 7 | `recherche-barrieres.md` | pourquoi on ne peut pas démontrer l'impossibilité |
| 8 | `recherche-li.md` | test de l'article de Li |
| 9 | `rapport-10.md`, `recherche-rh-*.md` | hypothèse de Riemann : conséquences, lemme manquant, courbe d'incertitude |

## État des documents

| document | état | remarque |
|---|---|---|
| `rapport-01.md` | archive | chemin spectral, abandonné au rapport n°3 |
| `rapport-02.md` | à jour | |
| `rapport-03.md` | dépassé | `premiers.c` est remplacé par `lmo.c` |
| `rapport-04.md` | à jour | méthode en √x |
| `rapport-05.md` | corrigé | l'exposant 4/9 devient 3/7 ; voir rapport n°7 |
| `rapport-06.md` | corrigé | sections 4 et 4 bis remplacées par le rapport n°7 |
| `rapport-07.md` | à jour | |
| `rapport-08.md` | à jour | la piste 13/27 est précisée par `recherche-li.md` |
| `rapport-09.md` | à jour | synthèse |
| `rapport-10.md` | à jour | hypothèse de Riemann |
| `recherche-rh-etat.md`, `recherche-rh-premier.md`, `recherche-rh-courbe.md` | à jour | |
| `note-parity.md` | à compléter | titre encore en 4/9 ; mise à jour en tête |
| `notes-3-7.md` | archive | calcul groupé de Mertens, sans gain |
| `recherche-modulo.md` | corrigé | trois lignes corrigées, voir rapport n°9, section 7.1 |
| `recherche-tau3.md` | à jour | décompte sur le papier |
| `recherche-generalisation.md` | à jour | |
| `recherche-unification.md` | à jour | |
| `recherche-analytique.md` | à jour | |
| `recherche-barrieres.md` | à jour | |
| `recherche-li.md` | à jour | |

## État des programmes (`rapports/c`, construits par `make`)

| programme | rôle | état |
|---|---|---|
| `lmo` | π(x) entier et k-ième premier, x^(2/3), plusieurs cœurs | **à utiliser** |
| `parite` | parité de π(x), x^(3/7) ; intervalle ; recherche d'un premier | **à utiliser** |
| `classes` | parités du nombre de premiers par classe, q divisant 24 | **à utiliser** |
| `racine` | π(x) entier en √x | référence, plus lent que `lmo` |
| `premiers` | π(x) entier, x^(2/3) | dépassé par `lmo` |
| `parite37.c`, `mertens_fft.c` | calcul groupé de Mertens | archive, hors Makefile |

## État des scripts (`rapports/scripts`)

| scripts | rôle | état |
|---|---|---|
| `parite.py` | version lisible de la parité (réglage simple, x^(4/9)) | à jour |
| `gen_*.py` | généralisation, recherche d'identités, classes pour q quelconque | à jour |
| `linnik_*.py` | identité de Linnik, théorème du degré | à jour |
| `analytique_*.py` | formule de Riemann par les zéros | à jour |
| `li_*.py` | prototype de l'algorithme de Li | à jour |
| `tau3_*.py` | exposants et formules pour trois variables | à jour |
| `modulo_*.py` | identités modulo 3, 4, 8 | à jour ; `modulo_classes.py` dépassé par `classes.c` |
| `rh_*.py` | conséquences de l'hypothèse de Riemann ; `rh_fenetre.py` utilise `c/fenetre.c` | à jour |
| `exp*.py` | expériences des rapports n°1 et n°2 | archive |

Chaque script récent se lance sans argument et se termine par `BILAN : OK`.
