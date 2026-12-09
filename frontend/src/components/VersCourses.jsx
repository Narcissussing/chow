import { useEffect, useRef } from "react";
import "./VersCourses.css";

// Durée de la secousse de VersCourses.css (aliment déjà dans les Courses).
export const DUREE_DEJA_COURSES = 450;
const DOUBLE_TOUCHER_MS = 320;

// Caddie posé sur l'emoji ou la photo d'un aliment : deux touchers le font apparaître, un toucher dessus envoie aux Courses.
export function CaddieCourses({ actif, nom, onAjouter }) {
  return (
    <button
      type="button"
      className="vers-courses__caddie"
      tabIndex={actif ? 0 : -1}
      aria-hidden={!actif}
      aria-label={`Ajouter ${nom} aux Courses`}
      title="Ajouter aux Courses"
      onClick={(e) => {
        e.stopPropagation();
        if (actif) onAjouter(e.currentTarget);
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 8.5h14l-1.1 11.2a1.6 1.6 0 0 1-1.6 1.5H7.7a1.6 1.6 0 0 1-1.6-1.5z" fill="currentColor" fillOpacity="0.15" />
        <path d="M9 11V7a3 3 0 0 1 6 0v4" />
        <path d="M9 15.5c1.8 1.3 4.2 1.3 6 0" />
      </svg>
    </button>
  );
}

// Caddie affiché : toucher ailleurs que sur lui le range, sans rien envoyer.
export function useRangerCaddie(actif, onRanger) {
  const ranger = useRef(onRanger);
  ranger.current = onRanger;
  useEffect(() => {
    if (!actif) return;
    const surToucher = (e) => {
      if (!e.target.closest?.(".vers-courses__caddie")) ranger.current();
    };
    document.addEventListener("pointerdown", surToucher, true);
    return () => document.removeEventListener("pointerdown", surToucher, true);
  }, [actif]);
}

// Deux touchers rapprochés appellent surDouble ; avec surSimple, un toucher seul attend le second avant d'agir.
export function useDoubleToucher(surDouble, surSimple) {
  const dernier = useRef(0);
  const attente = useRef(null);
  useEffect(() => () => clearTimeout(attente.current), []);
  return (event) => {
    if (event.target.closest?.(".vers-courses__caddie")) return;
    const maintenant = Date.now();
    if (maintenant - dernier.current < DOUBLE_TOUCHER_MS) {
      dernier.current = 0;
      clearTimeout(attente.current);
      attente.current = null;
      surDouble(event);
      return;
    }
    dernier.current = maintenant;
    if (!surSimple) return;
    const cible = event.currentTarget;
    attente.current = setTimeout(() => {
      attente.current = null;
      surSimple({ target: cible, currentTarget: cible });
    }, DOUBLE_TOUCHER_MS);
  };
}
