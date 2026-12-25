import { ArrowRight, Clock3, Trash2 } from "lucide-react";
import type { CartItem, User } from "../types";
import { holdDate, money, remaining, StatePanel } from "../components/common";
type Props = {
    user: User | null;
    cart: CartItem[];
    loading: boolean;
    error: string;
    busy: boolean;
    loadCart: () => void;
    go: (path: string) => void;
    extendSpace: (space: CartItem) => void;
    removeSpace: (space: CartItem) => void;
    buySpace: (space: CartItem) => void;
};
export default function CartPage({ user, cart, loading: cartLoading, error: cartError, busy, loadCart, go, extendSpace, removeSpace, buySpace }: Props) {
    return <main className="page"><div className="section-heading"><div><div className="eyebrow">YOUR RESERVATIONS</div><h1>Cart & held spaces</h1><p>Holds expire automatically. You can extend an eligible hold up to seven days total.</p></div></div>{!user ? <StatePanel title="Sign in required" detail="Sign in to view and manage your held spaces."><button className="primary" onClick={() => go("/connexion")}>Sign in</button></StatePanel> : cartLoading ? <StatePanel title="Loading your cart…"/> : cartError ? <StatePanel title="Cart could not be loaded" detail={cartError}><button className="outline" onClick={() => void loadCart()}>Retry</button></StatePanel> : cart.length === 0 ? <StatePanel title="Your cart is empty" detail="Explore an event and hold an available space to get started."><button className="primary" onClick={() => go("/events")}>Browse events</button></StatePanel> : <><div className="cart-list">{cart.map(s => <article className="cart-row" key={s.id}><div className="cart-space"><b>{s.code}</b><span>Event #{s.event_id} · {s.width} × {s.depth} m</span><span><Clock3 size={13}/> {remaining(s.hold_expires_at)} · until {holdDate(s.hold_expires_at)}</span></div><strong>{money(s.price_cents)}</strong><div className="cart-row-actions"><button className="outline" disabled={busy || s.status !== "held" || s.held_by_account_id !== user?.id} onClick={() => void extendSpace(s)}>Extend hold (+ up to 4 days)</button><button className="outline" disabled={busy} onClick={() => void removeSpace(s)}><Trash2 size={14}/> Remove</button><button className="primary" disabled={busy || s.status !== "held" || s.held_by_account_id !== user?.id} onClick={() => void buySpace(s)}>Purchase</button></div></article>)}</div><div className="cart-total"><span>Total reservation value</span><b>{money(cart.reduce((n, s) => n + s.price_cents, 0))}</b></div><p className="muted">Purchase marks the space as booked in the current API; no payment gateway is connected.</p><button className="primary" onClick={() => go("/editeur")}>Open stand editor <ArrowRight size={16}/></button></>}</main>;
}

