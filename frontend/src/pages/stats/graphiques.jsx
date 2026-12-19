// Graphiques SVG de l'app, sans bibliothèque : barres des dépenses, courbe (inflation, prix d'un aliment), anneau
// des rayons et mini-courbe des tuiles. Aucun montant écrit sur le tracé : la valeur choisie vit dans l'en-tête ou
// dans une bulle, pour que rien ne se chevauche, quelle que soit la largeur.
import { useEffect, useState } from "react";
import "./graphiques.css";

const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const ROUGE = "#c8472b";
const VERT = "#2f6f62";

// Pas d'axe « rond » (1, 1,5, 2, 2,5, 3, 4, 5, 6, 8 × 10ⁿ) tel que deux pas couvrent le maximum sans trop de vide.
function pasRond(demi) {
  const puissance = Math.pow(10, Math.floor(Math.log10(demi || 1)));
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * puissance).find((p) => p >= demi) ?? 10 * puissance;
}

// Une bulle près d'un bord part du point vers l'intérieur au lieu d'être centrée : jamais coupée.
const decalageBulle = (pourcent) => (pourcent < 25 ? "-14px" : pourcent > 75 ? "calc(-100% + 14px)" : "-50%");
// Étiquette posée sur un point : près d'un bord, elle part du point et reste dans la carte.
const decalageEtiquette = (pourcent) => (pourcent < 15 ? "-4px" : pourcent > 85 ? "calc(-100% + 4px)" : "-50%");

// Étiquettes sous les barres : les mois pour des semaines, l'initiale pour des mois, sinon quelques repères.
function etiquettesAxe(seaux, pas) {
  if (pas === "semaine") {
    return seaux.map((s, i) => {
      const mois = Number(s.debut.slice(5, 7)) - 1;
      const precedent = i ? Number(seaux[i - 1].debut.slice(5, 7)) - 1 : null;
      if (i === 0) return Number(s.debut.slice(8, 10)) <= 7 ? MOIS_COURTS[mois] : "";
      return mois !== precedent ? MOIS_COURTS[mois] : "";
    });
  }
  const tous = seaux.length <= 12 ? 1 : Math.ceil(seaux.length / 8);
  return seaux.map((s, i) => (i % tous === 0 ? s.etiquette : ""));
}

const libellePic = { semaine: "Plus grosse semaine", mois: "Plus gros mois", jour: "Plus gros jour", annee: "Plus grosse année" };

// Dépenses : une barre par période, repères 0 / milieu / haut à droite, moyenne en pointillés. Les barres au-dessus de
// la moyenne sont en corail, les autres en rose pâle ; la barre choisie est en rouge plein, sa valeur dans l'en-tête et
// dans une bulle. Toucher une barre la choisit ; au survol (souris), la bulle suit.
export function Barres({ seaux, moyenne, pic, selection, pas, euros, signe }) {
  const defaut = selection ?? pic ?? seaux.at(-1)?.debut;
  const [choisi, setChoisi] = useState(defaut);
  const [survol, setSurvol] = useState(null);
  useEffect(() => setChoisi(defaut), [defaut]);
  if (!seaux.length) return null;
  const actif = seaux.find((s) => s.debut === (survol ?? choisi)) ?? seaux.at(-1);
  const index = seaux.indexOf(actif);
  const max = Math.max(...seaux.map((s) => s.total), moyenne || 0, 1);
  const pas2 = pasRond(max / 2);
  const haut = pas2 * 2;
  const hauteurPct = (v) => (v / haut) * 100;
  const centre = ((index + 0.5) / seaux.length) * 100;
  const etiquettes = etiquettesAxe(seaux, pas);
  // Le repère de la moyenne remplace la graduation trop proche de lui (moins de 9 % de hauteur), pour ne rien superposer.
  const reperes = [0, pas2, haut].filter((v) => !moyenne || Math.abs(hauteurPct(v) - hauteurPct(moyenne)) > 9);
  const ecart = moyenne > 0 && actif.total > 0 ? Math.round((actif.total / moyenne - 1) * 100) : null;
  return (
    <div className="g-barres">
      <div className="g-entete">
        <p className="g-entete__valeur">
          <strong>{euros(actif.total)}</strong>
          <span>{actif.titre || actif.etiquette}</span>
        </p>
        <p className="g-entete__puces">
          {actif.debut === pic && actif.total > 0 ? (
            <span className="g-puce g-puce--rose">{libellePic[pas] || "Le plus haut"}</span>
          ) : ecart !== null ? (
            <span className={"g-puce " + (ecart > 0 ? "g-puce--rose" : "g-puce--vert")}>{signe(ecart)} % vs moy.</span>
          ) : null}
          {actif.passages > 0 && <span className="g-puce">{actif.passages} passage{actif.passages > 1 ? "s" : ""}</span>}
        </p>
      </div>
      <div className="g-barres__corps">
        <div className="g-barres__zone" onMouseLeave={() => setSurvol(null)}>
          {[0, pas2, haut].map((v) => (
            <span key={v} className={"g-barres__grille" + (v === 0 ? " g-barres__grille--base" : "")} style={{ bottom: hauteurPct(v) + "%" }} />
          ))}
          {moyenne > 0 && <span className="g-barres__moyenne" style={{ bottom: hauteurPct(moyenne) + "%" }} />}
          {seaux.map((s, i) => (
            <button
              type="button"
              key={s.debut}
              className={"g-barres__col" + (s === actif ? " actif" : "")}
              aria-label={`${s.titre || s.etiquette} : ${euros(s.total)}`}
              aria-pressed={s.debut === choisi}
              onClick={() => setChoisi(s.debut)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setSurvol(s.debut)}
            >
              {s.total > 0 ? (
                <span
                  className={"g-barre" + (s === actif ? " g-barre--choisie" : s.total > moyenne ? " g-barre--haute" : "")}
                  style={{ height: hauteurPct(s.total) + "%", animationDelay: i * 30 + "ms" }}
                />
              ) : (
                <span className="g-barre-vide" />
              )}
            </button>
          ))}
          {actif.total > 0 && (
            <span key={actif.debut} className="g-bulle" style={{ left: centre + "%", bottom: hauteurPct(actif.total) + "%", transform: `translate(${decalageBulle(centre)}, -10px)` }}>
              <small>{actif.titre || actif.etiquette}</small>
              <b>{euros(actif.total)}</b>
            </span>
          )}
        </div>
        <div className="g-barres__echelle" aria-hidden="true">
          {reperes.map((v) => (
            <span key={v} style={{ bottom: hauteurPct(v) + "%" }}>{euros(v)}</span>
          ))}
          {moyenne > 0 && <span className="g-barres__echelle-moyenne" style={{ bottom: hauteurPct(moyenne) + "%" }}>moy.</span>}
        </div>
      </div>
      {/* Sur ordinateur, une ligne de jours (début de chaque semaine) au-dessus des mois ; sur téléphone, les mois seuls. */}
      {pas === "semaine" && (
        <div className="g-barres__axe g-barres__jours" aria-hidden="true">
          {seaux.map((s, i) => (
            <span key={s.debut} className={s === actif ? "fort" : undefined}>{seaux.length <= 16 || i % 2 === 0 ? Number(s.debut.slice(8, 10)) : ""}</span>
          ))}
        </div>
      )}
      <div className="g-barres__axe" aria-hidden="true">
        {etiquettes.map((e, i) => (
          <span key={seaux[i].debut}>{e}</span>
        ))}
      </div>
    </div>
  );
}

// Courbe. « ligne » (inflation) : une seule couleur, rouge si la série finit plus haut qu'elle n'a commencé, vert sinon,
// avec une aire douce ; la série `national` (France) en pointillés bleus ; chaque ligne porte son nom à son extrémité.
// « marches » (prix d'un aliment) : le prix tient jusqu'au prochain achat, un point par achat, le plus bas et le plus
// haut écrits. Au survol, un repère vertical et une bulle donnent les valeurs.
export function Courbe({ points, largeur = 600, hauteur = 170, id = "courbe", format = (v) => v, mode = "ligne", noms = null }) {
  const [survol, setSurvol] = useState(null);
  const valeurs = points.map((p) => p.valeur);
  if (valeurs.length < 2) return null;
  const nationales = points.map((p) => p.national ?? null);
  const toutes = [...valeurs, ...nationales.filter((v) => v !== null)];
  const ecart = Math.max(...toutes) - Math.min(...toutes) || 1;
  const bas = Math.min(...toutes) - ecart * 0.15;
  const haut = Math.max(...toutes) + ecart * 0.15;
  const marge = 8;
  const x = (i) => marge + (i * (largeur - 2 * marge)) / (valeurs.length - 1);
  const y = (v) => hauteur - ((v - bas) / (haut - bas)) * hauteur;
  const px = (i) => (x(i) / largeur) * 100;
  const py = (v) => (y(v) / hauteur) * 100;
  const dernier = valeurs.length - 1;
  const couleur = mode === "marches" ? ROUGE : valeurs[dernier] > valeurs[0] ? ROUGE : VERT;
  const trace =
    mode === "marches"
      ? valeurs.map((v, i) => (i ? `H${x(i).toFixed(1)} V${y(v).toFixed(1)}` : `M${x(0).toFixed(1)} ${y(v).toFixed(1)}`)).join(" ")
      : valeurs.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const traceNational = nationales.map((v, i) => (v === null ? "" : `${i && nationales[i - 1] !== null ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`)).join(" ");
  const dernierNational = nationales.reduce((d, v, i) => (v !== null ? i : d), -1);

  // Noms en bout de ligne, écartés s'ils se touchent (moins de 14 % de la hauteur).
  let haut1 = py(valeurs[dernier]);
  let haut2 = dernierNational >= 0 ? py(nationales[dernierNational]) : null;
  if (noms && haut2 !== null && Math.abs(haut1 - haut2) < 14) {
    const milieu = (haut1 + haut2) / 2;
    const dessus = haut1 < haut2 ? -1 : 1;
    haut1 = milieu + dessus * 7;
    haut2 = milieu - dessus * 7;
  }
  const iMin = valeurs.indexOf(Math.min(...valeurs));
  const iMax = valeurs.indexOf(Math.max(...valeurs));
  const sansEtiquette = (i) => mode === "marches" && i !== 0 && i !== dernier;

  return (
    <div className={"g-courbe g-courbe--" + mode + (noms ? " g-courbe--noms" : "")} onMouseLeave={() => setSurvol(null)}>
      <div className="g-courbe__trace" style={{ "--couleur": couleur }}>
        <svg viewBox={`0 0 ${largeur} ${hauteur}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={id + "-aire"} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={couleur} stopOpacity="0.2" />
              <stop offset="1" stopColor={couleur} stopOpacity="0" />
            </linearGradient>
          </defs>
          {mode === "ligne" && <path d={`${trace} L${x(dernier)} ${hauteur} L${x(0)} ${hauteur} Z`} fill={`url(#${id}-aire)`} />}
          {traceNational && (
            <path d={traceNational} fill="none" stroke="#3e7cb1" strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          )}
          <path d={trace} fill="none" stroke={couleur} strokeWidth={mode === "marches" ? 2.2 : 2.6} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {survol !== null && <span className="g-courbe__repere" style={{ left: px(survol) + "%" }} />}
        {mode === "marches" &&
          valeurs.map((v, i) => (
            <span key={i} className={"g-point" + (i === dernier ? "" : " g-point--creux")} style={{ left: px(i) + "%", top: py(v) + "%" }} />
          ))}
        {mode === "marches" && iMin !== iMax && (
          <>
            <span className="g-courbe__extreme g-courbe__extreme--haut" style={{ left: px(iMax) + "%", top: py(valeurs[iMax]) + "%", transform: `translate(${decalageEtiquette(px(iMax))}, calc(-100% - 8px))` }}>
              {format(valeurs[iMax])}
            </span>
            <span className="g-courbe__extreme g-courbe__extreme--bas" style={{ left: px(iMin) + "%", top: py(valeurs[iMin]) + "%", transform: `translate(${decalageEtiquette(px(iMin))}, 8px)` }}>
              {format(valeurs[iMin])}
            </span>
          </>
        )}
        {mode === "ligne" && (
          <>
            <span className="g-point" style={{ left: px(dernier) + "%", top: py(valeurs[dernier]) + "%" }} />
            {dernierNational >= 0 && <span className="g-point g-point--france" style={{ left: px(dernierNational) + "%", top: py(nationales[dernierNational]) + "%" }} />}
          </>
        )}
        {noms && (
          <>
            <span className="g-courbe__nom" style={{ top: haut1 + "%", color: couleur }}>{noms.serie}</span>
            {dernierNational >= 0 && noms.national && <span className="g-courbe__nom g-courbe__nom--france" style={{ top: haut2 + "%" }}>{noms.national}</span>}
          </>
        )}
        {survol !== null && (
          <span className="g-bulle" style={{ left: px(survol) + "%", top: py(valeurs[survol]) + "%", transform: `translate(${decalageBulle(px(survol))}, calc(-100% - 12px))` }}>
            <small>{points[survol].titre || points[survol].etiquette}</small>
            <b>{format(valeurs[survol])}</b>
            {nationales[survol] !== null && <small>🇫🇷 {format(nationales[survol])}</small>}
          </span>
        )}
        <div className="g-courbe__zones">
          {points.map((p, i) => <span key={i} onPointerEnter={(e) => e.pointerType === "mouse" && setSurvol(i)} onClick={() => setSurvol((s) => (s === i ? null : i))} />)}
        </div>
      </div>
      <div className="g-courbe__axe" aria-hidden="true">
        {points.map((p, i) => (
          <span key={i} className={i === (survol ?? dernier) ? "fort" : undefined}>{sansEtiquette(i) ? "" : p.etiquette}</span>
        ))}
      </div>
    </div>
  );
}

export const COULEURS_RAYONS = ["#c8472b", "#2f6f62", "#d9a441", "#7a8fb8", "#cfc5b6", "#8f8579"];

// Une couleur fixe par rayon, quelle que soit la période ; Autres et Non Chow en tons neutres.
const COULEUR_PAR_RAYON = {
  "Fruits & légumes": "#c8472b", "Viandes & poissons": "#2f6f62", Crèmerie: "#7a8fb8", Épicerie: "#d9a441",
  "Autres": "#cfc5b6", "Non Chow": "#8f8579",
};
export const couleurRayon = (nom, i) => COULEUR_PAR_RAYON[nom] || COULEURS_RAYONS[i % COULEURS_RAYONS.length];

// Anneau fin, parts séparées d'un petit espace, total au centre. Survoler une part (ou sa ligne de la liste, via
// `survol`) l'épaissit, estompe les autres et l'affiche au centre.
export function Anneau({ parts, centre, sousTitre, survol, onSurvol }) {
  const total = parts.reduce((s, p) => s + p.total, 0) || 1;
  const r = 15.9155;
  const espace = parts.length > 1 ? 1.2 : 0;
  let decalage = 25;
  const part = survol !== null && survol !== undefined ? parts[survol] : null;
  return (
    <div className="g-anneau" onMouseLeave={() => onSurvol(null)}>
      <svg viewBox="0 0 42 42" aria-hidden="true">
        {parts.map((p, i) => {
          const pourcent = (p.total / total) * 100;
          const arc = (
            <circle key={p.nom} cx="21" cy="21" r={r} fill="none" stroke={couleurRayon(p.nom, i)}
              strokeWidth={survol === i ? 4.8 : 3.4} opacity={part && survol !== i ? 0.3 : 1}
              strokeDasharray={`${Math.max(0.3, pourcent - espace)} ${100 - Math.max(0.3, pourcent - espace)}`} strokeDashoffset={decalage}
              onMouseEnter={() => onSurvol(i)} />
          );
          decalage -= pourcent;
          return arc;
        })}
      </svg>
      <span className="g-anneau__centre">
        {part ? (
          <>
            <small>{part.nom}</small>
            <b>{Math.round((part.total / total) * 100)} %</b>
          </>
        ) : (
          <>
            <b>{centre}</b>
            {sousTitre && <small>{sousTitre}</small>}
          </>
        )}
      </span>
    </div>
  );
}

// Mini-courbe des tuiles : une ligne fine et un point sur la dernière valeur, rouge si ça monte, vert si ça baisse.
export function MiniCourbe({ valeurs, hausse, className = "" }) {
  const serie = valeurs.filter((v) => v !== null && v !== undefined);
  if (serie.length < 2) return <span className={"mini-courbe " + className} />;
  const min = Math.min(...serie), max = Math.max(...serie);
  const y = (v) => (max === min ? 10 : 17 - ((v - min) / (max - min)) * 14);
  const x = (i) => (i * 56) / (serie.length - 1) + 2;
  const d = serie.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const couleur = hausse > 0 ? ROUGE : hausse < 0 ? VERT : "#6b6257";
  return (
    <span className={"mini-courbe " + className} aria-hidden="true">
      <svg viewBox="0 0 60 20" preserveAspectRatio="none">
        <path d={d} fill="none" stroke={couleur} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <i style={{ left: (x(serie.length - 1) / 60) * 100 + "%", top: (y(serie.at(-1)) / 20) * 100 + "%", background: couleur }} />
    </span>
  );
}
