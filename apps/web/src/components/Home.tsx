import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div className="dashboard-brand">
          <div className="brand-mark" aria-hidden="true">
            RI
          </div>
          <div>
            <p className="eyebrow">Resume Intelligence</p>
            <h1 id="dashboard-title">Dashboard</h1>
          </div>
        </div>
        <nav className="dashboard-nav" aria-label="Main navigation">
          <span className="dashboard-nav-current" aria-current="page">
            Dashboard
          </span>
          <Link to="/resumes">Resume list</Link>
        </nav>
      </header>

      <section
        className="dashboard-content"
        aria-labelledby="dashboard-content-title"
      >
        <div className="dashboard-section-heading">
          <div>
            <h2 id="dashboard-content-title">Overview</h2>
          </div>
          <Link className="dashboard-action" to="/resumes">
            View all resumes <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="dashboard-insights" aria-label="Dashboard insights">
          <p>Insights and charts coming soon</p>
        </div>
      </section>
    </main>
  );
}
