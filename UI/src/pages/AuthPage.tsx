import { ArrowLeft, ArrowRight } from "lucide-react";
import type { FormEvent } from "react";
import { FieldError } from "../components/common";
type Props = {
    page: "login" | "register";
    authSubmit: (event: FormEvent<HTMLFormElement>) => void;
    authErrors: Record<string, string[]>;
    busy: boolean;
    go: (path: string) => void;
    clearAuthErrors: () => void;
};
export default function AuthPage({ page, authSubmit, authErrors, busy, go, clearAuthErrors }: Props) {
    return <main className="auth-page"><div className="auth-art"><div className="auth-art-content"><span className="eyebrow">MAKE ROOM FOR WHAT'S NEXT</span><h1>Every great<br /><em>idea needs a space.</em></h1><p>Explore venues, reserve your space and design your stand.</p><div className="auth-art-grid"><span /><span /><span /><span /><span /><span /></div></div></div><div className="auth-form-side"><div className="auth-form"><button className="back-link" onClick={() => go("/events")}><ArrowLeft size={15}/> Back to events</button><div className="eyebrow">{page === "login" ? "WELCOME BACK" : "JOIN STANDON"}</div><h2>{page === "login" ? "Sign in to your account" : "Create your account"}</h2><p>{page === "login" ? "Access your reservations and stand designs." : "Create an exhibitor account to reserve spaces."}</p><form onSubmit={authSubmit}><label>Email address<input type="email" name="email" required autoComplete="email" placeholder="you@company.com"/></label><FieldError items={authErrors.email}/><label>Password<input type="password" name="password" required minLength={page === "register" ? 6 : 1} autoComplete={page === "login" ? "current-password" : "new-password"} placeholder={page === "register" ? "At least 6 characters" : "Your password"}/></label><FieldError items={authErrors.password}/><button className="primary full" disabled={busy}>{busy ? "Please wait…" : page === "login" ? "Sign in" : "Create account"} <ArrowRight size={16}/></button></form><div className="auth-switch">{page === "login" ? "New to Standon?" : "Already registered?"} <button onClick={() => { clearAuthErrors(); go(page === "login" ? "/inscription" : "/connexion"); }}>{page === "login" ? "Create an account" : "Sign in"}</button></div><div className="auth-secure"><span /> Admin accounts are provisioned by the administrator</div></div></div></main>;
}

