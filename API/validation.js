import { z } from "zod";

export const idSchema = z.coerce.number().int().positive("ID invalide.");

export function formaterZod(parsedError) {
    return {
        erreurs: parsedError.issues.map((issue) => issue.message),
        champs: parsedError.flatten().fieldErrors,
    };
}

export const inscriptionSchema = z.object({
    email: z.string({ invalid_type_error: "L'email est obligatoire." })
        .trim()
        .email("Adresse email invalide.")
        .max(180, "180 caractères maximum."),
    password: z.string({ invalid_type_error: "Le mot de passe est obligatoire." })
        .min(6, "Le mot de passe doit contenir au moins 6 caractères.")
        .max(128, "128 caractères maximum."),
});

export const connexionSchema = z.object({
    email: z.string({ invalid_type_error: "L'email est obligatoire." })
        .trim()
        .min(1, "L'email est obligatoire."),
    password: z.string({ invalid_type_error: "Le mot de passe est obligatoire." })
        .min(1, "Le mot de passe est obligatoire."),
});

export const evenementSchema = z.object({
    name: z.string({ invalid_type_error: "Le nom est obligatoire." }).trim().min(1, "Le nom est obligatoire.").max(150),
    venue_model_id: z.number().int().positive().nullable().optional(),
    starts_at: z.string().nullable().optional(),
    ends_at: z.string().nullable().optional(),
    stand_deadline_at: z.string().nullable().optional(),
    max_width: z.number({ invalid_type_error: "Largeur max invalide." }).positive("La largeur max doit être > 0.").default(10.0),
    max_depth: z.number({ invalid_type_error: "Profondeur max invalide." }).positive("La profondeur max doit être > 0.").default(10.0),
    max_height: z.number({ invalid_type_error: "Hauteur max invalide." }).positive("La hauteur max (toit) doit être > 0.").default(4.0),
    space_gap: z.number({ invalid_type_error: "Écart invalide." }).min(0, "L'écart doit être >= 0.").default(0.0),
    separation_mode: z.enum(["none", "aisle", "buffer"]).default("none"),
    is_hidden: z.boolean().or(z.number().int().min(0).max(1)).default(0),
});

export const modeleSchema = z.object({
    name: z.string({ invalid_type_error: "Le nom est obligatoire." }).trim().min(1, "Le nom est obligatoire.").max(150),
    category: z.enum(["venue", "prefab", "custom_stand"]).default("prefab"),
    file_url: z.string({ invalid_type_error: "L'URL est obligatoire." }).trim().min(1, "L'URL est obligatoire.").max(500),
    default_scale: z.number({ invalid_type_error: "Échelle invalide." }).positive("L'échelle doit être > 0.").default(1.0),
});

export const espaceSchema = z.object({
    code: z.string({ invalid_type_error: "Le code est obligatoire." }).trim().min(1, "Le code est obligatoire.").max(40),
    kind: z.enum(["standard", "corner", "island", "premium"]).default("standard"),
    pos_x: z.number({ invalid_type_error: "pos_x doit être un nombre." }),
    pos_y: z.number({ invalid_type_error: "pos_y doit être un nombre." }).default(0),
    pos_z: z.number({ invalid_type_error: "pos_z doit être un nombre." }),
    width: z.number({ invalid_type_error: "Largeur invalide." }).positive("La largeur doit être > 0."),
    depth: z.number({ invalid_type_error: "Profondeur invalide." }).positive("La profondeur doit être > 0."),
    height: z.number({ invalid_type_error: "Hauteur invalide." }).positive("La hauteur doit être > 0.").nullable().optional(),
    price_cents: z.number({ invalid_type_error: "Prix invalide." }).int("Le prix doit être un entier.").min(0, "Le prix doit être >= 0."),
});

export const marqueurSchema = z.object({
    label: z.string({ invalid_type_error: "Le libellé est obligatoire." }).trim().min(1, "Le libellé est obligatoire.").max(120),
    kind: z.enum(["start_point", "sign", "aisle", "space_guide"]).default("sign"),
    pos_x: z.number({ invalid_type_error: "pos_x doit être un nombre." }),
    pos_y: z.number({ invalid_type_error: "pos_y doit être un nombre." }).default(0),
    pos_z: z.number({ invalid_type_error: "pos_z doit être un nombre." }),
    rotation_y: z.number({ invalid_type_error: "rotation_y doit être un nombre." }).default(0),
});

export const ajouterPanierSchema = z.object({
    space_id: z.coerce.number({ invalid_type_error: "space_id invalide." }).int().positive("space_id invalide."),
});

export const prolongerHoldSchema = z.object({
    jours_supplementaires: z.coerce
        .number({ invalid_type_error: "Nombre de jours invalide." })
        .int("Doit être un entier.")
        .min(1, "Minimum 1 jour.")
        .max(4, "Maximum +4 jours (7 jours max au total).")
        .default(4),
});

export const sauvegardeStandSchema = z.object({
    title: z.string().trim().min(1, "Titre requis.").max(140).default("Draft Stand"),
    space_ids: z.array(z.coerce.number().int().positive()).min(1, "Au moins un espace est requis."),
    layout_json: z.unknown(),
    validation_errors_json: z.unknown().nullable().optional(),
    is_valid: z.boolean().or(z.number().int().min(0).max(1)).default(0),
    is_public: z.boolean().or(z.number().int().min(0).max(1)).default(0),
});
