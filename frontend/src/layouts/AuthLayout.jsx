import { OpsDeskLogo } from '../components/ui/Icons.jsx';
import '../styles/auth.css';

export function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <main className="auth-shell">
      <div className="auth-container">
        <div className="auth-brand-header">
          <OpsDeskLogo size={32} />
          <span className="auth-brand-name">OpsDesk</span>
        </div>

        <section className="auth-card" aria-labelledby="auth-page-title">
          <header className="auth-card-header">
            <h1 id="auth-page-title" className="auth-card-title">
              {title}
            </h1>
            {subtitle ? <p className="auth-card-subtitle">{subtitle}</p> : null}
          </header>

          {children}

          {footer ? <footer className="auth-card-footer">{footer}</footer> : null}
        </section>
      </div>
    </main>
  );
}
