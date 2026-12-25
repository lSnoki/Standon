import { Box } from "lucide-react";
import type { PublicStand } from "../api";
import { date, StatePanel } from "../components/common";
type Props = {
    stands: PublicStand[];
    loading: boolean;
    error: string;
    onRetry: () => void;
};
export default function StandsPage({ stands, loading: standsLoading, error: standsError, onRetry }: Props) {
    return <main className="page"><div className="section-heading"><div><div className="eyebrow">COMMUNITY GALLERY</div><h1>Public stand showcase</h1><p>Only valid public stands returned by your API appear here.</p></div></div>{standsLoading ? <StatePanel title="Loading public stands…"/> : standsError ? <StatePanel title="Public stands unavailable" detail={standsError}><button className="outline" onClick={onRetry}>Retry</button></StatePanel> : stands.length === 0 ? <StatePanel title="No public stands yet" detail="No valid public stand designs have been published."/> : <div className="event-grid">{stands.map(s => <article className="event-card stand-card" key={s.id}><div className="event-cover"><div className="cover-top"><span>PUBLIC STAND / {s.id}</span><span className="cover-icon"><Box size={19}/></span></div><div className="cover-art"><div className="cover-hall"/></div></div><div className="event-info"><h3>{s.title}</h3><div className="event-meta"><span>Spaces: {s.codes_espaces || "Not associated"}</span></div><small>Updated {date(s.updated_at)}</small></div></article>)}</div>}</main>;
}

