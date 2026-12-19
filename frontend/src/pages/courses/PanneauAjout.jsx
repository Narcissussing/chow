import { useEffect, useRef, useState } from "react";
import { useClicExterieur } from "../../hooks/useClicExterieur.js";
import { useListeDansEcran } from "../../hooks/useListeDansEcran.js";
import { normaliserTexte } from "../../utils/texte.js";
import { classerRecherche } from "../../utils/recherche.js";
import "./PanneauAjout.css";
import IconeFamille from "../../components/IconeFamille.jsx";

// Le texte tapé ressort dans le nom (« Tom » de Tomate) ; la normalisation garde les longueurs (accents retirés seulement).
function NomSurligne({ nom, termes }) {
  const debut = termes ? normaliserTexte(nom.toLowerCase()).indexOf(termes) : -1;
  if (debut < 0) return nom;
  return (
    <>
      {nom.slice(0, debut)}
      <mark>{nom.slice(debut, debut + termes.length)}</mark>
      {nom.slice(debut + termes.length)}
    </>
  );
}

export default function PanneauAjout({ ref, ouvert, pret, onPret, champ, aliments, articles = [], dansLaListe = [], onChoisir, onAjouterTexte, ponctuel = false }) {
  const zone = useRef(null);
  const liste = useRef(null);
  const [texte, setTexte] = useState("");
  const [listeVisible, setListeVisible] = useState(false);
  const [choisi, setChoisi] = useState(null);

  useEffect(() => {
    if (ouvert) return;
    setTexte("");
    setListeVisible(false);
  }, [ouvert]);

  useClicExterieur([zone], () => setListeVisible(false));

  const termes = normaliserTexte(texte.toLowerCase()).trim();
  // Aliments de Chow, puis articles de la maison (shampoing, javel) avec l'icône de leur famille.
  const suggestions = classerRecherche([...aliments, ...articles.map((a) => ({ ...a, cle: `article-${a.id}` }))], texte);
  const visibles = suggestions.filter((s) => s.visible);
  const nouveau = termes !== "" && visibles.length === 0;
  const estDansLaListe = (s) => dansLaListe.some((i) => (s.cle ? i.article_id === s.id : i.food_id === s.id));
  // Entrée ajoute la ligne en surbrillance : la première qui n'est pas déjà dans la liste, ou celle choisie aux flèches.
  const cleDe = (s) => s.cle || s.id;
  const enSurbrillance = visibles.find((s) => cleDe(s) === choisi) ?? visibles.find((s) => !estDansLaListe(s)) ?? null;
  useListeDansEcran(liste, listeVisible && !nouveau, texte);

  function tenterAjout() {
    const libre = texte.trim();
    if (libre === "") return;
    if (enSurbrillance) onChoisir(enSurbrillance);
    else onAjouterTexte(libre);
  }

  function deplacer(sens) {
    if (!visibles.length) return;
    const i = enSurbrillance ? visibles.indexOf(enSurbrillance) : -1;
    const suivant = visibles[(i + sens + visibles.length) % visibles.length];
    setChoisi(cleDe(suivant));
    liste.current?.querySelector(`[data-cle="${CSS.escape(cleDe(suivant))}"]`)?.scrollIntoView?.({ block: "nearest" });
  }

  return (
    <div
      ref={ref}
      id="panneauAjoutCourse"
      className={"panneau-ajout" + (ouvert ? " ouvert" : "") + (pret ? " pret" : "")}
      onTransitionEnd={(e) => {
        if (e.propertyName === "grid-template-rows" && ouvert) onPret();
      }}
    >
      <div className="panneau-ajout__piege">
        <div className="panneau-ajout__interieur">
          <form id="formAjouterCourse" onSubmit={(e) => e.preventDefault()}>
            <div id="autocompleteCourses" ref={zone}>
              <div className={"champ-recherche-wrapper" + (nouveau ? " nouveau" : "")}>
                <span className="panneau-ajout__loupe" aria-hidden="true" />
                <input
                  ref={champ}
                  type="text"
                  id="rechercheAlimentCourses"
                  name="rechercheAliment"
                  placeholder={ponctuel ? "Article ponctuel..." : "Recherche un article..."}
                  autoComplete="off"
                  enterKeyHint="done"
                  value={texte}
                  onChange={(e) => {
                    setTexte(e.target.value);
                    setChoisi(null);
                    setListeVisible(normaliserTexte(e.target.value.toLowerCase()).trim() !== "");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                      e.preventDefault();
                      deplacer(e.key === "ArrowDown" ? 1 : -1);
                      return;
                    }
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    tenterAjout();
                  }}
                />
                <button
                  type="button"
                  className={"panneau-ajout__effacer" + (texte && !nouveau ? " visible" : "")}
                  aria-label="Effacer la recherche"
                  tabIndex={texte && !nouveau ? 0 : -1}
                  onClick={() => {
                    setTexte("");
                    setListeVisible(false);
                    champ.current?.focus();
                  }}
                />
                <span className="panneau-ajout__new" aria-hidden="true">
                  New
                </span>
                <button type="button" id="btnAjouterCourse" className="panneau-ajout__plus" aria-label="Ajouter comme nouvel article" tabIndex={nouveau ? 0 : -1} onClick={tenterAjout}>
                  +
                </button>
              </div>
              <ul id="listeAlimentsCourses" ref={liste} hidden={!listeVisible || nouveau}>
                {suggestions.map((s) => {
                  const deja = s.visible && estDansLaListe(s);
                  return (
                    <li
                      key={cleDe(s)}
                      data-cle={cleDe(s)}
                      hidden={!s.visible}
                      className={(s === enSurbrillance ? "surbrillance" : "") + (deja ? " deja" : "")}
                      onClick={() => onChoisir(s)}
                    >
                      <span className="suggestion__tuile" aria-hidden="true">
                        {s.famille_id ? <IconeFamille famille={s.famille_id} /> : s.emoji}
                      </span>
                      <span className="suggestion__texte">
                        <span className="suggestion__nom">
                          <NomSurligne nom={s.nom} termes={termes} />
                        </span>
                        {deja && <span className="suggestion__detail">Dans la liste</span>}
                      </span>
                      {deja && <span className="suggestion__coche" aria-label="Déjà dans la liste" />}
                    </li>
                  );
                })}
              </ul>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
