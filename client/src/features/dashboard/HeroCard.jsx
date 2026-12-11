import { Link } from "react-router-dom";
import { BarChart3, Bird } from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";

export default function HeroCard() {
  const { canRead } = useAuth();
  return (
    <section className="dashboard-hero">
      <div className="dashboard-hero-copy">
        <span className="hero-kicker">
          <span className="live-dot" /> FARM OVERVIEW
        </span>
        <h2>
          Healthy flocks.
          <br />
          <em>Better returns.</em>
        </h2>
        <p>Your farm at a glance — production, flock health and daily operations in one place.</p>
        {canRead("analysis") && (
          <Link className="hero-action" to="/analysis">
            Explore farm insights <BarChart3 size={17} />
          </Link>
        )}
      </div>
      <div className="hero-photo-caption">
        <span className="caption-mark">
          <Bird size={16} />
        </span>
        <span>
          <strong>Layer house</strong>
          <small>ISA Brown &amp; White Layers</small>
        </span>
      </div>
    </section>
  );
}
