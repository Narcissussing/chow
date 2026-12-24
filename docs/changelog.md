# Changelog

Synthèse issue de l’historique Git, qui reste la source détaillée. Le travail
futur appartient à Jira ; les choix structurants sont indexés dans
[Décisions](decisions.md).

## 2026-12

- Nouvel aliment Foie gras (bocal suivi en cl, 28 € en attendant un ticket).
- Nouvel aliment Toast (petits toasts, boîte, 2 € en attendant un ticket), pour le foie gras.
- Courses : en changeant ou en retirant de magasin, les articles cachés sortent en fondu et ceux qui reviennent entrent
  en décalé, titres de rayon compris.
- Chargement en squelettes : formes grises de chaque page (Accueil, Courses, Stock, Stats) aux mêmes tailles, qui
  scintillent ; la page arrive en fondu sans bouger. La marmite de chargement est retirée.
- « Encore à la maison ? » redemande chaque semaine (au lieu de 3), et après 4 jours pour les fruits et légumes, œufs,
  Actimel et yaourt nature.
- Cacahuète ajoutée aux aliments : 74 lignes de tickets (cacahuètes grillées, Benenuts, Tokapi…) lui sont rattachées.
- Magasin choisi dans les Courses : sac et fourchette passent à l'or et ne comptent que ses articles, le total de
  toute la liste suit en pastille au coin (« /18 », « /88 ») ; la fourchette du magasin ne compte plus toute la liste ;
  ce qui a été coché avant de choisir le magasin lui revient.
- Graphiques refaits (choix Figma) : Dépenses avec échelle et bulle, Inflation aux noms en bout de ligne, anneau fin
  avec montants, mini-courbes à point, prix en marches, Accueil avec moyenne ; plus aucun montant qui se chevauche.
- Champ d'ajout des Courses redessiné : pastille sans contour (fini le contour rouge), résultats en lignes avec tuile emoji et
  texte tapé surligné, coche verte « Dans la liste » ; Entrée et les flèches choisissent le résultat en surbrillance.
- Tenders comptés en portions (+3, +6, +9) comme le blanc de poulet (+6, +12,
  +18), le chariot compte le prix d'un pack par +3 ou +6 ; « Encore à la maison ? » classe par retard sur le délai de chacun, la
  viande n'est plus cachée par les fruits et légumes.
- Deux touchers sur l'emoji ou la photo d'un aliment (Stock, « Encore à la
  maison ? ») font apparaître le caddie d'envoi aux Courses ; le magasin choisi reste filtré quand un
  ajout lui échappe (le caddie scintille) ; tickets Marché Frais, Leclerc et
  Action du 9 décembre.
- Clémentine suivie au niveau (plein, à moitié…), Knacki Poulet compté au pack
  (1, 2 ou 3), piment antillais à 4,90 € ; tickets Marché Frais et Leclerc du
  3 décembre.

## 2026-11

- Clémentine séparée de la Mandarine (4 € à 6 € par passage) ; tickets Marché
  Frais et Leclerc du 26 novembre ; serviettes Nana et Deli'UP bien rangés.
- Sirops Monin caramel salé (70 cl), banane (70 cl) et chocolat blanc (25 cl) pour les boissons ;
  lait concentré aux valeurs de l'étiquette Régilait (non sucré).
- Tiger Market et Action à Meaux : tickets importés, logos, mode magasin ;
  un article peut être dans plusieurs magasins (liste choisie, sinon tickets
  des 3 derniers mois) ; cocher en mode magasin ne le rattache plus à un seul.
- Aliments coréens et japonais (tteok, gochujang, gochugaru, nori, wasabi,
  gingembre mariné, vinaigre de riz, radis mariné, surimi, saumon fumé) et
  recette Sushi sur 800 g de riz.
- Yaourt à boire (Deli'UP) avec sa photo ; l'article Lubrifiant couvre aussi
  l'huile fine multiusage.
- Recette Tteokbokki pour deux, galettes de poisson (eomuk) au congélateur,
  gâteaux de riz comptés en portions (+3, +6, +9), gochujang et gochugaru au
  placard ; tickets Tiger Market, Marché Frais et Leclerc du 10 novembre.
- Recherches classées comme celles d'Amazon : ce que le foyer achète, ajoute,
  mange et garde le plus d'abord ; mots dans n'importe quel ordre, une faute
  tolérée.
- Actimel, épices fajitas et sauce chipotle (valeurs moyennes) ; coton-tiges
  (0,77 € la boîte) ; listes de recherche toujours sous le champ (CHOW-134).
- Achats ponctuels (CHOW-136) : bol sur la ligne de Courses, filtre dans
  Courses et Stock, hors habitudes et « À racheter » ; recette → Courses par
  liste cochable (Stock comme dans Courses, quantité en note, lignes déjà là
  fusionnées sans changer leur état) ;
  double tap sur + pour le mode ponctuel.
  Fruits, légumes et restes ponctuels redemandés après 4 jours (CHOW-137).
- Café en grains (Lavazza 1 kg, Starbucks 450 g), café moulu et Nescafé, reliés
  à leurs tickets.
- Panier en magasin : œufs comptés à l'œuf (CHOW-125), barre sans espaces
  (CHOW-126) ; adoucissant et articles de la maison estimés par passage.

## 2026-10

- Tickets dans les Stats (jour, semaine, mois, par magasin) avec trois niveaux
  d'économie, Mon plan (garder, moins, arrêter, changer) et aliments jetés
  dans Paramètres.
- Données des tickets corrigées : contenances mal lues (spaghetti à 5,1 kg),
  œufs Marché Frais par 12, trois rangements faux, remises Carrefour notées.
- Panier de la tournée en mode magasin (par rayon, sur plusieurs magasins et
  jours, « Terminer »), articles de la maison dans les Courses, salutation
  selon l'heure.
- Tickets de caisse importés (`tickets`, `achats`, `libelles`) et estimation
  des Courses sans quantité (habitudes × dernier prix).
- Paramètres réservés à l’administrateur ; Aliments retirés de la navigation.
- Accueil chiffré (Stats, Stock, Courses) et pied de page rouge.
- Filtre Stock « À vérifier ».
- Connexion limitée : IP bloquée 30 jours après 5 échecs.
- Fin de la migration React : pages EJS, partials, scripts `public/js/` et
  dépendance `ejs` retirés ; le serveur ne sert plus que l’app React et l’API.

## 2026-08

- Consultation et modification des étapes de préparation des recettes.
- Protection contre les doubles ajouts dans Courses et signalement bloquant
  des erreurs serveur.
- Protection du Journal contre les ajouts multiples et les aliments déjà
  présents.
- Filtres Courses recalculés sans rafraîchissement et suggestions réparées
  après un premier ajout.
- Correction des actions +1/+2/+5 et de l’activation du panier dans Courses.
- Suppression des colonnes Courses inutilisées.
- Harmonisation des boutons Supprimer.
- Correction de l’état armé après l’action Acheté.
- Accès aux notes limité à leur emoji ou à leur contenu existant.
- États actifs séparés du rouge réservé aux saisies invalides.
- Réduction des commentaires de code trop détaillés, sans changement de
  comportement.

## 2026-07 — Courses en magasin

- Filtres par rayon synchronisés avec la liste.
- Badge de sac animé et déplacement dans la barre au défilement.
- Photos de référence compressées, stockées en `BYTEA` et mises en cache
  localement.
- Correction des actions rapides +1, +2 et +5.

## 2026-07 — Accès, recettes et finitions

- Authentification Passport/bcrypt, protection globale des routes et favicon.
- Séparation visuelle des notes, effacement mobile des recherches et
  résilience réseau.
- Tri et vues grille/liste indépendants pour les recettes.
- Catégorie Glace.
- Actions rapides Courses et Stock.
- Soustraction Stock limitée à la quantité disponible et adaptée au mobile.
- Preset hebdomadaire modifiable.
- Passage Stock → Courses.
- Équivalences cuillère → grammes propres à chaque aliment.
- Sélecteurs de recettes alphabétiques, limités à cinq lignes visibles avec
  défilement et état vide.
- Ajout des olives noires, de la moutarde et de la mayonnaise ; noms des
  poissons harmonisés.
- Unités pièce corrigées pour la gousse de vanille et le jaune d’œuf.
- Corrections sur les quantités décimales, les sauvegardes et les icônes.

## 2026-07 — Première version utilisable

- Stock avec cartes, photos, recherche et filtres.
- Journal Calories, recettes, ajout instantané et édition des quantités.
- Courses en AJAX : ajout, achat, suppression et commentaire.
- Fiche détaillée Aliments.
- Configuration Fly.io.
- 3 juillet : initialisation Express, EJS et PostgreSQL.
