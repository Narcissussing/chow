import { useLocation } from "react-router-dom";
import "./Squelette.css";

// Chargement d'une page : les formes grises de la vraie page, aux mêmes tailles (maquettes Figma « 5 · Chargement »).
// Les barres scintillent ensemble ; la page arrive ensuite en fondu sans que rien ne bouge. L'en-tête reste réel.

// Une barre : texte, chiffre, pastille ou tuile. rond = cercle de la taille donnée.
const B = ({ l, h, r, rond, className = "" }) => (
  <i className={"sq " + className} style={{ width: l, height: rond ?? h, ...(rond ? { width: rond, borderRadius: "50%" } : {}), ...(r != null ? { borderRadius: r } : {}) }} />
);

function Accueil() {
  return (
    <>
      <div className="sq-titre"><B l={150} h={36} r={8} /></div>
      <div className="sq-accueil__kpis">
        {[0, 1, 2].map((i) => (
          <div key={i} className="sq-carte sq-accueil__kpi">
            <B l={36} h={36} r={10} />
            <span className="sq-pile"><B l={64} h={14} /><B l={96} h={10} /></span>
            <B l={64} h={28} r={8} className="sq-droite" />
          </div>
        ))}
      </div>
      <div className="sq-accueil__blocs">
        <div className="sq-carte sq-accueil__semaines">
          <div className="sq-ligne"><B l={150} h={16} /><B l={80} h={16} /></div>
          <div className="sq-barres">
            {[78, 88, 48, 36, 38, 42, 64, 4].map((p, i) => <B key={i} h={`${p}%`} r={6} className="sq-colonne" />)}
          </div>
          <div className="sq-ligne"><B l={40} h={10} /><B l={50} h={10} /></div>
        </div>
        <div className="sq-carte sq-accueil__verifier">
          <B l={160} h={16} />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="sq-ligne sq-accueil__rang">
              <B l={34} h={34} r={10} />
              <span className="sq-pile sq-etire"><B l={90} h={13} /><B l={56} h={9} /></span>
              <B l={76} h={30} r={15} />
              <B rond={32} />
              <B rond={32} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Courses() {
  const noms = [120, 96, 110, 150, 84, 104, 130, 92, 118];
  return (
    <>
      <div className="sq-titre sq-ligne">
        <span className="sq-ligne"><B l={118} h={34} r={8} /><B l={104} h={26} r={13} /></span>
        <B l={48} h={48} r={12} />
      </div>
      <div className="sq-bande"><div className="sq-cadre sq-ligne"><B l={92} h={31} r={16} /><B rond={36} /><B rond={32} /></div></div>
      <div className="sq-cadre">
        <div className="sq-ligne sq-puces"><B rond={32} /><B l={84} h={30} r={15} /></div>
        {noms.map((l, i) => (
          <div key={i} className="sq-carte sq-courses__article"><B l={l} h={18} /><B rond={26} /></div>
        ))}
      </div>
    </>
  );
}

function Stock() {
  const noms = [70, 96, 80, 90, 110, 74];
  return (
    <>
      <div className="sq-titre sq-ligne">
        <B l={96} h={34} r={8} />
        <span className="sq-ligne"><B rond={44} /><B l={48} h={48} r={12} /></span>
      </div>
      <div className="sq-bande sq-bande--stock">
        <div className="sq-cadre sq-ligne sq-puces">{[70, 84, 124, 90, 82, 78, 70, 90].map((l, i) => <B key={i} l={l} h={32} r={16} />)}</div>
      </div>
      <div className="sq-cadre">
        <div className="sq-ligne"><B l="100%" h={38} r={19} className="sq-etire sq-champ" /><B rond={28} /></div>
        <div className="sq-ligne sq-stock__outils"><B l={100} h={36} r={18} /><B l={150} h={32} r={16} /></div>
        {noms.map((l, i) => (
          <div key={i} className="sq-carte sq-stock__aliment">
            <i className="sq sq-stock__photo" />
            <span className="sq-pile sq-etire"><B l={l} h={18} /><B l={110} h={9} /></span>
            <B l={24} h={18} />
          </div>
        ))}
      </div>
    </>
  );
}

function Stats() {
  return (
    <div className="sq-stats">
      <div className="sq-stats__entete">
        <B l={140} h={34} r={8} className="sq-stats__titre" />
        <span className="sq-ligne sq-stats__filtres"><B l={170} h={30} r={15} /><B rond={24} /><B rond={24} /><B rond={24} /><B rond={24} /></span>
        <B rond={34} className="sq-stats__ticket" />
      </div>
      <div className="sq-stats__kpis">
        <div className="sq-carte sq-stats__kpi sq-stats__kpi--large">
          <span className="sq-pile"><B l={150} h={12} /><B l={96} h={30} r={8} /><B l={120} h={10} /></span>
          <B l={110} h={30} r={8} />
        </div>
        {[0, 1].map((i) => (
          <div key={i} className="sq-carte sq-stats__kpi">
            <span className="sq-pile"><B l={70} h={12} /><B l={60} h={24} r={8} /><B l={90} h={9} /></span>
          </div>
        ))}
      </div>
      <div className="sq-stats__grille">
        <div className="sq-carte sq-stats__prix">
          <div className="sq-ligne"><B l={70} h={18} /><B h={32} r={16} className="sq-etire sq-stats__recherche" /><B l={130} h={28} r={14} /></div>
          {[150, 120, 170, 110, 140].map((l, i) => (
            <div key={i} className="sq-ligne"><B l={36} h={36} r={10} /><span className="sq-pile sq-etire"><B l={l} h={14} /><B l={90} h={9} /></span><B l={56} h={20} r={10} /></div>
          ))}
        </div>
        <div className="sq-stats__colonne">
          <div className="sq-carte sq-stats__courses"><B l={40} h={40} r={12} /><span className="sq-pile"><B l={110} h={11} /><B l={130} h={22} r={7} /></span></div>
          <div className="sq-carte sq-stats__rayon"><B l={100} h={18} /><i className="sq-anneau" /></div>
        </div>
      </div>
      <div className="sq-carte sq-stats__depenses">
        <B l={110} h={18} /><B l={90} h={30} r={8} />
        <div className="sq-barres">{[2, 70, 20, 62, 52, 58, 30, 23, 24, 26, 42, 2].map((p, i) => <B key={i} h={`${p}%`} r={6} className="sq-colonne" />)}</div>
      </div>
    </div>
  );
}

// Autres pages (Calories, Aliments, Paramètres) : un titre et deux cartes.
function Simple() {
  return (
    <>
      <div className="sq-titre"><B l={160} h={36} r={8} /></div>
      <div className="sq-cadre sq-simple">
        <div className="sq-carte" style={{ height: 180 }} />
        <div className="sq-carte" style={{ height: 320 }} />
      </div>
    </>
  );
}

const PAGES = { "/": ["accueil", Accueil], "/courses": ["courses", Courses], "/stock": ["stock", Stock], "/stats": ["stats", Stats] };

export default function Squelette() {
  const { pathname } = useLocation();
  const [nom, Forme] = PAGES[pathname] || ["simple", Simple];
  return (
    <main className={"squelette squelette--" + nom} aria-busy="true" aria-label="Chargement">
      <Forme />
    </main>
  );
}
