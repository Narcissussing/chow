import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { abonnerToast } from "../../toast.js";
import { rendreApp, simulerApi } from "../../testUtils.jsx";

const COURSES = [
  { id: 1, food_id: "lait", nom: "Lait", emoji: "🥛", categorie: "Laitiers", tracking_type: "cl", quantite_stock: "vide", commentaire: null, photos: [] },
  { id: 2, food_id: "riz", nom: "Riz", emoji: "🍚", categorie: "Féculents", tracking_type: "pack", quantite_stock: "1", commentaire: "Basmati", photos: [] },
  { id: 3, food_id: null, nom: "Puck", emoji: "🆕", categorie: null, tracking_type: null, quantite_stock: null, commentaire: null, photos: [31] },
];
const ALIMENTS = [
  { id: "lait", nom: "Lait", emoji: "🥛" },
  { id: "pomme", nom: "Pomme", emoji: "🍎" },
];

const ARTICLES = [{ id: "shampoing", nom: "Shampoing", famille: "Hygiène", famille_id: "hygiene" }];

const PANIER = { tournee: { id: 1, debut: "2026-10-30T10:00:00Z" }, lignes: [
  { id: 1, nom: "Lait", rayon: "Laitiers", achete: true, prevu: 8, valeur: 8, enseigne: "Leclerc", magasins: ["Leclerc"] },
  { id: 2, nom: "Riz", rayon: "Féculents", achete: false, prevu: 4, valeur: null, magasins: [] },
] };

let requetes;
function ouvrirCourses(surcharges = {}, { courses = COURSES, preset = [] } = {}) {
  requetes = [];
  const noter = (chemin, reponse) => (options) => {
    requetes.push({ chemin, corps: options.body ? JSON.parse(options.body) : null });
    return typeof reponse === "function" ? reponse(options) : reponse;
  };
  const reponses = {
    "/session": [200, { utilisateur: { id: 1 } }],
    "/courses": [200, { courses, aliments: ALIMENTS, articles: ARTICLES, stock: [], presetHebdo: preset }],
    "/courses/estimation": [200, { estimation: 19, bas: 14, haut: 24, articles: 3, sansPrix: 0, details: [
      { nom: "Tomate", emoji: "🍅", source: "habitudes", passages: 8, estimation: 4.5, quantite: 1.8, unite: "kg", dernierPrix: 2.49, magasin: "Marché Frais" },
      { nom: "Lentilles", emoji: "🫘", source: "prix-habituel", estimation: 2 },
    ] }],
    "/courses/acheter": noter("/courses/acheter", [200, { succes: true }]),
    "/courses/supprimer": noter("/courses/supprimer", [200, { succes: true }]),
    "/courses/commentaire": noter("/courses/commentaire", [200, { succes: true }]),
    "/courses/ajouter": noter("/courses/ajouter", (o) => {
      const corps = JSON.parse(o.body);
      return [200, { succes: true, item: corps.idAliment
        ? { id: 10, food_id: "pomme", nom: "Pomme", emoji: "🍎", categorie: "Fruits", tracking_type: "unite", quantite_stock: null }
        : { id: 11, food_id: null, nom: corps.rechercheAliment, emoji: "🆕", categorie: null, tracking_type: null, quantite_stock: null } }];
    }),
    "/courses/panier": [200, PANIER],
    "/courses/tournee/commencer": noter("/courses/tournee/commencer", [200, { succes: true, panier: PANIER }]),
    "/courses/tournee/terminer": noter("/courses/tournee/terminer", [200, { succes: true }]),
    "/courses/preset-hebdo": noter("/courses/preset-hebdo", [200, { succes: true, items: [] }]),
    "/courses/preset-hebdo/enregistrer": noter("/courses/preset-hebdo/enregistrer", [200, { succes: true }]),
  };
  for (const [chemin, reponse] of Object.entries(surcharges)) reponses[chemin] = noter(chemin, reponse);
  simulerApi(reponses);
  return rendreApp("/courses");
}

const attendrePage = () => screen.findByText("Fait maison 🏠");
const carte = (nom) => [...document.querySelectorAll(".course-item")].find((c) => c.querySelector(".course-nom").textContent.includes(nom));
// Ligne de résultat du panneau d'ajout dont le nom correspond (le texte tapé y est surligné dans un <mark>).
const suggestion = (motif) => [...document.querySelectorAll("#listeAlimentsCourses li:not([hidden])")].find((li) => motif.test(li.querySelector(".suggestion__nom").textContent));
const ordreListe = () => [...document.getElementById("listeCourses").children].map((e) => (e.classList.contains("course-categorie-entete") ? "#" + e.textContent : e.id || e.querySelector(".course-nom").textContent.trim()));
function choisirTri(libelle) {
  fireEvent.click(document.querySelector(".sort-wrapper .custom-select__button"));
  fireEvent.click(within(document.querySelector(".custom-select__list")).getByText(libelle));
}

// Plus de 320 ms entre deux touchers sur le caddie : sinon c'est un double toucher (choix du magasin).
const pauseToucher = () => new Promise((r) => setTimeout(r, 350));

// Un toucher sur le caddie entre ou sort du mode magasin, après l'attente d'un éventuel 2e toucher.
async function basculerLeMagasin() {
  fireEvent.click(document.getElementById("toggleMagasin"));
  await act(pauseToucher);
}

// Deux touchers rapprochés sur le caddie sortent les logos ; le magasin est appliqué quand le logo est rentré.
async function choisirMagasin(nom) {
  const bouton = document.getElementById("toggleMagasin");
  fireEvent.click(bouton);
  fireEvent.click(bouton);
  fireEvent.click(within(screen.getByRole("group", { name: "Choisir le magasin" })).getByLabelText(nom));
}
const logoRentre = () => act(() => new Promise((r) => setTimeout(r, 600)));

afterEach(() => {
  jest.useRealTimers();
  localStorage.clear();
});

test("fourchette de prix estimée au bord du titre", async () => {
  ouvrirCourses();
  await attendrePage();
  fireEvent.click(await screen.findByText("14 € – 24 €"));
  const calcul = screen.getByRole("dialog", { name: "Calcul de l’estimation" });
  expect(calcul).toHaveTextContent("1,8 kg par achat · 2,49 € / kg chez Marché Frais");
  expect(calcul).toHaveTextContent("jamais acheté sur un ticket");
});

test("tri par nom au chargement, panneau d'ajout toujours dernier ; tri par catégorie avec en-têtes", async () => {
  ouvrirCourses();
  await attendrePage();
  expect(ordreListe()).toEqual(["🥛 Lait", "🆕 Puck", "🍚 Riz", "panneauAjoutCourse"]);
  choisirTri("Catégorie");
  expect(ordreListe()).toEqual(["#Féculents", "🍚 Riz", "#Laitiers", "🥛 Lait", "#Autres", "🆕 Puck", "panneauAjoutCourse"]);
});

test("ajout en tri par catégorie : l'article va sous son propre en-tête (correctif)", async () => {
  ouvrirCourses();
  await attendrePage();
  choisirTri("Catégorie");
  fireEvent.click(document.getElementById("btnToggleAjoutCourse"));
  fireEvent.change(document.getElementById("rechercheAlimentCourses"), { target: { value: "pomme" } });
  await act(async () => fireEvent.click(suggestion(/Pomme/)));
  expect(ordreListe()).toEqual(["#Féculents", "🍚 Riz", "#Fruits", "🍎 Pomme", "#Laitiers", "🥛 Lait", "#Autres", "🆕 Puck", "panneauAjoutCourse"]);
  expect(document.getElementById("badgeNbCourses")).toHaveTextContent("4");
  expect(document.getElementById("badgeNbCourses")).toHaveClass("badge-pop");
});

test("panneau : texte inconnu → pastille New et + dans le champ ; Entrée = article libre ; doublon par aliment → toast", async () => {
  const toasts = [];
  const desabonner = abonnerToast((m) => m && toasts.push(m));
  ouvrirCourses();
  await attendrePage();
  fireEvent.click(document.getElementById("btnToggleAjoutCourse"));
  expect(document.getElementById("panneauAjoutCourse")).toHaveClass("ouvert");
  const champ = document.getElementById("rechercheAlimentCourses");
  fireEvent.change(champ, { target: { value: "Fromage frais" } });
  const enveloppe = champ.closest(".champ-recherche-wrapper");
  expect(enveloppe).toHaveClass("nouveau");
  expect(within(enveloppe).getByText("New")).toBeInTheDocument();
  expect(document.getElementById("listeAlimentsCourses")).not.toBeVisible();
  fireEvent.change(champ, { target: { value: "lai" } });
  expect(enveloppe).not.toHaveClass("nouveau");
  fireEvent.change(champ, { target: { value: "Fromage frais" } });
  await act(async () => fireEvent.keyDown(champ, { key: "Enter" }));
  expect(requetes).toEqual([{ chemin: "/courses/ajouter", corps: { idAliment: null, rechercheAliment: "Fromage frais" } }]);
  expect(document.getElementById("panneauAjoutCourse")).not.toHaveClass("ouvert");

  fireEvent.click(document.getElementById("btnToggleAjoutCourse"));
  fireEvent.change(document.getElementById("rechercheAlimentCourses"), { target: { value: "lait" } });
  fireEvent.click(suggestion(/Lait/));
  expect(toasts).toEqual(["Déjà dans la liste de courses."]);
  expect(requetes).toHaveLength(1);
  desabonner();
});

test("panneau : déjà dans la liste = coche et « Dans la liste » ; Entrée ajoute le résultat en surbrillance", async () => {
  ouvrirCourses();
  await attendrePage();
  fireEvent.click(document.getElementById("btnToggleAjoutCourse"));
  const champ = document.getElementById("rechercheAlimentCourses");
  fireEvent.change(champ, { target: { value: "lait" } });
  const lait = suggestion(/Lait/);
  expect(lait).toHaveClass("deja");
  expect(within(lait).getByText("Dans la liste")).toBeInTheDocument();
  expect(within(lait).getByLabelText("Déjà dans la liste")).toBeInTheDocument();
  expect(lait.querySelector("mark")).toHaveTextContent("Lait");
  fireEvent.change(champ, { target: { value: "pom" } });
  expect(suggestion(/Pomme/)).toHaveClass("surbrillance");
  expect(suggestion(/Pomme/)).not.toHaveClass("deja");
  await act(async () => fireEvent.keyDown(champ, { key: "Enter" }));
  expect(requetes).toContainEqual({ chemin: "/courses/ajouter", corps: { idAliment: "pomme", rechercheAliment: null } });
});

test("armement : premier tap arme sans acheter ; zones exclues ; clic ailleurs désarme", async () => {
  ouvrirCourses();
  await attendrePage();
  fireEvent.click(carte("Lait").querySelector(".course-nom"));
  expect(carte("Lait")).toHaveClass("arme");
  expect(requetes).toHaveLength(0);
  fireEvent.click(carte("Riz").querySelector(".course-nom-emoji"));
  expect(carte("Lait")).not.toHaveClass("arme");
  expect(carte("Riz")).not.toHaveClass("arme");
  fireEvent.click(carte("Puck"));
  expect(carte("Puck")).toHaveClass("arme");
  fireEvent.click(document.body);
  expect(carte("Puck")).not.toHaveClass("arme");
});

test("quantité : « Acheté » désactivé tant que vide ; +2 achète 2 ; carte retirée à 300 ms", async () => {
  jest.useFakeTimers();
  ouvrirCourses();
  await act(async () => jest.runOnlyPendingTimers());
  await attendrePage();
  const bouton = carte("Riz").querySelector(".btn-enregistrer-achat");
  expect(bouton).toBeDisabled();
  fireEvent.change(carte("Riz").querySelector(".champ-quantite-achat"), { target: { value: "3" } });
  expect(bouton).not.toBeDisabled();
  expect(bouton).toHaveClass("vient-de-s-activer");
  await act(async () => fireEvent.click([...carte("Riz").querySelectorAll(".suggestion")].find((b) => b.textContent === "+2")));
  expect(requetes).toEqual([{ chemin: "/courses/acheter", corps: { idCourse: "2", quantiteAchetee: "2" } }]);
  expect(carte("Riz")).toHaveClass("disparait-achete");
  act(() => jest.advanceTimersByTime(300));
  expect(carte("Riz")).toBeUndefined();
  expect(document.getElementById("badgeNbCourses")).toHaveTextContent("2");
});

test("suppression : animation de suppression, badge qui tremble", async () => {
  jest.useFakeTimers();
  ouvrirCourses();
  await act(async () => jest.runOnlyPendingTimers());
  await attendrePage();
  await act(async () => fireEvent.click(carte("Lait").querySelector(".form-supprimer button")));
  expect(carte("Lait")).toHaveClass("disparait-supprimer");
  act(() => jest.advanceTimersByTime(300));
  expect(document.getElementById("badgeNbCourses")).toHaveClass("badge-shake");
});

test("réseau du magasin : un réessai après 800 ms, puis toast ; le bouton redevient cliquable", async () => {
  jest.useFakeTimers();
  const toasts = [];
  const desabonner = abonnerToast((m) => m && toasts.push(m));
  ouvrirCourses({
    "/courses/acheter": () => {
      throw new TypeError("Failed to fetch");
    },
  });
  await act(async () => jest.runOnlyPendingTimers());
  await attendrePage();
  fireEvent.click(carte("Lait").querySelector(".course-nom"));
  const bouton = carte("Lait").querySelector(".btn-acheter-icone");
  await act(async () => fireEvent.click(bouton));
  expect(bouton).toBeDisabled();
  expect(requetes).toHaveLength(1);
  await act(async () => jest.advanceTimersByTime(800));
  expect(requetes).toHaveLength(2);
  expect(toasts).toEqual(["Connexion instable : réessaie dans un instant."]);
  expect(bouton).not.toBeDisabled();
  desabonner();
});

test("notes : l'émoji ouvre le champ, le blur enregistre, vider supprime la note", async () => {
  jest.useFakeTimers();
  ouvrirCourses();
  await act(async () => jest.runOnlyPendingTimers());
  await attendrePage();
  expect(carte("Riz").querySelector(".note-affichee")).toHaveTextContent("Basmati");
  fireEvent.click(carte("Riz").querySelector(".course-nom-emoji"));
  act(() => jest.advanceTimersByTime(150));
  expect(carte("Riz").querySelector(".ligne-commentaire")).not.toHaveClass("hidden");
  const champ = carte("Riz").querySelector(".input-commentaire");
  fireEvent.change(champ, { target: { value: "  " } });
  await act(async () => fireEvent.blur(champ));
  expect(requetes).toEqual([{ chemin: "/courses/commentaire", corps: { idCourse: "2", commentaire: "" } }]);
  expect(carte("Riz").querySelector(".note-affichee")).toBeNull();
  act(() => jest.advanceTimersByTime(150));
  expect(carte("Riz").querySelector(".ligne-commentaire")).toHaveClass("hidden");
});

test("mode magasin : classe sur body, mémorisé, puces de rayon, remise à zéro en sortant", async () => {
  const { unmount } = ouvrirCourses();
  await attendrePage();
  await basculerLeMagasin();
  expect(document.body).toHaveClass("mode-magasin");
  expect(localStorage.getItem("modeMagasin")).toBe("true");
  const puces = document.getElementById("courseFiltresMagasin");
  expect([...puces.children].map((b) => b.textContent)).toEqual(["Tous", "Féculents", "Laitiers", "Autres"]);
  expect(within(puces).getByText("Tous")).toHaveClass("active");

  fireEvent.click(within(puces).getByText("Laitiers"));
  expect(carte("Riz")).toHaveClass("hidden");
  expect(carte("Lait")).not.toHaveClass("hidden");
  fireEvent.click(within(puces).getByText("Féculents"));
  expect(carte("Riz")).not.toHaveClass("hidden");
  fireEvent.click(within(puces).getByText("Tous"));
  expect([...document.querySelectorAll(".course-item.hidden")]).toHaveLength(0);
  fireEvent.click(within(puces).getByText("Tous"));
  expect([...document.querySelectorAll(".course-item.hidden")]).toHaveLength(3);

  await pauseToucher();
  fireEvent.click(document.getElementById("toggleMagasin"));
  await act(pauseToucher);
  expect(document.body).not.toHaveClass("mode-magasin");
  expect([...document.querySelectorAll(".course-item.hidden")]).toHaveLength(0);
  await pauseToucher();
  fireEvent.click(document.getElementById("toggleMagasin"));
  unmount();
  expect(document.body).not.toHaveClass("mode-magasin");
});

test("rayon vidé : sa puce disparaît après l'achat", async () => {
  jest.useFakeTimers();
  ouvrirCourses();
  await act(async () => jest.runOnlyPendingTimers());
  await attendrePage();
  fireEvent.click(carte("Lait").querySelector(".course-nom"));
  await act(async () => fireEvent.click(carte("Lait").querySelector(".btn-acheter-icone")));
  act(() => jest.advanceTimersByTime(300));
  expect([...document.getElementById("courseFiltresMagasin").children].map((b) => b.textContent)).toEqual(["Tous", "Féculents", "Autres"]);
});

test("preset : « Enregistrer » caché sous 5 articles, désactivé si identique ; « Tout est déjà… »", async () => {
  const cinq = [1, 2, 3, 4, 5].map((n) => ({ id: n, food_id: "f" + n, nom: "Article " + n, emoji: "🍎", categorie: "Fruits", tracking_type: "unite", quantite_stock: null, commentaire: null, photos: [] }));
  const alerte = jest.spyOn(window, "alert").mockImplementation(() => {});
  ouvrirCourses({}, { courses: cinq, preset: cinq.map((c) => ({ food_id: c.food_id, nom_libre: null })) });
  await attendrePage();
  const enregistrer = document.getElementById("btnEnregistrerPresetHebdo");
  expect(enregistrer).not.toHaveClass("hidden");
  expect(enregistrer).toBeDisabled();
  await act(async () => fireEvent.click(document.getElementById("btnPresetHebdo")));
  expect(alerte).toHaveBeenCalledWith("Tout est déjà dans la liste de courses.");
  alerte.mockRestore();
});

test("photo : bouton œil en dernier enfant de la carte ; aperçu lu depuis le cache local", async () => {
  localStorage.setItem("chow-photo-31", "QUJD");
  ouvrirCourses();
  await attendrePage();
  expect(carte("Puck").lastElementChild).toHaveClass("btn-photo-course");
  expect(carte("Lait").querySelector(".ligne-commentaire .btn-photo-course")).not.toBeNull();
  fireEvent.click(carte("Puck").querySelector(".btn-photo-course"));
  expect(document.getElementById("photoBackdrop")).toHaveClass("ouvert");
  expect(document.getElementById("imgApercuPhoto")).toHaveAttribute("src", "data:image/jpeg;base64,QUJD");
});

test("photos : pastille dès deux photos, flèches et compteur ; supprimer garde la visionneuse tant qu'il en reste", async () => {
  jest.useFakeTimers();
  const courses = [{ ...COURSES[2], photos: [31, 32, 33] }];
  ouvrirCourses({ "/courses/photo/supprimer": [200, { succes: true }] }, { courses });
  await act(async () => jest.runOnlyPendingTimers());
  await attendrePage();
  const oeil = carte("Puck").querySelector(".btn-photo-course");
  expect(oeil.querySelector(".btn-photo-course__nombre")).toHaveTextContent("3");
  expect(oeil).toHaveAccessibleName("3 photos de référence");
  fireEvent.click(oeil);
  expect(document.querySelector(".photo-compteur__texte")).toHaveTextContent("1 / 3");
  expect(screen.getByRole("button", { name: "Photo précédente" })).toHaveClass("cachee");
  fireEvent.click(screen.getByRole("button", { name: "Photo suivante" }));
  expect(document.querySelector(".photo-compteur__texte")).toHaveTextContent("2 / 3");
  expect(document.getElementById("imgApercuPhoto")).toHaveAttribute("src", "/api/courses/photos/32");
  fireEvent.keyDown(document, { key: "ArrowRight" });
  expect(document.querySelector(".photo-compteur__texte")).toHaveTextContent("3 / 3");
  expect(screen.getByRole("button", { name: "Photo suivante" })).toHaveClass("cachee");

  fireEvent.click(document.getElementById("btnSupprimerPhoto"));
  // Rien n'est supprimé avant la confirmation ; Non ramène les boutons.
  expect(requetes.some((q) => q.chemin === "/courses/photo/supprimer")).toBe(false);
  expect(screen.getByRole("alertdialog", { name: "Supprimer la photo ?" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Non" }));
  act(() => jest.advanceTimersByTime(250));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  fireEvent.click(document.getElementById("btnSupprimerPhoto"));
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Oui" }));
  await act(async () => jest.advanceTimersByTime(250));
  expect(requetes).toContainEqual({ chemin: "/courses/photo/supprimer", corps: { idPhoto: "33" } });
  act(() => jest.advanceTimersByTime(250));
  expect(document.getElementById("photoBackdrop")).toHaveClass("ouvert");
  expect(document.querySelector(".photo-compteur__texte")).toHaveTextContent("2 / 2");
  expect(oeil.querySelector(".btn-photo-course__nombre")).toHaveTextContent("2");

  fireEvent.click(document.getElementById("btnSupprimerPhoto"));
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Oui" }));
  await act(async () => jest.advanceTimersByTime(250));
  act(() => jest.advanceTimersByTime(250));
  expect(oeil.querySelector(".btn-photo-course__nombre")).toBeNull();
  expect(document.querySelector(".photo-compteur")).toHaveClass("cache");
});

test("achat : la liste du serveur apporte l'article ajouté ailleurs, le Stock à jour et retire celui acheté ailleurs", async () => {
  jest.useFakeTimers();
  const toasts = [];
  const desabonner = abonnerToast((m) => m && toasts.push(m));
  const pain = { id: 20, food_id: "pain", nom: "Pain", emoji: "🍞", categorie: "Boulangerie", tracking_type: "unite", quantite_stock: null, commentaire: null, photos: [] };
  const apres = [{ ...COURSES[0], quantite_stock: "plein" }, pain];
  ouvrirCourses({ "/courses/acheter": [200, { succes: true, courses: apres }] });
  await act(async () => jest.runOnlyPendingTimers());
  await attendrePage();
  await act(async () => fireEvent.click([...carte("Riz").querySelectorAll(".suggestion")].find((b) => b.textContent === "+2")));
  expect(carte("Pain")).toHaveClass("entree");
  expect(carte("Puck")).toHaveClass("disparait-achete");
  expect(carte("Lait").querySelector(".course-stock-dot")).toHaveAttribute("title", "En stock : plein");
  expect(toasts.some((t) => t.includes("entre-temps"))).toBe(false);
  expect(document.querySelector(".annonce-ajout")).toHaveTextContent("+1");
  act(() => jest.advanceTimersByTime(300));
  expect(ordreListe()).toEqual(["🥛 Lait", "🍞 Pain", "panneauAjoutCourse"]);
  desabonner();
});

test("ajout : son propre article n'est pas signalé ; une réponse plus ancienne que la dernière est ignorée", async () => {
  const toasts = [];
  const desabonner = abonnerToast((m) => m && toasts.push(m));
  let liberer;
  const pomme = { id: 10, food_id: "pomme", nom: "Pomme", emoji: "🍎", categorie: "Fruits", tracking_type: "unite", quantite_stock: null, commentaire: null, photos: [] };
  ouvrirCourses({
    "/courses/acheter": () => new Promise((r) => { liberer = () => r([200, { succes: true, courses: COURSES }]); }),
    "/courses/ajouter": [200, { succes: true, item: pomme, courses: [COURSES[0], COURSES[2], pomme] }],
  });
  await attendrePage();
  fireEvent.click([...carte("Riz").querySelectorAll(".suggestion")].find((b) => b.textContent === "+2"));
  fireEvent.click(document.getElementById("btnToggleAjoutCourse"));
  fireEvent.change(document.getElementById("rechercheAlimentCourses"), { target: { value: "pomme" } });
  await act(async () => fireEvent.click(suggestion(/Pomme/)));
  expect(carte("Pomme")).not.toHaveClass("mise-en-avant");
  expect(toasts.some((t) => t.includes("entre-temps"))).toBe(false);
  await act(async () => liberer());
  expect(carte("Pomme")).toBeDefined();
  desabonner();
});

test("suppression et note : la réponse rafraîchit la liste ; une note changée ailleurs s'affiche si le champ est fermé", async () => {
  const lait = { ...COURSES[0], commentaire: "Demi-écrémé" };
  ouvrirCourses({
    "/courses/commentaire": [200, { succes: true, courses: [lait, COURSES[1], COURSES[2]] }],
  });
  await attendrePage();
  fireEvent.click(carte("Riz").querySelector(".course-nom-emoji"));
  const champ = carte("Riz").querySelector(".input-commentaire");
  fireEvent.change(champ, { target: { value: "Thaï" } });
  await act(async () => fireEvent.blur(champ));
  expect(requetes).toEqual([{ chemin: "/courses/commentaire", corps: { idCourse: "2", commentaire: "Thaï" } }]);
  expect(carte("Lait").querySelector(".note-affichee")).toHaveTextContent("Demi-écrémé");
});

test("articles de l'autre téléphone : annonce +N vers le compteur, montrés un par un, ajoutés au compteur à la fin", async () => {
  jest.useFakeTimers();
  const pain = { id: 21, food_id: "pain", nom: "Pain", emoji: "🍞", categorie: "Boulangerie", tracking_type: "unite", quantite_stock: null, commentaire: null, photos: [] };
  const beurre = { id: 20, food_id: "beurre", nom: "Beurre", emoji: "🧈", categorie: "Laitiers", tracking_type: "unite", quantite_stock: null, commentaire: null, photos: [] };
  ouvrirCourses({ "/courses/commentaire": [200, { succes: true, courses: [...COURSES, pain, beurre] }] });
  await act(async () => jest.runOnlyPendingTimers());
  await attendrePage();
  const vus = [];
  Element.prototype.scrollIntoView = function () { vus.push(this.querySelector(".course-nom").textContent.trim()); };
  const compteur = () => document.getElementById("badgeNbCourses").textContent;
  const bulle = () => document.querySelector(".badge-ajout")?.textContent ?? null;
  const annonce = () => document.querySelector(".annonce-ajout")?.textContent ?? null;
  fireEvent.click(carte("Riz").querySelector(".course-nom-emoji"));
  const champ = carte("Riz").querySelector(".input-commentaire");
  fireEvent.change(champ, { target: { value: "Thaï" } });
  await act(async () => fireEvent.blur(champ));
  expect(annonce()).toBe("+2");
  expect(bulle()).toBeNull();
  expect(compteur()).toBe("3");
  act(() => jest.advanceTimersByTime(1000));
  expect(annonce()).toBeNull();
  expect(bulle()).toBe("+2");
  act(() => jest.advanceTimersByTime(300));
  expect(vus).toEqual(["🧈 Beurre"]);
  act(() => jest.advanceTimersByTime(450));
  expect(carte("Beurre")).toHaveClass("vient-d-arriver");
  act(() => jest.advanceTimersByTime(849));
  expect(vus).toEqual(["🧈 Beurre"]);
  act(() => jest.advanceTimersByTime(1));
  expect(vus).toEqual(["🧈 Beurre", "🍞 Pain"]);
  expect(compteur()).toBe("3");
  act(() => jest.advanceTimersByTime(450 + 1560));
  expect(document.querySelector(".badge-ajout")).toHaveClass("fusion");
  act(() => jest.advanceTimersByTime(350));
  expect(bulle()).toBeNull();
  expect(compteur()).toBe("5");
  delete Element.prototype.scrollIntoView;
});

test("bouton magasin : icône seule, état annoncé, entrée puis sortie animées", async () => {
  ouvrirCourses();
  await attendrePage();
  const bouton = document.getElementById("toggleMagasin");
  expect(bouton.textContent.trim()).toBe("");
  expect(bouton).toHaveAttribute("aria-pressed", "false");
  expect(bouton).toHaveAttribute("aria-label", "Passer en mode magasin");
  await basculerLeMagasin();
  expect(bouton).toHaveClass("actif", "entre");
  expect(bouton).toHaveAttribute("aria-label", "Quitter le mode magasin");
  expect(document.body).toHaveClass("mode-magasin");
  await pauseToucher();
  fireEvent.click(bouton);
  await act(pauseToucher);
  expect(bouton).toHaveClass("sort");
  expect(bouton).not.toHaveClass("actif");
});

test("achat : quantités habituelles de l'aliment (œufs +10/+20/+30), +1/+2/+5 sinon", async () => {
  const oeufs = { id: 4, food_id: "oeuf", nom: "Oeuf", emoji: "🥚", categorie: "Oeufs", tracking_type: "unite", quantite_stock: "2", commentaire: null, photos: [], pas_achat: [10, 20, 30] };
  ouvrirCourses({}, { courses: [...COURSES, oeufs] });
  await attendrePage();
  const textes = (nom) => [...carte(nom).querySelectorAll(".suggestion")].map((b) => b.textContent);
  expect(textes("Oeuf")).toEqual(["+10", "+20", "+30"]);
  expect(textes("Riz")).toEqual(["+1", "+2", "+5"]);
  await act(async () => fireEvent.click([...carte("Oeuf").querySelectorAll(".suggestion")].find((b) => b.textContent === "+20")));
  expect(requetes).toContainEqual({ chemin: "/courses/acheter", corps: { idCourse: "4", quantiteAchetee: "20" } });
});

test("liste vide : le caddie animé à la place du texte", async () => {
  ouvrirCourses({}, { courses: [] });
  await attendrePage();
  expect(document.querySelector(".courses-vide")).not.toBeNull();
  expect(document.getElementById("noResultsCourses")).toBeNull();
  expect(screen.queryByText("Aucun article dans la liste de courses.")).toBeNull();
});

test("panneau : le + rond du champ ajoute l'article inconnu", async () => {
  ouvrirCourses();
  await attendrePage();
  fireEvent.click(document.getElementById("btnToggleAjoutCourse"));
  fireEvent.change(document.getElementById("rechercheAlimentCourses"), { target: { value: "Puck géant" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Ajouter comme nouvel article" })));
  expect(requetes).toEqual([{ chemin: "/courses/ajouter", corps: { idAliment: null, rechercheAliment: "Puck géant" } }]);
});

test("liste vide : le caddie s'efface quand on ouvre le panneau, et une suggestion s'ajoute", async () => {
  ouvrirCourses({}, { courses: [] });
  await attendrePage();
  expect(document.querySelector(".courses-vide")).not.toBeNull();
  fireEvent.click(document.getElementById("btnToggleAjoutCourse"));
  expect(document.querySelector(".courses-vide")).toBeNull();
  fireEvent.change(document.getElementById("rechercheAlimentCourses"), { target: { value: "pom" } });
  await act(async () => fireEvent.click(suggestion(/Pomme/)));
  expect(requetes).toContainEqual({ chemin: "/courses/ajouter", corps: { idAliment: "pomme", rechercheAliment: null } });
});

test("panneau : un article de la maison (shampoing) se trouve et s'ajoute avec son identifiant", async () => {
  ouvrirCourses();
  await attendrePage();
  fireEvent.click(document.getElementById("btnToggleAjoutCourse"));
  fireEvent.change(document.getElementById("rechercheAlimentCourses"), { target: { value: "shampo" } });
  const ligne = suggestion(/Shampoing/);
  expect(ligne.querySelector(".icone-famille")).toHaveClass("icone-famille--hygiene");
  await act(async () => fireEvent.click(ligne));
  expect(requetes).toContainEqual({ chemin: "/courses/ajouter", corps: { idAliment: null, rechercheAliment: null, idArticle: "shampoing" } });
});

test("article de la maison : +1/+2/+5 au nombre, rien au niveau ou sans suivi ; icône de famille", async () => {
  const maison = (id, nom, tracking_type) => ({ id, food_id: null, article_id: nom.toLowerCase(), nom, emoji: null, famille_id: "hygiene", categorie: "Hygiène", tracking_type, quantite_stock: null, commentaire: null, photos: [] });
  ouvrirCourses({}, { courses: [maison(7, "Dentifrice", "unite"), maison(8, "Shampoing", "cl"), maison(9, "Colles", null)] });
  await attendrePage();
  expect(carte("Dentifrice").querySelector(".icone-famille--hygiene")).not.toBeNull();
  expect([...carte("Dentifrice").querySelectorAll(".suggestion")].map((b) => b.textContent)).toEqual(["+1", "+2", "+5"]);
  expect(carte("Shampoing").querySelector(".suggestion")).toBeNull();
  expect(carte("Colles").querySelector(".suggestion")).toBeNull();
  await act(async () => fireEvent.click([...carte("Dentifrice").querySelectorAll(".suggestion")].find((b) => b.textContent === "+2")));
  expect(requetes).toContainEqual({ chemin: "/courses/acheter", corps: { idCourse: "7", quantiteAchetee: "2" } });
});

test("mode magasin : un magasin garde ses articles, les autres sont masqués ; l'achat garde le magasin", async () => {
  const courses = [
    { ...COURSES[0], magasins: ["Carrefour", "Leclerc"] },
    { ...COURSES[1], magasins: ["Leclerc"] },
    { ...COURSES[2], magasins: [] },
  ];
  ouvrirCourses({}, { courses });
  await attendrePage();
  await basculerLeMagasin();
  await choisirMagasin("Carrefour");
  await logoRentre();
  expect(document.body).toHaveClass("mode-magasin");
  expect(document.getElementById("toggleMagasin")).toHaveAccessibleName("Quitter le mode magasin (Carrefour)");
  // Un article de plusieurs magasins reste visible dans chacun.
  expect(carte("Lait")).not.toHaveClass("hidden");
  expect(carte("Riz")).toHaveClass("hidden");
  // Sans magasin connu, l'article reste visible partout.
  expect(carte("Puck")).not.toHaveClass("hidden");
  fireEvent.click(carte("Lait").querySelector(".course-nom"));
  await act(async () => fireEvent.click(carte("Lait").querySelector(".btn-acheter-icone")));
  // Un réessai réseau d'un test précédent peut arriver pendant l'attente du logo : on cherche l'achat de ce test.
  expect(requetes).toContainEqual({ chemin: "/courses/acheter", corps: { idCourse: "1", magasin: "Carrefour" } });
});

test("mode magasin : ce qui a été coché avant de choisir le magasin lui revient, et seulement à lui", async () => {
  const lignes = [
    { id: 1, nom: "Lait", rayon: "Laitiers", achete: true, prevu: 8, valeur: 8, enseigne: null, magasins: ["Carrefour"] },
    { id: 2, nom: "Riz", rayon: "Féculents", achete: false, prevu: 4, valeur: null, magasins: [] },
  ];
  const panier = { ...PANIER, lignes };
  const attribue = { ...PANIER, lignes: [{ ...lignes[0], enseigne: "Leclerc" }, lignes[1]] };
  ouvrirCourses({
    "/courses/tournee/commencer": [200, { succes: true, panier }],
    "/courses/panier": [200, panier],
    "/courses/tournee/enseigne": [200, { succes: true, panier: attribue }],
  });
  await attendrePage();
  await basculerLeMagasin();
  expect(await screen.findByRole("img", { name: "8 € au chariot sur 12 € prévus" })).toBeInTheDocument();
  await choisirMagasin("Leclerc");
  await logoRentre();
  await waitFor(() => expect(requetes).toContainEqual({ chemin: "/courses/tournee/enseigne", corps: { enseigne: "Leclerc" } }));
  expect(await screen.findByRole("img", { name: "8 € au chariot sur 12 € prévus" })).toBeInTheDocument();
});

test("mode magasin : le panier remplace le titre, ouvre la tournée ; Terminer la ferme et le titre revient", async () => {
  ouvrirCourses();
  await attendrePage();
  expect(document.querySelector(".courses-titre")).not.toHaveClass("cache");
  await basculerLeMagasin();
  expect(requetes).toContainEqual({ chemin: "/courses/tournee/commencer", corps: {} });
  expect(document.querySelector(".courses-titre")).toHaveClass("cache");
  const panier = await screen.findByRole("img", { name: "8 € au chariot sur 12 € prévus" });
  const carteP = panier.closest(".panier");
  fireEvent.click(carteP);
  fireEvent.click(carteP);
  fireEvent.click(screen.getAllByRole("button", { name: "Terminer les courses" })[0]);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Oui" })));
  expect(requetes).toContainEqual({ chemin: "/courses/tournee/terminer", corps: {} });
  await waitFor(() => expect(document.querySelector(".courses-titre")).not.toHaveClass("cache"));
});

test("hors du magasin, deux touchers sortent les logos sans entrer en mode magasin ; le choix filtre quand même", async () => {
  const courses = [
    { ...COURSES[0], magasins: ["Carrefour"] },
    { ...COURSES[1], magasins: ["Leclerc"] },
    { ...COURSES[2], magasins: [] },
  ];
  ouvrirCourses({}, { courses });
  await attendrePage();
  await choisirMagasin("Carrefour");
  await act(pauseToucher);
  await logoRentre();
  expect(document.body).not.toHaveClass("mode-magasin");
  expect(document.getElementById("toggleMagasin")).toHaveAccessibleName("Passer en mode magasin (Carrefour)");
  expect(carte("Lait")).not.toHaveClass("hidden");
  expect(carte("Riz")).toHaveClass("hidden");
  expect(carte("Puck")).not.toHaveClass("hidden");
  // Entrer en mode magasin garde le magasin choisi.
  await basculerLeMagasin();
  expect(document.body).toHaveClass("mode-magasin");
  expect(document.getElementById("toggleMagasin")).toHaveAccessibleName("Quitter le mode magasin (Carrefour)");
});

test("magasin choisi : le sac compte ses articles, le total et la fourchette de toute la liste suivent en petit", async () => {
  localStorage.setItem("magasinCourses", "Leclerc");
  const courses = [
    { ...COURSES[0], magasins: ["Carrefour"] },
    { ...COURSES[1], magasins: ["Leclerc"] },
    { ...COURSES[2], magasins: [] },
  ];
  ouvrirCourses({
    "/courses/estimation?magasin=Leclerc": [200, { estimation: 9, bas: 7, haut: 11, articles: 2, sansPrix: 0, details: [] }],
  }, { courses });
  await attendrePage();
  expect(document.getElementById("badgeNbCourses")).toHaveTextContent("2");
  const total = document.querySelector("#badgeCoursesContainer .puce-total");
  expect(total).toHaveTextContent("/3");
  expect(total).not.toHaveClass("cache");
  expect(document.getElementById("badgeCoursesContainer")).toHaveClass("magasin-choisi");
  const fourchette = await screen.findByRole("button", { name: "7 € – 11 €" });
  expect(fourchette).toHaveClass("magasin-choisi");
  expect(document.querySelector(".estimation .puce-total")).toHaveTextContent("/24");
  fireEvent.click(fourchette);
  const calcul = screen.getByRole("dialog", { name: "Calcul de l’estimation" });
  expect(within(calcul).getByText("Leclerc · 2 articles")).toBeInTheDocument();
  expect(within(calcul).getByText("14 € – 24 €")).toBeInTheDocument();
});

test("logos sortis : toucher le caddie les range sans changer le mode ni le magasin", async () => {
  ouvrirCourses();
  await attendrePage();
  await basculerLeMagasin();
  const bouton = document.getElementById("toggleMagasin");
  fireEvent.click(bouton);
  fireEvent.click(bouton);
  expect(screen.getByRole("group", { name: "Choisir le magasin" })).toBeInTheDocument();
  await act(pauseToucher);
  fireEvent.click(bouton);
  await act(pauseToucher);
  await logoRentre();
  expect(screen.queryByRole("group", { name: "Choisir le magasin" })).toBeNull();
  expect(document.body).toHaveClass("mode-magasin");
});

test("logos sortis : toucher le magasin déjà choisi le retire", async () => {
  localStorage.setItem("magasinCourses", "Leclerc");
  ouvrirCourses();
  await attendrePage();
  const bouton = document.getElementById("toggleMagasin");
  expect(bouton).toHaveAccessibleName("Passer en mode magasin (Leclerc)");
  await choisirMagasin("Leclerc");
  await logoRentre();
  expect(bouton).toHaveAccessibleName("Passer en mode magasin");
});

test("logos sortis : « Tous » remet tous les magasins, Échap range les logos", async () => {
  localStorage.setItem("magasinCourses", "Leclerc");
  ouvrirCourses();
  await attendrePage();
  const bouton = document.getElementById("toggleMagasin");
  fireEvent.click(bouton);
  fireEvent.click(bouton);
  fireEvent.keyDown(document, { key: "Escape" });
  await logoRentre();
  expect(screen.queryByRole("group", { name: "Choisir le magasin" })).toBeNull();
  expect(bouton).toHaveAccessibleName("Passer en mode magasin (Leclerc)");
  await act(pauseToucher);
  await choisirMagasin("Tous les magasins");
  await logoRentre();
  expect(bouton).toHaveAccessibleName("Passer en mode magasin");
  expect(document.body).not.toHaveClass("mode-magasin");
});

test("mode magasin : un toucher = tous les magasins ; le magasin choisi se combine aux rayons", async () => {
  const courses = [
    { ...COURSES[0], magasins: ["Carrefour"] },
    { ...COURSES[1], magasins: ["Carrefour"] },
    { ...COURSES[2], magasins: ["Leclerc"] },
  ];
  ouvrirCourses({}, { courses });
  await attendrePage();
  fireEvent.click(document.getElementById("toggleMagasin"));
  expect(document.querySelector(".btn-magasin__logo")).toBeNull();
  expect([...document.querySelectorAll(".course-item.hidden")]).toHaveLength(0);
  await new Promise((r) => setTimeout(r, 350));
  await choisirMagasin("Carrefour");
  expect(document.getElementById("courseFiltresMagasin")).toBeTruthy();
  await logoRentre();
  expect(document.body).toHaveClass("mode-magasin");
  expect(document.querySelector(".btn-magasin__logo")).not.toBeNull();
  expect(screen.queryByRole("group", { name: "Choisir le magasin" })).toBeNull();
  fireEvent.click(within(document.getElementById("courseFiltresMagasin")).getByText("Laitiers"));
  expect(carte("Lait")).not.toHaveClass("hidden");
  expect(carte("Riz")).toHaveClass("hidden");
  expect(carte("Puck")).toHaveClass("hidden");
});

test("tri par catégorie : un rayon filtré n'affiche plus son titre", async () => {
  ouvrirCourses();
  await attendrePage();
  choisirTri("Catégorie");
  fireEvent.click(document.getElementById("toggleMagasin"));
  fireEvent.click(within(document.getElementById("courseFiltresMagasin")).getByText("Laitiers"));
  const titres = [...document.querySelectorAll(".course-categorie-entete")].filter((t) => !t.classList.contains("hidden")).map((t) => t.textContent);
  expect(titres).toEqual(["Laitiers"]);
});

test("mode magasin : la liste est relue toutes les 15 s ; un nouvel article d'un autre magasin garde le filtre et fait scintiller le caddie", async () => {
  jest.useFakeTimers();
  const pain = { id: 21, food_id: "pain", nom: "Pain", emoji: "🍞", categorie: "Laitiers", tracking_type: "unite", quantite_stock: null, commentaire: null, photos: [], magasins: ["Leclerc"] };
  let appels = 0;
  ouvrirCourses({}, { courses: COURSES.map((c) => ({ ...c, magasins: ["Carrefour"] })) });
  await act(async () => jest.runOnlyPendingTimers());
  await attendrePage();
  const simule = global.fetch;
  global.fetch = jest.fn((url, o) => {
    if (url === "/api/courses") {
      appels++;
      return Promise.resolve({ status: 200, ok: true, json: async () => ({ courses: [...COURSES.map((c) => ({ ...c, magasins: ["Carrefour"] })), pain], aliments: ALIMENTS, stock: [], presetHebdo: [] }) });
    }
    return simule(url, o);
  });
  fireEvent.click(document.getElementById("toggleMagasin"));
  act(() => jest.advanceTimersByTime(350));
  await choisirMagasin("Carrefour");
  act(() => jest.advanceTimersByTime(600));
  expect(document.querySelector(".btn-magasin__logo")).not.toBeNull();
  await act(async () => jest.advanceTimersByTime(15000));
  expect(appels).toBe(1);
  window.scrollTo = jest.fn();
  act(() => jest.advanceTimersByTime(1800));
  expect(window.scrollTo).toHaveBeenCalled();
  expect(document.querySelector(".btn-magasin.scintille")).not.toBeNull();
  expect(document.querySelector(".btn-magasin__logo")).not.toBeNull();
  expect(carte("Pain")).toHaveClass("hidden");
});

test("ajout d'un article caché par le magasin choisi : la page remonte et le caddie scintille", async () => {
  jest.useFakeTimers();
  localStorage.setItem("magasinCourses", "Carrefour");
  const pain = { id: 21, food_id: "pain", nom: "Pain", emoji: "🍞", categorie: "Laitiers", tracking_type: "unite", quantite_stock: null, commentaire: null, photos: [], magasins: ["Leclerc"] };
  const courses = COURSES.map((c) => ({ ...c, magasins: ["Carrefour"] }));
  ouvrirCourses({ "/courses/ajouter": [200, { succes: true, item: pain, courses: [...courses, pain] }] }, { courses });
  await act(async () => jest.runOnlyPendingTimers());
  await attendrePage();
  window.scrollTo = jest.fn();
  fireEvent.click(document.getElementById("btnToggleAjoutCourse"));
  const champ = document.getElementById("rechercheAlimentCourses");
  fireEvent.change(champ, { target: { value: "Baguette maison" } });
  await act(async () => fireEvent.keyDown(champ, { key: "Enter" }));
  await act(async () => jest.advanceTimersByTime(800));
  expect(window.scrollTo).toHaveBeenCalled();
  expect(document.querySelector(".btn-magasin.scintille")).not.toBeNull();
  expect(document.querySelector(".btn-magasin__logo")).not.toBeNull();
  act(() => jest.advanceTimersByTime(1200));
  expect(document.querySelector(".btn-magasin.scintille")).toBeNull();
});

test("double tap sur + : mode ponctuel, les ajouts partent ponctuels ; double tap pour revenir", async () => {
  ouvrirCourses();
  await attendrePage();
  const bouton = document.getElementById("btnToggleAjoutCourse");
  fireEvent.click(bouton);
  fireEvent.click(bouton);
  expect(bouton).toHaveClass("ponctuel");
  expect(document.getElementById("panneauAjoutCourse")).toHaveClass("ouvert");
  fireEvent.change(document.getElementById("rechercheAlimentCourses"), { target: { value: "pomme" } });
  await act(async () => fireEvent.click(suggestion(/Pomme/)));
  expect(requetes).toEqual([{ chemin: "/courses/ajouter", corps: { idAliment: "pomme", rechercheAliment: null, ponctuel: true } }]);
  fireEvent.click(bouton);
  fireEvent.click(bouton);
  expect(bouton).not.toHaveClass("ponctuel");
});
