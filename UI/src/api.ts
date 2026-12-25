import type { CartItem, EventDetails, EventItem, Space, User } from "./types";
// The Express API in the supplied project is mounted at /api on port 3000.
const API = "http://localhost:3000/api";
export type ApiError = Error & {
    champs?: Record<string, string[]>;
};
export const token = () => sessionStorage.getItem("jeton");
export const storedUser = (): User | null => {
    try {
        return JSON.parse(sessionStorage.getItem("utilisateur") || "null");
    }
    catch {
        return null;
    }
};
export function clearSession() { sessionStorage.removeItem("jeton"); sessionStorage.removeItem("utilisateur"); }
async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    const headers: Record<string, string> = {};
    if (body !== undefined)
        headers["Content-Type"] = "application/json";
    if (token())
        headers.Authorization = `Bearer ${token()}`;
    let response: Response;
    try {
        response = await fetch(`${API}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    }
    catch {
        throw Object.assign(new Error(`Cannot reach the API at ${API}. Make sure the backend is running.`), { champs: {} });
    }
    if (response.status === 204)
        return null as T;
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        const messages = Array.isArray(data?.erreurs) ? data.erreurs : [`Request failed (${response.status}).`];
        throw Object.assign(new Error(messages.join(" ")), { champs: data?.champs ?? {}, status: response.status }) as ApiError;
    }
    return data as T;
}
export type PublicStand = {
    id: number;
    title: string;
    layout_json: unknown;
    is_valid: number | boolean;
    is_public: number | boolean;
    updated_at: string;
    codes_espaces: string | null;
};
export type SavedStand = {
    id: number;
    title: string;
    layout_json: unknown;
    validation_errors_json: unknown;
    is_valid: number | boolean;
    is_public: number | boolean;
    updated_at: string;
    space_ids: number[];
    spaces: {
        id: number;
        event_id: number;
        code: string;
        width: number;
        depth: number;
    }[];
};
export const api = {
    events: () => request<EventItem[]>("/public/evenements"),
    event: (id: number) => request<EventDetails>(`/public/evenements/${id}`),
    stands: () => request<PublicStand[]>("/public/stands"),
    register: async (email: string, password: string) => {
        const d = await request<{
            jeton: string;
            utilisateur: User;
        }>("/inscription", "POST", { email, password });
        sessionStorage.setItem("jeton", d.jeton);
        sessionStorage.setItem("utilisateur", JSON.stringify(d.utilisateur));
        return d.utilisateur;
    },
    login: async (email: string, password: string) => {
        const d = await request<{
            jeton: string;
            utilisateur: User;
        }>("/connexion", "POST", { email, password });
        sessionStorage.setItem("jeton", d.jeton);
        sessionStorage.setItem("utilisateur", JSON.stringify(d.utilisateur));
        return d.utilisateur;
    },
    logout: () => request<void>("/deconnexion", "POST").finally(clearSession),
    cart: () => request<CartItem[]>("/panier"),
    addCart: (space_id: number) => request("/panier", "POST", { space_id }),
    removeCart: (id: number) => request<void>(`/panier/espaces/${id}`, "DELETE"),
    extendHold: (id: number) => request<{
        hold_expires_at: string;
    }>(`/panier/espaces/${id}/prolonger`, "POST", { jours_supplementaires: 4 }),
    buy: (id: number) => request(`/panier/espaces/${id}/acheter`, "POST"),
    myStands: () => request<SavedStand[]>("/stands"),
    saveStand: (payload: unknown) => request<{
        id: number;
    }>("/stands", "POST", payload),
    updateStand: (id: number, payload: unknown) => request<void>(`/stands/${id}`, "PUT", payload),
    createEvent: (payload: unknown) => request<{
        id: number;
    }>("/admin/evenements", "POST", payload),
    addSpace: (eventId: number, payload: unknown) => request<{
        id: number;
    }>(`/admin/evenements/${eventId}/espaces`, "POST", payload),
    updateSpace: (id: number, payload: unknown) => request<void>(`/admin/espaces/${id}`, "PUT", payload),
    deleteSpace: (id: number) => request<void>(`/admin/espaces/${id}`, "DELETE"),
    addModel: (payload: unknown) => request<{
        id: number;
    }>("/admin/modeles", "POST", payload),
    addMarker: (eventId: number, payload: unknown) => request<{
        id: number;
    }>(`/admin/evenements/${eventId}/marqueurs`, "POST", payload),
    releaseSpace: (id: number) => request<void>(`/admin/espaces/${id}/liberer`, "POST")
};

