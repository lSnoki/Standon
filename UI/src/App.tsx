import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Box, LogOut, ShoppingCart } from "lucide-react";
import { api, clearSession, storedUser, type ApiError, type PublicStand } from "./api";
import type { CartItem, EventDetails, EventItem, Space, User } from "./types";
import { errorText, holdDate, Notice, StatePanel } from "./components/common";
import EditorPage from "./pages/EditorPage";
import AdminPage from "./pages/AdminPage";
import EventsPage from "./pages/EventsPage";
import VenuePage from "./pages/VenuePage";
import StandsPage from "./pages/StandsPage";
import AuthPage from "./pages/AuthPage";
import CartPage from "./pages/CartPage";
import NotFoundPage from "./pages/NotFoundPage";
function usePath() {
    const [path, setPath] = useState(window.location.pathname);
    useEffect(() => { const fn = () => setPath(window.location.pathname); window.addEventListener("popstate", fn); return () => window.removeEventListener("popstate", fn); }, []);
    const go = useCallback((to: string) => { window.history.pushState({}, "", to); setPath(to); window.scrollTo(0, 0); }, []);
    return [path, go] as const;
}
export default function App() {
    const [path, go] = usePath();
    const [user, setUser] = useState<User | null>(storedUser());
    const [events, setEvents] = useState<EventItem[]>([]);
    const [eventsLoading, setEventsLoading] = useState(true);
    const [eventsError, setEventsError] = useState("");
    const [details, setDetails] = useState<EventDetails | null>(null);
    const [eventLoading, setEventLoading] = useState(false);
    const [eventError, setEventError] = useState("");
    const [cart, setCart] = useState<CartItem[]>([]);
    const [cartLoading, setCartLoading] = useState(false);
    const [cartError, setCartError] = useState("");
    const [stands, setStands] = useState<PublicStand[]>([]);
    const [standsLoading, setStandsLoading] = useState(false);
    const [standsError, setStandsError] = useState("");
    const [selected, setSelected] = useState<Space | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [pov, setPov] = useState(false);
    const [speed, setSpeed] = useState(1.4);
    const [eyeHeight, setEyeHeight] = useState(1.7);
    const [authErrors, setAuthErrors] = useState<Record<string, string[]>>({});
    const eventMatch = path.match(/^\/events\/(\d+)\/?$/);
    const eventId = eventMatch ? Number(eventMatch[1]) : null;
    const page = path === "/" || path === "/events" ? "events" : eventId ? "event" : path === "/stands" ? "stands" : path === "/connexion" ? "login" : path === "/inscription" ? "register" : path === "/panier" ? "cart" : path === "/editeur" ? "editor" : path === "/admin" ? "admin" : "404";
    const loadEvents = useCallback(async () => { setEventsLoading(true); setEventsError(""); try {
        setEvents(await api.events());
    }
    catch (e) {
        setEventsError(errorText(e));
    }
    finally {
        setEventsLoading(false);
    } }, []);
    const loadCart = useCallback(async () => { if (!user) {
        setCart([]);
        setCartError("");
        return;
    } setCartLoading(true); setCartError(""); try {
        setCart(await api.cart());
    }
    catch (e) {
        setCartError(errorText(e));
    }
    finally {
        setCartLoading(false);
    } }, [user]);
    const loadEvent = useCallback(async (id: number) => { setEventLoading(true); setEventError(""); setDetails(null); try {
        const d = await api.event(id);
        setDetails(d);
        setSelected(d.espaces[0] ?? null);
    }
    catch (e) {
        setEventError(errorText(e));
    }
    finally {
        setEventLoading(false);
    } }, []);
    useEffect(() => { if (page === "events" || page === "admin")
        void loadEvents(); }, [page, loadEvents]);
    useEffect(() => { if (eventId !== null)
        void loadEvent(eventId);
    else {
        setDetails(null);
        setEventError("");
    } }, [eventId, loadEvent]);
    useEffect(() => { if (user)
        void loadCart();
    else
        setCart([]); }, [user, loadCart]);
    useEffect(() => { if (page === "stands") {
        setStandsLoading(true);
        setStandsError("");
        api.stands().then(setStands).catch(e => setStandsError(errorText(e))).finally(() => setStandsLoading(false));
    } }, [page]);
    const refreshCurrentEvent = async () => { if (eventId !== null)
        await loadEvent(eventId); };
    const addSpace = async (s: Space) => { if (!user) {
        go("/connexion");
        return;
    } setBusy(true); setError(""); try {
        await api.addCart(s.id);
        await loadCart();
        await refreshCurrentEvent();
        setNotice(`${s.code} is held for 3 days.`);
    }
    catch (e) {
        setError(errorText(e));
    }
    finally {
        setBusy(false);
    } };
    const signOut = async () => { try {
        await api.logout();
    }
    catch {
        clearSession();
    } setUser(null); setCart([]); go("/events"); };
    const authSubmit = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setBusy(true); setError(""); setAuthErrors({}); const f = new FormData(e.currentTarget); try {
        const u = page === "login" ? await api.login(String(f.get("email")), String(f.get("password"))) : await api.register(String(f.get("email")), String(f.get("password")));
        setUser(u);
        go(u.role === "admin" ? "/admin" : "/events");
    }
    catch (err) {
        setError(errorText(err));
        setAuthErrors((err as ApiError).champs ?? {});
    }
    finally {
        setBusy(false);
    } };
    const removeSpace = async (s: CartItem) => { setBusy(true); try {
        await api.removeCart(s.id);
        await loadCart();
        await refreshCurrentEvent();
        setNotice(`${s.code} was released.`);
    }
    catch (e) {
        setError(errorText(e));
    }
    finally {
        setBusy(false);
    } };
    const extendSpace = async (s: CartItem) => { setBusy(true); try {
        const r = await api.extendHold(s.id);
        await loadCart();
        setNotice(`${s.code} hold extended until ${holdDate(r.hold_expires_at)}.`);
    }
    catch (e) {
        setError(errorText(e));
    }
    finally {
        setBusy(false);
    } };
    const buySpace = async (s: CartItem) => { if (!window.confirm(`Mark ${s.code} as purchased? The current API does not process payments.`))
        return; setBusy(true); try {
        await api.buy(s.id);
        await loadCart();
        await refreshCurrentEvent();
        setNotice(`${s.code} is now booked.`);
    }
    catch (e) {
        setError(errorText(e));
    }
    finally {
        setBusy(false);
    } };
    return <div className="app-shell">
    <header className="topbar"><button className="brand" onClick={() => go("/events")}><span className="brand-mark"><Box size={19}/></span><span>stand<span className="brand-accent">on</span></span></button>
      <nav className="main-nav"><button className={page === "events" ? "active" : ""} onClick={() => go("/events")}>Events</button><button className={page === "stands" ? "active" : ""} onClick={() => go("/stands")}>Stands showcase</button></nav>
      <div className="top-actions">{user ? <><button className="icon-button cart-trigger" onClick={() => go("/panier")} title="Cart"><ShoppingCart size={18}/><span>{cart.length}</span></button><span className="user-pill"><span className="avatar">{user.email[0].toUpperCase()}</span>{user.email.split("@")[0]}</span>{user.role === "admin" && <button className="admin-link" onClick={() => go("/admin")}>Admin</button>}<button className="icon-button" onClick={signOut} title="Sign out"><LogOut size={18}/></button></> : <><button className="text-button" onClick={() => go("/connexion")}>Sign in</button><button className="primary small" onClick={() => go("/inscription")}>Create account <ArrowRight size={15}/></button></>}</div>
    </header>
    <Notice error={error} notice={notice} clearError={() => setError("")} clearNotice={() => setNotice("")}/>

    {page === "events" && <EventsPage events={events} loading={eventsLoading} error={eventsError} loadEvents={() => void loadEvents()} go={go}/>}

    {page === "event" && <VenuePage loading={eventLoading} error={eventError} details={details} eventId={eventId} selected={selected} setSelected={setSelected} cart={cart} user={user} busy={busy} pov={pov} setPov={setPov} speed={speed} setSpeed={setSpeed} eyeHeight={eyeHeight} setEyeHeight={setEyeHeight} addSpace={addSpace} go={go}/>}

    {page === "stands" && <StandsPage stands={stands} loading={standsLoading} error={standsError} onRetry={() => { setStandsError(""); setStandsLoading(true); api.stands().then(setStands).catch(e => setStandsError(errorText(e))).finally(() => setStandsLoading(false)); }}/>}

    {(page === "login" || page === "register") && <AuthPage page={page as "login" | "register"} authSubmit={authSubmit} authErrors={authErrors} busy={busy} go={go} clearAuthErrors={() => setAuthErrors({})}/>}

    {page === "cart" && <CartPage user={user} cart={cart} loading={cartLoading} error={cartError} busy={busy} loadCart={() => void loadCart()} go={go} extendSpace={extendSpace} removeSpace={removeSpace} buySpace={buySpace}/>}

    {page === "editor" && <EditorPage user={user} cart={cart} go={go} setNotice={setNotice} setError={setError}/>}
    {page === "admin" && (user?.role === "admin" ? <AdminPage events={events} loadEvents={loadEvents} eventsError={eventsError} setNotice={setNotice} setError={setError}/> : <main className="page"><StatePanel title="Administrator access required" detail="This page is restricted to accounts with the admin role."><button className="primary" onClick={() => go(user ? "/events" : "/connexion")}>{user ? "Back to events" : "Sign in"}</button></StatePanel></main>)}
    {page === "404" && <NotFoundPage go={go}/>}
    <footer className="footer"><span>© 2026 STANDON</span><span>EXHIBIT WITH INTENTION.</span><span>Connected to your Standon API</span></footer>
  </div>;
}

