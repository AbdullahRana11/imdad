import { Link, useNavigate } from 'react-router-dom';
import { AlifDewLogo } from '../../components/icons/AlifDewLogo';
import { Button, Kbd, UrgencyTag } from '../../components/ui';
import { GLOSSARY } from '../../lib/plain';

export default function HelpPage() {
  const navigate = useNavigate();

  const replayTour = () => {
    navigate('/operations');
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent('imdad:start-tour'));
    }, 60);
  };

  return (
    <div style={{ maxWidth: 920, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 26 }}>
      <header style={{ paddingBottom: 16, borderBottom: '1px solid var(--hairline-strong)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <AlifDewLogo variant="onLight" size={32} />
          <h1 style={{ fontSize: '2.25rem' }}>What is Imdad?</h1>
          <p style={{ color: 'var(--ink-muted)', maxWidth: 620 }}>
            Imdad (امداد) is a university course project (SE314) that shows how an offline rulebook can support human emergency operators without automating the final decision.
          </p>
        </div>
        <Button variant="primary" onClick={replayTour}>
          Replay the 1-minute tour
        </Button>
      </header>

      <section
        aria-label="This is a simulation"
        style={{
          padding: 18,
          borderInlineStart: '3px solid var(--marigold-500)',
          background: 'var(--paper)',
          borderTop: '1px solid var(--hairline)',
          borderRight: '1px solid var(--hairline)',
          borderBottom: '1px solid var(--hairline)',
          borderRadius: 'var(--radius-control)',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <span className="eyebrow">This is a simulation</span>
        <h2 style={{ fontSize: '1.25rem' }}>Educational use only</h2>
        <p>
          Imdad uses a real map of Rawalpindi and Islamabad, but every unit, report, travel time, and suggestion is fictional. It is not approved by or connected to Rescue 1122 or any live dispatch center.
        </p>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 18, borderBottom: '1px solid var(--hairline)' }}>
        <span className="eyebrow">Step by step</span>
        <h2 style={{ fontSize: '1.375rem' }}>How a case moves through the system</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14, paddingTop: 6 }}>
          {[
            ['1. Report received', 'The system reads tags and dangers from a simulated incident report.'],
            ['2. Location confirmed', 'You confirm which area on the map the incident happened in.'],
            ['3. Units suggested', 'The rulebook ranks free simulated units and holds them for 2 minutes.'],
            ['4. Your decision', 'You approve each suggested unit or close the case.'],
          ].map(([title, body]) => (
            <div key={title} style={{ padding: '10px 12px', border: '1px solid var(--hairline)', borderRadius: 'var(--radius-control)', background: 'var(--paper)' }}>
              <strong style={{ color: 'var(--ink)' }}>{title}</strong>
              <p style={{ marginTop: 4, fontSize: '0.875rem', color: 'var(--ink-muted)' }}>{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 18, borderBottom: '1px solid var(--hairline)' }}>
        <span className="eyebrow">Urgency scale</span>
        <h2 style={{ fontSize: '1.375rem' }}>What each urgency level means</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, max-content))', alignItems: 'center', gap: '8px 16px' }}>
            <div><UrgencyTag tone="high" label="Needs your review soon" /></div>
            <span>Signs of danger such as fire, injuries, or trapped people were matched.</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, max-content))', alignItems: 'center', gap: '8px 16px' }}>
            <div><UrgencyTag tone="standard" label="Review when ready" /></div>
            <span>Routine non-emergency or referral check without immediate danger.</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, max-content))', alignItems: 'center', gap: '8px 16px' }}>
            <div><UrgencyTag tone="unknown" label="Not enough detail yet" /></div>
            <span>The report lacks enough facts to suggest any units.</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, max-content))', alignItems: 'center', gap: '8px 16px' }}>
            <div><UrgencyTag tone="critical" label="Needs attention now" /></div>
            <span>A 2-minute reservation ran out, no free unit existed for 60 seconds, or two rules disagreed.</span>
          </div>
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 18, borderBottom: '1px solid var(--hairline)' }}>
        <span className="eyebrow">Glossary</span>
        <h2 style={{ fontSize: '1.375rem' }}>Plain language and technical names</h2>
        <p style={{ fontSize: '0.9375rem', color: 'var(--ink-muted)' }}>
          In Plain view, Imdad hides technical terms. Switch to Engineer in the top bar or open{' '}
          <Link to="/policy" style={{ color: 'var(--brand)', fontWeight: 600 }}>Rulebook editor</Link> to inspect the underlying IDRL rules.
        </p>
        <div className="table-wrap">
          <table className="cmd-table">
            <thead>
              <tr>
                <th>Plain wording</th>
                <th>Technical term</th>
                <th>What it means</th>
              </tr>
            </thead>
            <tbody>
              {GLOSSARY.map((g) => (
                <tr key={g.id}>
                  <td><strong>{g.plain}</strong></td>
                  <td className="mono">{g.technical}</td>
                  <td>{g.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <span className="eyebrow">Keyboard</span>
        <p style={{ marginTop: 6 }}>
          Press <Kbd>Ctrl/Cmd</Kbd> + <Kbd>K</Kbd> to search commands, <Kbd>J</Kbd> /{' '}
          <Kbd>K</Kbd> to move between cases, or <Kbd>?</Kbd> for all shortcuts.
        </p>
      </section>
    </div>
  );
}
