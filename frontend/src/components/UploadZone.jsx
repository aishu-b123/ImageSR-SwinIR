import { useRef, useState, useCallback } from 'react'
import { UploadCloud, Image as ImageIcon, AlertTriangle } from 'lucide-react'

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/bmp']
const MAX_MB = 10

function validate(file) {
  if (!ALLOWED_TYPES.includes(file.type))
    return `"${file.name}" is not a supported type. Use PNG, JPEG, WEBP, or BMP.`
  if (file.size > MAX_MB * 1024 * 1024)
    return `"${file.name}" is ${(file.size/1024/1024).toFixed(1)} MB — max is ${MAX_MB} MB.`
  return null
}

export default function UploadZone({ onFile }) {
  const inputRef   = useRef(null)
  const [drag, setDrag] = useState(false)
  const [warn, setWarn] = useState(null)

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDrag(false)
    const file = e.dataTransfer.files?.[0]
    if (!file) return
    const err = validate(file)
    if (err) { setWarn(err); return }
    setWarn(null)
    onFile(file)
  }, [onFile])

  const handlePick = useCallback((e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const err = validate(file)
    if (err) { setWarn(err); return }
    setWarn(null)
    onFile(file)
  }, [onFile])

  return (
    <div>
      {/* Hero text */}
      <div style={{ textAlign:'center', marginBottom:'2.5rem', animation:'fadeUp .5s .1s ease both', opacity:0 }}>
        <h2 style={{
          fontFamily: "'DM Serif Display', serif",
          fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
          fontWeight: 400,
          lineHeight: 1.2,
          color: 'var(--ink)',
          marginBottom: '.6rem',
        }}>
          Restore every<br/>
          <em style={{ color:'var(--accent)' }}>pixel in detail.</em>
        </h2>
        <p style={{ color:'var(--ink-soft)', maxWidth:420, margin:'0 auto', fontSize:'.95rem' }}>
          Upload a low-resolution image and SwinIR will upscale it
          4× using transformer-based super-resolution.
        </p>
      </div>

      {/* Drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={handleDrop}
        style={{
          border: `2px dashed ${drag ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 'var(--r-lg)',
          background: drag ? 'rgba(200,82,42,.04)' : 'var(--paper-card)',
          padding: '4rem 2rem',
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'all .2s',
          animation: 'fadeUp .5s .2s ease both',
          opacity: 0,
          maxWidth: 560,
          margin: '0 auto',
          boxShadow: drag ? '0 0 0 4px rgba(200,82,42,.12)' : 'var(--shadow-sm)',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_TYPES.join(',')}
          onChange={handlePick}
          style={{ display:'none' }}
        />

        <div style={{
          width: 72, height: 72,
          borderRadius: '50%',
          background: 'var(--paper-warm)',
          border: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 1.25rem',
          animation: drag ? 'pulse-ring 1s infinite' : 'none',
          transition: 'background .2s',
        }}>
          <UploadCloud size={30} color={drag ? 'var(--accent)' : 'var(--ink-mute)'} />
        </div>

        <p style={{ fontWeight: 500, color: 'var(--ink)', marginBottom: '.3rem' }}>
          {drag ? 'Drop to upscale' : 'Drop image here'}
        </p>
        <p style={{ color: 'var(--ink-mute)', fontSize: '.85rem' }}>
          or <span style={{ color:'var(--accent)', textDecoration:'underline' }}>browse your files</span>
        </p>
        <p style={{
          marginTop: '1.25rem',
          fontFamily: "'DM Mono', monospace",
          fontSize: '.7rem',
          color: 'var(--ink-mute)',
          letterSpacing: '.04em',
        }}>
          PNG · JPEG · WEBP · BMP &nbsp;·&nbsp; max 10 MB &nbsp;·&nbsp; max 512×512 px input
        </p>
      </div>

      {/* Inline validation warning */}
      {warn && (
        <div style={{
          maxWidth: 560, margin: '1rem auto 0',
          background: 'rgba(200,82,42,.07)',
          border: '1px solid rgba(200,82,42,.25)',
          borderRadius: 'var(--r-md)',
          padding: '.75rem 1rem',
          display: 'flex', alignItems: 'flex-start', gap: '.6rem',
          animation: 'fadeIn .2s ease',
        }}>
          <AlertTriangle size={16} color="var(--accent)" style={{ flexShrink:0, marginTop:2 }} />
          <span style={{ fontSize:'.85rem', color:'var(--accent-dk)' }}>{warn}</span>
        </div>
      )}

      {/* Feature pills */}
      <div style={{
        display: 'flex', flexWrap:'wrap', gap:'.6rem',
        justifyContent:'center', marginTop:'2.5rem',
        animation:'fadeUp .5s .35s ease both', opacity:0,
      }}>
        {[
          ['4× Upscale','×4'],
          ['Perceptual Loss','PL'],
          ['Transformer SR','T'],
          ['PSNR / SSIM metrics','≈'],
          ['Instant Download','↓'],
        ].map(([label, badge]) => (
          <span key={label} style={{
            display:'flex', alignItems:'center', gap:'.4rem',
            padding:'5px 12px',
            border:'1px solid var(--border-lt)',
            borderRadius:999,
            fontSize:'.78rem',
            color:'var(--ink-soft)',
            background:'var(--paper-card)',
          }}>
            <span style={{
              width:18, height:18,
              background:'var(--paper-warm)',
              border:'1px solid var(--border)',
              borderRadius:'50%',
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:'.6rem', fontFamily:"'DM Mono',monospace",
              color:'var(--gold)',
              fontWeight:500,
            }}>{badge}</span>
            {label}
          </span>
        ))}
      </div>
    </div>
  )
}
