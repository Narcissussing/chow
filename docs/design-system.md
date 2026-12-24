# Design system

Source de vérité pour l’identité visuelle, les états, les animations et les
composants partagés. Les valeurs réellement appliquées sont dans
`frontend/src/styles/base.css` (couleurs, polices) et dans le `.css` de chaque
composant. L’ordre de chargement, qui décide quelle règle gagne, est fixé par
les imports de `frontend/src/main.jsx` : un nouveau fichier CSS s’y ajoute.

## Palette

| Variable | Valeur | Usage |
|---|---|---|
| `--bg` | `#f5f0e8` | Arrière-plan crème |
| `--surface` | `#fffdf8` | Cartes et panneaux |
| `--text` | `#1a1a1a` | Texte principal |
| `--text-muted` | `#6b6257` | Texte secondaire |
| `--accent` | `#c8472b` | Action principale et erreur réelle |
| `--accent-2` | `#e8a838` | Accent secondaire |
| `--border` | `#e0d8cc` | Bordures et séparateurs |
| `--radius` | `14px` | Rayon des grandes cartes |

Le terracotta transparent `#d77a4291` représente un état actif, ouvert,
sélectionné ou en édition. Le rouge plein `--accent` est réservé aux erreurs
réelles. Les actions d’achat utilisent le vert ; les ajustements Stock gardent
une couleur distincte.

## Typographie

| Variable | Police | Usage |
|---|---|---|
| `--font-display` | Playfair Display, Georgia, serif | Titres et valeurs fortes |
| `--font-body` | DM Sans, sans-serif | Texte, formulaires et boutons |

Les polices sont chargées dans `frontend/index.html`.

## Icônes

Les icônes monochromes de `public/images/svg/` sont appliquées comme masques
CSS et héritent de `currentColor`. Cette technique évite plusieurs variantes
du même fichier pour les états actif, survolé ou désactivé.

Les boutons constitués uniquement d’une icône conservent un libellé accessible
dans le HTML. Les illustrations multicolores et le favicon ne sont pas
utilisés comme masques.

Logos des magasins (`frontend/public/magasins/<enseigne>.png`) : recadrés au
logo puis une marge de 10 % environ, carré 256 px sur fond blanc ; les
fichiers d'origine restent dans `frontend/sources/magasins/` (non servis).
Toujours affichés par `LogoEnseigne` : sans fichier, initiales sur une tuile
à la couleur de l'enseigne (`components/enseignes.js`). Une rangée de logos
trop longue glisse de côté ; le tiroir des Courses et le filtre des Stats en
montrent 3, les autres en glissant.

## États

| État | Traitement |
|---|---|
| Erreur ou saisie invalide | Rouge plein `--accent` |
| Élément armé avant confirmation | Terracotta transparent |
| Champ ou carte en édition | Terracotta transparent |
| Menu ouvert ou focus | Terracotta transparent |
| Action réussie | Vert |
| Information secondaire | Couleurs neutres ou toast |

Un état normal ne doit pas ressembler à une erreur.

## Mise en page

- largeur maximale commune de 1 200 px ;
- cartes sur `--surface`, bordure `--border`, rayon `--radius` ;
- barres d’outils sticky positionnées sous la hauteur réelle du header ;
- breakpoint mobile principal à 768 px ;
- une seule structure HTML pour les vues grille et liste.
- sur Calories mobile, le résumé sticky place une grande carte Calories à
  gauche et les trois macros compactes empilées à droite ; le desktop conserve
  quatre cartes alignées. Au défilement, le résumé sticky se réduit à une
  barre Calories compacte.

## Animations

Tout ce qui apparaît a aussi son animation de sortie (fermeture d'un panneau,
carte retirée par un filtre), construite dans le même changement.

Les principales familles sont :

- cartes (`styles/mouvement.css`) : entrée en cascade (Accueil ; les Stats ont
  `useBlocsAnimes`), montée au survol à la souris (5 px les petites cartes,
  2 px les grands blocs et les cartes Courses/Stock), enfoncement au toucher,
  retour avec un peu de ressort ; seul le mouvement change, pas les couleurs ;
- apparition et ajout : `fadeIn`, `popIn` ;
- suppression ou achat : `slideOutLeft`, `popOutSuccess` ;
- notes et panneaux : `slideDownNote`, `fadeOutNote` ;
- mise à jour : `flashMaj`, `pulseMiseEnAvant` ;
- badge Courses : `badgeSacPop`, `badgeSacShake` ;
- photos : `oeilSeFerme`, `aspirePhotoVersOeil` ;
- rendu Stock : `stockFondu` ; tri, filtre et vue font glisser les cartes
  (`useCartesQuiGlissent`) ; panneau « À racheter » : `suggestionsDeroulent`,
  `suggestionArrive` ;
- carte active (`.carte-active` : cartes Courses et Stock, ligne de l'accueil en
  modification) : plus claire, monte un peu avec une ombre douce ; redescend de
  même. Survols réservés à la souris (`@media (hover: hover)`), sinon ils
  restent collés après un toucher ;
- pastille de filtre choisie : `filtreChoisi` (icône SVG teintée, en masque) ;
- compteurs (sac, boîte, marmite, balance), en titre ou dans les totaux :
  tous 48 px, la hauteur du panier, même chiffre ; la marmite est grise et se
  remplit d'orange à chaque aliment coché (double tap) ; au dernier, le
  couvercle se colore, saute et retombe dessus ;
- panier en magasin : titre et panier glissent l'un à la place de l'autre, parts
  qui grandissent, total qui défile, bulle du rayon, ✓ qui entre par la droite,
  confirmation qui surgit et se rétracte, version fine qui se déplie.

Aliments qui volent (`lancerVers`, `envoyerAuMenu` dans `utils/animation.js`) :

- uniquement quand un aliment entre quelque part : créer une recette (vers
  l'onglet Recettes), envoyer à la Cuisine (marmite), à RègleX (balance), du
  Stock aux Courses ou des Courses au Stock (lien du menu) ;
- jamais pour une modification ou une suppression : rien n'entre ;
- partent de l'élément touché, au plus 6 emojis, la cible « encaisse »
  (classe `recoit`) ;
- rien si la cible n'est pas visible à l'écran.

Les animations décoratives doivent respecter `prefers-reduced-motion`.

## Composants et comportements partagés

### Fenêtres et feuilles

- Un seul ✕ : `components/BoutonFermer.jsx` (32 px, icône `fermer.svg`), à
  droite de l'en-tête ; variante `bouton-fermer--sur-photo` sur une photo.
- L'en-tête (titre, actions, ✕) reste en haut quand le contenu défile
  (`position: sticky` ou liste qui défile sous l'en-tête) ; il porte
  `data-entete-feuille`, la poignée `poignee-feuille`.
- Sur téléphone, tirer vers le bas ferme toute fenêtre :
  `hooks/useGlisserPourFermer.js` (depuis l'en-tête, ou de partout quand le
  contenu est en haut ; seulement l'en-tête si les lignes se déplacent au
  doigt). Les courbes et `[data-pas-glisser]` gardent leur geste.
- Fermeture aussi par le fond et Échap, avec l'animation de sortie
  (`useFermetureAnimee`).

### Sélecteur personnalisé

`frontend/src/components/CustomSelect.jsx` remplace les `select` natifs :

- liste d’options placée sous `body` pour éviter les coupures ;
- valeur synchronisée avec le `select` natif et événement `change` ;
- observation des options et de l’état `disabled` ;
- fermeture au clic extérieur, au défilement ou avec Échap (pas au défilement
  automatique des `.nom-defile`) ;
- ouverte au-dessus du bouton quand la place manque dessous, hauteur limitée à
  l'écran visible, défile à l'intérieur.

### Listes de suggestions

Les listes sous un champ de recherche (Courses, Stock, Calories) passent par
`hooks/useListeDansEcran.js` : 5 lignes et demie, ouvertes au-dessus du champ
quand le clavier ou le bas de l'écran les cacheraient, hauteur réduite à la
place visible (`visualViewport`, sous les barres collées : en-tête, barre des
Courses, filtres du Stock, totaux des Calories), replacées quand le clavier
bouge ou que la page défile. Si aucun côté n'a la place de 3 lignes, la page
remonte une fois pour coller le champ sous ces barres et la liste s'ouvre
dessous, jusqu'au clavier.

Limites : pas de navigation par flèches et pas de repositionnement après une
modification de mise en page pendant l’ouverture.

### Messages utilisateur

- `alert()` pour une erreur serveur confirmée ;
- toast pour une information ou un problème réseau récupérable ;
- les anomalies formelles suivent [Qualité](quality.md).

### Doubles soumissions

Stock et Calories suivent les identifiants en cours d’ajout. Courses utilise
un verrou unique. Le verrou est posé avant la requête et libéré après réussite
ou échec.

### Graphiques

Choisis le 2026-12-19 dans Figma (page « 4 · Graphiques (choix) »), composants dans
`frontend/src/pages/stats/graphiques.jsx` :

- **Dépenses** : barres, repères 0 / milieu / haut à droite, moyenne en pointillés ;
  au-dessus de la moyenne en corail, la barre choisie en rouge plein. Sa valeur est
  dans l'en-tête et dans une bulle ; toucher une barre la choisit.
- **Inflation** : une seule couleur (rouge si ça monte, vert sinon), aire douce,
  France en pointillés bleus, chaque ligne nommée à son extrémité.
- **Par rayon** : anneau fin, total au centre, liste dessous (part et montant en colonnes).
- **Tuiles KPI** : mini-courbe et point sur la dernière valeur.
- **Prix d'un aliment** : marches (le prix tient jusqu'au prochain achat), plus bas
  et plus haut écrits.
- **Accueil** : 8 barres, semaine en cours en rouge, moyenne en pointillés.

Jamais de montant posé sur un tracé ; les dates de l'axe sont des mois ou des
extrémités, pour ne jamais se chevaucher. Le survol n'existe qu'à la souris.

### Panneaux repliables

Les panneaux animés utilisent une grille passant de
`grid-template-rows: 0fr` à `1fr`. Le contenu est masqué pendant la
transition puis libéré pour permettre le débordement des suggestions.

### Réordonnancement FLIP

Le code mesure la position avant et après une mutation du DOM, puis anime la
différence. Ce comportement évite les déplacements instantanés dans la Cuisine
et les éléments sticky.

### Grille et liste

Une classe `.vue-liste` modifie uniquement la présentation CSS. Les choix
indépendants sont conservés dans `localStorage`, sans rendu HTML dupliqué.

### Chargement

Chaque page charge en squelette (`components/Squelette.jsx`) : les formes grises de la vraie page, mesurées à 390 et
1280 px, aux mêmes positions. Les barres scintillent ensemble (reflet calé sur la fenêtre, 1,4 s) ; le squelette
n'apparaît qu'après 120 ms, et la page arrive en fondu de 250 ms. L'en-tête reste réel. Une nouvelle page reçoit sa
forme dans `PAGES`, sinon elle prend la forme simple (titre et deux cartes).

