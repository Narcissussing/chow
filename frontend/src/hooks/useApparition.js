import { useEffect, useRef, useState } from "react";

// Élément montré ou caché par un filtre : il entre et sort en animation au lieu d'apparaître d'un coup.
// Renvoie la classe à poser ("filtre-entree", "filtre-sortie", "hidden" ou "") et le gestionnaire de fin d'animation.
export function useApparition(visible) {
  const [phase, setPhase] = useState(visible ? "" : "hidden");
  const premier = useRef(true);

  useEffect(() => {
    if (premier.current) {
      premier.current = false;
      return;
    }
    setPhase(visible ? "filtre-entree" : "filtre-sortie");
  }, [visible]);

  function finAnimation(e) {
    if (e.target !== e.currentTarget) return;
    if (e.animationName === "filtreSortie") setPhase("hidden");
    else if (e.animationName === "filtreEntree") setPhase("");
  }

  return [phase, finAnimation];
}
