import { Link } from "react-router-dom";
import Mascot from "./Mascot";

export default function NotFound() {
  return (
    <div className="fallback">
      <Mascot mood="think" size={120} float />
      <h1>Page not found</h1>
      <p className="muted">This page does not exist yet, or the link is wrong.</p>
      <Link className="btn" to="/">Go to the dashboard</Link>
    </div>
  );
}
