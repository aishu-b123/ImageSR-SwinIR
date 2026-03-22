import { useState } from 'react'
import { Settings, CheckCircle, XCircle } from 'lucide-react'

export default function ApiConfig({ apiUrl, onChange }) {
  const [open, setOpen]       = useState(false)
  const [draft, setDraft]     = useState(apiUrl)
  const [status, setStatus]   = useState(null)  // null | 'ok' | 'err'
  const [testing, setTesting] = useState(false)

  const testConnection = async () => {
    setTesting(true)
    setStatus(null)
    try {
      const r = await fetch(`${draft}/health`, { signal: AbortSignal.timeout(5000) })
      setStatus(r.ok ? 'ok' : 'err')
    } catch {
      setStatus('err')
    } finally {
      setTesting(false)
    }
  }

  const save = () => {
    onChange(draft)
    setOpen(false)
    setStatus(null)
  }

  return (
    <div style={{ marginBottom: '1.75rem' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', gap: '.4rem',
          background: 'none', border: '1px solid var(--border)',
          borderRadius: 'var(--r-sm)', padding: '5px 12px',
          cursor: 'pointer', color: 'var(--ink-mute)',
          fontFamily: "'DM Mono', monospace", fontSize: '.72rem',
          letterSpacing: '.04em', transition: 'all .2s',
        }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)' }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--ink-mute)' }}
      >
        <Settings size={13} />
        API: {apiUrl.replace(/^https?:\/\//, '').slice(0, 35)}
      </button>

      {open && (
        <div style={{
          marginTop: '.5rem',
          background: 'var(--paper-card)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--r-md)',
          padding: '1rem 1.25rem',
          display: 'flex', flexDirection: 'column', gap: '.75rem',
          maxWidth: 520,
          boxShadow: 'var(--shadow-sm)',
          animation: 'fadeIn .15s ease',
        }}>
          <label style={{ fontSize: '.8rem', color: 'var(--ink-soft)', fontWeight: 500 }}>
            FastAPI Base URL
          </label>
          <input
            value={draft}
            onChange={e => { setDraft(e.target.value); setStatus(null) }}
            placeholder="https://xxxx.ngrok.io"
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: '.82rem',
              padding: '8px 12px',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-sm)',
              background: 'var(--paper)',
              color: 'var(--ink)',
              outline: 'none',
              width: '100%',
            }}
          />
          <div style={{ display: 'flex', gap: '.6rem', alignItems: 'center' }}>
            <button onClick={testConnection} disabled={testing} style={btnStyle('secondary')}>
              {testing ? 'Testing…' : 'Test Connection'}
            </button>
            <button onClick={save} style={btnStyle('primary')}>Save</button>
            <button onClick={() => setOpen(false)} style={btnStyle('ghost')}>Cancel</button>
            {status === 'ok'  && <span style={{ color: 'var(--ok)',   display:'flex', alignItems:'center', gap:4, fontSize:'.8rem' }}><CheckCircle size={14}/> Connected</span>}
            {status === 'err' && <span style={{ color: 'var(--warn)', display:'flex', alignItems:'center', gap:4, fontSize:'.8rem' }}><XCircle size={14}/> Unreachable</span>}
          </div>
        </div>
      )}
    </div>
  )
}

function btnStyle(variant) {
  const base = {
    padding: '6px 14px', borderRadius: 'var(--r-sm)', cursor: 'pointer',
    fontSize: '.78rem', fontFamily: "'DM Sans', sans-serif", fontWeight: 500,
    border: '1px solid transparent', transition: 'all .15s',
  }
  if (variant === 'primary')   return { ...base, background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' }
  if (variant === 'secondary') return { ...base, background: 'var(--paper)', color: 'var(--ink-soft)', borderColor: 'var(--border)' }
  return { ...base, background: 'none', color: 'var(--ink-mute)' }
}
