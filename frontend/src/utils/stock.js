import { correspondRecherche } from "./recherche.js";

export const OPTIONS_CL = [
  { value: "plein", label: "Plein" },
  { value: "à moitié", label: "À moitié" },
  { value: "presque vide", label: "Presque vide" },
  { value: "vide", label: "Vide" },
];

const RANG_NIVEAU_CL = { vide: 0, "presque vide": 1, "à moitié": 2, plein: 3 };

export function classeNiveauCL(valeur) {
  if (valeur === "plein") return "niveau-plein";
  if (valeur === "à moitié") return "niveau-moitie";
  if (valeur === "presque vide") return "niveau-presque-vide";
  return "niveau-vide";
}

export function estQuantiteBasse(valeur, trackingType) {
  if (trackingType === "cl") return valeur === "presque vide" || valeur === "vide";
  return Number(valeur) < 2;
}

export function estVide(valeur, trackingType) {
  if (trackingType === "cl") return valeur === "vide";
  return !(Number(valeur) > 0);
}

// Reste d'un achat ponctuel : le marquage reste en base, mais un aliment vide n'est plus un reste (ni bol, ni filtre).
export function estResteDePonctuel(item) {
  return Boolean(item.ponctuel) && !estVide(item.quantite, item.tracking_type);
}

// Encore présent mais pas mis à jour depuis une semaine : la quantité affichée n'est peut-être plus vraie.
// Ce qui part vite (fruits et légumes hors congélateur, œufs, Actimel, yaourt nature) et les restes ponctuels :
// redemandés après 4 jours, le reste après une semaine (même règle que JOURS_AVANT_VERIFICATION côté serveur).
const ALIMENTS_VITE_FINIS = ["actimel", "yaourt"];
export function joursAvantVerification(item) {
  const frais = (item.categorie === "Fruits" || item.categorie === "Légumes") && item.emplacement !== "fz";
  const viteFini = item.categorie === "Oeufs" || ALIMENTS_VITE_FINIS.includes(item.food_id);
  return frais || viteFini || item.ponctuel ? 4 : 7;
}

export function estAVerifier(item) {
  return !estVide(item.quantite, item.tracking_type) && Number(item.jours_depuis) >= joursAvantVerification(item);
}

export function texteEmplacement(emplacement) {
  return emplacement === "fg" ? "Frigo" : emplacement === "fz" ? "Congélateur" : "Réserve";
}

export function texteJours(jours) {
  if (jours === 0) return "aujourd'hui";
  if (jours === 1) return "il y a 1 jour";
  return `il y a ${jours} jours`;
}

function valeurQuantitePourTri(item) {
  if (item.tracking_type === "cl") return RANG_NIVEAU_CL[item.quantite] ?? 0;
  return Number(item.quantite) || 0;
}

export function trierStock(items, critere) {
  return items.toSorted((a, b) => {
    const nomA = a.nom.toLowerCase();
    const nomB = b.nom.toLowerCase();
    if (critere === "alpha") return nomA.localeCompare(nomB);
    if (critere === "quantite-asc" || critere === "quantite-desc") {
      const qa = valeurQuantitePourTri(a);
      const qb = valeurQuantitePourTri(b);
      if (qa !== qb) return critere === "quantite-asc" ? qa - qb : qb - qa;
      return nomA.localeCompare(nomB);
    }
    const ja = Number(a.jours_depuis);
    const jb = Number(b.jours_depuis);
    return critere === "ancien" ? jb - ja : ja - jb;
  });
}

export function correspondFiltres(item, { emplacement, type, termes }) {
  const okEmplacement = emplacement === "tous" || item.emplacement === emplacement;
  const okType =
    type === "tous" ||
    (type === "bas"
      ? estQuantiteBasse(item.quantite, item.tracking_type)
      : type === "verifier"
        ? estAVerifier(item)
        : type === "ponctuel"
          ? estResteDePonctuel(item)
          : type === "cl"
            ? item.tracking_type === "cl"
            : item.tracking_type !== "cl");
  return okEmplacement && okType && correspondRecherche(item.nom, termes);
}

export function suggestionsARacheter(lignes) {
  return lignes
    .filter((l) => l.quantite === null || l.quantite === undefined || estQuantiteBasse(l.quantite, l.tracking_type))
    .sort((a, b) => b.achats_30j - a.achats_30j || b.achats_total - a.achats_total || a.nom.localeCompare(b.nom));
}
