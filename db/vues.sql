-- Vues de calcul et description de la base, relancées à chaque démarrage (idempotent).
-- Les tables gardent les faits ; ces vues font les calculs (prix au kg, remises, panier habituel).

CREATE OR REPLACE VIEW achats.v_lignes AS
SELECT l.id AS ligne_id,
       t.id AS ticket_id,
       t.code AS ticket,
       t.date,
       m.id AS magasin_id,
       m.nom AS magasin,
       e.id AS enseigne_id,
       e.nom AS enseigne,
       l.rayon,
       p.id AS produit_id,
       p.libelle,
       a.id AS article_id,
       a.nom AS article,
       COALESCE(a.fourre_tout, false) AS fourre_tout,
       c.id AS categorie_id,
       c.nom AS categorie,
       COALESCE(c.parent_id, c.id) AS categorie_racine_id,
       al.id AS aliment_id,
       l.quantite,
       l.unite_vente,
       p.contenance,
       p.unite AS unite_contenance,
       l.prix_unitaire,
       l.montant,
       COALESCE(pr.remise, 0)::numeric(10, 2) AS remise,
       (l.montant - COALESCE(pr.remise, 0))::numeric(10, 2) AS paye,
       COALESCE(pr.remise, 0) > 0 AS en_promo,
       q.quantite_ref,
       q.unite_ref,
       q.unite_ref IS NOT DISTINCT FROM a.unite_ref AS comparable,
       round(l.montant / NULLIF(q.quantite_ref, 0), 2) AS prix_ref_normal,
       round((l.montant - COALESCE(pr.remise, 0)) / NULLIF(q.quantite_ref, 0), 2) AS prix_ref_paye,
       COALESCE(a.achat_en_promo, false) AS achat_en_promo,
       round(CASE WHEN a.achat_en_promo THEN l.montant - COALESCE(pr.remise, 0) ELSE l.montant END / NULLIF(q.quantite_ref, 0), 2)
           AS prix_ref_attendu
FROM achats.lignes l
JOIN achats.tickets t ON t.id = l.ticket_id
JOIN achats.magasins m ON m.id = t.magasin_id
JOIN achats.enseignes e ON e.id = m.enseigne_id
JOIN achats.produits p ON p.id = l.produit_id
LEFT JOIN achats.articles a ON a.id = p.article_id
LEFT JOIN achats.categories c ON c.id = a.categorie_id
LEFT JOIN chow.aliments al ON al.article_id = a.id
LEFT JOIN (SELECT ligne_id, sum(montant) AS remise FROM achats.promos GROUP BY ligne_id) pr ON pr.ligne_id = l.id
CROSS JOIN LATERAL (
    SELECT CASE WHEN l.unite_vente = 'kg' THEN l.quantite WHEN p.contenance IS NOT NULL THEN l.quantite * p.contenance END AS quantite_ref,
           CASE WHEN l.unite_vente = 'kg' THEN 'kg' ELSE p.unite END AS unite_ref
) q;

CREATE OR REPLACE VIEW achats.v_prix AS
SELECT article_id,
       article,
       enseigne_id,
       to_char(date, 'YYYY-MM') AS mois,
       unite_ref,
       round(percentile_cont(0.5) WITHIN GROUP (ORDER BY prix_ref_attendu)::numeric, 2) AS prix_median,
       count(*) AS achats
FROM achats.v_lignes
WHERE comparable AND NOT fourre_tout AND prix_ref_attendu IS NOT NULL
GROUP BY article_id, article, enseigne_id, to_char(date, 'YYYY-MM'), unite_ref;

CREATE OR REPLACE VIEW achats.v_panier_habituel AS
SELECT article_id,
       article,
       unite_ref,
       count(DISTINCT to_char(date, 'YYYY-MM')) AS mois_achetes,
       round(sum(quantite_ref) / 12, 3) AS quantite_par_mois,
       round(sum(paye) / 12, 2) AS depense_par_mois
FROM achats.v_lignes
WHERE date >= current_date - INTERVAL '12 months' AND comparable AND NOT fourre_tout
GROUP BY article_id, article, unite_ref
HAVING count(DISTINCT to_char(date, 'YYYY-MM')) >= 6;

-- Économies : chaque achat remisé, ce qu'il aurait coûté au prix affiché et ce qui a été payé.
CREATE OR REPLACE VIEW achats.v_economies AS
SELECT v.ligne_id, v.date, v.enseigne, v.libelle, v.article_id, v.article, v.categorie_racine_id,
       v.quantite AS unites_achetees,
       v.montant AS prix_affiche,
       v.paye,
       v.remise AS economie,
       round(100 * v.remise / NULLIF(v.montant, 0)) AS pourcentage,
       v.quantite >= 2 AS achat_en_lot,
       v.achat_en_promo
FROM achats.v_lignes v
WHERE v.remise > 0;

CREATE OR REPLACE VIEW achats.v_economies_par_an AS
SELECT extract(year FROM date)::int AS annee, article_id, article,
       count(*) AS achats_remises,
       sum(unites_achetees) AS unites,
       sum(prix_affiche) AS prix_affiche,
       sum(paye) AS paye,
       sum(economie) AS economie
FROM achats.v_economies
GROUP BY 1, 2, 3;

-- Bon prix : prix payé comparé au prix médian payé pour le même article sur les 12 mois d'avant.
CREATE OR REPLACE VIEW achats.v_bon_prix AS
SELECT v.ligne_id, v.date, v.enseigne, v.article_id, v.article, v.unite_ref, v.prix_ref_paye,
       h.prix_habituel,
       round(100 * (v.prix_ref_paye / NULLIF(h.prix_habituel, 0) - 1)) AS ecart_pourcentage
FROM achats.v_lignes v
CROSS JOIN LATERAL (
    SELECT round(percentile_cont(0.5) WITHIN GROUP (ORDER BY a.prix_ref_paye)::numeric, 2) AS prix_habituel
    FROM achats.v_lignes a
    WHERE a.article_id = v.article_id AND a.unite_ref = v.unite_ref AND a.comparable
      AND a.date < v.date AND a.date >= v.date - INTERVAL '12 months'
) h
WHERE v.comparable AND NOT v.fourre_tout AND v.prix_ref_paye IS NOT NULL AND h.prix_habituel IS NOT NULL;

-- Lignes au format lu par les pages Stats et Courses (stats.js), passages bancaires compris.
CREATE OR REPLACE VIEW chow.v_lignes_stats AS
SELECT to_char(v.date, 'YYYY-MM-DD') AS jour,
       v.date,
       v.ticket_id,
       v.enseigne,
       v.libelle,
       v.paye AS total,
       CASE WHEN v.unite_vente = 'piece' THEN v.quantite END AS quantite,
       CASE WHEN v.unite_vente = 'kg' THEN v.quantite END AS poids,
       CASE WHEN v.unite_ref IN ('kg', 'l') THEN v.quantite_ref / CASE WHEN v.unite_vente = 'kg' THEN 1 ELSE v.quantite END END AS contenance,
       CASE WHEN v.unite_ref IN ('kg', 'l') THEN v.quantite_ref END AS quantite_ref,
       CASE WHEN v.unite_ref IN ('kg', 'l') THEN v.prix_ref_paye END AS prix_ref,
       CASE WHEN v.unite_ref IN ('kg', 'l') THEN v.unite_ref END AS unite,
       v.remise,
       CASE WHEN v.article_id IS NULL THEN 'a-classer'
            WHEN v.aliment_id IS NOT NULL THEN 'chow'
            WHEN v.categorie_racine_id IN ('alimentation', 'boissons') THEN 'hors-chow'
            ELSE 'non-alimentaire' END AS statut,
       v.aliment_id AS food_id,
       CASE WHEN v.unite_ref = 'piece' THEN v.quantite_ref END AS pieces
FROM achats.v_lignes v
UNION ALL
SELECT to_char(t.date, 'YYYY-MM-DD'), t.date, t.id, e.nom, 'PASSAGE NON DÉTAILLÉ (relevé bancaire)', t.paye,
       1, NULL, NULL, NULL, NULL, NULL, 0, 'non-detaille', NULL, NULL
FROM achats.tickets t
JOIN achats.magasins m ON m.id = t.magasin_id
JOIN achats.enseignes e ON e.id = m.enseigne_id
WHERE t.source = 'releve-bancaire';

-- Enseignes où l'on achète chaque article : la liste choisie, sinon les tickets et les cases cochées en mode magasin
-- des 3 derniers mois. Un article sans ligne ici reste visible dans tous les magasins.
CREATE OR REPLACE VIEW chow.v_magasins_habituels AS
WITH choisis AS (
    -- Choisis sur l'aliment (colonne chow.aliments.magasins), ou sur l'article pour ce qui n'est pas un aliment.
    SELECT a.article_id, e.nom
    FROM chow.aliments a CROSS JOIN LATERAL regexp_split_to_table(NULLIF(trim(a.magasins), ''), '\s*,\s*') AS m(id) JOIN achats.enseignes e ON e.id = m.id
    WHERE a.article_id IS NOT NULL
    UNION
    SELECT h.article_id, e.nom
    FROM achats.enseignes_habituelles h JOIN achats.enseignes e ON e.id = h.enseigne_id
), recents AS (
    SELECT v.article_id, v.enseigne AS nom
    FROM achats.v_lignes v
    WHERE v.article_id IS NOT NULL AND NOT v.fourre_tout AND v.date >= CURRENT_DATE - INTERVAL '3 months'
    UNION
    SELECT COALESCE(c.article_id, a.article_id), c.enseigne
    FROM chow.courses c LEFT JOIN chow.aliments a ON a.id = c.food_id
    WHERE c.achete AND c.enseigne IS NOT NULL AND c.date_achat >= CURRENT_DATE - INTERVAL '3 months'
)
SELECT article_id, array_agg(nom ORDER BY nom) AS magasins, true AS choisi FROM choisis GROUP BY article_id
UNION ALL
SELECT r.article_id, array_agg(DISTINCT r.nom ORDER BY r.nom), false
FROM recents r
WHERE r.article_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM choisis c WHERE c.article_id = r.article_id)
GROUP BY r.article_id;

-- Catégorie d'achat d'un aliment Chow, d'après sa catégorie Chow (sert à créer son article).
CREATE OR REPLACE FUNCTION chow.categorie_achat(categorie TEXT) RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE categorie
        WHEN 'Légumes' THEN 'alimentation-legumes' WHEN 'Fruits' THEN 'alimentation-fruits'
        WHEN 'Viandes' THEN 'alimentation-viandes' WHEN 'Poissons' THEN 'alimentation-poissons'
        WHEN 'Oeufs' THEN 'alimentation-oeufs' WHEN 'Laitiers' THEN 'alimentation-cremerie'
        WHEN 'Féculents' THEN 'alimentation-feculents' WHEN 'Légumineuses' THEN 'alimentation-legumineuses'
        WHEN 'Lipides' THEN 'alimentation-matieres-grasses' WHEN 'Sauces' THEN 'alimentation-sauces'
        WHEN 'Épices' THEN 'alimentation-epices' WHEN 'Épicerie' THEN 'alimentation-epicerie'
        WHEN 'Boissons' THEN 'boissons' ELSE 'alimentation-divers'
    END
$$;

-- Description : l'export en tire le dictionnaire des données (README.md).
COMMENT ON SCHEMA famille IS 'Les personnes du foyer et leurs comptes.';
COMMENT ON SCHEMA achats IS 'Tout ce que le foyer achète, alimentaire ou non : tickets, lignes, produits, articles.';
COMMENT ON SCHEMA chow IS 'L''alimentation à la maison : aliments, stock, courses, recettes, journal.';
COMMENT ON SCHEMA reference IS 'Données extérieures (indices INSEE).';
COMMENT ON SCHEMA app IS 'Technique de l''application, aucune donnée de famille.';
COMMENT ON SCHEMA ancien IS 'Anciennes tables d''achats, gardées jusqu''à la vérification de novembre 2026.';

COMMENT ON TABLE famille.personnes IS 'Une personne du foyer, parent ou enfant.';
COMMENT ON COLUMN famille.personnes.id IS 'Identifiant lisible (prénom en minuscules).';
COMMENT ON COLUMN famille.personnes.role IS 'parent ou enfant.';
COMMENT ON COLUMN famille.personnes.sexe IS 'F ou M.';
COMMENT ON TABLE famille.comptes IS 'Connexion à l''application, reliée à une personne.';
COMMENT ON COLUMN famille.comptes.mot_de_passe IS 'Empreinte bcrypt, jamais le mot de passe.';
COMMENT ON COLUMN famille.comptes.admin IS 'Accès aux Paramètres.';

COMMENT ON TABLE achats.enseignes IS 'Chaîne de magasins (Leclerc, Carrefour, Marché Frais).';
COMMENT ON TABLE achats.magasins IS 'Un magasin précis d''une enseigne.';
COMMENT ON TABLE achats.categories IS 'Arbre des catégories du foyer : premier niveau sans parent, sous-catégories avec parent_id.';
COMMENT ON COLUMN achats.categories.ordre IS 'Ordre d''affichage parmi les catégories de même parent.';
COMMENT ON TABLE achats.articles IS 'Ce qu''on écrit sur une liste de courses (tomate, papier toilette). Une marque ou un format différent reste le même article.';
COMMENT ON COLUMN achats.articles.unite_ref IS 'Unité de comparaison des prix : kg, l ou piece.';
COMMENT ON COLUMN achats.articles.fourre_tout IS 'Article d''attente pour des produits pas encore détaillés ; exclu des prix et du panier habituel.';
COMMENT ON TABLE achats.choix IS 'Mon plan : décision du foyer pour un article (garder, moins, arrêter, changer pour le moins cher).';
COMMENT ON COLUMN achats.choix.quantite_visee IS 'Pour « moins » : quantité visée par mois, dans l''unité d''achat (kg ou nombre).';
COMMENT ON COLUMN achats.choix.preference IS 'Ce qu''on préfère malgré un prix plus bas ailleurs (« Gros œufs, Marché Frais »).';
COMMENT ON TABLE chow.jetes IS 'Aliments jetés : quantité d''un article jetée sur un mois, saisie dans Paramètres.';
COMMENT ON COLUMN chow.jetes.mois IS 'Premier jour du mois concerné.';
COMMENT ON COLUMN achats.articles.a_reduire IS 'Niveau d''économie proposé dans les Tickets : 1 = superflu à arrêter (chips), 2 = dessert qu''on peut enlever ; vide sinon.';
COMMENT ON COLUMN achats.articles.enseigne_prix_id IS 'Enseigne dont le prix fait le prix attendu (épices et herbes séchées : Leclerc) ; vide = toutes.';
COMMENT ON TABLE achats.produits IS 'Un article tel que vendu dans une enseigne, avec le libellé imprimé sur le ticket et le format du paquet.';
COMMENT ON COLUMN achats.produits.libelle IS 'Texte imprimé sur le ticket, tel quel.';
COMMENT ON COLUMN achats.produits.article_id IS 'Article correspondant ; vide = à classer.';
COMMENT ON COLUMN achats.produits.contenance IS 'Contenu d''une unité vendue (0,85 pour 850 g) ; vide pour un produit vendu au poids.';
COMMENT ON COLUMN achats.produits.unite IS 'Unité de la contenance : kg, l ou piece.';
COMMENT ON TABLE achats.tickets IS 'Un passage en caisse ou une commande.';
COMMENT ON COLUMN achats.tickets.code IS 'Identifiant lisible : date, heure si connue, magasin.';
COMMENT ON COLUMN achats.tickets.numero IS 'Numéro imprimé par le magasin, si connu.';
COMMENT ON COLUMN achats.tickets.source IS 'ticket-papier, ticket-numerique, releve-bancaire (montant seul, sans lignes) ou saisie.';
COMMENT ON COLUMN achats.tickets.total_articles IS 'Somme des lignes avant remises, en euros.';
COMMENT ON COLUMN achats.tickets.bons IS 'Bons de réduction non rattachés à un produit, en euros.';
COMMENT ON COLUMN achats.tickets.paye IS 'Montant réellement payé, en euros.';
COMMENT ON COLUMN achats.tickets.cagnotte IS 'Fidélité gagnée sur ce passage, en euros.';
COMMENT ON TABLE achats.lignes IS 'Une ligne de ticket : un produit, sa quantité, son prix avant remise.';
COMMENT ON COLUMN achats.lignes.rayon IS 'Rayon imprimé sur le ticket.';
COMMENT ON COLUMN achats.lignes.quantite IS 'Nombre de pièces, ou poids en kg si unite_vente = kg.';
COMMENT ON COLUMN achats.lignes.unite_vente IS 'piece ou kg : comment le produit est vendu.';
COMMENT ON COLUMN achats.lignes.prix_unitaire IS 'Prix imprimé par pièce ou par kg, en euros.';
COMMENT ON COLUMN achats.lignes.montant IS 'Montant de la ligne avant remise, en euros.';
COMMENT ON TABLE achats.promos IS 'Une remise rattachée à sa ligne de ticket.';
COMMENT ON COLUMN achats.promos.offre IS 'Texte de l''offre tel qu''imprimé.';
COMMENT ON COLUMN achats.promos.type IS 'remise immédiate, 2e à prix réduit ou 2+1.';
COMMENT ON COLUMN achats.promos.montant IS 'Montant déduit, en euros.';
COMMENT ON VIEW achats.v_lignes IS 'Chaque ligne avec son contexte, la remise, le payé et les prix comparables (prix_ref en euros par unite_ref) ; prix_ref_attendu = prix payé pour un article acheté seulement en promo, sinon prix normal.';
COMMENT ON VIEW achats.v_prix IS 'Prix médian attendu par article, enseigne et mois (hors promo, sauf articles achetés seulement en promo) : série de base de la prévision.';
COMMENT ON COLUMN achats.articles.prix_habituel IS 'Coût d''un achat habituel d''un article de la maison, pour l''estimation tant qu''aucun ticket ne le connaît.';
COMMENT ON TABLE achats.enseignes_habituelles IS 'Enseignes choisies à la main pour un article qui n''est pas un aliment (papier toilette) ; un article listé ici n''est attendu que dans ces enseignes. Les aliments ont les leurs dans chow.aliments.magasins.';
COMMENT ON COLUMN chow.aliments.magasins IS 'Magasins où le foyer achète cet aliment, choisis à la main, séparés par des virgules (leclerc,marche-frais) ; vide = ceux de ses achats des 3 derniers mois.';
COMMENT ON VIEW chow.v_magasins_habituels IS 'Enseignes de chaque article pour le mode magasin des Courses : liste choisie (choisi = true), sinon tickets et cases cochées des 3 derniers mois.';
COMMENT ON VIEW chow.v_lignes_stats IS 'Achats au format lu par les pages Stats et Courses ; statut : chow, hors-chow, non-alimentaire, non-detaille ou a-classer.';
COMMENT ON FUNCTION chow.categorie_achat(TEXT) IS 'Catégorie d''achat (achats.categories) d''une catégorie Chow.';
COMMENT ON VIEW achats.v_economies IS 'Chaque achat remisé : prix affiché, payé, économie ; achat_en_lot = au moins 2 unités d''un coup.';
COMMENT ON VIEW achats.v_economies_par_an IS 'Économies par année et par article.';
COMMENT ON VIEW achats.v_bon_prix IS 'Prix payé comparé au prix médian payé pour le même article sur les 12 mois d''avant ; ecart_pourcentage négatif = moins cher que d''habitude.';
COMMENT ON VIEW achats.v_panier_habituel IS 'Articles achetés au moins 6 mois sur les 12 derniers, avec quantité et dépense moyennes par mois.';

COMMENT ON TABLE chow.aliments IS 'Aliment suivi par Chow (valeurs nutritionnelles pour 100 g ou 100 ml), relié à son article d''achat.';
COMMENT ON COLUMN chow.aliments.article_id IS 'Article d''achat correspondant.';
COMMENT ON COLUMN chow.aliments.portions_par_pack IS 'Portions d''un pack acheté (tenders 3, poulet 6) : le prix prévu d''un pack est multiplié par les packs pris ; vide = pas de pack.';
COMMENT ON TABLE chow.stock IS 'Ce qu''il reste à la maison, un aliment par ligne.';
-- Jours où un aliment n'a été acheté qu'en ponctuel (aucune ligne normale cochée le même jour) : les passages en caisse
-- de ces jours-là (à un jour près) sont retirés des habitudes et des estimations.
CREATE OR REPLACE VIEW chow.v_achats_ponctuels AS
SELECT c.food_id, c.date_achat::date AS jour
FROM chow.courses c
WHERE c.achete AND c.food_id IS NOT NULL AND c.date_achat IS NOT NULL
GROUP BY c.food_id, c.date_achat::date
HAVING bool_and(c.ponctuel);
COMMENT ON VIEW chow.v_achats_ponctuels IS 'Jours d''achat ponctuel par aliment, exclus des passages qui font les habitudes.';

COMMENT ON TABLE chow.courses IS 'Liste de courses (aliment, article du catalogue maison ou texte libre).';
COMMENT ON TABLE chow.courses_photos IS 'Photos de référence d''une ligne de Courses (emballage, marque), dans l''ordre d''ajout ; effacées quand l''article est acheté.';
COMMENT ON COLUMN chow.courses.ponctuel IS 'Achat ponctuel (recette, événement) : ne compte ni dans les habitudes ni dans « À racheter ».';
COMMENT ON COLUMN chow.stock.ponctuel IS 'Reste d''un achat ponctuel : pas reproposé aux Courses une fois épuisé.';
COMMENT ON COLUMN chow.courses.quantite_achetee IS 'Nombre pris au magasin (+1, +2, +5) ; vide pour un article au niveau ou acheté sans quantité.';
COMMENT ON COLUMN chow.courses.enseigne IS 'Enseigne où l''article a été coché, en mode magasin.';
COMMENT ON TABLE chow.tournees IS 'Tournée de courses : ouverte au premier passage en mode magasin, fermée par « Terminer » ; une seule ouverte à la fois.';
COMMENT ON COLUMN chow.courses.article_id IS 'Article non suivi par Chow (shampoing, javel) ; vide pour un aliment ou un texte libre.';
COMMENT ON TABLE chow.courses_modeles IS 'Articles ajoutés d''un coup aux Courses chaque semaine.';
COMMENT ON TABLE chow.journal IS 'Ce qui a été mangé, par jour.';
COMMENT ON COLUMN chow.journal.personne_id IS 'Qui a mangé ; vide pour les entrées d''avant octobre 2026.';
COMMENT ON TABLE chow.recettes IS 'Recettes du foyer ; etapes : une étape par ligne.';
COMMENT ON TABLE chow.recette_ingredients IS 'Ingrédients d''une recette, dans l''ordre.';

COMMENT ON TABLE reference.indices_prix IS 'Indices mensuels des prix à la consommation, par série.';
COMMENT ON COLUMN reference.indices_prix.mois IS 'AAAA-MM.';

COMMENT ON TABLE app.sessions IS 'Sessions de connexion.';
COMMENT ON TABLE app.ip_bloquees IS 'Adresses IP bloquées après trop d''échecs de connexion.';

-- Perturbations Ligne P (Check.Da.Train) : durée calculée ici, jamais stockée.
CREATE OR REPLACE VIEW trafic.v_perturbations AS
SELECT p.id, p.idfm_id, p.ligne, p.titre, p.cause, p.severite, p.arrets,
       p.vue_premiere, p.vue_derniere, p.vue_derniere - p.vue_premiere AS duree_vue
FROM trafic.perturbations p;
COMMENT ON SCHEMA trafic IS 'Transports en commun : perturbations relevées par Check.Da.Train.';
COMMENT ON TABLE trafic.perturbations IS 'Une perturbation IDFM par ligne, enregistrée telle quelle chaque nuit par Check.Da.Train.';
COMMENT ON COLUMN trafic.perturbations.idfm_id IS 'Identifiant de la perturbation chez IDFM.';
COMMENT ON COLUMN trafic.perturbations.arrets IS 'Noms des arrêts touchés (impactedSections), pour classer par gare.';
COMMENT ON COLUMN trafic.perturbations.vue_premiere IS 'Premier relevé où l''app l''a vue.';
COMMENT ON COLUMN trafic.perturbations.vue_derniere IS 'Dernier relevé où l''app l''a vue.';
COMMENT ON COLUMN trafic.perturbations.brut IS 'Réponse IDFM complète de la perturbation, dernière version vue.';
COMMENT ON VIEW trafic.v_perturbations IS 'Perturbations avec leur durée observée.';

-- Retards à Trilport comparés à la première et à la dernière fin annoncée par IDFM pendant l'épisode.
CREATE OR REPLACE VIEW trafic.v_retards AS
SELECT r.id, r.arret, r.debut, r.fin, r.fin - r.debut AS duree,
       r.retard_max_min, r.trains_retardes, r.perturbations,
       premiere.fin_annoncee AS fin_annoncee_premiere,
       derniere.fin_annoncee AS fin_annoncee_derniere,
       r.fin - premiere.fin_annoncee AS ecart_premiere_annonce,
       r.fin - derniere.fin_annoncee AS ecart_derniere_annonce,
       r.trains_supprimes
FROM trafic.retards r
LEFT JOIN LATERAL (
    SELECT a.fin_annoncee FROM trafic.annonces a
    WHERE a.idfm_id = ANY (r.perturbations) AND a.vue_le <= COALESCE(r.fin, now())
    ORDER BY a.vue_le LIMIT 1
) premiere ON true
LEFT JOIN LATERAL (
    SELECT a.fin_annoncee FROM trafic.annonces a
    WHERE a.idfm_id = ANY (r.perturbations) AND a.vue_le <= COALESCE(r.fin, now())
    ORDER BY a.vue_le DESC LIMIT 1
) derniere ON true;
COMMENT ON TABLE trafic.annonces IS 'Chaque nouvelle fin annoncée par IDFM pour une perturbation en cours (fin de la période active ou message changé).';
COMMENT ON COLUMN trafic.annonces.vue_le IS 'Moment où l''app a vu cette annonce pour la première fois.';
COMMENT ON COLUMN trafic.annonces.fin_annoncee IS 'Fin de la période d''application en cours, heure de Paris.';
COMMENT ON TABLE trafic.retards IS 'Épisode de retard : de la première fois qu''un train à l''arrêt a 5 min ou plus ou est supprimé, jusqu''au premier relevé où tous sont revenus sous 5 min (confirmé au relevé suivant).';
COMMENT ON COLUMN trafic.retards.fin IS 'Premier relevé redevenu normal ; vide si l''épisode est en cours.';
COMMENT ON COLUMN trafic.retards.perturbations IS 'Perturbations IDFM actives touchant l''arrêt pendant l''épisode (idfm_id).';
COMMENT ON COLUMN trafic.retards.trains_supprimes IS 'Nombre maximum de trains supprimés vus en même temps pendant l''épisode.';
COMMENT ON VIEW trafic.v_retards IS 'Durée réelle des retards et écart avec les fins annoncées par IDFM.';
