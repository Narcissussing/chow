import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import FondModal from "../../components/FondModal.jsx";
import { useClicExterieur } from "../../hooks/useClicExterieur.js";
import { useFermetureAnimee } from "../../hooks/useFermetureAnimee.js";
import { useGlisserPourFermer } from "../../hooks/useGlisserPourFermer.js";
import BoutonFermer from "../../components/BoutonFermer.jsx";
import IconeFamille from "../../components/IconeFamille.jsx";
import "./EstimationCourses.css";

const euros = (n, d = 2) => n.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }) + " €";
const nombre = (n) => n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });

// Valeur qui défile vers sa nouvelle cible quand la liste change (environ 450 ms).
function useDefilement(cible) {
  const [valeur, setValeur] = useState(cible);
  const actuelle = useRef(cible);
  actuelle.current = valeur;
  useEffect(() => {
    const depart = actuelle.current;
    if (depart === cible || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setValeur(cible);
      return;
    }
    let image;
    const debut = performance.now();
    const pas = (t) => {
      const p = Math.min(1, (t - debut) / 450);
      setValeur(Math.round(depart + (cible - depart) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) image = requestAnimationFrame(pas);
    };
    image = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(image);
  }, [cible]);
  return valeur;
}

function Ligne({ d, rang }) {
  const prixUnite = d.unite && d.dernierPrix != null ? ` / ${d.unite === "pièce" ? "pièce" : d.unite}` : "";
  return (
    <li className={"estimation__ligne" + (d.estimation == null ? " estimation__ligne--sans-prix" : "")} style={{ "--rang": rang }}>
      <span className={"estimation__emoji" + (d.famille_id ? " estimation__emoji--famille" : "")} aria-hidden="true">
        {d.famille_id ? <IconeFamille famille={d.famille_id} /> : d.emoji}
      </span>
      <span className="estimation__nom">
        <b className="nom-defile">{d.nom}</b>
        {d.source === "habitudes" && d.quantite != null && (
          <span className="estimation__detail">
            {nombre(d.quantite)} {d.unite === "pièce" ? (d.quantite > 1 ? "pièces" : "pièce") : d.unite} par achat · {euros(d.dernierPrix)}{prixUnite}{d.magasin ? " chez " + d.magasin : ""}
          </span>
        )}
        {d.source === "habitudes" && d.quantite == null && <span className="estimation__detail">d’après les {d.passages} derniers achats</span>}
        {d.source === "prix-habituel" && <span className="estimation__detail">jamais acheté sur un ticket · prix moyen en magasin</span>}
        {d.source === "sans-prix" && <span className="estimation__detail">aucun prix connu</span>}
      </span>
      <span className="estimation__montant">{d.estimation != null ? euros(d.estimation) : "—"}</span>
    </li>
  );
}

// Fourchette des Courses à côté du titre ; un clic ouvre le détail du calcul, article par article.
// magasinChoisi suit le caddie tout de suite : la fourchette passe à l'or en même temps que le sac, les montants suivent.
export default function EstimationCourses({ estimation, magasinChoisi = !!estimation.enseigne }) {
  const [ouvert, setOuvert] = useState(false);
  const [ferme, fermer] = useFermetureAnimee(useCallback(() => setOuvert(false), []));
  const zone = useRef(null);
  const bulle = useRef(null);
  const zones = useMemo(() => [zone, bulle], []);
  const [position, setPosition] = useState(null);
  // Sur téléphone, une feuille en bas de l'écran plutôt qu'une bulle accrochée au bouton.
  const [feuille, setFeuille] = useState(false);
  useGlisserPourFermer(bulle, fermer, ouvert && feuille && !!position);

  // La bulle est rendue dans <body> (au-dessus de la barre d'outils collante) et suit le bouton.
  useLayoutEffect(() => {
    if (!ouvert) return;
    // Sous le bouton s'il reste de la place, sinon au-dessus ; hauteur limitée à l'espace disponible.
    const placer = () => {
      const telephone = typeof window.matchMedia === "function" && window.matchMedia("(max-width: 860px)").matches;
      setFeuille(telephone);
      if (telephone) return setPosition({});
      const r = zone.current?.getBoundingClientRect();
      if (!r) return;
      const left = Math.max(16, Math.min(r.left, window.innerWidth - Math.min(380, window.innerWidth - 32) - 16));
      const dessous = window.innerHeight - r.bottom - 26;
      const dessus = r.top - 26;
      if (dessous >= 320 || dessous >= dessus) setPosition({ top: r.bottom + 10, left, maxHeight: dessous });
      else setPosition({ bottom: window.innerHeight - r.top + 10, left, maxHeight: dessus });
    };
    placer();
    window.addEventListener("scroll", placer, { passive: true });
    window.addEventListener("resize", placer);
    return () => {
      window.removeEventListener("scroll", placer);
      window.removeEventListener("resize", placer);
    };
  }, [ouvert]);
  useClicExterieur(zones, fermer, ouvert);
  useEffect(() => {
    if (!ouvert) return;
    const echap = (e) => e.key === "Escape" && fermer();
    document.addEventListener("keydown", echap);
    return () => document.removeEventListener("keydown", echap);
  }, [ouvert, fermer]);
  const bas = useDefilement(estimation.bas);
  const haut = useDefilement(estimation.haut);
  const details = estimation.details || [];
  // Magasin choisi : le haut de toute la liste en pastille ; elle garde son chiffre le temps de sortir.
  const totalVisible = !!(magasinChoisi && estimation.enseigne && estimation.toute?.haut > 0);
  const dernierTotal = useRef(0);
  if (totalVisible) dernierTotal.current = estimation.toute.haut;

  return (
    <span className="estimation" ref={zone}>
      <button type="button" className={"courses-fourchette" + (magasinChoisi ? " magasin-choisi" : "")} aria-expanded={ouvert} title={totalVisible ? `Voir le calcul · toute la liste : ${estimation.toute.bas} € – ${estimation.toute.haut} €` : "Voir le calcul"} onClick={() => (ouvert ? fermer() : setOuvert(true))}>
        {bas} € – {haut} €
      </button>
      <small className={"puce-total" + (totalVisible ? "" : " cache")} aria-hidden={!totalVisible}>
        /{dernierTotal.current}
      </small>
      {ouvert && <FondModal onFermer={fermer} zone={bulle} fermant={ferme} />}
      {ouvert && position && createPortal(
        <div ref={bulle} className={"estimation__popup" + (feuille ? " estimation__popup--feuille" : "") + (ferme ? " ferme" : "")} role="dialog" aria-label="Calcul de l’estimation" style={position}>
          {feuille && <span className="estimation__poignee poignee-feuille" aria-hidden="true" />}
          <div className="estimation__entete" data-entete-feuille>
            <div>
              <span className="estimation__surtitre">{estimation.enseigne || "Prochaines courses"} · {estimation.articles} articles</span>
              <b className="estimation__total">{euros(estimation.estimation, 0)}</b>
            </div>
            <BoutonFermer onClick={fermer} />
          </div>
          <div className="estimation__jauge" aria-hidden="true">
            <span className="estimation__jauge-barre">
              <span className="estimation__jauge-repere" style={{ left: `${((estimation.estimation - estimation.bas) / Math.max(1, estimation.haut - estimation.bas)) * 100}%` }} />
            </span>
            <span className="estimation__jauge-bornes"><span>{estimation.bas} €</span><span>{estimation.haut} €</span></span>
          </div>
          {estimation.toute && estimation.toute.haut > 0 && (
            <p className="estimation__toute">
              <span>Toute la liste · {estimation.toute.articles} articles</span>
              <b>{estimation.toute.bas} € – {estimation.toute.haut} €</b>
            </p>
          )}
          <ul className="estimation__liste">
            {details.map((d, i) => <Ligne key={d.nom + i} d={d} rang={i} />)}
          </ul>
        </div>,
        document.body
      )}
    </span>
  );
}
