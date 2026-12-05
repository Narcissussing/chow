-- Demandé le 2026-12-06 : clémentine suivie au niveau, Knacki Poulet compté au pack, piment antillais à 4,90 €.

-- Clémentine : achetée en vrac au poids, suivie comme un contenant (plein, à moitié…).
UPDATE chow.aliments SET tracking_type = 'cl' WHERE id = 'clementine';
UPDATE chow.stock SET quantite = 'plein', unite = 'cl' WHERE food_id = 'clementine' AND quantite ~ '^\d+$';

-- Knacki Poulet : un pack de 10, on achète 1, 2 ou 3 packs ; le stock compté en saucisses passe en packs.
UPDATE chow.aliments SET tracking_type = 'pack', pas_achat = '{1,2,3}' WHERE id = 'knacki-poulet';
UPDATE chow.stock SET quantite = ceil(quantite::numeric / 10)::text, unite = 'packs'
    WHERE food_id = 'knacki-poulet' AND quantite ~ '^\d+$' AND quantite::int >= 6;

-- Piment antillais : 4,90 € dans l'épicerie africaine.
UPDATE chow.aliments SET prix_habituel = 4.90 WHERE id = 'piment-antillais';
