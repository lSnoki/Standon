export function getJeton() {
    return sessionStorage.getItem("jeton");
}

export function setJeton(jeton) {
    sessionStorage.setItem("jeton", jeton);
}

export function effacerJeton() {
    sessionStorage.removeItem("jeton");
    sessionStorage.removeItem("utilisateur");
}

async function appeler(route, methode = "GET", body = undefined) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (getJeton()) headers["Authorization"] = "Bearer " + getJeton();

    let reponse;
    try {
        reponse = await fetch(URL_API + route, {
            method: methode,
            headers: headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    } catch {
        throw new Error("Impossible de joindre l'API.");
    }

    if (reponse.status === 204) return null;

    const donnees = await reponse.json().catch(() => null);
    if (!reponse.ok) {
        const msg = Array.isArray(donnees?.erreurs)
            ? donnees.erreurs.join(" ")
            : "Erreur inconnue.";
        const err = new Error(msg);
        err.champs = donnees?.champs ?? {};
        throw err;
    }
    return donnees;
}

// Auth
export async function inscription(email, password) {
    const donnees = await appeler("/inscription", "POST", { email, password });
    setJeton(donnees.jeton);
    sessionStorage.setItem("utilisateur", JSON.stringify(donnees.utilisateur));
    return donnees;
}

export async function connexion(email, password) {
    const donnees = await appeler("/connexion", "POST", { email, password });
    setJeton(donnees.jeton);
    sessionStorage.setItem("utilisateur", JSON.stringify(donnees.utilisateur));
    return donnees;
}

export async function deconnexion() {
    try {
        if (getJeton()) await appeler("/deconnexion", "POST");
    } finally {
        effacerJeton();
    }
}

// Public
export function getEvenementsPublics() {
    return appeler("/public/evenements", "GET");
}

export function getDetailsEvenementPublic(id) {
    return appeler(`/public/evenements/${id}`, "GET");
}

export function getStandsPublics() {
    return appeler("/public/stands", "GET");
}

// Admin
export function adminCreerEvenement(payload) {
    return appeler("/admin/evenements", "POST", payload);
}

export function adminAjouterModele(payload) {
    return appeler("/admin/modeles", "POST", payload);
}

export function adminAjouterEspace(eventId, payload) {
    return appeler(`/admin/evenements/${eventId}/espaces`, "POST", payload);
}

export function adminModifierEspace(spaceId, payload) {
    return appeler(`/admin/espaces/${spaceId}`, "PUT", payload);
}

export function adminSupprimerEspace(spaceId) {
    return appeler(`/admin/espaces/${spaceId}`, "DELETE");
}

export function adminAjouterMarqueur(eventId, payload) {
    return appeler(`/admin/evenements/${eventId}/marqueurs`, "POST", payload);
}

export function adminLibererEspace(spaceId) {
    return appeler(`/admin/espaces/${spaceId}/liberer`, "POST");
}

// User (Panier & Stands)
export function getPanier() {
    return appeler("/panier", "GET");
}

export function ajouterAuPanier(space_id) {
    return appeler("/panier", "POST", { space_id });
}

export function prolongerHoldEspace(spaceId, jours_supplementaires = 4) {
    return appeler(`/panier/espaces/${spaceId}/prolonger`, "POST", { jours_supplementaires });
}

export function retirerDuPanier(spaceId) {
    return appeler(`/panier/espaces/${spaceId}`, "DELETE");
}

export function acheterEspace(spaceId) {
    return appeler(`/panier/espaces/${spaceId}/acheter`, "POST");
}

export function creerStand(payload) {
    return appeler("/stands", "POST", payload);
}

export function modifierStand(standId, payload) {
    return appeler(`/stands/${standId}`, "PUT", payload);
}
