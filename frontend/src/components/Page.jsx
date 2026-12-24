import { useLayoutEffect, useRef } from "react";
import ErreurPage from "./ErreurPage.jsx";
import Footer from "./Footer.jsx";
import Squelette from "./Squelette.jsx";
import { useSignalerPagePrete } from "./Shell.jsx";

export default function Page({ titre, etat = "pret", children }) {
  const signalerPagePrete = useSignalerPagePrete();

  useLayoutEffect(() => {
    if (titre) document.title = `Chow — ${titre}`;
  }, [titre]);

  useLayoutEffect(() => {
    if (etat === "pret") signalerPagePrete();
  }, [etat, signalerPagePrete]);

  // Après le squelette, la page arrive en fondu (classe posée le temps de l'animation).
  const etatPrecedent = useRef(etat);
  useLayoutEffect(() => {
    const venaitDuSquelette = etatPrecedent.current === "chargement" && etat === "pret";
    etatPrecedent.current = etat;
    if (!venaitDuSquelette) return;
    document.body.classList.add("page-arrive");
    const minuteur = setTimeout(() => document.body.classList.remove("page-arrive"), 300);
    return () => {
      clearTimeout(minuteur);
      document.body.classList.remove("page-arrive");
    };
  }, [etat]);

  if (etat === "chargement") return <Squelette />;
  if (etat === "erreur") return <ErreurPage />;
  return (
    <>
      {children}
      <Footer />
    </>
  );
}
