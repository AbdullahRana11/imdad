import { Link } from 'react-router-dom';
import { Card } from '../../components/ui';
import { Logo } from '../../components/icons/Logo';

export default function NotFoundPage() {
  return (
    <div style={{ maxWidth: 560, width: '100%', margin: '40px auto' }}>
      <Card variant="panel" style={{ padding: 32, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <Logo variant="onLight" size={44} />
        <span className="mono" style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--ink-muted)' }}>
          404
        </span>
        <h1 style={{ fontSize: 'var(--text-2xl)' }}>Page not found</h1>
        <p style={{ color: 'var(--ink-muted)' }}>
          The requested simulation route does not exist. Return to the Operations console or Help guide.
        </p>
        <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
          <Link to="/operations" className="btn btn-primary">
            Open Operations
          </Link>
          <Link to="/help" className="btn btn-secondary">
            View Help
          </Link>
        </div>
      </Card>
    </div>
  );
}
