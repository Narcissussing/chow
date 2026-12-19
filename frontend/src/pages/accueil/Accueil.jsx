import { Link } from "react-router-dom";
import { api } from "../../api.js";
import Page from "../../components/Page.jsx";
import { afficherToast } from "../../toast.js";
import { OPTIONS_CL, classeNiveauCL, estQuantiteBasse } from "../../utils/stock.js";
import { jeterAuxCourses } from "../../utils/animation.js";
import "../stock/StockItem.css";
import { useEffect, useRef, useState } from "react";
import { usePageData } from "../../hooks/usePageData.js";
import { useFermetureAnimee } from "../../hooks/useFermetureAnimee.js";
import { CaddieCourses, DUREE_DEJA_COURSES, useDoubleToucher, useRangerCaddie } from "../../components/VersCourses.jsx";
import "./Accueil.css";

const ICONES = {
  stats: (
    <>
      <rect x="4" y="12" width="3.5" height="8" rx="1" fill="currentColor" fillOpacity="0.35" />
      <rect x="10.25" y="7" width="3.5" height="13" rx="1" fill="currentColor" fillOpacity="0.12" />
      <rect x="16.5" y="3.5" width="3.5" height="16.5" rx="1" fill="currentColor" fillOpacity="0.12" />
      <path d="M4 20h16" />
    </>
  ),
  stock: (
    <>
      <rect x="6" y="2.8" width="12" height="3.2" rx="1" fill="currentColor" fillOpacity="0.35" />
      <path d="M7 6v1.6C5.8 8.4 5 9.7 5 11.2V18a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-6.8c0-1.5-.8-2.8-2-3.6V6" fill="currentColor" fillOpacity="0.12" />
      <rect x="8" y="12" width="8" height="5" rx="1" />
      <path d="M10 14.5h4" />
    </>
  ),
  courses: (
    <>
      <path d="M5 8.5h14l-1.1 11.2a1.6 1.6 0 0 1-1.6 1.5H7.7a1.6 1.6 0 0 1-1.6-1.5z" fill="currentColor" fillOpacity="0.12" />
      <path d="M9 11V7a3 3 0 0 1 6 0v4" />
      <path d="M9 15.5c1.8 1.3 4.2 1.3 6 0" />
    </>
  ),
};

// Tuile de l'emoji : deux touchers y font apparaître le caddie d'ajout aux Courses (le badge « déjà dans les Courses »
// garde son toucher).
function TuileVerifier({ propose, secoue, onDouble, children }) {
  const toucher = useDoubleToucher(onDouble);
  return (
    <span
      className={"accueil-verifier__tuile vers-courses-hote" + (propose ? " propose-courses" : "") + (secoue ? " deja-courses" : "")}
      title="Deux touchers : aux Courses"
      onClick={(e) => {
        if (!e.target.closest(".accueil-verifier__courses")) toucher(e);
      }}
    >
      {children}
    </span>
  );
}

// Durée de la sortie d'une ligne dans Accueil.css (glissé puis repli), jusqu'à la dernière image.
const DUREE_SORTIE = 800;

const euros = (n) => Math.round(n).toLocaleString("fr-FR") + " €";

function cartes(r) {
  return [
    {
      chemin: "/stats",
      icone: "stats",
      titre: "Stats",
      valeur: euros(r.depense_mois),
      detail: "en " + new Date().toLocaleDateString("fr-FR", { month: "long" }),
      petits: [euros(r.depense_semaine) + " cette semaine", euros(r.depense_mois_dernier) + " le mois dernier"],
    },
    {
      chemin: "/stock",
      icone: "stock",
      titre: "Stock",
      valeur: r.stock,
      detail: r.stock_a_verifier ? `à la maison · ${r.stock_a_verifier} à vérifier` : "aliments à la maison",
    },
    {
      chemin: "/courses",
      icone: "courses",
      titre: "Courses",
      valeur: r.courses,
      detail: r.courses ? `à acheter · ${euros(r.estimation.estimation)}` : "rien à acheter",
    },
  ];
}

// Même unité que la page Stock : packs ou unités au singulier/pluriel ; niveau pour les contenants.
const UNITES = { pack: ["pack", "packs"], unite: ["unité", "unités"] };
const libelleUnite = (a, n) => {
  const [un, plusieurs] = UNITES[a.tracking_type] || [a.unite || "", a.unite || ""];
  return Number(n) > 1 ? plusieurs : un;
};

// Quantité affichée comme dans Stock ; rien tant que le serveur ne l'envoie pas (jamais « undefined »).
function Quantite({ article }) {
  if (article.quantite == null) return null;
  if (article.tracking_type === "cl") {
    return (
      <span className="stock-barre-cl accueil-niveau" title={OPTIONS_CL.find((o) => o.value === article.quantite)?.label}>
        <span className={"stock-barre-cl-remplissage " + classeNiveauCL(article.quantite)} />
      </span>
    );
  }
  return <span>{article.quantite} {libelleUnite(article, article.quantite)}</span>;
}

const Icone = ({ d }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

// Modification rapide de la quantité restante : +/− pour un nombre, quatre niveaux pour un contenant.
function EditeurQuantite({ article, onValider, onAnnuler }) {
  const [valeur, setValeur] = useState(article.quantite);
  if (article.tracking_type === "cl") {
    return (
      <span className="accueil-editeur" role="group" aria-label={`Niveau de ${article.nom}`}>
        {OPTIONS_CL.map((o) => (
          <button key={o.value} type="button" className={o.value === article.quantite ? "actif" : undefined} onClick={() => onValider(o.value)}>
            {o.label}
          </button>
        ))}
        <button type="button" className="accueil-editeur__annuler" aria-label="Annuler" onClick={onAnnuler}>✕</button>
      </span>
    );
  }
  const nombre = Math.max(0, Number(valeur) || 0);
  return (
    <span className="accueil-editeur" role="group" aria-label={`Quantité de ${article.nom}`}>
      <button type="button" aria-label="Moins" onClick={() => setValeur(String(Math.max(0, nombre - 1)))}>−</button>
      <span className="accueil-editeur__valeur">{nombre} <small>{libelleUnite(article, nombre)}</small></span>
      <button type="button" aria-label="Plus" onClick={() => setValeur(String(nombre + 1))}>+</button>
      <button type="button" className="accueil-verifier__oui" aria-label="Enregistrer" onClick={() => onValider(String(nombre))}>
        <Icone d="M5 12.5l4.5 4.5L19 7.5" />
      </button>
      <button type="button" className="accueil-editeur__annuler" aria-label="Annuler" onClick={onAnnuler}>✕</button>
    </span>
  );
}

// Les lignes déjà affichées gardent leur place ; les nouvelles arrivent en bas de la liste.
export function garderOrdre(affiches, frais) {
  const parId = new Map(frais.map((a) => [a.id, a]));
  const restes = affiches.filter((a) => parId.has(a.id)).map((a) => parId.get(a.id));
  return [...restes, ...frais.filter((a) => !affiches.some((x) => x.id === a.id))];
}

// Salutation selon l'heure : bonjour de 5 h à 18 h, bonsoir le reste du temps.
export function salutation(heure) {
  return heure >= 5 && heure < 18 ? "Bonjour" : "Bonsoir";
}

export default function Accueil() {
  const { etat, donnees, majDonnees } = usePageData("/accueil");
  const [enEdition, setEnEdition] = useState(null);
  const [sorties, setSorties] = useState({});
  const [proposition, setProposition] = useState(null);
  const [bulle, setBulle] = useState(null);
  const [bulleSort, fermerBulle] = useFermetureAnimee(() => setBulle(null), 140);
  // Lignes du premier affichage : elles entrent en cascade ; celles qui arrivent après une réponse se déplient.
  const premieres = useRef(null);
  if (!premieres.current && donnees) premieres.current = new Set(donnees.aVerifier.map((a) => a.id));

  // La ligne joue sa sortie pendant l'appel au serveur et la relecture de l'accueil, puis quitte la liste
  // au moment où la suivante arrive ; en cas d'erreur elle revient.
  function sortir(article, sens, appel) {
    setSorties((s) => ({ ...s, [article.id]: sens }));
    const fin = () => setSorties(({ [article.id]: _, ...s }) => s);
    const relu = appel.then(({ donnees: r }) => (r?.succes ? api("/accueil").catch(() => null) : null));
    Promise.all([appel, relu, new Promise((r) => setTimeout(r, DUREE_SORTIE))])
      .then(([{ donnees: reponse }, frais]) => {
        if (!reponse?.succes) {
          fin();
          return afficherToast(reponse?.erreur || "Une erreur est survenue.");
        }
        retirer(article, sens === "fini", frais);
        fin();
      })
      .catch(() => {
        fin();
        afficherToast("Une erreur est survenue.");
      });
  }

  // L'article sort et, dans le même temps, l'accueil relu fait arriver le suivant en bas avec les compteurs du serveur ;
  // sans relecture, seuls les compteurs locaux bougent.
  function retirer(article, vide, frais) {
    majDonnees((d) => {
      const restes = d.aVerifier.filter((a) => a.id !== article.id);
      if (frais?.statut === 200 && frais.donnees) return { ...frais.donnees, aVerifier: garderOrdre(restes, frais.donnees.aVerifier) };
      return { ...d, aVerifier: restes, stock_a_verifier: d.stock_a_verifier - 1, stock: vide ? d.stock - 1 : d.stock };
    });
  }

  // Fini ou presque : la ligne propose les Courses avant de sortir (sauf si l'aliment y est déjà).
  function conclure(article, sens, enregistrer, bas) {
    if (!bas || article.deja_en_courses || !article.food_id) return sortir(article, sens, enregistrer());
    setProposition({ id: article.id, sens, enregistrer });
  }

  // Réponse à « Aux Courses ? » : rien n'est enregistré avant ce choix. Le caddie fait voler l'aliment
  // jusqu'à Courses ; « Pas maintenant » enregistre seulement le stock.
  function repondre(article, envoyer, bouton) {
    if (proposition?.id !== article.id) return;
    const { sens, enregistrer } = proposition;
    setProposition(null);
    if (!envoyer) return sortir(article, sens, enregistrer());
    const emoji = bouton.closest("li")?.querySelector(".accueil-verifier__emoji");
    const r = (emoji || bouton).getBoundingClientRect();
    const ajout = api("/courses/ajouter", { method: "POST", body: { idAliment: article.food_id } }).then((resultat) => {
      if (resultat.donnees?.succes) jeterAuxCourses({ getBoundingClientRect: () => r }, article.emoji);
      return resultat;
    });
    sortir(article, sens, Promise.all([enregistrer(), ajout]).then(([stock, courses]) => (courses.donnees?.succes ? stock : courses)));
  }

  // Deux touchers sur l'emoji : il devient le caddie d'ajout aux Courses et les autres réponses de la ligne se floutent
  // jusqu'au choix ; toucher ailleurs range le caddie. Déjà dans la liste, l'emoji se secoue et la bulle le dit.
  const [caddie, setCaddie] = useState(null);
  const [secousse, setSecousse] = useState(null);
  useRangerCaddie(caddie != null, () => setCaddie(null));
  function montrerCaddie(article) {
    if (sorties[article.id] || proposition?.id === article.id || enEdition === article.id || !article.food_id) return;
    if (article.deja_en_courses) {
      setSecousse(article.id);
      setTimeout(() => setSecousse((id) => (id === article.id ? null : id)), DUREE_DEJA_COURSES);
      setBulle(article.id);
      return;
    }
    setCaddie(article.id);
  }
  function ajouterParCaddie(article, bouton) {
    setCaddie(null);
    const r = bouton.getBoundingClientRect();
    const marquer = (deja) =>
      majDonnees((d) => ({ ...d, aVerifier: d.aVerifier.map((a) => (a.food_id === article.food_id ? { ...a, deja_en_courses: deja } : a)) }));
    api("/courses/ajouter", { method: "POST", body: { idAliment: article.food_id } })
      .then(({ donnees: rep }) => {
        if (!rep?.succes) return afficherToast(rep?.erreur || "Une erreur est survenue.");
        jeterAuxCourses({ getBoundingClientRect: () => r }, article.emoji);
        marquer(true);
      })
      .catch(() => afficherToast("Une erreur est survenue."));
  }

  // Toucher ailleurs que sur la question l'annule : l'aliment reste tel quel, rien n'est enregistré.
  useEffect(() => {
    if (!proposition) return;
    const annuler = (e) => {
      if (!e.target.closest?.(".accueil-proposition")) setProposition(null);
    };
    document.addEventListener("pointerdown", annuler, true);
    return () => document.removeEventListener("pointerdown", annuler, true);
  }, [proposition]);

  // Bulle « Déjà dans les Courses » : ouverte au toucher du badge, fermée en touchant ailleurs.
  useEffect(() => {
    if (bulle == null) return;
    const fermer = (e) => {
      if (!e.target.closest?.(".accueil-verifier__courses")) fermerBulle();
    };
    document.addEventListener("pointerdown", fermer, true);
    return () => document.removeEventListener("pointerdown", fermer, true);
  }, [bulle, fermerBulle]);

  // Même chose pendant la modification de quantité : toucher ailleurs ferme l'éditeur, rien n'est enregistré.
  useEffect(() => {
    if (enEdition == null) return;
    const annuler = (e) => {
      if (!e.target.closest?.(".accueil-editeur")) setEnEdition(null);
    };
    document.addEventListener("pointerdown", annuler, true);
    return () => document.removeEventListener("pointerdown", annuler, true);
  }, [enEdition]);

  // Nouvelle quantité : enregistrée comme dans Stock (la date repart d'aujourd'hui), l'article sort de la liste.
  function modifierQuantite(article, nouvelleQuantite) {
    setEnEdition(null);
    conclure(article, nouvelleQuantite === "0" || nouvelleQuantite === "vide" ? "fini" : "garde",
      () => api("/stock/modifier", { method: "POST", body: { idStock: article.id, nouvelleQuantite } }),
      estQuantiteBasse(nouvelleQuantite, article.tracking_type));
  }

  // « Toujours là » remet la date à aujourd'hui, « Fini » vide l'article : il sort de la liste dans les deux cas.
  function verifier(article, fini) {
    conclure(article, fini ? "fini" : "garde", () => api("/stock/verifier", { method: "POST", body: { idStock: article.id, fini } }), fini);
  }
  return (
    <Page titre="Accueil" etat={etat}>
      <main>
        <section className="hero">
          <div className="hero__text">
            <h1>{salutation(new Date().getHours())}</h1>
          </div>
        </section>

        <section className="grid-section">
          <div className="home-links">
            {donnees &&
              cartes(donnees).map(({ chemin, icone, titre, valeur, detail, petits }) => {
                const contenu = (
                  <>
                    <span className={"home-link-tuile home-link-tuile--" + icone}>
                      <svg className="home-link-icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        {ICONES[icone]}
                      </svg>
                    </span>
                    <span className="home-link-texte">
                      <span className="home-link-title">{titre}</span>
                      <span className="home-link-desc">{detail}</span>
                    </span>
                    <span className="home-link-chiffres">
                      <span className="home-link-valeur">{valeur}</span>
                      {petits?.map((p) => <span key={p} className="home-link-petit">{p}</span>)}
                    </span>
                  </>
                );
                return chemin ? (
                  <Link key={icone} to={chemin} className={"home-link-card home-link-card--" + icone}>{contenu}</Link>
                ) : (
                  <div key={icone} className={"home-link-card home-link-card--" + icone}>{contenu}</div>
                );
              })}
          </div>

          {donnees && (
            <div className="accueil-blocs">
              <Link to="/stats" className="accueil-bloc">
                <SemainesAccueil semaines={donnees.semaines} />
              </Link>
              {donnees.stock_a_verifier > 0 && (
                <section className="accueil-bloc">
                  <span className="accueil-bloc__titre">Encore à la maison ?</span>
                  <ul className="accueil-verifier">
                    {donnees.aVerifier.map((a, i) => (
                      <li
                        key={a.id}
                        className={[caddie === a.id && "caddie-propose", enEdition === a.id && "en-edition carte-active", proposition?.id === a.id && "propose carte-active", !premieres.current?.has(a.id) && "arrivee", sorties[a.id] && "sortie-" + sorties[a.id]].filter(Boolean).join(" ") || undefined}
                        style={{ "--i": i }}
                        inert={sorties[a.id] ? true : undefined}
                      >
                        <TuileVerifier propose={caddie === a.id} secoue={secousse === a.id} onDouble={() => montrerCaddie(a)}>
                          <span className="accueil-verifier__emoji vers-courses__media" aria-hidden="true">{a.emoji}</span>
                          <CaddieCourses actif={caddie === a.id} nom={a.nom} onAjouter={(bouton) => ajouterParCaddie(a, bouton)} />
                          {a.deja_en_courses && (
                            <button type="button" className="accueil-verifier__courses" aria-label={`${a.nom} : déjà dans les Courses`} title="Déjà dans les Courses" onClick={() => (bulle === a.id ? fermerBulle() : setBulle(a.id))}>
                              {bulle === a.id && <span className={"accueil-verifier__bulle" + (bulleSort ? " ferme" : "")} role="status">Déjà dans les Courses</span>}
                            </button>
                          )}
                        </TuileVerifier>
                        <span className="accueil-verifier__nom">
                          <b className="nom-defile">{a.nom}</b>
                          <span className="accueil-verifier__jours">{proposition?.id === a.id ? "Aux Courses ?" : `il y a ${Math.round(a.jours / 7)} sem.`}</span>
                        </span>
                        {proposition?.id === a.id ? (
                          <span className="accueil-proposition">
                            <button type="button" className="accueil-proposition__oui" aria-label={`Ajouter ${a.nom} aux Courses`} title="Ajouter aux Courses" onClick={(e) => repondre(a, true, e.currentTarget)}>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                {ICONES.courses}
                              </svg>
                            </button>
                            <button type="button" className="accueil-verifier__fini" aria-label="Pas maintenant" title="Pas maintenant" onClick={(e) => repondre(a, false, e.currentTarget)}>
                              <Icone d="M7 7l10 10M17 7L7 17" />
                            </button>
                          </span>
                        ) : enEdition === a.id ? (
                          <EditeurQuantite article={a} onValider={(q) => modifierQuantite(a, q)} onAnnuler={() => setEnEdition(null)} />
                        ) : (
                          <>
                            <button type="button" className="accueil-verifier__quantite" aria-label={`Modifier la quantité de ${a.nom}`} title="Modifier la quantité" onClick={() => setEnEdition(a.id)}>
                              <Quantite article={a} />
                              <Icone d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />
                            </button>
                            <button type="button" className="accueil-verifier__oui" aria-label={`${a.nom} : toujours là`} title="Toujours là" onClick={() => verifier(a, false)}>
                              <Icone d="M5 12.5l4.5 4.5L19 7.5" />
                            </button>
                            <button type="button" className="accueil-verifier__fini" aria-label={`${a.nom} : fini`} title="Fini" onClick={() => verifier(a, true)}>
                              <Icone d="M7 7l10 10M17 7L7 17" />
                            </button>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                  {donnees.stock_a_verifier > donnees.aVerifier.length && (
                    <Link to="/stock?filtre=verifier" className="accueil-bloc__lien">
                      {donnees.aVerifier.length ? `Les ${donnees.stock_a_verifier - donnees.aVerifier.length} autres` : `Voir les ${donnees.stock_a_verifier}`} dans Stock →
                    </Link>
                  )}
                </section>
              )}
            </div>
          )}
        </section>
      </main>
    </Page>
  );
}

// 8 dernières semaines : la semaine en cours en rouge, celles au-dessus de la moyenne en corail, moyenne en pointillés.
// Le montant de la semaine est dans le titre ; aucun chiffre sur les barres.
function SemainesAccueil({ semaines }) {
  const max = Math.max(...semaines.map((x) => x.total), 1);
  const moyenne = semaines.length ? semaines.reduce((t, x) => t + x.total, 0) / semaines.length : 0;
  const actuelle = semaines.at(-1);
  const premiere = semaines[0];
  return (
    <>
      <span className="accueil-bloc__titre accueil-semaines__titre">
        8 dernières semaines
        {actuelle && <b>{euros(actuelle.total)} cette sem.</b>}
      </span>
      <div className="accueil-semaines">
        {moyenne > 0 && <span className="accueil-semaines__moyenne" style={{ bottom: (moyenne / max) * 100 + "%" }} title={"Moyenne " + euros(moyenne)} />}
        {semaines.map((x, i) => (
          <span key={x.debut} className="accueil-semaine" title={euros(x.total)}>
            <span
              className={"accueil-semaine__barre" + (i === semaines.length - 1 ? " actuelle" : x.total > moyenne ? " haute" : "")}
              style={{ height: `${(x.total / max) * 100}%`, animationDelay: i * 40 + "ms" }}
            />
          </span>
        ))}
      </div>
      {premiere && (
        <span className="accueil-semaines__axe" aria-hidden="true">
          <span>{new Date(premiere.debut + "T00:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</span>
          <b>cette sem.</b>
        </span>
      )}
    </>
  );
}
