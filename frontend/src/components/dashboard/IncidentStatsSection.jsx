import { memo } from 'react';
import { AlertBanner } from '../ui/AlertBanner.jsx';
import { Button } from '../ui/Button.jsx';

const STAT_CARDS = [
  { key: 'total', label: 'Total Incidents', tone: 'total' },
  { key: 'open', label: 'Open', tone: 'open' },
  { key: 'in_progress', label: 'In Progress', tone: 'in-progress' },
  { key: 'resolved', label: 'Resolved', tone: 'resolved' },
  { key: 'critical', label: 'Critical Priority', tone: 'critical' },
];

export const IncidentStatsSection = memo(function IncidentStatsSection({
  stats,
  loading,
  error,
  onRetry,
}) {
  if (error) {
    return (
      <section className="dash-stats-error" aria-label="Incident statistics">
        <AlertBanner variant="error">
          <div className="dash-feedback-inner">
            <span>{error}</span>
            <Button type="button" variant="secondary" onClick={onRetry}>
              Retry
            </Button>
          </div>
        </AlertBanner>
      </section>
    );
  }

  return (
    <section
      className="dash-stats-grid"
      aria-label="Incident statistics"
      aria-busy={loading}
    >
      {STAT_CARDS.map((card) => (
        <div key={card.key} className="dash-stat-item">
          <div className={`dash-stat-circle dash-stat-${card.tone}`}>
            <span className="dash-stat-value">
              {loading ? '—' : (stats?.[card.key] ?? 0)}
            </span>
          </div>
          <span className="dash-stat-label">{card.label}</span>
        </div>
      ))}
    </section>
  );
});
