import { Link } from 'react-router-dom';
import { AlifDewLogo } from '../../components/icons/AlifDewLogo';

export default function NotFoundPage() {
  return (
    <div style={{ maxWidth: 540, width: '100%', margin: '48px auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 16 }}>
      <AlifDewLogo variant="onLight" size={34} />
      <div className="mono" style={{ fontSize: '0.875rem', color: 'var(--ink-muted)', letterSpacing: '0.08em' }}>
        404 NOT FOUND
      </div>
      <h1 style={{ fontSize: '2.5rem' }}>Route not calibrated</h1>
      <p style={{ color: 'var(--ink-body)' }}>
        The requested simulation route does not exist on this instrument. Return to Operations or consult the simulation guide.
      </p>
      <div style={{ display: 'flex', gap: 10 }}>
        <Link to="/operations" className="btn btn-primary">
          Open Operations
        </Link>
        <Link to="/help" className="btn btn-secondary">
          View Help
        </Link>
      </div>
    </div>
  );
}
