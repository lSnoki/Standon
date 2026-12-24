import { Router } from "express";
import pool from "../../db.js";
import { idSchema, formaterZod } from "../validation.js";

const router = Router();

async function libererHoldsExpires() {
    await pool.query(
        "UPDATE spaces SET status = 'available', held_by_account_id = NULL, held_at = NULL, hold_expires_at = NULL " +
        "WHERE status = 'held' AND hold_expires_at IS NOT NULL AND hold_expires_at <= NOW()"
    );
}

router.get("/public/evenements", async (req, res) => {
    try {
        await libererHoldsExpires();
        const [evenements] = await pool.query(
            "SELECT e.*, m.file_url AS venue_file_url, m.default_scale AS venue_default_scale " +
            "FROM event e LEFT JOIN models m ON e.venue_model_id = m.id " +
            "WHERE e.is_hidden = 0 ORDER BY e.starts_at ASC, e.id DESC"
        );
        res.json(evenements);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.get("/public/evenements/:id", async (req, res) => {
    try {
        const parsedId = idSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return res.status(400).json(formaterZod(parsedId.error));
        }

        await libererHoldsExpires();
        const [evenements] = await pool.query(
            "SELECT e.*, m.name AS venue_name, m.file_url AS venue_file_url, m.default_scale AS venue_default_scale " +
            "FROM event e LEFT JOIN models m ON e.venue_model_id = m.id " +
            "WHERE e.id = ? AND e.is_hidden = 0",
            [parsedId.data]
        );
        const evenement = evenements[0];
        if (!evenement) {
            return res.status(404).json({ erreurs: ["Événement introuvable."], champs: {} });
        }

        const [espaces] = await pool.query(
            "SELECT * FROM spaces WHERE event_id = ? ORDER BY code ASC",
            [parsedId.data]
        );
        const [marqueurs] = await pool.query(
            "SELECT * FROM event_markers WHERE event_id = ? ORDER BY id ASC",
            [parsedId.data]
        );
        const [modeles] = await pool.query(
            "SELECT * FROM models WHERE category IN ('prefab', 'custom_stand') ORDER BY id DESC"
        );

        res.json({
            evenement,
            espaces: espaces.map((s) => ({
                ...s,
                hauteur_effective: s.height ?? evenement.max_height,
            })),
            marqueurs,
            modeles,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.get("/public/stands", async (req, res) => {
    try {
        const [stands] = await pool.query(
            "SELECT s.id, s.account_id, s.title, s.layout_json, s.is_valid, s.is_public, s.updated_at, " +
            "GROUP_CONCAT(sp.code ORDER BY sp.code SEPARATOR ', ') AS codes_espaces " +
            "FROM saves s LEFT JOIN save_spaces ss ON s.id = ss.save_id LEFT JOIN spaces sp ON ss.space_id = sp.id " +
            "WHERE s.is_public = 1 AND s.is_valid = 1 GROUP BY s.id ORDER BY s.updated_at DESC"
        );
        res.json(stands);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

export default router;
