import { Component, type ErrorInfo, type ReactNode } from "react";
export default class ErrorBoundary extends Component<{
    fallback: ReactNode;
    children: ReactNode;
}, {
    failed: boolean;
}> {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    componentDidCatch(error: Error, info: ErrorInfo) { console.error("3D asset rendering failed", error, info); }
    render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

