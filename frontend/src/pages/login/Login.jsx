import { useLayoutEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Page from "../../components/Page.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import "./Login.css";

function cheminRetour(valeur) {
  const origine = "https://family-hub.local";
  if (!valeur?.startsWith("/")) return "/";
  try {
    const url = new URL(valeur, origine);
    return url.origin === origine && !url.pathname.startsWith("//") ? url.pathname + url.search : "/";
  } catch {
    return "/";
  }
}

export default function Login() {
  const { connecter } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [panne, setPanne] = useState(false);
  const [visible, setVisible] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const retour = cheminRetour(params.get("retour"));
  const erreur = params.get("erreur");
  useLayoutEffect(() => {
    document.title = "Family Hub — Connexion";
    const icone = document.querySelector('link[rel="icon"]');
    if (!icone) return;
    const chow = icone.href;
    icone.href = "/family-hub.svg";
    return () => { icone.href = chow; };
  }, []);

  async function soumettre(event) {
    event.preventDefault();
    if (envoi) return;
    setEnvoi(true);
    let statut = null;
    try {
      statut = await connecter(email, password);
    } catch {
    }
    if (statut === 200) {
      if (retour.startsWith("/connexion/autoriser?")) window.location.replace(retour);
      else navigate(retour, { replace: true });
    } else if (statut === 401 || statut === 429) {
      navigate("/login?erreur=" + (statut === 429 ? "bloque" : "1") + (retour !== "/" ? "&retour=" + encodeURIComponent(retour) : ""), { replace: true });
    } else {
      setPanne(true);
    }
  }

  if (panne) return <Page etat="erreur" />;

  return (
    <main className="hub-login">
      <section className="login-carte" aria-labelledby="titre-connexion">
        <header className={"login-marque" + (envoi ? " login-marque--attente" : "")}>
          <svg viewBox="16 16 88 88" aria-hidden="true">
            <rect x="30" y="30" width="60" height="60" fill="#24503B" />
            <path className="login-marque__losange" d="M60 17.6 102.4 60 60 102.4 17.6 60Z" fill="#B8863B" />
            <g className="login-marque__porte">
              <circle cx="60" cy="60" r="25" fill="#FBF5EC" />
              <path d="M49 78V60C49 52 54 46 60 42 66 46 71 52 71 60V78Z" fill="#6B4226" />
            </g>
          </svg>
          <h1 id="titre-connexion">Family Hub</h1>
        </header>
        <form className="login-form" onSubmit={soumettre}>
          <label htmlFor="email">Email</label>
          <input type="email" name="email" id="email" autoComplete="username" spellCheck={false} required value={email} onChange={(e) => setEmail(e.target.value)} />
          <label htmlFor="password">Mot de passe</label>
          <div className="login-secret">
            <input type={visible ? "text" : "password"} name="password" id="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" aria-controls="password" aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? "Masquer" : "Voir"}</button>
          </div>
          {erreur === "1" && <p className="login-erreur" role="alert">Email ou mot de passe incorrect.</p>}
          {erreur === "bloque" && <p className="login-erreur" role="alert">Trop d'essais. Connexion bloquée.</p>}
          <button type="submit" className="btn-connexion" disabled={envoi}>{envoi ? "Connexion…" : "Se connecter"}</button>
        </form>
      </section>
    </main>
  );
}
