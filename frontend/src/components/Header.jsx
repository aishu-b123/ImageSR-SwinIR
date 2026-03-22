export default function Header() {
  return (
    <header style={{
      borderBottom: '1px solid var(--border)',
      background: 'var(--paper-card)',
      padding: '0 2rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      height: 68,
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: 'var(--shadow-sm)',
    }}>
      <div style={{ display:'flex', alignItems:'baseline', gap:'.6rem' }}>
        <h1 style={{
          fontFamily: "'DM Serif Display', serif",
          fontSize: '1.55rem',
          fontWeight: 400,
          letterSpacing: '-.01em',
          color: 'var(--ink)',
        }}>
          Image<span style={{ color:'var(--accent)', fontStyle:'italic' }}>Resoluter</span>
        </h1>
        <span style={{
          fontFamily: "'DM Mono', monospace",
          fontSize: '.68rem',
          color: 'var(--ink-mute)',
          letterSpacing: '.08em',
          textTransform: 'uppercase',
          paddingBottom: '2px',
        }}>
          Super·Resolution
        </span>
      </div>

      <div style={{ display:'flex', gap:'1.5rem', alignItems:'center' }}>
        {['DIV2K','SwinIR-M','×4 Scale'].map(tag => (
          <span key={tag} style={{
            fontFamily: "'DM Mono', monospace",
            fontSize: '.68rem',
            color: 'var(--gold)',
            letterSpacing: '.05em',
            padding: '3px 8px',
            border: '1px solid var(--gold)',
            borderRadius: 'var(--r-sm)',
            opacity: .85,
          }}>{tag}</span>
        ))}
      </div>
    </header>
  )
}
