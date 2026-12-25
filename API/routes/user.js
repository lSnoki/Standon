import { Router } from "express";
import pool from "../../db.js";
import { verifierJeton } from "./auth.js";
import { idSchema, formaterZod, ajouterPanierSchema, prolongerHoldSchema, sauvegardeStandSchema } from "../validation.js";

const router = Router();

router.get("/panier", verifierJeton, async (req, res) => {
    try {
        await pool.query(
            "UPDATE spaces SET status = 'available', held_by_account_id = NULL, held_at = NULL, hold_expires_at = NULL " +
            "WHERE status = 'held' AND hold_expires_at IS NOT NULL AND hold_expires_at <= NOW()"
        );
        const [articles] = await pool.query(
            "SELECT c.id AS cart_id, c.added_at, s.* " +
            "FROM cart c JOIN spaces s ON s.id = c.space_id " +
            "WHERE c.account_id = ? ORDER BY c.added_at DESC",
            [req.utilisateur.id]
        );
        res.json(articles);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.post("/panier", verifierJeton, async (req, res) => {
    try {
        const parsed = ajouterPanierSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json(formaterZod(parsed.error));
        }

        const spaceId = parsed.data.space_id;
        await pool.query(
            "UPDATE spaces SET status = 'available', held_by_account_id = NULL, held_at = NULL, hold_expires_at = NULL " +
            "WHERE id = ? AND status = 'held' AND hold_expires_at IS NOT NULL AND hold_expires_at <= NOW()",
            [spaceId]
        );

        const [espaces] = await pool.query("SELECT * FROM spaces WHERE id = ?", [spaceId]);
        const espace = espaces[0];
        if (!espace) {
            return res.status(404).json({ erreurs: ["Espace introuvable."], champs: {} });
        }
        if (espace.status === "booked" || (espace.status === "held" && espace.held_by_account_id !== req.utilisateur.id)) {
            return res.status(409).json({ erreurs: ["Cet espace n'est pas disponible."], champs: {} });
        }

        await pool.query(
            "UPDATE spaces SET status = 'held', held_by_account_id = ?, " +
            "held_at = COALESCE(held_at, NOW()), hold_expires_at = COALESCE(hold_expires_at, DATE_ADD(NOW(), INTERVAL 3 DAY)) " +
            "WHERE id = ?",
            [req.utilisateur.id, spaceId]
        );
        await pool.query(
            "INSERT IGNORE INTO cart (account_id, space_id) VALUES (?, ?)",
            [req.utilisateur.id, spaceId]
        );

        res.status(201).json({ space_id: spaceId, status: "held", hold_jours_initial: 3 });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.post("/panier/espaces/:id/prolonger", verifierJeton, async (req, res) => {
    try {
        const parsedId = idSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return res.status(400).json(formaterZod(parsedId.error));
        }

        const parsed = prolongerHoldSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json(formaterZod(parsed.error));
        }

        const [espaces] = await pool.query("SELECT * FROM spaces WHERE id = ?", [parsedId.data]);
        const espace = espaces[0];
        if (!espace) {
            return res.status(404).json({ erreurs: ["Espace introuvable."], champs: {} });
        }
        if (espace.status !== "held" || espace.held_by_account_id !== req.utilisateur.id) {
            return res.status(403).json({ erreurs: ["Vous ne détenez pas la retenue de cet espace."], champs: {} });
        }

        await pool.query(
            "UPDATE spaces SET hold_expires_at = LEAST(DATE_ADD(held_at, INTERVAL 7 DAY), DATE_ADD(COALESCE(hold_expires_at, NOW()), INTERVAL ? DAY)) " +
            "WHERE id = ?",
            [parsed.data.jours_supplementaires, parsedId.data]
        );

        const [maj] = await pool.query("SELECT hold_expires_at FROM spaces WHERE id = ?", [parsedId.data]);
        res.json({ space_id: parsedId.data, hold_expires_at: maj[0].hold_expires_at });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.delete("/panier/espaces/:id", verifierJeton, async (req, res) => {
    try {
        const parsedId = idSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return res.status(400).json(formaterZod(parsedId.error));
        }

        await pool.query("DELETE FROM cart WHERE account_id = ? AND space_id = ?", [req.utilisateur.id, parsedId.data]);
        await pool.query(
            "UPDATE spaces SET status = 'available', held_by_account_id = NULL, held_at = NULL, hold_expires_at = NULL " +
            "WHERE id = ? AND status = 'held' AND held_by_account_id = ?",
            [parsedId.data, req.utilisateur.id]
        );
        res.status(204).end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.post("/panier/espaces/:id/acheter", verifierJeton, async (req, res) => {
    try {
        const parsedId = idSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return res.status(400).json(formaterZod(parsedId.error));
        }

        const [espaces] = await pool.query("SELECT * FROM spaces WHERE id = ?", [parsedId.data]);
        const espace = espaces[0];
        if (!espace) {
            return res.status(404).json({ erreurs: ["Espace introuvable."], champs: {} });
        }
        if (espace.status === "booked") {
            return res.status(409).json({ erreurs: ["Cet espace est déjà acheté."], champs: {} });
        }
        if (espace.status === "held" && espace.held_by_account_id !== req.utilisateur.id) {
            return res.status(403).json({ erreurs: ["Cet espace est retenu par un autre compte."], champs: {} });
        }

        await pool.query(
            "UPDATE spaces SET status = 'booked', booked_by_account_id = ?, booked_at = NOW(), " +
            "held_by_account_id = NULL, held_at = NULL, hold_expires_at = NULL WHERE id = ?",
            [req.utilisateur.id, parsedId.data]
        );
        await pool.query("DELETE FROM cart WHERE space_id = ?", [parsedId.data]);

        res.json({ space_id: parsedId.data, status: "booked" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.get("/stands", verifierJeton, async (req, res) => {
    try {
        const [stands] = await pool.query(
            "SELECT id, title, layout_json, validation_errors_json, is_valid, is_public, updated_at " +
            "FROM saves WHERE account_id = ? ORDER BY updated_at DESC, id DESC",
            [req.utilisateur.id]
        );

        if (stands.length === 0) return res.json([]);

        const placeholders = stands.map(() => "?").join(",");
        const ids = stands.map((stand) => stand.id);
        const [spaces] = await pool.query(
            "SELECT ss.save_id, s.id, s.event_id, s.code, s.width, s.depth " +
            "FROM save_spaces ss JOIN spaces s ON s.id = ss.space_id " +
            `WHERE ss.save_id IN (${placeholders}) ORDER BY s.id`,
            ids
        );

        const spacesByStand = new Map();
        for (const space of spaces) {
            if (!spacesByStand.has(space.save_id)) spacesByStand.set(space.save_id, []);
            spacesByStand.get(space.save_id).push({
                id: space.id,
                event_id: space.event_id,
                code: space.code,
                width: Number(space.width),
                depth: Number(space.depth),
            });
        }

        res.json(stands.map((stand) => {
            const linkedSpaces = spacesByStand.get(stand.id) ?? [];
            return {
                ...stand,
                space_ids: linkedSpaces.map((space) => space.id),
                spaces: linkedSpaces,
            };
        }));
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.post("/stands", verifierJeton, async (req, res) => {
    try {
        const parsed = sauvegardeStandSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json(formaterZod(parsed.error));
        }

        const d = parsed.data;
        const estValide = d.is_valid ? 1 : 0;
        const veutPublic = d.is_public ? 1 : 0;

        if (veutPublic && !estValide) {
            return res.status(400).json({
                erreurs: ["Impossible de publier en public tant que des erreurs de validation existent. Enregistrez en privé pour corriger plus tard."],
                champs: { is_public: ["Doit être désactivé tant que le stand contient des erreurs."] },
            });
        }

        const [resultat] = await pool.query(
            "INSERT INTO saves (account_id, title, layout_json, validation_errors_json, is_valid, is_public) " +
            "VALUES (?, ?, ?, ?, ?, ?)",
            [
                req.utilisateur.id,
                d.title,
                JSON.stringify(d.layout_json ?? {}),
                d.validation_errors_json != null ? JSON.stringify(d.validation_errors_json) : null,
                estValide,
                veutPublic,
            ]
        );

        for (const spaceId of d.space_ids) {
            await pool.query("INSERT IGNORE INTO save_spaces (save_id, space_id) VALUES (?, ?)", [resultat.insertId, spaceId]);
        }

        res.status(201).json({ id: resultat.insertId, is_valid: estValide, is_public: veutPublic });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

router.put("/stands/:id", verifierJeton, async (req, res) => {
    try {
        const parsedId = idSchema.safeParse(req.params.id);
        if (!parsedId.success) {
            return res.status(400).json(formaterZod(parsedId.error));
        }

        const [stands] = await pool.query("SELECT * FROM saves WHERE id = ?", [parsedId.data]);
        const stand = stands[0];
        if (!stand) {
            return res.status(404).json({ erreurs: ["Sauvegarde introuvable."], champs: {} });
        }
        if (stand.account_id !== req.utilisateur.id) {
            return res.status(403).json({ erreurs: ["Cette sauvegarde appartient à un autre utilisateur."], champs: {} });
        }

        const parsed = sauvegardeStandSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json(formaterZod(parsed.error));
        }

        const d = parsed.data;
        const estValide = d.is_valid ? 1 : 0;
        const veutPublic = d.is_public ? 1 : 0;

        if (veutPublic && !estValide) {
            return res.status(400).json({
                erreurs: ["Impossible de passer en public avec des erreurs de validation : la version publique n'est pas mise à jour."],
                champs: { is_public: ["Impossible de publier tant que is_valid est faux."] },
            });
        }

        await pool.query(
            "UPDATE saves SET title = ?, layout_json = ?, validation_errors_json = ?, is_valid = ?, is_public = ? WHERE id = ?",
            [
                d.title,
                JSON.stringify(d.layout_json ?? {}),
                d.validation_errors_json != null ? JSON.stringify(d.validation_errors_json) : null,
                estValide,
                veutPublic,
                parsedId.data,
            ]
        );

        await pool.query("DELETE FROM save_spaces WHERE save_id = ?", [parsedId.data]);
        for (const spaceId of d.space_ids) {
            await pool.query("INSERT IGNORE INTO save_spaces (save_id, space_id) VALUES (?, ?)", [parsedId.data, spaceId]);
        }

        res.status(204).end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreurs: ["Erreur interne du serveur"], champs: {} });
    }
});

export default router;
