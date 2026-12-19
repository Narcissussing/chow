-- Cacahuète (arachide grillée à sec), demandée le 2026-12-19 : achetée très souvent, restée « à détailler » sur les tickets.
INSERT INTO achats.articles (id, nom, categorie_id, unite_ref) VALUES
    ('cacahuete', 'Cacahuète', 'alimentation-matieres-grasses', 'kg')
ON CONFLICT (id) DO NOTHING;

-- Valeurs pour 100 g : moyenne d'étiquettes de cacahuètes grillées à sec, à remplacer par celle du sachet.
INSERT INTO chow.aliments (id, nom, categorie, emoji, unite, poids_unite_g, calories, proteines, glucides, lipides, fibres, sucres,
    graisses_saturees, sel, emplacement, tracking_type, origine, description, article_id, magasins)
VALUES ('cacahuete', 'Cacahuète', 'Lipides', '🥜', 'g', 100, 590, 25, 13, 49, 8.5, 4.5, 7, 0.1, 'st', 'pack', 'Afrique de l''Ouest',
    'Cacahuètes grillées à sec, en sachet. Encas riche en protéines et en bonnes graisses.', 'cacahuete', 'leclerc')
ON CONFLICT (id) DO NOTHING;

-- Lignes de tickets : sachets de cacahuètes et arachides en coque ; les biscuits 3D's restent des chips, les barres à part.
UPDATE achats.produits SET article_id = 'cacahuete'
WHERE libelle ~* 'CACAH|ARACHIDE' AND libelle !~* '3D''?S|BUGLES|BARRES?' AND article_id = 'alimentation-a-detailler';
UPDATE achats.produits SET article_id = 'chips'
WHERE libelle ~* '3D''?S.*CACAH|BUGLES' AND article_id = 'alimentation-a-detailler';

-- Lignes de Courses saisies en texte libre (badge New) rattachées au nouvel aliment.
UPDATE chow.courses SET food_id = 'cacahuete', nom_libre = NULL WHERE NOT achete AND nom_libre ~* 'arachide|cacahu|groundnut|peanut';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM chow.aliments WHERE id = 'cacahuete') THEN RAISE EXCEPTION 'Cacahuète manquante'; END IF;
END $$;
