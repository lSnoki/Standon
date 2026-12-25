import { ArrowLeft, ArrowRight, CalendarDays, Eye } from "lucide-react";
import Viewer from "../Viewer";
import type { CartItem, EventDetails, Space, User } from "../types";
import { date, money, StatePanel } from "../components/common";
type Props = {
    loading: boolean;
    error: string;
    details: EventDetails | null;
    eventId: number | null;
    selected: Space | null;
    setSelected: (space: Space | null) => void;
    cart: CartItem[];
    user: User | null;
    busy: boolean;
    pov: boolean;
    setPov: (value: boolean | ((old: boolean) => boolean)) => void;
    speed: number;
    setSpeed: (value: number) => void;
    eyeHeight: number;
    setEyeHeight: (value: number) => void;
    addSpace: (space: Space) => void;
    go: (path: string) => void;
};
export default function VenuePage({ loading: eventLoading, error: eventError, details, eventId, selected, setSelected, cart, user, busy, pov, setPov, speed, setSpeed, eyeHeight, setEyeHeight, addSpace, go }: Props) {
    return <main className="venue-page">{eventLoading ? <StatePanel title="Loading venue…" detail="Fetching event, spaces, markers and models."/> : eventError ? <StatePanel title={(eventError as string).includes("introuvable") ? "Event not found" : "Venue could not be loaded"} detail={eventError}><button className="outline" onClick={() => go("/events")}>Back to events</button></StatePanel> : details && <><div className="venue-heading"><div><button className="back-link" onClick={() => go("/events")}><ArrowLeft size={15}/> All events</button><h1>{details.evenement.name}</h1><p><CalendarDays size={14}/> {date(details.evenement.starts_at)} <span>·</span> Select a space on the map.</p></div><div className="venue-head-actions"><button className="outline" onClick={() => setPov(v => !v)}><Eye size={16}/>{pov ? "Exit walk mode" : "Walk the venue"}</button><button className="primary" onClick={() => user ? go("/editeur") : go("/connexion")}>Stand editor <ArrowRight size={16}/></button></div></div>
        <div className="workspace"><section className="map-column"><div className="map-topline"><div><span className="live-dot"/> LIVE FLOOR PLAN <span className="map-divider">/</span> {details.espaces.length} SPACES</div><div className="map-tools"><span><Eye size={14}/> Drag to orbit</span><button id="lock-pov" onClick={() => setPov(true)}>POV MODE <ArrowRight size={13}/></button></div></div><div className="map-canvas"><Viewer details={details} selected={selected?.id ?? null} onSelect={setSelected} heldSpaceIds={cart.filter(s => s.event_id === eventId).map(s => s.id)} pov={pov} speed={speed} height={eyeHeight} onPovExit={() => setPov(false)}/></div>
          {pov && <div className="pov-controls"><label>Walk speed <input type="range" min="0.5" max="3" step="0.1" value={speed} onChange={e => setSpeed(+e.target.value)}/> {speed.toFixed(1)} m/s</label><label>Eye height <input type="range" min="1.2" max="2.1" step="0.05" value={eyeHeight} onChange={e => setEyeHeight(+e.target.value)}/> {eyeHeight.toFixed(2)} m</label><span>Use WASD or arrow keys. Estimated walking time is not calculated.</span></div>}</section>
          <aside className="detail-panel"><div className="panel-kicker">SPACE DETAILS</div>{selected ? <><div className="space-code">{selected.code}</div><span className={`status-tag ${selected.status}`}>{selected.status}</span><p className="space-kind">{selected.kind} stand</p><div className="detail-metrics"><div><span>WIDTH</span><b>{selected.width} m</b></div><div><span>DEPTH</span><b>{selected.depth} m</b></div><div><span>HEIGHT</span><b>{selected.height ?? details.evenement.max_height} m</b></div><div><span>AREA</span><b>{(selected.width * selected.depth).toFixed(1)} m²</b></div></div><div className="price-block"><span>Space price</span><b>{money(selected.price_cents)}</b></div>{selected.status === "available" ? <button className="primary full" disabled={busy} onClick={() => void addSpace(selected)}>{busy ? "Please wait…" : "Hold this space · 3 days"} <ArrowRight size={16}/></button> : <p className="muted">{selected.status === "held" ? "This space is currently held." : "This space has been booked."}</p>}<p className="detail-footnote">Use the event space-guide markers to identify the front/aisle. Individual space-facing direction is not stored in the current database schema.</p></> : <StatePanel title="Select a space" detail="Choose a marked space in the venue to see its dimensions and price."/>}</aside></div></>}</main>;
}

