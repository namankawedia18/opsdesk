import { useState } from 'react';
import { Link } from 'react-router-dom';
import dashboardPreview from '../../assets/dashboard-preview.png';
import {
  ActivityIcon,
  CheckCircleIcon,
  CloseIcon,
  LayersIcon,
  OpsDeskLogo,
  SearchIcon,
  ShieldCheckIcon,
} from '../../components/ui/Icons.jsx';
import '../../styles/landing.css';

const CURRENT_YEAR = new Date().getFullYear();

const FEATURES = [
  {
    id: 'tracking',
    title: 'Centralized Incident Tracking',
    description:
      'Log IT issues with title, description, and priority levels (LOW to CRITICAL), and keep ticket details updated in one workspace.',
    icon: LayersIcon,
  },
  {
    id: 'rbac',
    title: 'Role-Based Access Control',
    description:
      'Enforce clear operational boundaries across Employee, IT Agent, and Admin roles with server-side permission checks on every route.',
    icon: ShieldCheckIcon,
  },
  {
    id: 'assignment',
    title: 'Incident Assignment',
    description:
      'Administrators assign and reassign tickets exclusively to active IT agents so ownership remains explicit across support queues.',
    icon: UserCheckIcon,
  },
  {
    id: 'workflow',
    title: 'Status and Workflow Management',
    description:
      'Move incidents through validated lifecycle stages from Open and In Progress to Waiting for User, Resolved, and Closed.',
    icon: ActivityIcon,
  },
  {
    id: 'comments',
    title: 'Incident Comments and Collaboration',
    description:
      'Maintain chronological discussion threads per ticket, restricted to the incident creator, assigned IT agent, and administrators.',
    icon: MessageIcon,
  },
  {
    id: 'insights',
    title: 'Dashboard Statistics and Insights',
    description:
      'Track role-scoped totals for Open, In Progress, Resolved, and Critical incidents alongside search, filtering, sorting, and pagination.',
    icon: SearchIcon,
  },
];

const WORKFLOW_ROLES = [
  {
    step: '01',
    role: 'Employee',
    badge: 'EMPLOYEE',
    summary: 'Reports incidents and tracks their progress.',
    items: [
      'Submits new IT incidents with priority',
      'Views and edits own reported tickets',
      'Collaborates via comments on own incidents',
    ],
  },
  {
    step: '02',
    role: 'IT Agent',
    badge: 'IT_AGENT',
    summary:
      'Investigates assigned incidents, updates statuses and collaborates through comments.',
    items: [
      'Views all organization incidents and stats',
      'Updates details and status on assigned tickets',
      'Posts diagnostic notes with ticket creators',
    ],
  },
  {
    step: '03',
    role: 'Admin',
    badge: 'ADMIN',
    summary: 'Manages users, assigns incidents and oversees the system.',
    items: [
      'Assigns and reassigns active IT agents',
      'Manages user roles and account status',
      'Full incident lifecycle and deletion oversight',
    ],
  },
];

const STATUS_FLOW = [
  'Open',
  'In Progress',
  'Waiting for User',
  'Resolved',
  'Closed',
];

const SECURITY_PILLARS = [
  {
    id: 'firebase-auth',
    title: 'Firebase Authentication',
    description:
      'Supports Email/Password registration, password reset, and Google Sign-In with backend ID token verification and revocation checks.',
    icon: KeyIcon,
  },
  {
    id: 'backend-rbac',
    title: 'Backend-Enforced Authorization',
    description:
      'Every FastAPI endpoint checks the authenticated user’s MySQL role and active account status before permitting reads or mutations.',
    icon: ShieldCheckIcon,
  },
  {
    id: 'validation',
    title: 'Input Validation & Protected Endpoints',
    description:
      'Pydantic schemas validate lengths and strip blank input, search queries escape SQL wildcards, and unauthorized calls return 401/403.',
    icon: LockIcon,
  },
  {
    id: 'mysql-data',
    title: 'MySQL-Backed User & Incident Data',
    description:
      'Users, incidents, and comments are stored in MySQL via SQLAlchemy with relational foreign keys and role-scoped employee isolation.',
    icon: DatabaseIcon,
  },
];

function MenuIcon({ size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="4" x2="20" y1="7" y2="7" />
      <line x1="4" x2="20" y1="12" y2="12" />
      <line x1="4" x2="20" y1="17" y2="17" />
    </svg>
  );
}

function UserCheckIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <polyline points="16 11 18 13 22 9" />
    </svg>
  );
}

function MessageIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function KeyIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="7.5" cy="15.5" r="5.5" />
      <path d="m21 2-9.6 9.6" />
      <path d="m15.5 7.5 3 3L22 7l-3-3" />
    </svg>
  );
}

function LockIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function DatabaseIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M3 5v14a9 3 0 0 0 18 0V5" />
      <path d="M3 12a9 3 0 0 0 18 0" />
    </svg>
  );
}

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleSectionScroll(sectionId) {
    setMobileMenuOpen(false);
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <div id="top" className="landing-page">
      <header className="landing-nav">
        <div className="landing-container landing-nav-inner">
          <a
            href="#top"
            className="landing-brand"
            onClick={(event) => {
              event.preventDefault();
              setMobileMenuOpen(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <OpsDeskLogo size={28} />
            <span className="landing-brand-name">OpsDesk</span>
          </a>

          <nav className="landing-nav-links" aria-label="Primary navigation">
            <a
              href="#features"
              className="landing-nav-link"
              onClick={(event) => {
                event.preventDefault();
                handleSectionScroll('features');
              }}
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="landing-nav-link"
              onClick={(event) => {
                event.preventDefault();
                handleSectionScroll('how-it-works');
              }}
            >
              How It Works
            </a>
            <a
              href="#security"
              className="landing-nav-link"
              onClick={(event) => {
                event.preventDefault();
                handleSectionScroll('security');
              }}
            >
              Security
            </a>
          </nav>

          <div className="landing-nav-actions">
            <Link to="/login" className="landing-btn landing-btn-ghost">
              Login
            </Link>
            <Link to="/register" className="landing-btn landing-btn-primary">
              Get Started
            </Link>
          </div>

          <button
            type="button"
            className="landing-menu-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="landing-mobile-menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
          </button>
        </div>

        <div
          id="landing-mobile-menu"
          className={[
            'landing-mobile-menu',
            mobileMenuOpen ? 'is-open' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <div className="landing-mobile-links">
            <a
              href="#features"
              className="landing-mobile-link"
              onClick={(event) => {
                event.preventDefault();
                handleSectionScroll('features');
              }}
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="landing-mobile-link"
              onClick={(event) => {
                event.preventDefault();
                handleSectionScroll('how-it-works');
              }}
            >
              How It Works
            </a>
            <a
              href="#security"
              className="landing-mobile-link"
              onClick={(event) => {
                event.preventDefault();
                handleSectionScroll('security');
              }}
            >
              Security
            </a>
          </div>

          <div className="landing-mobile-actions">
            <Link
              to="/login"
              className="landing-btn landing-btn-secondary"
              onClick={() => setMobileMenuOpen(false)}
            >
              Login
            </Link>
            <Link
              to="/register"
              className="landing-btn landing-btn-primary"
              onClick={() => setMobileMenuOpen(false)}
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-container">
            <div className="landing-hero-content">
              <div className="landing-hero-pill">
                <span className="landing-hero-pill-dot" aria-hidden="true" />
                <span>IT Incident Management System</span>
              </div>

              <h1 className="landing-hero-title">
                IT Incident Management, Simplified.
              </h1>

              <p className="landing-hero-subtitle">
                OpsDesk helps teams report, track, assign, and resolve IT
                incidents through a centralized platform with role-based access
                control and structured status workflows.
              </p>

              <div className="landing-hero-actions">
                <Link
                  to="/register"
                  className="landing-btn landing-btn-primary landing-btn-lg"
                >
                  Get Started
                </Link>
                <a
                  href="#features"
                  className="landing-btn landing-btn-secondary landing-btn-lg"
                  onClick={(event) => {
                    event.preventDefault();
                    handleSectionScroll('features');
                  }}
                >
                  Explore Features
                </a>
              </div>
            </div>

            <div className="landing-preview-wrap">
              <div className="landing-preview-frame">
                <div className="landing-preview-chrome" aria-hidden="true">
                  <div className="landing-preview-dots">
                    <span />
                    <span />
                    <span />
                  </div>
                  <span className="landing-preview-url">
                    OpsDesk · Incident Dashboard
                  </span>
                  <div className="landing-preview-spacer" />
                </div>
                <img
                  src={dashboardPreview}
                  alt="OpsDesk incident dashboard showing role-scoped statistics, search filters, and active IT tickets"
                  className="landing-preview-image"
                />
              </div>
            </div>
          </div>
        </section>

        <section
          id="features"
          className="landing-section landing-section-subtle"
        >
          <div className="landing-container">
            <header className="landing-section-head">
              <p className="landing-eyebrow">Capabilities</p>
              <h2 className="landing-section-title">
                Built for structured IT operations
              </h2>
              <p className="landing-section-subtitle">
                Every capability in OpsDesk is backed by server-side validation,
                clean API boundaries, and persistent ticket history.
              </p>
            </header>

            <div className="landing-features-grid">
              {FEATURES.map((feature) => {
                const IconComponent = feature.icon;
                return (
                  <article key={feature.id} className="landing-feature-card">
                    <div className="landing-feature-icon">
                      <IconComponent size={20} />
                    </div>
                    <h3 className="landing-feature-title">{feature.title}</h3>
                    <p className="landing-feature-text">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="landing-section">
          <div className="landing-container">
            <header className="landing-section-head">
              <p className="landing-eyebrow">How It Works</p>
              <h2 className="landing-section-title">
                Clear responsibilities across every role
              </h2>
              <p className="landing-section-subtitle">
                Employees, IT agents, and administrators operate in one shared
                system with permissions tailored to their responsibilities.
              </p>
            </header>

            <div className="landing-workflow-grid">
              {WORKFLOW_ROLES.map((item) => (
                <article key={item.role} className="landing-role-card">
                  <div className="landing-role-top">
                    <span className="landing-role-step">STEP {item.step}</span>
                    <span className="landing-role-badge">{item.badge}</span>
                  </div>
                  <h3 className="landing-role-title">{item.role}</h3>
                  <p className="landing-role-summary">{item.summary}</p>
                  <ul className="landing-role-list">
                    {item.items.map((point) => (
                      <li key={point}>
                        <span className="landing-role-check">
                          <CheckCircleIcon size={15} />
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            <div className="landing-lifecycle-bar" aria-label="Incident status lifecycle">
              <span className="landing-lifecycle-label">
                Validated Incident Lifecycle
              </span>
              <div className="landing-lifecycle-steps">
                {STATUS_FLOW.map((statusLabel, index) => (
                  <span key={statusLabel} className="landing-lifecycle-item">
                    <span className="landing-status-chip">{statusLabel}</span>
                    {index < STATUS_FLOW.length - 1 ? (
                      <span className="landing-status-arrow" aria-hidden="true">
                        →
                      </span>
                    ) : null}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          id="security"
          className="landing-section landing-security-section"
        >
          <div className="landing-container">
            <header className="landing-section-head">
              <p className="landing-eyebrow">Security</p>
              <h2 className="landing-section-title">
                Authentication and authorization enforced at every layer
              </h2>
              <p className="landing-section-subtitle">
                Identity verification, role enforcement, and input validation
                work together across the React client and FastAPI backend.
              </p>
            </header>

            <div className="landing-security-grid">
              {SECURITY_PILLARS.map((pillar) => {
                const IconComponent = pillar.icon;
                return (
                  <article key={pillar.id} className="landing-security-card">
                    <div className="landing-security-icon">
                      <IconComponent size={20} />
                    </div>
                    <div>
                      <h3 className="landing-security-title">{pillar.title}</h3>
                      <p className="landing-security-text">
                        {pillar.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="landing-cta-section">
          <div className="landing-container">
            <div className="landing-cta-box">
              <h2 className="landing-cta-title">
                Ready to manage IT incidents more effectively?
              </h2>
              <p className="landing-cta-subtitle">
                Sign in to access your OpsDesk workspace and track IT incidents
                from submission to resolution.
              </p>
              <Link
                to="/login"
                className="landing-btn landing-btn-inverted landing-btn-lg"
              >
                Sign In to OpsDesk
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container">
          <div className="landing-footer-top">
            <div className="landing-footer-brand">
              <a
                href="#top"
                className="landing-brand"
                onClick={(event) => {
                  event.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <OpsDeskLogo size={26} />
                <span className="landing-brand-name">OpsDesk</span>
              </a>
              <p className="landing-footer-desc">
                IT Incident Management System for centralized ticket reporting,
                agent assignment, workflow tracking, and team collaboration.
              </p>
            </div>

            <nav className="landing-footer-links" aria-label="Footer navigation">
              <a
                href="#features"
                className="landing-footer-link"
                onClick={(event) => {
                  event.preventDefault();
                  handleSectionScroll('features');
                }}
              >
                Features
              </a>
              <a
                href="#how-it-works"
                className="landing-footer-link"
                onClick={(event) => {
                  event.preventDefault();
                  handleSectionScroll('how-it-works');
                }}
              >
                How It Works
              </a>
              <a
                href="#security"
                className="landing-footer-link"
                onClick={(event) => {
                  event.preventDefault();
                  handleSectionScroll('security');
                }}
              >
                Security
              </a>
              <Link to="/login" className="landing-footer-link">
                Login
              </Link>
              <Link to="/register" className="landing-footer-link">
                Get Started
              </Link>
              <a
                href="https://github.com/namankawedia18/opsdesk"
                target="_blank"
                rel="noopener noreferrer"
                className="landing-footer-link"
              >
                GitHub
              </a>
            </nav>
          </div>

          <div className="landing-footer-bottom">
            <span>© {CURRENT_YEAR} OpsDesk. All rights reserved.</span>
            <span>IT Incident Management System</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
