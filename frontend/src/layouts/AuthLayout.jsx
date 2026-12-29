import {
  ActivityIcon,
  LayersIcon,
  OpsDeskLogo,
  ShieldCheckIcon,
} from '../components/ui/Icons.jsx';
import '../styles/auth.css';

const PLATFORM_PILLARS = [
  {
    icon: ActivityIcon,
    title: 'AI-Assisted Incident Triage',
    description:
      'Automatically classify severity, surface root-cause signals, and route incidents to the right resolver group.',
  },
  {
    icon: LayersIcon,
    title: 'Structured Operational Workflows',
    description:
      'Track incident lifecycles from detection through resolution with clear SLA visibility and audit trails.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Enterprise Access Controls',
    description:
      'Designed for engineering, SRE, and IT service teams requiring reliable identity and governance.',
  },
];

export function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="auth-shell">
      <aside className="auth-brand-panel" aria-label="OpsDesk platform overview">
        <div className="auth-brand-top">
          <div className="auth-brand-logo">
            <OpsDeskLogo size={32} />
            <span className="auth-brand-name">OpsDesk</span>
            <span className="auth-brand-badge">Enterprise ITSM</span>
          </div>
        </div>

        <div className="auth-brand-content">
          <p className="auth-brand-eyebrow">IT Incident Management</p>
          <h1 className="auth-brand-headline">
            Resolve critical incidents with clarity and speed.
          </h1>
          <p className="auth-brand-description">
            Centralize service disruptions, coordinate response teams, and
            accelerate root-cause analysis from one unified workspace.
          </p>

          <ul className="auth-pillars">
            {PLATFORM_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <li key={pillar.title} className="auth-pillar-item">
                  <span className="auth-pillar-icon">
                    <Icon size={18} />
                  </span>
                  <div>
                    <h2 className="auth-pillar-title">{pillar.title}</h2>
                    <p className="auth-pillar-text">{pillar.description}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="auth-brand-footer">
          <span>OpsDesk Platform</span>
          <span>AI-Powered IT Service Management</span>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-mobile-brand">
          <OpsDeskLogo size={28} />
          <span className="auth-mobile-brand-name">OpsDesk</span>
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
      </main>
    </div>
  );
}
