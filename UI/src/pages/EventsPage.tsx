import { ArrowRight, Box, Building2, CalendarDays, MapPin } from "lucide-react";
import type { EventItem } from "../types";
import { date, StatePanel } from "../components/common";
type Props = {
    events: EventItem[];
    loading: boolean;
    error: string;
    loadEvents: () => void;
    go: (path: string) => void;
};
export default function EventsPage({ events, loading: eventsLoading, error: eventsError, loadEvents, go }: Props) {
    return <main className="page"><section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line"/> THE EXHIBITOR SPACE PLATFORM</div><h1>Your next big<br /><em>space starts here.</em></h1><p>Explore real event floor plans, reserve a space and prepare your stand.</p><button className="primary" onClick={() => document.getElementById("events")?.scrollIntoView({ behavior: "smooth" })}>Explore events <ArrowRight size={17}/></button><div className="hero-stats"><div><b>{eventsLoading ? "—" : events.length.toString().padStart(2, "0")}</b><span>Published events</span></div><i /><div><b>3D</b><span>Venue previews</span></div></div></div><div className="hero-art"><div className="art-glow"/><div className="art-grid"/><div className="art-floor"><div className="floor-label">VENUE EXPLORER</div><div className="art-axis">LIVE DATA FROM STANDON API</div></div></div></section>
      <section id="events" className="events-section"><div className="section-heading"><div><div className="eyebrow">FIND YOUR EVENT</div><h2>Published exhibitions</h2><p>Events are loaded directly from your database.</p></div></div>
        {eventsLoading ? <StatePanel title="Loading events…" detail="Fetching published events from the API."/> : eventsError ? <StatePanel title="Events could not be loaded" detail={eventsError}><button className="outline" onClick={() => void loadEvents()}>Retry</button></StatePanel> : events.length === 0 ? <StatePanel title="No published events" detail="There are currently no visible events in the database."/> : <div className="event-grid">{events.map((ev, i) => <article className="event-card" key={ev.id}><div className={`event-cover cover-${i % 3}`}><div className="cover-top"><span>EVENT / {ev.id}</span><span className="cover-icon"><Building2 size={19}/></span></div><div className="cover-art"><div className="cover-hall"/><div className="cover-hall second"/></div><span className="cover-bottom">VENUE FLOOR PLAN</span></div><div className="event-info"><div className="event-date"><CalendarDays size={14}/>{date(ev.starts_at)}</div><h3>{ev.name}</h3><div className="event-meta"><span><MapPin size={14}/> {ev.max_width} × {ev.max_depth} m max space</span><span><Box size={14}/> {ev.max_height} m height</span></div><button className="outline full" onClick={() => go(`/events/${ev.id}`)}>Explore 3D venue <ArrowRight size={16}/></button></div></article>)}</div>}
      </section></main>;
}

