-- Demandé le 2026-12-11 : tenders et blanc de poulet comptés en portions, achetés par pack (3 portions de tenders, 6 de poulet).

-- Tenders : un pack de 1 kg (9 € à 10 €) partagé en 3 portions ; suivis en portions comme le poulet, et non plus au niveau.
UPDATE chow.aliments SET tracking_type = 'unite', unite = 'portion', poids_unite_g = 333, pas_achat = '{3,6,9}', prix_habituel = 9.50
    WHERE id = 'tenders';
-- Les tenders Marché Frais sont un sac de 1 kg, pas une pièce : leurs passages se comparent au kg avec ceux de Leclerc.
UPDATE achats.produits SET contenance = 1, unite = 'kg' WHERE enseigne_id = 'marche-frais' AND article_id = 'tenders' AND unite = 'piece';
UPDATE chow.stock SET quantite = CASE quantite WHEN 'plein' THEN '3' WHEN 'à moitié' THEN '2' ELSE '1' END, unite = 'unités'
    WHERE food_id = 'tenders' AND quantite !~ '^\d+$' AND quantite IS NOT NULL AND quantite <> 'vide';
UPDATE chow.stock SET quantite = '0', unite = 'unités' WHERE food_id = 'tenders' AND quantite = 'vide';

-- Blanc de poulet : un paquet de 2,5 kg fait 6 portions.
UPDATE chow.aliments SET pas_achat = '{6,12,18}' WHERE id = 'poulet';

-- Portions d'un pack acheté : le prix prévu d'un pack est multiplié par les packs pris (+6 tenders = 2 packs).
ALTER TABLE chow.aliments ADD COLUMN IF NOT EXISTS portions_par_pack INTEGER;
UPDATE chow.aliments SET portions_par_pack = 3 WHERE id = 'tenders';
UPDATE chow.aliments SET portions_par_pack = 6 WHERE id = 'poulet';
