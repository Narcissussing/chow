import { createHash, randomBytes } from "node:crypto";

const JETON = /^[A-Za-z0-9_-]{43}$/;
const DUREE = 60_000;

export function routesConnexionFamille(app, { utilisateurPublic, production, origineCdt }) {
    const origine = origineCdt || (production ? "https://check-da-train.fly.dev" : "http://localhost:3000");
    const retour = new URL("/connexion/retour", origine);
    const codes = new Map();
    const prive = (_req, res, suite) => {
        res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
        suite();
    };

    app.get("/connexion/autoriser", prive, (req, res) => {
        const { state, code_challenge: empreinte } = req.query;
        if (typeof state !== "string" || !JETON.test(state) || typeof empreinte !== "string" || !JETON.test(empreinte)) {
            return res.sendStatus(400);
        }
        if (!req.isAuthenticated()) {
            const demande = "/connexion/autoriser?" + new URLSearchParams({ state, code_challenge: empreinte });
            return res.redirect("/login?retour=" + encodeURIComponent(demande));
        }
        const maintenant = Date.now();
        for (const [code, entree] of codes) if (entree.expire <= maintenant) codes.delete(code);
        if (codes.size >= 256) return res.sendStatus(503);
        const code = randomBytes(32).toString("base64url");
        codes.set(code, { empreinte, utilisateur: utilisateurPublic(req.user), expire: maintenant + DUREE });
        const destination = new URL(retour);
        destination.search = new URLSearchParams({ state, code });
        return res.redirect(destination.href);
    });

    app.post("/api/connexion/echanger", prive, (req, res) => {
        const { code, verificateur } = req.body ?? {};
        const entree = codes.get(code);
        if (!entree || entree.expire <= Date.now() || typeof verificateur !== "string" || !JETON.test(verificateur)) {
            return res.sendStatus(400);
        }
        if (createHash("sha256").update(verificateur).digest("base64url") !== entree.empreinte) {
            return res.sendStatus(400);
        }
        codes.delete(code);
        return res.json({ utilisateur: entree.utilisateur });
    });
}
