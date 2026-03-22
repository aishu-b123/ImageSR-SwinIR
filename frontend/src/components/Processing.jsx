import { X } from 'lucide-react'

const steps = [
  'Validating image…',
  'Encoding tensor…',
  'Running SwinIR inference…',
  'Post-processing output…',
]

export default function Processing({ phase, fileName, preview, onCancel }) {
  return (
    <div style={{
      display:'flex', flexDirection:'column', alignItems:'center',
      gap:'2rem', padding:'2.5rem 0',
      animation:'fadeIn .3s ease',
    }}>

      {/* Spinner ring */}
      <div style={{ position:'relative', width:80, height:80 }}>
        <div style={{
          position:'absolute', inset:0,
          border:'3px solid var(--border-lt)',
          borderTopColor:'var(--accent)',
          borderRadius:'50%',
          animation:'spin .9s linear infinite',
        }} />
        <div style={{
          position:'absolute', inset:12,
          border:'2px solid var(--border-lt)',
          borderTopColor:'var(--gold)',
          borderRadius:'50%',
          animation:'spin 1.4s linear infinite reverse',
        }} />
      </div>

      <div style={{ textAlign:'center' }}>
        <p style={{ fontFamily:"'DM Serif Display',serif", fontSize:'1.4rem', marginBottom:'.3rem' }}>
          {phase === 'uploading' ? 'Uploading…' : 'Enhancing pixels…'}
        </p>
        {fileName && (
          <p style={{ color:'var(--ink-mute)', fontFamily:"'DM Mono',monospace", fontSize:'.75rem' }}>
            {fileName}
          </p>
        )}
      </div>

      {/* Steps */}
      <div style={{
        display:'flex', flexDirection:'column', gap:'.4rem',
        padding:'1rem 1.5rem',
        background:'var(--paper-card)',
        border:'1px solid var(--border-lt)',
        borderRadius:'var(--r-md)',
        minWidth:280,
      }}>
        {steps.map((s, i) => (
          <div key={s} style={{
            display:'flex', alignItems:'center', gap:'.6rem',
            fontSize:'.82rem', color:'var(--ink-soft)',
            animation:`ticker ${1 + i * .4}s ${i * .3}s ease infinite`,
          }}>
            <span style={{
              width:6, height:6, borderRadius:'50%',
              background: i === (phase==='uploading'?0:2) ? 'var(--accent)' : 'var(--border)',
              flexShrink:0,
            }}/>
            {s}
          </div>
        ))}
      </div>

      {/* Preview thumbnail */}
      {preview && (
        <div style={{
          width:140, height:140,
          borderRadius:'var(--r-md)',
          overflow:'hidden',
          border:'1px solid var(--border)',
          position:'relative',
          boxShadow:'var(--shadow-md)',
        }}>
          <img src={preview} alt="preview" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
          {/* shimmer overlay */}
          <div style={{
            position:'absolute', inset:0,
            background:'linear-gradient(90deg, transparent 0%, rgba(255,255,255,.35) 50%, transparent 100%)',
            backgroundSize:'600px 100%',
            animation:'shimmer 1.5s infinite',
          }}/>
        </div>
      )}

      <button
        onClick={onCancel}
        style={{
          display:'flex', alignItems:'center', gap:'.4rem',
          padding:'7px 16px',
          border:'1px solid var(--border)',
          borderRadius:'var(--r-sm)',
          background:'none', cursor:'pointer',
          color:'var(--ink-mute)', fontSize:'.82rem',
          fontFamily:"'DM Sans',sans-serif",
          transition:'all .15s',
        }}
        onMouseEnter={e => { e.currentTarget.style.borderColor='var(--warn)'; e.currentTarget.style.color='var(--warn)' }}
        onMouseLeave={e => { e.currentTarget.style.borderColor='var(--border)'; e.currentTarget.style.color='var(--ink-mute)' }}
      >
        <X size={13}/> Cancel
      </button>
    </div>
  )
}
