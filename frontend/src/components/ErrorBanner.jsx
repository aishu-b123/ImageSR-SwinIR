import { AlertTriangle, X } from 'lucide-react'

export default function ErrorBanner({ message, onDismiss }) {
  return (
    <div style={{
      display:'flex', alignItems:'flex-start', justifyContent:'space-between',
      gap:'1rem',
      padding:'.9rem 1.1rem',
      background:'rgba(200,82,42,.07)',
      border:'1px solid rgba(200,82,42,.3)',
      borderRadius:'var(--r-md)',
      marginBottom:'1.25rem',
      animation:'fadeIn .2s ease',
    }}>
      <div style={{ display:'flex', alignItems:'flex-start', gap:'.6rem' }}>
        <AlertTriangle size={16} color="var(--accent)" style={{ flexShrink:0, marginTop:2 }}/>
        <div>
          <p style={{ fontWeight:500, fontSize:'.85rem', color:'var(--accent-dk)', marginBottom:'.15rem' }}>
            Upload failed
          </p>
          <p style={{ fontSize:'.82rem', color:'var(--ink-soft)' }}>{message}</p>
        </div>
      </div>
      <button
        onClick={onDismiss}
        style={{ background:'none', border:'none', cursor:'pointer', color:'var(--ink-mute)', flexShrink:0, padding:2 }}
      >
        <X size={15}/>
      </button>
    </div>
  )
}
