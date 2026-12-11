# ZENQA — explication complète du projet

ZENQA (زنقة) est un jeu original en monde ouvert, à pied et en véhicule, situé à Marrakech.
Il tourne dans un navigateur, sans installation, avec clavier/souris ou écran tactile.
Histoire : **« SFEYGUA — Les nuits de Marrakech »**, 15 missions en trois actes.

Ce document explique tout : comment lancer le jeu, comment on joue, ce qu'il contient,
comment le code est organisé, d'où viennent les modèles et les sons, et comment régénérer les fichiers produits par des outils.

---

## 1. Lancer le jeu

Le jeu charge des modèles, des voix et de la musique par requêtes réseau : il faut donc un petit serveur local
(ouvrir `index.html` par double-clic bloque ces chargements).

```bash
git clone --branch claude/jolly-noether-ghi5ud https://github.com/elmoussaidmohcine-star/progsys.git
cd progsys/zenqa
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000.

- Navigateur récent avec WebGL2 (Chrome, Edge, Firefox, Safari récents). Sans WebGL2 le jeu marche, mais avec des piétons simplifiés.
- Une connexion internet est nécessaire au premier chargement : le moteur 3D (three.js r128) et les polices viennent d'un CDN.
- Taille du dossier `zenqa/` : environ 63 Mo (surtout voix, musiques et avatars).

Pour récupérer les mises à jour : `git pull`.

---

## 2. Commandes

### Clavier et souris

| Touche | À pied | En véhicule |
|---|---|---|
| W A S D | se déplacer | accélérer, freiner, tourner |
| Souris | regarder | regarder |
| Maj | sprinter | — |
| Espace | sauter ; près d'un mur : grimper | frein à main |
| F ou Entrée | monter dans un véhicule | descendre |
| E | interagir (contact, boutique, dormir…) | — |
| Clic | frapper / tirer | — |
| X ou Tab, 1 à 6 | changer d'arme | — |
| B / N | acheter munitions / armes dans les boutiques | — |
| H | — | klaxon |
| G | — | sirène (véhicules de police) |
| C | changer de caméra | changer de caméra |
| R | radio | radio |
| M | carte | carte |
| Échap | pause | pause |

### Téléphone (tactile)

Le jeu se joue téléphone tourné en paysage. En portrait, un écran demande de tourner le téléphone
(bouton « Play upright anyway » pour jouer debout quand même).

- Joystick en bas à gauche ; glisser le doigt sur l'image pour tourner la caméra.
- Cinq boutons en bas à droite, qui changent selon la situation :

| Bouton | À pied | En véhicule |
|---|---|---|
| Grand bouton | Hit / Fire / Use | Gas |
| En dessous à gauche | Jump (près d'un mur : grimper) | Brake |
| Au-dessus | Run (maintenir) | Drift |
| En haut | In/Out | In/Out |
| À gauche | Gun (changer d'arme) | Horn |

- En haut, à côté de la mini-carte : pause et carte.

---

## 3. Le monde

- Une carte de 72 × 72 cases de 20 m (environ 1,4 km de côté), générée par le code au démarrage.
- Quartiers : **Guéliz** (ville nouvelle), **Médina** et **souks**, **Jemaa el-Fna**, **Koutoubia**, **Hivernage**,
  **Ménara**, **Palmeraie**, **Sidi Ghanem** (zone industrielle).
- Cycle jour/nuit, ciel, éclairage public, ombres.
- Lieux utiles : le **riad** (maison : dormir pour sauvegarder), les **garages** (effacent les avis de recherche),
  la **clinique**, le **commissariat**, les **hanouts** (nourriture et munitions), l'**armurerie Jawad** (armes).
- La carte (touche M) est dessinée façon parchemin sur fond de zellige, avec le nom des quartiers en grandes lettres.
  L'étoile rouge à huit branches indique la prochaine mission de l'histoire.

### Véhicules

| Nom dans le jeu | Type |
|---|---|
| 103 | la mobylette personnelle de Sfeygua (unique) |
| Zitouna 49 | mobylette |
| Triporteur | trois-roues utilitaire |
| Sidi Compact | citadine |
| Atlas Berline | berline |
| Petit Taxi, Grand Taxi | taxis |
| Toubkal 4×4 | tout-terrain |
| Souss Pickup | pick-up |
| Simoun GT | sportive |
| Fourgon Kasbah | fourgon |
| Bus de Ville | bus |
| Police Berline, Police 4×4 | police |

Tous les noms de véhicules sont inventés, sauf « 103 », demandé pour la mobylette du héros (sans logo de marque).

### Habitants

- Piétons réalistes (avatars 3D texturés), en djellaba, en tenue de ville, voilées ou non.
- Les femmes sont moins nombreuses dans la rue (environ 1 passant sur 6) et **ne peuvent être ni frappées ni blessées** : elles s'enfuient.
- Un passant sur sept répond en darija quand on s'approche (une seule voix à la fois, la plus proche).
- Animaux décoratifs : dromadaires à la Palmeraie, calèches à cheval près de Jemaa el-Fna.

### Police et difficulté

Trois niveaux, réglables dans Pause → Settings :

| Niveau | Délits avant l'alerte | Police |
|---|---|---|
| Easy | 4 | plus lente, moins nombreuse, arrive de loin, fait moins mal |
| Medium | 3 | intermédiaire |
| Hard | 1 | rapide, nombreuse, arrive de près |

Pour perdre la police : sortir de son champ de vision, ou passer par un garage.

### Armes

Poings, pistolet, mitraillette, fusil à pompe, carabine, lance-roquettes.
Elles s'achètent à l'armurerie Jawad (quatre kiosques) ; les munitions aussi chez les hanouts.

---

## 4. L'histoire — SFEYGUA, les nuits de Marrakech

**Pitch.** Sfeygua, 24 ans, livre des sfenj à mobylette pour l'étal de sa grand-mère dans la médina.
Un promoteur veut raser son quartier pour construire un hôtel de luxe.
En se battant pour sa maison, il découvre la vérité sur la mort de son père.

**Personnages.** Sfeygua (le héros), Mi Zahra (sa grand-mère), Hamza (ami d'enfance, endetté),
Salma (mécanicienne à Guéliz), Haj Kaddour (le promoteur), le commissaire Tazi (policier corrompu), Ba Lahcen (vieux pompier).

**Où trouver les contacts.**

| Personnage | Lieu dans le jeu |
|---|---|
| Mi Zahra | son étal dans les souks (la partie démarre là) |
| Hamza | Jemaa el-Fna |
| Salma | le garage de Guéliz |
| Ba Lahcen | le pavillon de la Ménara |

**Les 15 missions.**

| N° | Titre | Ce qu'on fait |
|---|---|---|
| **Acte I** | | |
| 1 | Sfenj skhoun | livrer 5 commandes en 103 avant qu'elles refroidissent ; la lettre d'expulsion arrive |
| 2 | L-motor d Salma | course contre le chrono dans Guéliz ; Salma devient une alliée |
| 3 | L-kolia | livrer le colis de Hamza ; Tazi vous arrête, il faut semer la police et cacher le colis |
| 4 | Lila f Jam3 l-Fna | défendre l'étal de Mi Zahra contre deux vagues de casseurs |
| 5 | Ach kan f l-kolia | s'infiltrer dans le riad de Kaddour (Hivernage) sans se faire repérer |
| **Acte II** | | |
| 6 | L-pompier l-qdim | aller chercher Ba Lahcen à la Ménara et le ramener sous les attaques |
| 7 | S-sendouq d l-hdid | récupérer la boîte de photos à la Palmeraie avant les hommes de Kaddour |
| 8 | L-koumissir | se rendre au commissariat, voler le fourgon de police pendant la diversion, semer les poursuivants |
| 9 | Hamza | rattraper Hamza à pied ; il avoue et donne la clé USB |
| 10 | L-3afya, 3awd tani | le derb brûle : sortir 5 voisins, puis retrouver Mi Zahra |
| **Acte III** | | |
| 11 | R-rmad | mission calme : convaincre 4 voisins de ne pas signer |
| 12 | Serveur d lila | copier le registre dans la villa de Kaddour (Palmeraie) sans être repéré |
| 13 | L-chantier | libérer Hamza sur le chantier (Sidi Ghanem) |
| 14 | L-3bour | traverser toute la ville en 103, police au maximum, jusqu'à la journaliste |
| 15 | Sfenj f l-fjer | arrêter le 4×4 de Kaddour, s'approcher à pied… et ne pas tirer ; épilogue |

Les dialogues sont en darija (alphabet latin et arabe) ; les objectifs et les menus sont en anglais.

**Adaptations par rapport au scénario d'origine** (pour réutiliser ce qui existait) :
la course de la mission 2 est contre un chrono, pas contre un adversaire visible ;
les infiltrations (5 et 12) se font en extérieur avec une jauge de soupçon ;
la poursuite de Hamza se fait dans les ruelles et non sur les toits ;
dans la mission 14 Salma n'apparaît pas en voiture ;
il n'y a pas d'aéroport sur la carte, Kaddour fuit depuis l'Hivernage.

### Mise en scène

Chaque mission commence par une courte scène : bandes noires, caméra par-dessus l'épaule, sous-titres, le personnage qui parle fait des gestes.
D'autres scènes se jouent à des moments précis de l'histoire :

| Moment | Scène |
|---|---|
| Nouvelle partie | Ouverture : l'aube sur la médina, Mi Zahra et Sfeygua au stand |
| Pendant la mission 9 — Hamza | La confession de Hamza, quand on le rattrape |
| Pendant la mission 13 — L-chantier | Les derniers mots de Hamza |
| Après 1 — Sfenj skhoun | Haj Kaddour et le commissaire Tazi devant le riad de l'Hivernage : « trente jours » |
| Après 2 — L-motor d Salma | Hamza au stand avec Mi Zahra et Sfeygua, avant que tout se gâte |
| Après 4 — Lila f Jam3 l-Fna | Kaddour vient lui-même dans le derb ; premier indice qu'il a connu le père |
| Après 13 — L-chantier | Salma et Sfeygua, après Hamza |
| Après 15 — Sfenj f l-fjer | Épilogue à l'aube dans le derb |

Pendant une scène : `Entrée` ou `Espace` passe au plan suivant, `Échap` saute la scène (boutons `Next` et `Skip` au tactile).
Dans la console du navigateur, `G.missions.scene('nuit')` rejoue une scène.

En dehors de l'histoire : courses de taxi (monter dans un taxi), exploration libre, boutiques.

---

## 5. Réglages et sauvegarde

- **Pause** (Échap) : menu plein écran à cinq onglets — Game, Settings, Audio, Stats, Controls.
- **Settings** : qualité graphique (Low / Medium / High), difficulté, densité de piétons (Few / Normal / Busy / Souk day).
- **Audio** : volume, musique à pied, station de radio, voix des passants, ambiance de rue.
- Les réglages sont enregistrés dans le navigateur (`localStorage`, clé `zenqa-settings`).
- **Sauvegarder** : dormir au riad dans la médina. La sauvegarde est aussi dans le navigateur ; elle ne suit pas d'un appareil à l'autre.

---

## 6. Organisation du code

Tout est dans `zenqa/`. Pas de système de build : `index.html` charge three.js puis une vingtaine de scripts classiques
qui partagent un objet global `window.G`. **L'ordre des balises `<script>` compte.**

| Fichier | Rôle |
|---|---|
| `index.html` | page, styles, HUD, menus, commandes tactiles, ordre de chargement |
| `js/core.js` | maths, générateur de géométrie (`G.GB`), utilitaires |
| `js/map.js` | grille de la ville, quartiers, points d'intérêt (`M.poi`), collisions (`G.col`) |
| `js/tex.js` | textures générées (murs, sols, zellige…) |
| `js/trees.js` | palmiers, orangers, végétation |
| `js/world.js` | bâtiments, rues, remparts |
| `js/landmarks.js` | monuments et lieux particuliers, emplacements de stationnement |
| `js/animals.js` | maillages du cheval, du dromadaire et de l'âne (généré à partir de Rocketbox) |
| `js/props.js` | mobilier urbain, calèches, dromadaires, objets cassables |
| `js/sky.js` | ciel, soleil, cycle jour/nuit, ombres |
| `js/carmodels.js` | modèles 3D des véhicules (dont le 103) |
| `js/vehicles.js` | définitions et physique des véhicules |
| `js/peddefs.js` | liste des avatars et de leurs articulations (généré) |
| `js/pedclips.js` | animations en capture de mouvement (généré) |
| `js/pedmodels.js` | affichage des avatars en foule et application des animations |
| `js/people.js` | comportement des piétons, choix des animations |
| `js/traffic.js` | circulation, police, niveaux de difficulté |
| `js/post.js` | effets d'image : anticrénelage, occlusion ambiante (High), halo des lumières, étalonnage |
| `js/cine.js` | cinématiques : plans, acteurs, sous-titres |
| `js/game.js` | boucle principale, joueur à pied (dont l'escalade), caméra, sauvegarde |
| `js/audio.js` | moteurs, effets, radio, ambiance |
| `js/ui.js` | HUD, mini-carte, grande carte, menus, tactile |
| `js/missions.js` | l'histoire : contacts, 15 missions, dialogues |
| `js/voxlist.js` | index des fichiers de voix (généré) |
| `js/extras.js` | armes, armurerie, hanouts, voix des passants, hommes de main |
| `peds/` | avatars : un maillage `.json` et un atlas de textures `.webp` par personnage |
| `voices/` | répliques en darija (mp3) |
| `music/` | morceaux de la radio |
| `tools/` | scripts Blender/Python qui ont produit les fichiers générés |

### Conventions utiles pour lire le code

- Axes : `x` vers l'est, `z` vers le sud, `y` vers le haut. Un cap `θ` pointe vers `(sin θ, cos θ)`.
- `G.N = 72` cases, `G.CELL = 20` m ; `G.toCell(x)` et `G.cellX(i)` convertissent mètres ↔ cases.
- Les lignes sont longues et denses : le code a été écrit pour tenir en peu de fichiers.
- Le fichier le plus lisible pour commencer est `js/missions.js`, puis `js/game.js`.

### Comment fonctionnent les points techniques principaux

- **Boucle de jeu** (`game.js`) : un pas de simulation par image affichée (découpé seulement si une image est longue),
  pour éviter les saccades sur les écrans qui ne sont pas à 60 Hz.
- **Collisions** (`map.js`) : des boîtes alignées sur les axes avec une hauteur, rangées dans la grille.
  `G.col.resolve` repousse un cercle hors des murs ; `G.col.floor` donne la surface sur laquelle on peut se tenir ;
  `G.col.ledge` trouve un mur à portée pour l'escalade (jusqu'à 4,6 m).
- **Foule** (`pedmodels.js`) : chaque avatar est dessiné en une seule passe pour tous les piétons qui l'utilisent
  (instanciation GPU). Une texture de nombres flottants contient 12 matrices d'os par piéton
  (torse, tête, bras, avant-bras, cuisses, tibias, pieds) et le shader déforme le maillage avec.
- **Animations** (`pedclips.js`, `people.js`) : des clips de capture de mouvement (marche, marche décontractée, footing,
  sprint, repos ; versions féminines) stockés comme rotations d'articulations. Le jeu choisit et mélange les clips selon
  la vitesse, en gardant les pas synchronisés. Les poses spéciales (assis, à terre, saut, mains en l'air, visée, coup de poing)
  restent calculées.
- **Police** (`traffic.js`) : une table `DIFF` par niveau fixe le nombre de délits tolérés, le nombre d'unités,
  la distance d'apparition, la vitesse et les dégâts.
- **Missions** (`missions.js`) : chaque mission est un objet `{ id, who, title, pay, intro, start(), update(dt), end() }`.
  `update` renvoie `true` (réussie), une chaîne (échec, avec la raison) ou rien (en cours).

---

## 7. Ressources et licences

| Ressource | Origine | Licence |
|---|---|---|
| Moteur 3D | three.js r128 | MIT |
| Avatars des piétons et du héros | Microsoft Rocketbox Avatar Library | MIT |
| Animations de marche, course, repos (quatre variantes), parole, écoute | Microsoft Rocketbox (capture de mouvement) | MIT |
| Cheval, dromadaire, âne | Microsoft Rocketbox (dossier `Assets/Animals`) | MIT |
| Avatars en costume de Haj Kaddour et du commissaire Tazi | Microsoft Rocketbox (`Business_Male_04`, `Business_Male_03`) | MIT |
| Voix des passants | sept locuteurs marocains du jeu de données audio DODa (AtlasIA) | MIT / CC BY 4.0 |
| Ambiances de rue | enregistrements à Marrakech par Udo Noll et blackhole-factory (radio aporee) | CC BY 3.0 / domaine public |
| Musiques de la radio | voir les crédits dans Pause → Controls | selon le morceau |
| Bâtiments, véhicules, calèche, textures | créés pour ce jeu | — |

Les avatars ont été simplifiés, ré-attachés à un squelette réduit et leurs textures regroupées en atlas.
Le héros est un avatar Rocketbox repeint : survêtement noir à bandes blanches, t-shirt blanc, chaîne, moustache et bouc.
Aucun logo de marque n'est reproduit. Le détail de la licence des avatars est dans `zenqa/peds/LICENSE.txt`.

ZENQA est un jeu original : il ne reprend ni le nom, ni les personnages, ni les graphismes d'un jeu existant.

---

## 8. Outils (dossier `zenqa/tools/`)

Ces scripts ne sont pas nécessaires pour jouer. Ils servent à régénérer des fichiers du jeu.
Ils demandent Python avec le module Blender (`pip install bpy`), `numpy` et `Pillow`,
et une copie du dépôt `microsoft/Microsoft-Rocketbox` pour les trois premiers.

| Script | Produit | Rôle |
|---|---|---|
| `avatar_bake.py` | `peds/<nom>.json`, `peds/<nom>.webp` | simplifie un avatar, fusionne ses os, assemble son atlas de textures |
| `clips_bake.py` | `js/pedclips.js` | convertit les clips de capture de mouvement en rotations d'articulations |
| `hero_paint.py` | textures du héros | repeint l'avatar de base en Sfeygua (à lancer avant `avatar_bake.py`) |
| `animals_rocketbox.py` | `js/animals.js` | convertit le cheval, le dromadaire et l'âne Rocketbox (couleurs par sommet) |
| `animals_make.py` | — | ancienne sculpture procédurale des animaux, remplacée, gardée pour référence |

---

## 9. Limites connues

- Les sons et la musique n'ont pas pu être écoutés pendant le développement : seuls leur déclenchement et leurs fichiers ont été vérifiés.
- Les missions ont été testées automatiquement (elles aboutissent toutes), mais pas jouées à la main du début à la fin :
  les chronos et la difficulté peuvent demander des réglages.
- Le cheval, le dromadaire et l'âne sont immobiles.
- Les cinématiques ont été vérifiées plan par plan sur des captures, pas en mouvement ; le darija des nouvelles répliques n'a pas été relu par un locuteur natif.
- L'occlusion ambiante n'est active qu'en qualité High et son coût réel n'a pas été mesuré sur une vraie carte graphique.
- La suite du travail est décrite dans `taches_a_faire.md` à la racine.
- Le visage du héros vient d'un avatar existant repeint ; les pieds des personnages en robe longue ne sont pas articulés.
- Les intérieurs n'existent pas : tout se passe dehors.
- Les performances dépendent de l'appareil ; baisser Graphics et People dans Pause → Settings si le jeu rame.
