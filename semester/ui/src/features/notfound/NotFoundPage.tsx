import { Link } from 'react-router-dom';
import { AlifDewLogo } from '../../components/icons/AlifDewLogo';

export default function NotFoundPage() {
  return (
    <div
      style={{
        maxWidth: 620,
        margin: '48px auto',
        padding: '32px 24px',
        borderTop: '1px solid var(--hairline-strong)',
        borderBottom: '1px solid var(--hairline-strong)',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <AlifDewLogo variant="onLight" size={32} />
      <span className="eyebrow">404</span>
      <h1 style={{ fontSize: '2.25rem' }}>We could not find that page</h1>
      <p style={{ color: 'var(--ink-body)', fontSize: '1.0625rem' }}>
        This link is not part of the Imdad simulation console. You can return to Operations or read the plain-language guide.
      </p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', paddingTop: 6 }}>
        <Link to="/operations" className="btn btn-primary">
          Go to Operations
        </Link>
        <Link to="/help" className="btn btn-secondary">
          Open Help
        </Link>
      </div>
    </div>
  );
}
