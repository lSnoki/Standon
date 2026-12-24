import { Router } from "express";
import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import pool from "../../db.js";
import { inscriptionSchema, connexionSchema, formaterZod } from "../validation.js";

const router = Router();

const DUREE_JETON = 180 * 60 * 1000;
const jetons = new Map();

export function verifierJeton(req, res, next) {
    const header = req.header("Authorization") || "";
    const [type, jeton] = header.split(" ");
    const session = type === "Bearer" && jeton ? jetons.get(jeton) : undefined;

    if (!session) {
        return res.status(401).json({ erreurs: ["Jeton absent ou invalide."], champs: {} });
    }
    if (session.expiration < Date.now()) {
        jetons.delete(jeton);
        return res.status(401).json({ erreurs: ["Jeton expiré."], champs: {} });
    }

    req.utilisateur = {
        id: session.utilisateurId,
        email: session.email,
        role: session.role,
    };
    req.jeton = jeton;
    next();
}

export function exigerAdmin(req, res, next) {
    if (!req.utilisateur || req.utilisateur.role !== "admin") {
        return res.status(403).json({ erreurs: ["Accès réservé aux administrateurs."], champs: {} });
    }
    next();
}

router.post("/inscription", async (req, res) => {
    try {
        const parsed = inscriptionSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json(formaterZod(parsed.error));
        }

        const email = parsed.data.email.toLowerCase();
        const [existants] = await pool.query("SELECT id FROM account WHERE email = ?", [email]);
        if (existants.length > 0) {
            return res.status(409).json({
                erreurs: ["Cet email est déjà utilisé."],
                champs: { email: ["Cet email est déjà utilisé."] },
            });
        }

        const motDePasseHache = await bcrypt.hash(parsed.data.password, 10);
        const [resultat] = await pool.query(
            "INSERT INTO account (email, password_hash, role) VALUES (?, ?, 'user')",
            [email, motDePasseHache]
        );

        const jeton = randomUUID();
        jetons.set(jeton, {
            utilisateurId: resultat.insertId,
            email,
            role: "user",
            expiration: Date.now() + DUREE_JETON,
        });

        res.status(201).json({
            jeton,
            utilisateur: { id: resultat.insertId, email, role: "user" },
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.post("/connexion", async (req, res) => {
    try {
        const parsed = connexionSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json(formaterZod(parsed.error));
        }

        const email = parsed.data.email.toLowerCase();
        const [comptes] = await pool.query(
            "SELECT id, email, password_hash, role FROM account WHERE email = ?",
            [email]
        );
        const compte = comptes[0];

        const valide = compte && (await bcrypt.compare(parsed.data.password, compte.password_hash));
        if (!valide) {
            return res.status(401).json({ erreurs: ["Email ou mot de passe incorrect."], champs: {} });
        }

        const jeton = randomUUID();
        jetons.set(jeton, {
            utilisateurId: compte.id,
            email: compte.email,
            role: compte.role,
            expiration: Date.now() + DUREE_JETON,
        });

        res.json({
            jeton,
            utilisateur: { id: compte.id, email: compte.email, role: compte.role },
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.post("/deconnexion", verifierJeton, (req, res) => {
    jetons.delete(req.jeton);
    res.status(204).end();
});

export default router;
