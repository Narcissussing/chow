-- Petits toasts (mini toasts briochés), demandés le 2026-12-24 pour le foie gras. Pas encore sur les tickets : environ 2 € la boîte.
INSERT INTO achats.articles (id, nom, categorie_id, unite_ref) VALUES
    ('petits-toasts', 'Petits toasts', 'alimentation-feculents', 'piece')
ON CONFLICT (id) DO NOTHING;

-- Valeurs pour 100 g : moyenne d'étiquettes de mini toasts briochés, à remplacer par celle de la boîte.
INSERT INTO chow.aliments (id, nom, categorie, emoji, unite, poids_unite_g, calories, proteines, glucides, lipides, fibres, sucres,
    graisses_saturees, sel, emplacement, tracking_type, origine, description, article_id, prix_habituel)
VALUES ('petits-toasts', 'Petits toasts', 'Féculents', '🍞', 'boîte', 80, 410, 11, 72, 8, 3.5, 9, 3, 1.3, 'st', 'pack', 'France',
    'Mini toasts briochés et croustillants, pour le foie gras et l''apéritif des fêtes.', 'petits-toasts', 2)
ON CONFLICT (id) DO NOTHING;

UPDATE chow.courses SET food_id = 'petits-toasts', nom_libre = NULL WHERE NOT achete AND nom_libre ~* 'toast';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM chow.aliments WHERE id = 'petits-toasts') THEN RAISE EXCEPTION 'Petits toasts manquants'; END IF;
END $$;
