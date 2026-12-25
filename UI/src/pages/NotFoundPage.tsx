import { ArrowRight } from "lucide-react";
import { StatePanel } from "../components/common";
export default function NotFoundPage({ go }: {
    go: (path: string) => void;
}) {
    return <main className="page"><StatePanel title="404 — Page not found" detail="The page you requested does not exist or its address has changed."><button className="primary" onClick={() => go("/events")}>Back to events <ArrowRight size={15}/></button></StatePanel></main>;
}

