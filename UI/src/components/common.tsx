import type { ReactNode } from "react";
import { Box, Check, X } from "lucide-react";
export const money = (c: number) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(c / 100);
export const date = (d?: string | null) => d ? new Date(d.replace(" ", "T")).toLocaleString("en-CA", { dateStyle: "medium" }) : "Not specified";
export const holdDate = (d?: string | null) => d ? new Date(d.replace(" ", "T")).toLocaleString("en-CA", { dateStyle: "medium", timeStyle: "short" }) : "No expiry information";
export const remaining = (d?: string | null) => {
    if (!d)
        return "Expiry unavailable";
    const ms = new Date(d.replace(" ", "T")).getTime() - Date.now();
    if (ms <= 0)
        return "Expired — refresh cart";
    const days = Math.floor(ms / 86400000);
    const hours = Math.floor((ms % 86400000) / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    return `${days}d ${hours}h ${minutes}m remaining`;
};
export const errorText = (e: unknown) => e instanceof Error ? e.message : "An unexpected error occurred.";
export function Notice({ error, notice, clearError, clearNotice }: {
    error: string;
    notice: string;
    clearError: () => void;
    clearNotice: () => void;
}) {
    return <>
    {error && <div className="toast error" role="alert">{error}<button onClick={clearError} aria-label="Dismiss error"><X size={16}/></button></div>}
    {notice && <div className="toast success" role="status"><Check size={16}/>{notice}<button onClick={clearNotice} aria-label="Dismiss message"><X size={16}/></button></div>}
  </>;
}
export function StatePanel({ title, detail, action, children }: {
    title: string;
    detail?: string;
    action?: ReactNode;
    children?: ReactNode;
}) {
    return <div className="empty-state"><Box size={30}/><h3>{title}</h3>{detail && <p>{detail}</p>}{children}{action}</div>;
}
export function FieldError({ items }: {
    items?: string[];
}) {
    return items?.length ? <small className="field-error">{items.join(" ")}</small> : null;
}

