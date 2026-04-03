import Link from "next/link";
import DashboardClient from "../../components/dashboard-client";

export const metadata = {
  title: "Optimal Zero Dashboard"
};

export default function DashboardPage() {
  return (
    <div className="site-shell">
      <header className="topbar">
        <Link className="brand" href="/">
          <span className="brand-mark">OZ</span>
          <span className="brand-copy">
            <span className="brand-title">Optimal Zero</span>
            <span className="brand-subtitle">Help you find the best zero from a statistics view.</span>
          </span>
        </Link>
        <nav className="nav">
          <Link className="active" href="/dashboard">
            Dashboard
          </Link>
          <Link href="/theory">Theory</Link>
        </nav>
      </header>

      <DashboardClient />
    </div>
  );
}
