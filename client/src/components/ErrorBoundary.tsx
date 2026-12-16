import { Component, ReactNode } from "react";
import Mascot from "./Mascot";

// Shows a friendly page instead of a blank screen if a page crashes.
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { console.error("Page crashed:", error); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="fallback">
        <Mascot mood="oops" size={130} />
        <h1>Oops, something broke.</h1>
        <p className="muted">Please reload the page. If it happens again, tell your teacher what you were doing.</p>
        <button className="btn" onClick={() => location.reload()}>Reload page</button>
      </div>
    );
  }
}
