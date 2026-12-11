# ZENQA — tâches à faire

Ce fichier liste ce qui reste à faire pour rapprocher le jeu d'un rendu « HD » avec une histoire prenante.
Il est écrit pour qu'une session Claude Code **locale** (avec Blender installé) puisse reprendre directement.
Les tâches Blender sont regroupées en premier, parce que ce sont celles qui ne peuvent pas être bien faites
sans voir le résultat à l'écran.

Règles à respecter dans toutes les tâches :

- Jeu original : aucun nom, personnage, logo, musique ou visuel repris d'un jeu existant.
- Pas de prénoms de prophètes ni de noms « Abd + nom d'Allah » pour les personnages.
- Les femmes ne peuvent pas être frappées ni blessées ; elles sont plus rares dans la foule.
- Dialogues en darija au format `latin|arabe`, objectifs et menus en anglais.
- Pas de système de build : scripts classiques qui partagent `window.G`, three.js r128.
- Le jeu doit rester jouable sur téléphone (réglages Low / Medium / High).
- Assets : uniquement des licences permissives (MIT, CC0, CC-BY), notées dans `explication.md` et dans le dossier concerné.
- Ne pas générer de voix ni de musique par IA.
- Travailler sur la branche `claude/jolly-noether-ghi5ud`, ne pas toucher à `main`.

## État actuel (ce qui a été fait pendant la dernière session)

| Domaine | Fait | Vérifié comment |
|---|---|---|
| Lumière | Occlusion ambiante (qualité High), halos au sol sous les lampadaires la nuit | Captures avant / après, de jour et de nuit |
| Animaux | Cheval, dromadaire et âne Rocketbox à la place des modèles sculptés ; ânes bâtés dans la médina | Captures rapprochées |
| Histoire | Système de cinématiques (`js/cine.js`), intros de mission mises en scène, 5 scènes entre les missions, Haj Kaddour visible en personne, gestes de parole et d'écoute | Captures de plans de chaque scène ; pas vu en mouvement |
| Personnages | Avatars fixes pour Mi Zahra, Hamza, Salma, Ba Lahcen ; avatars en costume pour Kaddour et Tazi | Captures |

Ce qui n'a **pas** pu être vérifié depuis le cloud : le mouvement (transitions d'animation, rythme des plans),
le son, et la vitesse réelle (le rendu de test tourne à 3 images par seconde sur un GPU logiciel). La première
chose à faire en local est donc de jouer dix minutes et de noter ce qui cloche.

## 1. Tâches Blender

Outils déjà dans `zenqa/tools/` (tous se lancent avec le Python de Blender ou `blender -b -P`) :

| Script | Rôle |
|---|---|
| `avatar_bake.py <dossier avatar> <nom> <sortie> <triangles>` | Convertit un avatar Rocketbox en maillage 12 os + atlas WebP |
| `clips_bake.py` | Convertit des animations Rocketbox (FBX) en clips `js/pedclips.js` |
| `animals_rocketbox.py <Assets/Animals> js/animals.js` | Convertit cheval, dromadaire, âne en maillages à couleurs par sommet |
| `hero_paint.py` | Repeint la texture du héros (survêtement noir à bandes blanches) |
| `animals_make.py` | Ancienne sculpture procédurale des animaux (remplacée, gardée pour référence) |

Source des modèles : dépôt Microsoft Rocketbox (licence MIT), `git clone --filter=blob:none https://github.com/microsoft/Microsoft-Rocketbox`.

### 1.1 Animaux animés (priorité haute)

Les animaux sont aujourd'hui des statues : le maillage Rocketbox est figé dans sa pose de repos.
Les FBX des animaux contiennent un squelette de 39 os (`dromedar Pelvis`, `horse Spine`, …) mais **aucune animation**.

1. Ouvrir `Assets/Animals/Horse_Brown_01/Export/Horse_Brown_01.fbx` dans Blender.
2. Créer trois cycles à la main sur le squelette : `idle` (respiration, oreilles, queue, 4 s), `walk` (pas à 4 temps, 1,2 s), `trot` (0,7 s).
   Faire la même chose pour le dromadaire (`idle`, `walk` à l'amble : les deux pattes d'un même côté avancent ensemble) et l'âne (`idle`, `walk`).
3. Exporter comme le fait `clips_bake.py` : position du bassin + quaternions par os, par image, à 15 images par seconde.
4. Côté jeu : les animaux sont fusionnés dans la géométrie des props (`animal()` dans `js/props.js`). Il faut les sortir en maillages
   skinnés instanciés comme les piétons (`js/pedmodels.js` est le modèle à suivre : texture de matrices d'os, `texelFetch`).
   Garder 12 à 16 os au maximum (bassin, 2 colonne, cou, tête, 4 × 2 pattes, queue).
5. Faire avancer les calèches au pas sur la place Jemaa el-Fna et sur l'avenue de la Koutoubia (elles sont statiques).

### 1.2 Texture au lieu de couleurs par sommet pour les animaux

`animals_rocketbox.py` échantillonne la texture à chaque sommet après une subdivision : les yeux, les naseaux et la crinière sont flous de près.
Passer à une vraie texture (atlas WebP 512 px par animal, comme `peds/*.webp`) et ajouter au dromadaire une selle avec tapis
berbère rouge et crème (à modéliser : 300 triangles suffisent) pour ceux de la Palmeraie.

### 1.3 Animations des personnages

Clips déjà convertis : `walk`, `cool`, `jog`, `run`, `idle`, `idle_look`, `idle_wait`, `idle_phone`, `fwalk`, `fjog`, `fidle`, `fidle_look`, `fidle_wait`, et pour les cinématiques `idle_talk`, `idle_listen`,
`fidle_talk`, `fidle_listen` (le personnage qui parle fait des gestes, celui qui écoute hoche la tête ; champ `p.act` posé par `js/cine.js`).
Le dépôt Rocketbox contient plus de 300 animations (`Assets/Animations/all_animations_max_motextr_{static,xy,xyz}/`). À convertir en ajoutant
une ligne à `CLIPS` dans `clips_bake.py`, puis brancher dans `js/people.js` :

| Clip à ajouter | Fichiers Rocketbox (noms vérifiés) | Où le brancher |
|---|---|---|
| Parler en colère, sûr de soi, triste | `m_gestic_talk_angry_01`, `m_gestic_talk_self_assured_01`, `m_gestic_talk_sad_*` | Choisir le clip selon le ton de la réplique (`shot.mood`) : Kaddour sûr de lui, Tazi en colère |
| Écouter en refusant, nerveux, triste | `m_gestic_listen_deny_*`, `m_gestic_listen_nervous_*`, `m_gestic_listen_sad_*` | Mi Zahra qui refuse l'enveloppe, Hamza nerveux |
| Rire, hausser les épaules | `m_gestic_laugh_low_*`, `m_gestic_shrug_*` | Scène de Hamza au stand |
| S'asseoir, assis, se lever | `m_sit_down_chair_*`, `m_sit_chair_idle_neutral_*`, `m_sit_stand_up_chair` | Terrasses de café, cochers de calèche |
| Écrire un message | `m_cell_phone_textmessage_*` | Foule à l'arrêt (le clip « téléphoner » est déjà là, mais sans téléphone dans la main : modéliser un téléphone attaché à l'os de la main) |
| Bâiller, se gratter la tête, s'étirer | `m_idle_yawn_*`, `m_idle_scratch_head_*`, `m_idle_stretch_arms_*` | Variété de la foule à l'arrêt (déjà quatre variantes : `idle`, `idle_look`, `idle_wait`, `idle_phone`) |
| S'accroupir | `m_crouch_in`, `m_crouch_idle`, `m_crouch_out` | Infiltration (missions `riad` et `serveur`) |
| Applaudir, acclamer, danser | `m_claphands_*`, `m_cheer_*`, `m_dancing_*` | Cercle autour des musiciens sur Jemaa el-Fna |
| Boire, lire le journal, prendre une photo | `m_drink_drinking_*`, `m_newspaper_hand_idle_*`, `m_take_picture_*` | Clients des cafés, touristes |
| Marche blessée, démarrage et arrêt de course | `m_walk_injured_*`, `m_run_start`, `m_run_stop`, `m_walk_to_run` | Joueur à faible santé, transitions (aujourd'hui un simple fondu) |
| Frapper à une porte, essayer une porte | `m_knock_door_*`, `m_try_door_inwards_*` | Mission `cendres` (convaincre les voisins) |

Les mêmes existent en version féminine (préfixe `f_`).

Rocketbox ne contient **ni combat, ni arme, ni chute, ni mort**. Ces animations sont à créer dans Blender sur le squelette Biped
(ou à prendre dans une bibliothèque CC0 comme les packs d'animations de Quaternius, à recibler sur le Biped) :
**coup de poing** (`p.punchT`, aujourd'hui des bras posés à la main par `PM.arms`), **viser et tirer** (`p.aim`), **tomber et rester au sol**
(`p.down`, état `dead`, aujourd'hui une simple bascule du corps), **mains en l'air** (`p.handsUp`), **escalade d'un mur** (prise, traction,
rétablissement, 1,1 s, à caler sur `pl.mant` dans `js/game.js`), **monter sur la 103** et **en descendre**, **entrer dans une voiture**,
**frire des sfenj** (pour Mi Zahra et l'épilogue).

Le format de clip ne gère que 13 rotations (bassin, buste, tête, 2 × bras, avant-bras, cuisse, tibia, pied). Les mains n'ont pas d'os :
ajouter 2 os de main (14 os en tout, `NB` dans `js/pedmodels.js`) rendrait les gestes de parole lisibles.

### 1.4 Visages

Les avatars Rocketbox ont une version `*_facial.fbx` avec des os de visage (mâchoire, paupières, sourcils). Pour les gros plans des cinématiques :

1. Dans `avatar_bake.py`, garder un os `jaw` et un os `lids` pour les avatars du casting (Sfeygua, Mi Zahra, Hamza, Salma, Ba Lahcen, Kaddour, Tazi).
2. Ouvrir la mâchoire en rythme avec la longueur du sous-titre pendant qu'un personnage parle, cligner des yeux toutes les 3 à 5 secondes.

### 1.5 Casting : textures à repeindre

Les avatars sont ceux de Rocketbox tels quels, sauf le héros. À faire dans Blender (mode Texture Paint) ou avec un script du genre `hero_paint.py` :

| Personnage | Avatar actuel | Problème | À faire |
|---|---|---|---|
| Hamza | `Male_Adult_08` | Cheveux clairs, ne ressemble pas à un ami d'enfance du derb | Cheveux noirs, barbe de trois jours, maillot de foot sans logo ou veste en jean |
| Salma | `Female_Adult_09` | Tenue de ville | Bleu de travail taché de cambouis, cheveux attachés |
| Ba Lahcen | `Male_Adult_15` (djellaba) | Trop jeune | Barbe blanche, rides, djellaba crème |
| Mi Zahra | `Female_Adult_06` (voile) | Trop jeune | Rides, tablier par-dessus la djellaba |
| Haj Kaddour | `Business_Male_04` | Correct | Ajouter une chevalière et une montre dorée |
| Commissaire Tazi | `Business_Male_03` | En costume, pas en uniforme | Variante uniforme à partir de `Police_Male_01` avec galons |
| Sfeygua | `Sfeygua` (repeint) | Tablier du père jamais visible | Variante avec tablier pour l'épilogue |

### 1.6 Véhicules

Les véhicules sont construits par code dans `js/carmodels.js` (boîtes et profils extrudés). Pour un rendu HD :

1. Modéliser dans Blender, à 4 000 – 8 000 triangles chacun : la 103 du héros (la plus vue, à faire en premier), le petit taxi beige,
   le grand taxi (berline allongée des années 80), le 4×4 noir de Kaddour, le fourgon de police, le triporteur, la calèche.
   Formes génériques, **aucun logo ni calandre reconnaissable de marque**.
2. Exporter en glTF binaire, ou dans le format binaire maison de `peds/*.json` (positions, normales, UV, index), et charger dans `carmodels.js`
   à la place des fonctions de construction. Garder les mêmes dimensions (`wb`, `wr`, `ww` dans `js/vehicles.js`) pour ne pas casser la physique.
3. Séparer : carrosserie (peinture teintée par instance), vitres, roues, phares (matériau émissif la nuit).

### 1.7 Décor modélisé

Tout le décor est généré par code (`js/world.js`, `js/landmarks.js`). Les lieux de l'histoire méritent des pièces faites main :

| Lieu | Où dans le code | Ce qu'il faut modéliser |
|---|---|---|
| Stand de Mi Zahra | `M.poi.zineb`, `js/extras.js` (`kioskGeo`) | Vrai stand : bassine d'huile, pile de sfenj sur un fil de palmier, bouteille de gaz, tabourets, auvent rayé ; version brûlée après la mission `feu` |
| Portes du derb | `js/tex.js` (façades) | 4 portes cloutées en bois, heurtoirs en forme de main, encadrements en zellige |
| Minaret de la Koutoubia | `js/landmarks.js` ligne ~93 | Arcs polylobés, bandeau de faïence, lanternon et jamour (trois boules dorées) |
| Remparts et Bab | `js/world.js` (`gd`) | Arc outrepassé sculpté, merlons, trous de boulin (déjà en texture, à mettre en relief) |
| Riad de Kaddour | `M.poi.hotel` | Patio avec fontaine en zellige, galeries à arcades, orangers |
| Chantier de l'hôtel | `M.poi.lockupDoor` | Grue, échafaudages, bétonnière, palissades avec affiche du projet d'hôtel |
| Villa de la Palmeraie | `M.poi.karim` | Piscine, pergola, baies vitrées |
| Jemaa el-Fna | `js/landmarks.js` ligne ~110 | Stands de jus d'orange numérotés, charrettes de fruits secs, gargotes à fumée la nuit |

### 1.8 Intérieurs

Aucun intérieur n'existe : les missions d'infiltration (`riad`, `serveur`) se jouent dans des cours. À modéliser dans Blender puis charger comme
des « cellules » séparées dans lesquelles on entre par une porte (fondu au noir, téléportation, caméra plus serrée) :

1. Bureau de Kaddour dans le riad : maquette de l'hôtel sur une table, bureau, coffre, photos au mur (dont celle de Hamza serrant la main de Kaddour).
2. Salon de la villa : buffet, invités, couloir vers le bureau où se trouve le registre.
3. Garage de Salma : pont élévateur, établi, la 103 démontée.

Il faudra un système de collision par cellule (`G.col` ne connaît que la grille de la ville) : le plus simple est une liste de boîtes par intérieur.

### 1.9 Vérifier les maillages existants

- Deux murs coplanaires se chevauchent par endroits dans le derb (hachures visibles sur le mur à l'ouest du stand, vers `M.poi.zineb` −10 en x) :
  c'est dans la génération des bâtiments de `js/world.js`, à corriger en décalant un des deux murs de 2 cm ou en supprimant la face cachée.
- Les paniers de l'âne (`mk('donkey', …)` dans `js/props.js`) sont des boîtes : les remplacer par des chouaris tressés modélisés.
- Le cheval est un peu petit devant la calèche : régler l'échelle (`animal(g, 'horse', 0, 2.85, 1)`, dernier argument) et la longueur des brancards.

## 2. Tâches sans Blender

### 2.1 Lumière et matériaux

- Mesurer les images par seconde réelles sur une vraie carte graphique et sur un téléphone, avec et sans occlusion ambiante
  (`G.post.ao`, activée seulement en High). Si elle coûte plus de 3 ms, réduire à 6 échantillons dans `mAO` (`js/post.js`).
- L'occlusion ambiante refait un rendu de la scène à demi-résolution pour obtenir la profondeur. Avec three.js r128 on ne peut pas attacher
  une texture de profondeur à une cible multi-échantillonnée ; si on passe un jour à une version plus récente, supprimer ce second rendu.
- Passer les façades de `MeshLambertMaterial` à `MeshStandardMaterial` avec une carte de rugosité et une carte de normales pour le tadelakt
  (textures CC0 : ambientCG ou Poly Haven, catégories *plaster*, *clay*, *paving stones*).
- Sol mouillé et reflets après l'incendie de la mission `feu`.
- Les fenêtres éclairées la nuit ne projettent pas de lumière : ajouter des halos au sol devant les vitrines, comme ceux des lampadaires
  (`S.pools` dans `js/sky.js`).
- Ombres : une seule carte de 2048 px couvre 230 m. Passer à deux cascades (30 m et 230 m) pour des ombres nettes près du joueur.
- Brume de chaleur à midi, poussière dorée au coucher du soleil dans la Palmeraie, fumée des gargotes sur la place la nuit.

### 2.2 Mise en scène de l'histoire

Le système est en place (`js/cine.js`) : une scène est une liste de plans `{ cam, to, look, fov, who, line, t, run }`, avec les aides
`CI.over` (plan par-dessus l'épaule), `CI.two` (plan à deux), `CI.talk` (dialogue complet) et `CI.actor` (figurant de scène).
Les scènes entre les missions sont dans `SCENES` (`js/missions.js`) et se testent avec `G.missions.scene('nuit')` dans la console.

Scènes existantes : ouverture d'une nouvelle partie (`open`), après `sfenj` (Kaddour et Tazi), après `salma` (Hamza au stand), après `nuit`
(Kaddour dans le derb, premier indice sur le père), confession de Hamza pendant la mission `hamza`, derniers mots de Hamza pendant `chantier`
(fonction `staged` dans `js/missions.js`), après `chantier` (Salma et Sfeygua), épilogue après `aube`.

À ajouter :

| Moment | Scène | But |
|---|---|---|
| Après `colis` | Hamza au téléphone, de dos, raccroche quand Sfeygua arrive | Doute sans rien révéler |
| Après `riad` | Sfeygua pose la photo devant Mi Zahra, elle la retourne sans rien dire | Elle savait pour Hamza |
| Après `pompier` | Retour en arrière : l'incendie du souk aux tapis, quinze ans plus tôt (image désaturée, grain) | Montrer le père |
| Pendant `chantier` | La scène existe en plans plongeants ; ajouter le ralenti, couper le son, montrer Sfeygua à genoux (animation à créer) | Sommet émotionnel |
| Après `traversee` | La une du journal sort de la presse | Récompense |
| Épilogue jouable | Servir trois clients au nouveau stand, puis générique | Fin apaisée |

Défauts connus des scènes actuelles : les personnages sont sombres dans les scènes de nuit (pas de lumière d'appoint), les passants peuvent
traverser le champ, et un objet du décor peut cacher un plan à hauteur d'homme (les caméras ne testent que les murs, pas les kiosques ni les props).

Améliorations du système lui-même : fondu au noir entre les lieux, profondeur de champ dans les gros plans, gestes de parole (voir 1.3),
les acteurs qui marchent d'un point à un autre pendant un plan, une touche pour mettre en pause une cinématique.

Le darija des nouvelles répliques a été écrit sans relecture par un locuteur natif : **à relire**, en particulier l'écriture arabe.

### 2.3 Le derb qui change au fil des actes

- Acte I : vivant, enfants, linge aux fenêtres.
- Après `nuit` : affiches d'expulsion sur les portes, un rideau de fer baissé.
- Après `feu` : façades noircies autour du stand, gravats, moins de passants.
- Après `cendres` : les voisins reviennent, échafaudage de réparation.
- Épilogue : nouveau stand, guirlandes.

Techniquement : un jeu de props conditionnés par `G.missions.done` (ajouter un champ `act` aux props et reconstruire le lot du derb au chargement
et à chaque mission réussie).

### 2.4 Vie du monde

- Piétons avec une activité : vendeurs derrière leur étal, clients assis en terrasse, porteurs avec charrette, enfants qui jouent au ballon.
- Métiers de rue sur Jemaa el-Fna : porteur d'eau, conteur entouré d'un cercle, vendeurs de jus qui interpellent.
- Circulation : mobylettes qui remontent les files, calèches en mouvement, bus qui s'arrêtent aux arrêts.
- Activités annexes : livraisons de sfenj chronométrées, courses de 103 organisées par Salma, taxi (existe déjà), réparations au garage.
- Réactions : les passants s'écartent d'une arme, filment un accident, applaudissent une cascade.

### 2.5 Son

Rien n'a pu être écouté depuis le cloud. À vérifier en local : volume relatif moteur / voix / ambiance, déclenchement des voix arabes
pendant les cinématiques (`G.extras.speak`), ambiance de la place la nuit. Musique : chercher des morceaux gnawa ou chaâbi sous licence
CC-BY ou CC0 (Free Music Archive, Musopen), noter la licence dans `explication.md`.

### 2.6 Téléphone

- Tester une cinématique sur téléphone : les boutons `Next` et `Skip` sont en bas à droite, vérifier qu'ils ne chevauchent pas les sous-titres en portrait.
- Conduite au tactile et tir maintenu : jamais testés.
- Resserrer les onglets du menu pause sur petit écran.

## 3. Décisions en attente (à demander à l'utilisateur)

1. Mettre le jeu sur `main` à la place des travaux de cours, et réécrire ou non l'historique pour les effacer définitivement.
2. Garder Hamza avec l'avatar actuel ou le repeindre (voir 1.5).
3. Niveau de violence montré dans la scène de la mort de Hamza.
