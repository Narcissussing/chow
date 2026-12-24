-- Foie gras, demandé le 2026-12-24 : pas encore sur les tickets, un bocal coûte environ 28 € (prix habituel en attendant le premier ticket).
INSERT INTO achats.articles (id, nom, categorie_id, unite_ref) VALUES
    ('foie-gras', 'Foie gras', 'alimentation-viandes', 'piece')
ON CONFLICT (id) DO NOTHING;

-- Valeurs pour 100 g : moyenne d'étiquettes de foie gras de canard entier, à remplacer par celle du bocal.
INSERT INTO chow.aliments (id, nom, categorie, emoji, unite, poids_unite_g, calories, proteines, glucides, lipides, fibres, sucres,
    graisses_saturees, sel, emplacement, tracking_type, origine, description, article_id, prix_habituel)
VALUES ('foie-gras', 'Foie gras', 'Viandes', '🦆', 'bocal', 180, 462, 7, 2, 48, 0, 1, 18, 1.2, 'st', 'pack', 'Sud-Ouest',
    'Foie gras de canard entier en bocal, pour les fêtes, sur du pain grillé.', 'foie-gras', 28)
ON CONFLICT (id) DO NOTHING;

-- Lignes de Courses saisies en texte libre (badge New) rattachées au nouvel aliment.
UPDATE chow.courses SET food_id = 'foie-gras', nom_libre = NULL WHERE NOT achete AND nom_libre ~* 'foie';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM chow.aliments WHERE id = 'foie-gras') THEN RAISE EXCEPTION 'Foie gras manquant'; END IF;
END $$;
