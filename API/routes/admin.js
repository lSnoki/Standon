import { Router } from "express";
import pool from "../../db.js";
import { verifierJeton, exigerAdmin } from "./auth.js";
import { idSchema, formaterZod, evenementSchema, modeleSchema, espaceSchema, marqueurSchema } from "../validation.js";

const router = Router();

router.post("/admin/evenements", verifierJeton, exigerAdmin, async (req, res) => {
    try {
        const parsed = evenementSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json(formaterZod(parsed.error));
        }

        const d = parsed.data;
        const [resultat] = await pool.query(
            "INSERT INTO event (name, venue_model_id, starts_at, ends_at, stand_deadline_at, max_width, max_depth, max_height, space_gap, separation_mode, is_hidden) " +
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
                d.name, d.venue_model_id ?? null, d.starts_at ?? null, d.ends_at ?? null,
                d.stand_deadline_at ?? null, d.max_width, d.max_depth, d.max_height,
                d.space_gap, d.separation_mode, d.is_hidden ? 1 : 0,
            ]
        );
        res.status(201).json({ id: resultat.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.post("/admin/modeles", verifierJeton, exigerAdmin, async (req, res) => {
    try {
        const parsed = modeleSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json(formaterZod(parsed.error));
        }

        const d = parsed.data;
        const [resultat] = await pool.query(
            "INSERT INTO models (uploaded_by, name, category, file_url, default_scale) VALUES (?, ?, ?, ?, ?)",
            [req.utilisateur.id, d.name, d.category, d.file_url, d.default_scale]
        );
        res.status(201).json({ id: resultat.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.post("/admin/evenements/:id/espaces", verifierJeton, exigerAdmin, async (req, res) => {
    try {
        const parsedId = idSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return res.status(400).json(formaterZod(parsedId.error));
        }

        const [evenements] = await pool.query("SELECT id FROM event WHERE id = ?", [parsedId.data]);
        if (evenements.length === 0) {
            return res.status(404).json({ erreurs: ["Événement introuvable."], champs: {} });
        }

        const parsed = espaceSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json(formaterZod(parsed.error));
        }

        const d = parsed.data;
        const [resultat] = await pool.query(
            "INSERT INTO spaces (event_id, code, kind, pos_x, pos_y, pos_z, width, depth, height, price_cents, status) " +
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available')",
            [parsedId.data, d.code, d.kind, d.pos_x, d.pos_y, d.pos_z, d.width, d.depth, d.height ?? null, d.price_cents]
        );
        res.status(201).json({ id: resultat.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.put("/admin/espaces/:id", verifierJeton, exigerAdmin, async (req, res) => {
    try {
        const parsedId = idSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return res.status(400).json(formaterZod(parsedId.error));
        }

        const [espaces] = await pool.query("SELECT id FROM spaces WHERE id = ?", [parsedId.data]);
        if (espaces.length === 0) {
            return res.status(404).json({ erreurs: ["Espace introuvable."], champs: {} });
        }

        const parsed = espaceSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json(formaterZod(parsed.error));
        }

        const d = parsed.data;
        await pool.query(
            "UPDATE spaces SET code = ?, kind = ?, pos_x = ?, pos_y = ?, pos_z = ?, width = ?, depth = ?, height = ?, price_cents = ? WHERE id = ?",
            [d.code, d.kind, d.pos_x, d.pos_y, d.pos_z, d.width, d.depth, d.height ?? null, d.price_cents, parsedId.data]
        );
        res.status(204).end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.delete("/admin/espaces/:id", verifierJeton, exigerAdmin, async (req, res) => {
    try {
        const parsedId = idSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return res.status(400).json(formaterZod(parsedId.error));
        }

        const [espaces] = await pool.query("SELECT id FROM spaces WHERE id = ?", [parsedId.data]);
        if (espaces.length === 0) {
            return res.status(404).json({ erreurs: ["Espace introuvable."], champs: {} });
        }

        await pool.query("DELETE FROM spaces WHERE id = ?", [parsedId.data]);
        res.status(204).end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.post("/admin/evenements/:id/marqueurs", verifierJeton, exigerAdmin, async (req, res) => {
    try {
        const parsedId = idSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return res.status(400).json(formaterZod(parsedId.error));
        }

        const [evenements] = await pool.query("SELECT id FROM event WHERE id = ?", [parsedId.data]);
        if (evenements.length === 0) {
            return res.status(404).json({ erreurs: ["Événement introuvable."], champs: {} });
        }

        const parsed = marqueurSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json(formaterZod(parsed.error));
        }

        const d = parsed.data;
        const [resultat] = await pool.query(
            "INSERT INTO event_markers (event_id, label, kind, pos_x, pos_y, pos_z, rotation_y) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [parsedId.data, d.label, d.kind, d.pos_x, d.pos_y, d.pos_z, d.rotation_y]
        );
        res.status(201).json({ id: resultat.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.post("/admin/espaces/:id/liberer", verifierJeton, exigerAdmin, async (req, res) => {
    try {
        const parsedId = idSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return res.status(400).json(formaterZod(parsedId.error));
        }

        const [espaces] = await pool.query("SELECT id FROM spaces WHERE id = ?", [parsedId.data]);
        if (espaces.length === 0) {
            return res.status(404).json({ erreurs: ["Espace introuvable."], champs: {} });
        }

        await pool.query(
            "UPDATE spaces SET status = 'available', held_by_account_id = NULL, held_at = NULL, hold_expires_at = NULL WHERE id = ?",
            [parsedId.data]
        );
        res.status(204).end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

export default router;
