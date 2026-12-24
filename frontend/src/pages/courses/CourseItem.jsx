import { useEffect, useRef, useState } from "react";
import { useMinuteurs } from "../../hooks/useMinuteurs.js";
import { useApparition } from "../../hooks/useApparition.js";
import { relancerClasse } from "../../utils/animation.js";
import { classeNiveauCL } from "../../utils/stock.js";
import "./CourseItem.css";
import IconeFamille from "../../components/IconeFamille.jsx";

export function jouerPopPanier(bouton) {
  if (!bouton) return;
  relancerClasse(bouton, "vient-de-s-activer");
  setTimeout(() => bouton.classList.remove("vient-de-s-activer"), 350);
}

export function IndicateurStock({ item }) {
  if (item.quantite_stock === null || item.quantite_stock === undefined) return null;
  if (item.tracking_type !== "cl") {
    return (
      <span className="course-stock-indicator course-stock-badge" title={`Déjà ${item.quantite_stock} en stock`}>
        {item.quantite_stock}
      </span>
    );
  }
  return <span className={"course-stock-indicator course-stock-dot " + classeNiveauCL(item.quantite_stock)} title={`En stock : ${item.quantite_stock}`}></span>;
}

// Étiquette « Ponctuel » qui entre et sort en douceur quand on la met ou l'enlève.
function ChipPonctuel({ actif }) {
  const [affiche, setAffiche] = useState(actif);
  const planifier = useMinuteurs();
  useEffect(() => {
    if (actif) setAffiche(true);
    else if (affiche) planifier(() => setAffiche(false), 160);
  }, [actif]);
  if (!affiche) return null;
  return <span className={"chip-ponctuel" + (actif ? "" : " sortie")} title="Ponctuel" aria-label="Ponctuel" role="img" />;
}

export default function CourseItem({ item, visible, rang = 0, arme, effets, nbPhotos = 0, onEnvoyer, onPhoto, onNote, onPonctuel, refPanier, refPhoto, refCarte, onFinEntree }) {
  const planifier = useMinuteurs();
  const [apparition, finApparition] = useApparition(visible);
  const champNote = useRef(null);
  const panierQuantite = useRef(null);
  const envoiEnCours = useRef(new Set());
  const [note, setNote] = useState({ texte: (item.commentaire || "").trim(), cachee: false, masquage: false });
  const [ligne, setLigne] = useState({ cachee: true, masquage: false });
  const [saisieNote, setSaisieNote] = useState(item.commentaire || "");
  const [quantite, setQuantite] = useState("");
  const [envoi, setEnvoi] = useState({ achat: false, suppression: false });

  const commentaireServeur = (item.commentaire || "").trim();
  useEffect(() => {
    if (!ligne.cachee || commentaireServeur === note.texte) return;
    setNote({ texte: commentaireServeur, cachee: false, masquage: false });
    setSaisieNote(commentaireServeur);
  }, [commentaireServeur]);

  const estFormQuantite = Boolean(item.food_id || (item.article_id && item.tracking_type)) && item.tracking_type !== "cl";
  const quantiteInvalide = quantite.trim() === "" || Number(quantite) < 1;

  function afficherChamp() {
    if (note.texte && !note.cachee) {
      setNote((n) => ({ ...n, masquage: true }));
      planifier(() => setNote((n) => ({ ...n, cachee: true, masquage: false })), 150);
    }
    setLigne({ cachee: false, masquage: false });
    setTimeout(() => champNote.current?.focus(), 0);
  }

  function auBlurNote() {
    const commentaire = saisieNote.trim();
    setLigne((l) => ({ ...l, masquage: true }));
    planifier(() => setLigne({ cachee: true, masquage: false }), 150);

    if (commentaire === note.texte) {
      setNote((n) => ({ ...n, cachee: false }));
      return;
    }
    onNote(commentaire);
    setNote({ texte: commentaire, cachee: false, masquage: false });
  }

  async function envoyer(type, quantiteAchetee) {
    if (envoiEnCours.current.has(type)) return;
    envoiEnCours.current.add(type);
    setEnvoi((e) => ({ ...e, [type]: true }));
    const retire = await onEnvoyer(type, quantiteAchetee);
    if (!retire) {
      envoiEnCours.current.delete(type);
      setEnvoi((e) => ({ ...e, [type]: false }));
    }
  }

  function changerQuantite(valeur) {
    const etaitInvalide = quantiteInvalide;
    setQuantite(valeur);
    const devientValide = !(valeur.trim() === "" || Number(valeur) < 1);
    if (etaitInvalide && devientValide) jouerPopPanier(panierQuantite.current);
  }

  const aPhoto = nbPhotos > 0;
  const boutonPhoto = (
    <button
      ref={refPhoto}
      type="button"
      className="btn-photo-course"
      data-a-photo={aPhoto ? "true" : "false"}
      title={nbPhotos > 1 ? nbPhotos + " photos de référence" : "Photo de référence"}
      aria-label={nbPhotos > 1 ? nbPhotos + " photos de référence" : aPhoto ? "Voir la photo de référence" : "Ajouter une photo de référence"}
      onClick={(e) => {
        relancerClasse(e.currentTarget, "photo-pop");
        onPhoto();
      }}
    >
      {/* Deux photos ou plus : leur nombre en pastille sur l'œil, qui rebondit quand il change. */}
      {nbPhotos > 1 && (
        <span key={nbPhotos} className="btn-photo-course__nombre" aria-hidden="true">
          {nbPhotos}
        </span>
      )}
    </button>
  );

  const classes = ["course-item", "carte-article"];
  if (apparition) classes.push(apparition);
  if (arme) classes.push("arme", "carte-active");
  if (effets.entree) classes.push("entree");
  if (effets.miseEnAvant) classes.push("mise-en-avant");
  if (effets.vientDArriver) classes.push("vient-d-arriver");
  if (effets.sortie) classes.push(effets.sortie);

  return (
    <div
      ref={refCarte}
      className={classes.join(" ")}
      data-id={item.id}
      style={{ "--rang": Math.min(rang, 8) }}
      onAnimationEnd={(e) => {
        finApparition(e);
        if (e.target === e.currentTarget && effets.entree) onFinEntree();
      }}
    >
      <IndicateurStock item={item} />
      <span className="course-nom nom-defile">
        <span className="course-nom-emoji" onClick={afficherChamp}>
          {item.famille_id ? <IconeFamille famille={item.famille_id} /> : item.emoji}
        </span>{" "}
        {item.nom}
        <ChipPonctuel actif={Boolean(item.ponctuel)} />
      </span>

      <form
        className="form-supprimer"
        onSubmit={(e) => {
          e.preventDefault();
          envoyer("suppression");
        }}
      >
        <button type="submit" className="btn-supprimer-icone btn-supprimer-dash" disabled={envoi.suppression}>
          Supprimer
        </button>
      </form>

      {note.texte && (
        <p className={"note-affichee" + (note.cachee ? " hidden" : "") + (note.masquage ? " masquage" : "")} onClick={afficherChamp}>
          <span className="icone-note"></span> {note.texte}
        </p>
      )}
      <div className={"ligne-commentaire" + (ligne.cachee ? " hidden" : "") + (ligne.masquage ? " masquage-input" : "")}>
        <input
          ref={champNote}
          type="text"
          className="input-commentaire"
          placeholder="Ajouter une note"
          value={saisieNote}
          onChange={(e) => setSaisieNote(e.target.value)}
          onBlur={auBlurNote}
        />
        {onPonctuel && (
          <button
            type="button"
            className={"btn-ponctuel" + (item.ponctuel ? " actif" : "")}
            aria-pressed={Boolean(item.ponctuel)}
            title="Ponctuel : hors habitudes"
            aria-label="Ponctuel"
            // Garde le champ de note ouvert : le clic ne doit pas le faire disparaître avant d'arriver au bouton.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPonctuel(!item.ponctuel)}
          />
        )}
        {!aPhoto && boutonPhoto}
      </div>

      {estFormQuantite ? (
        <form
          className="form-acheter form-quantite"
          onSubmit={(e) => {
            e.preventDefault();
            if (quantiteInvalide) return;
            envoyer("achat", quantite);
          }}
        >
          <div className="course-item__quantite-groupe">
            <div className="suggestions-quantite">
              {(item.pas_achat?.length ? item.pas_achat : [1, 2, 5]).map((v) => (
                <button
                  key={v}
                  type="button"
                  className="suggestion"
                  onClick={() => {
                    changerQuantite(String(v));
                    envoyer("achat", String(v));
                  }}
                >
                  <span className="signe-mini">+</span>
                  {v}
                </button>
              ))}
            </div>
            <input
              type="number"
              name="quantiteAchetee"
              className="champ-quantite-achat"
              min="1"
              placeholder="Quantité"
              value={quantite}
              onChange={(e) => changerQuantite(e.target.value)}
            />
          </div>
          <div className="course-item__shop-slot">
            <button
              ref={(el) => {
                panierQuantite.current = el;
                refPanier(el);
              }}
              type="submit"
              className="btn-icone-rond btn-acheter-icone btn-enregistrer-achat"
              disabled={quantiteInvalide || envoi.achat}
            >
              Acheté
            </button>
          </div>
        </form>
      ) : (
        <form
          className="form-acheter"
          onSubmit={(e) => {
            e.preventDefault();
            envoyer("achat");
          }}
        >
          <div className="course-item__shop-slot">
            <button ref={refPanier} type="submit" className="btn-icone-rond btn-acheter-icone" disabled={envoi.achat}>
              Acheté
            </button>
          </div>
        </form>
      )}

      {aPhoto && boutonPhoto}
    </div>
  );
}
