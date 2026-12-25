export type User = {
    id: number;
    email: string;
    role: "user" | "admin";
};
export type EventItem = {
    id: number;
    name: string;
    starts_at?: string | null;
    ends_at?: string | null;
    stand_deadline_at?: string | null;
    venue_file_url?: string | null;
    venue_name?: string | null;
    venue_default_scale?: number | string | null;
    max_width: number;
    max_depth: number;
    max_height: number;
};
export type Space = {
    id: number;
    event_id: number;
    code: string;
    kind: "standard" | "corner" | "island" | "premium";
    pos_x: number;
    pos_y: number;
    pos_z: number;
    width: number;
    depth: number;
    height?: number | null;
    price_cents: number;
    status: "available" | "held" | "booked";
    held_by_account_id?: number | null;
    hold_expires_at?: string | null;
};
export type ModelItem = {
    id: number;
    name: string;
    category: string;
    file_url: string;
    default_scale: number;
};
export type Marker = {
    id: number;
    label: string;
    kind: string;
    pos_x: number;
    pos_y: number;
    pos_z: number;
    rotation_y: number;
};
export type EventDetails = {
    evenement: EventItem;
    espaces: Space[];
    marqueurs: Marker[];
    modeles: ModelItem[];
};
export type CartItem = Space & {
    cart_id: number;
    added_at: string;
};

