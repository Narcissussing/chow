import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import Header from "./Header.jsx";
import Toast from "./Toast.jsx";
import { effacerToast } from "../toast.js";
import { fermerTousLesSelects } from "./CustomSelect.jsx";
import { useReprisePage } from "../hooks/useReprisePage.js";

const CLE_POSITIONS = "chow-defilement";
const DefilementContext = createContext(() => {});

function lirePositions() {
  try {
    return JSON.parse(sessionStorage.getItem(CLE_POSITIONS)) || {};
  } catch {
    return {};
  }
}

function defilerInstantanement(top) {
  window.scrollTo({ top, left: 0, behavior: "instant" });
}

export default function Shell({ children }) {
  const header = useRef(null);
  const location = useLocation();
  const surConnexion = location.pathname === "/login";
  const typeNavigation = useNavigationType();
  const positions = useRef(lirePositions());
  useReprisePage();

  useLayoutEffect(() => {
    function publierHauteurHeader() {
      if (header.current) {
        document.documentElement.style.setProperty("--header-h", header.current.offsetHeight + "px");
      }
    }
    publierHauteurHeader();
    window.addEventListener("resize", publierHauteurHeader);
    return () => window.removeEventListener("resize", publierHauteurHeader);
  }, [surConnexion]);

  useEffect(() => {
    const viewport = document.querySelector('meta[name="viewport"]');
    if (!viewport) return;
    const contenuNormal = viewport.getAttribute("content");
    let minuteur;
    function auBlur(event) {
      if (!(event.target instanceof Element) || !event.target.matches("input, select, textarea")) return;
      viewport.setAttribute("content", contenuNormal + ", user-scalable=0");
      clearTimeout(minuteur);
      minuteur = setTimeout(() => viewport.setAttribute("content", contenuNormal), 300);
    }
    document.addEventListener("blur", auBlur, true);
    return () => {
      document.removeEventListener("blur", auBlur, true);
      clearTimeout(minuteur);
      viewport.setAttribute("content", contenuNormal);
    };
  }, []);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
  }, []);

  useEffect(() => {
    let enAttente = false;
    function enregistrer() {
      if (enAttente) return;
      enAttente = true;
      requestAnimationFrame(() => {
        enAttente = false;
        positions.current[location.key] = window.scrollY;
        try {
          sessionStorage.setItem(CLE_POSITIONS, JSON.stringify(positions.current));
        } catch {
        }
      });
    }
    window.addEventListener("scroll", enregistrer, { passive: true });
    return () => window.removeEventListener("scroll", enregistrer);
  }, [location.key]);

  useLayoutEffect(() => {
    effacerToast();
    fermerTousLesSelects();
    if (typeNavigation !== "POP") defilerInstantanement(0);
  }, [location.key, typeNavigation]);

  const signalerPagePrete = useCallback(() => {
    if (typeNavigation === "POP") defilerInstantanement(positions.current[location.key] ?? 0);
  }, [location.key, typeNavigation]);

  return (
    <DefilementContext.Provider value={signalerPagePrete}>
      <Header ref={header} />
      {children}
      <Toast />
    </DefilementContext.Provider>
  );
}

export function useSignalerPagePrete() {
  return useContext(DefilementContext);
}
