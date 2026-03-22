import { useState, useRef, useCallback } from 'react'
import { Download, RotateCcw, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react'
import MetricsBar from './MetricsBar.jsx'

const MODES = ['Side-by-Side', 'Slider', 'Toggle']

export default function ResultPanel({ result, originalPreview, fileName, apiUrl, onReset }) {
  const { lr_image, bicubic_image, sr_image, metadata } = result
  const [mode, setMode]         = useState('Side-by-Side')
  const [activeToggle, setToggle] = useState('SR')  // for Toggle mode
  const [sliderX, setSliderX]   = useState(50)
  const [dragging, setDragging] = useState(false)
  const [zoom, setZoom]         = useState(1)
  const sliderRef = useRef(null)

  // ── Slider interaction ────────────────────────────────────────────────────
  const onMouseMove = useCallback((e) => {
    if (!dragging || !sliderRef.current) return
    const rect = sliderRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    setSliderX(x * 100)
  }, [dragging])

  const onTouchMove = useCallback((e) => {
    if (!sliderRef.current) return
    const t = e.touches[0]
    const rect = sliderRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (t.clientX - rect.left) / rect.width))
    setSliderX(x * 100)
  }, [])

  // ── Download ──────────────────────────────────────────────────────────────
  const download = (b64, label) => {
    const stem = (fileName || 'image').replace(/\.[^.]+$/, '')
    const a = document.createElement('a')
    a.href = `data:image/png;base64,${b64}`
    a.download = `${stem}_${label}.png`
    a.click()
  }

  const downloadAll = () => {
    download(lr_image,      '1x_LR')
    setTimeout(() => download(bicubic_image, '4x_Bicubic'), 200)
    setTimeout(() => download(sr_image,      '4x_SwinIR'),  400)
  }

  const { input_size, output_size, inference_ms, psnr_sr_vs_bicubic, ssim_sr_vs_bicubic, device } = metadata

  return (
    <div style={{ animation:'fadeUp .4s ease both' }}>

      {/* Metrics */}
      <MetricsBar
        inputSize={input_size}
        outputSize={output_size}
        inferenceMs={inference_ms}
        psnr={psnr_sr_vs_bicubic}
        ssim={ssim_sr_vs_bicubic}
        device={device}
      />

      {/* Mode selector + controls */}
      <div style={{
        display:'flex', alignItems:'center', justifyContent:'space-between',
        flexWrap:'wrap', gap:'1rem',
        marginBottom:'1.25rem',
      }}>
        <div style={{ display:'flex', gap:'.3rem', background:'var(--paper-warm)', padding:3, borderRadius:'var(--r-md)', border:'1px solid var(--border-lt)' }}>
          {MODES.map(m => (
            <button key={m} onClick={() => setMode(m)} style={{
              padding:'5px 14px',
              borderRadius: 'calc(var(--r-md) - 3px)',
              border:'none', cursor:'pointer',
              fontFamily:"'DM Sans',sans-serif", fontSize:'.8rem', fontWeight:500,
              background: mode===m ? 'var(--paper-card)' : 'transparent',
              color: mode===m ? 'var(--accent)' : 'var(--ink-soft)',
              boxShadow: mode===m ? 'var(--shadow-sm)' : 'none',
              transition:'all .15s',
            }}>{m}</button>
          ))}
        </div>

        <div style={{ display:'flex', gap:'.5rem', alignItems:'center' }}>
          <button onClick={() => setZoom(z => Math.max(.5, z-.25))} style={iconBtn()} title="Zoom out"><ZoomOut size={15}/></button>
          <span style={{ fontFamily:"'DM Mono',monospace", fontSize:'.72rem', color:'var(--ink-mute)', minWidth:36, textAlign:'center' }}>{Math.round(zoom*100)}%</span>
          <button onClick={() => setZoom(z => Math.min(3, z+.25))} style={iconBtn()} title="Zoom in"><ZoomIn size={15}/></button>
          <button onClick={() => setZoom(1)} style={iconBtn()} title="Reset zoom"><Maximize2 size={15}/></button>
          <div style={{ width:1, height:20, background:'var(--border)', margin:'0 .25rem' }}/>
          <button onClick={downloadAll} style={primaryBtn()}>
            <Download size={14}/> Download All
          </button>
        </div>
      </div>

      {/* ── Side-by-Side ──────────────────────────────────────────────────── */}
      {mode === 'Side-by-Side' && (
        <div style={{
          display:'grid',
          gridTemplateColumns:'repeat(3, 1fr)',
          gap:'1rem',
        }}>
          {[
            { label:'Input LR', sublabel:`${input_size.width}×${input_size.height}`, b64:lr_image,      tag:'1×', tagColor:'var(--ink-mute)' },
            { label:'Bicubic',  sublabel:`${output_size.width}×${output_size.height}`, b64:bicubic_image, tag:'4×', tagColor:'var(--gold)' },
            { label:'SwinIR SR',sublabel:`${output_size.width}×${output_size.height}`, b64:sr_image,      tag:'4×', tagColor:'var(--accent)', highlight:true },
          ].map(({ label, sublabel, b64, tag, tagColor, highlight }) => (
            <ImageCard
              key={label} label={label} sublabel={sublabel}
              b64={b64} tag={tag} tagColor={tagColor}
              highlight={highlight} zoom={zoom}
              onDownload={() => download(b64, label.replace(/\s+/g,'_'))}
            />
          ))}
        </div>
      )}

      {/* ── Slider ────────────────────────────────────────────────────────── */}
      {mode === 'Slider' && (
        <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          <div style={{ display:'flex', gap:'.75rem', justifyContent:'center' }}>
            {['Bicubic vs SR', 'LR vs SR'].map(opt => (
              <button key={opt} onClick={() => {}} style={{ ...iconBtn(), fontSize:'.78rem', padding:'4px 10px' }}>{opt}</button>
            ))}
          </div>
          <SliderCompare
            leftB64={bicubic_image} rightB64={sr_image}
            leftLabel="Bicubic" rightLabel="SwinIR SR"
            sliderX={sliderX} setSliderX={setSliderX}
            sliderRef={sliderRef} dragging={dragging}
            setDragging={setDragging}
            onMouseMove={onMouseMove} onTouchMove={onTouchMove}
            zoom={zoom}
          />
        </div>
      )}

      {/* ── Toggle ────────────────────────────────────────────────────────── */}
      {mode === 'Toggle' && (
        <div>
          <div style={{ display:'flex', gap:'.4rem', justifyContent:'center', marginBottom:'1rem' }}>
            {['LR','Bicubic','SR'].map(t => (
              <button key={t} onClick={() => setToggle(t)} style={{
                padding:'5px 18px', border:'1px solid var(--border)',
                borderRadius:'var(--r-sm)', cursor:'pointer',
                fontFamily:"'DM Sans',sans-serif", fontSize:'.82rem', fontWeight:500,
                background: activeToggle===t ? 'var(--accent)' : 'var(--paper-card)',
                color: activeToggle===t ? '#fff' : 'var(--ink-soft)',
                borderColor: activeToggle===t ? 'var(--accent)' : 'var(--border)',
                transition:'all .15s',
              }}>{t}</button>
            ))}
          </div>
          <div style={{
            maxWidth:600, margin:'0 auto',
            borderRadius:'var(--r-lg)', overflow:'hidden',
            border:'1px solid var(--border)', boxShadow:'var(--shadow-md)',
          }}>
            <img
              key={activeToggle}
              src={`data:image/png;base64,${activeToggle==='LR' ? lr_image : activeToggle==='Bicubic' ? bicubic_image : sr_image}`}
              alt={activeToggle}
              style={{ width:'100%', display:'block', transform:`scale(${zoom})`, transformOrigin:'top left', transition:'opacity .2s' }}
            />
          </div>
          <p style={{ textAlign:'center', marginTop:'.6rem', fontFamily:"'DM Mono',monospace", fontSize:'.7rem', color:'var(--ink-mute)' }}>
            Viewing: {activeToggle === 'LR' ? `${input_size.width}×${input_size.height}` : `${output_size.width}×${output_size.height}`}
          </p>
        </div>
      )}

      {/* Actions */}
      <div style={{ display:'flex', justifyContent:'center', gap:'1rem', marginTop:'2.5rem' }}>
        <button onClick={onReset} style={{
          display:'flex', alignItems:'center', gap:'.4rem',
          padding:'9px 22px', border:'1px solid var(--border)',
          borderRadius:'var(--r-sm)', cursor:'pointer',
          fontFamily:"'DM Sans',sans-serif", fontSize:'.88rem',
          background:'none', color:'var(--ink-soft)',
          transition:'all .15s',
        }}
        onMouseEnter={e => e.currentTarget.style.borderColor='var(--ink)'}
        onMouseLeave={e => e.currentTarget.style.borderColor='var(--border)'}
        >
          <RotateCcw size={14}/> New Image
        </button>
        <button onClick={() => download(sr_image, '4x_SwinIR_SR')} style={primaryBtn()}>
          <Download size={14}/> Download SR
        </button>
      </div>
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ImageCard({ label, sublabel, b64, tag, tagColor, highlight, zoom, onDownload }) {
  const [hov, setHov] = useState(false)
  return (
    <div style={{
      borderRadius:'var(--r-lg)',
      border:`1px solid ${highlight ? 'rgba(200,82,42,.35)' : 'var(--border)'}`,
      overflow:'hidden',
      background:'var(--paper-card)',
      boxShadow: highlight ? '0 4px 20px rgba(200,82,42,.12)' : 'var(--shadow-sm)',
      transition:'transform .2s, box-shadow .2s',
      transform: hov ? 'translateY(-3px)' : 'none',
    }}
    onMouseEnter={() => setHov(true)}
    onMouseLeave={() => setHov(false)}
    >
      {/* Label bar */}
      <div style={{
        padding:'.5rem .75rem',
        display:'flex', alignItems:'center', justifyContent:'space-between',
        borderBottom:`1px solid ${highlight ? 'rgba(200,82,42,.15)' : 'var(--border-lt)'}`,
        background: highlight ? 'rgba(200,82,42,.04)' : 'transparent',
      }}>
        <div>
          <span style={{ fontWeight:500, fontSize:'.85rem', color: highlight ? 'var(--accent)' : 'var(--ink)' }}>{label}</span>
          <span style={{ fontFamily:"'DM Mono',monospace", fontSize:'.68rem', color:'var(--ink-mute)', marginLeft:'.4rem' }}>{sublabel}</span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:'.4rem' }}>
          <span style={{ fontFamily:"'DM Mono',monospace", fontSize:'.7rem', color:tagColor, fontWeight:500 }}>{tag}</span>
          <button onClick={onDownload} style={{ ...iconBtn(), padding:4 }} title={`Download ${label}`}>
            <Download size={12}/>
          </button>
        </div>
      </div>
      {/* Image */}
      <div style={{ overflow:'hidden', background:'#1a1a1a' }}>
        <img
          src={`data:image/png;base64,${b64}`}
          alt={label}
          style={{
            width:'100%', display:'block',
            transform:`scale(${zoom})`, transformOrigin:'top left',
            imageRendering: zoom > 1.5 ? 'pixelated' : 'auto',
            transition:'transform .2s',
          }}
        />
      </div>
    </div>
  )
}

function SliderCompare({ leftB64, rightB64, leftLabel, rightLabel, sliderX, sliderRef, dragging, setDragging, onMouseMove, onTouchMove, zoom }) {
  return (
    <div
      ref={sliderRef}
      style={{
        position:'relative', maxWidth:700, margin:'0 auto',
        cursor:'col-resize', userSelect:'none',
        borderRadius:'var(--r-lg)', overflow:'hidden',
        border:'1px solid var(--border)', boxShadow:'var(--shadow-md)',
      }}
      onMouseDown={() => setDragging(true)}
      onMouseUp={() => setDragging(false)}
      onMouseLeave={() => setDragging(false)}
      onMouseMove={onMouseMove}
      onTouchMove={onTouchMove}
    >
      {/* Right (SR) — full */}
      <img src={`data:image/png;base64,${rightB64}`} alt={rightLabel}
        style={{ width:'100%', display:'block', transform:`scale(${zoom})`, transformOrigin:'top left' }}
      />
      {/* Left (Bicubic) — clipped */}
      <div style={{
        position:'absolute', top:0, left:0, bottom:0,
        width:`${sliderX}%`,
        overflow:'hidden',
      }}>
        <img src={`data:image/png;base64,${leftB64}`} alt={leftLabel}
          style={{ width:`${100 / (sliderX/100)}%`, maxWidth:'none', display:'block', transform:`scale(${zoom})`, transformOrigin:'top left' }}
        />
      </div>
      {/* Handle */}
      <div style={{
        position:'absolute', top:0, bottom:0, left:`${sliderX}%`,
        width:2, background:'#fff',
        boxShadow:'0 0 8px rgba(0,0,0,.4)',
        transform:'translateX(-50%)',
        pointerEvents:'none',
      }}>
        <div style={{
          position:'absolute', top:'50%', left:'50%',
          transform:'translate(-50%,-50%)',
          width:32, height:32, borderRadius:'50%',
          background:'#fff', border:'2px solid var(--accent)',
          display:'flex', alignItems:'center', justifyContent:'center',
          boxShadow:'0 2px 8px rgba(0,0,0,.3)',
        }}>
          <span style={{ fontSize:12, color:'var(--accent)', fontWeight:700 }}>⟷</span>
        </div>
      </div>
      {/* Labels */}
      <span style={overlayLabel('left')}>{leftLabel}</span>
      <span style={overlayLabel('right')}>{rightLabel}</span>
    </div>
  )
}

function overlayLabel(side) {
  return {
    position:'absolute', top:10,
    [side]: 10,
    fontFamily:"'DM Mono',monospace", fontSize:'.7rem',
    background:'rgba(0,0,0,.55)', color:'#fff',
    padding:'3px 8px', borderRadius:4,
    letterSpacing:'.04em',
    pointerEvents:'none',
  }
}

function iconBtn() {
  return {
    display:'flex', alignItems:'center', justifyContent:'center',
    padding:6, border:'1px solid var(--border)',
    borderRadius:'var(--r-sm)', cursor:'pointer',
    background:'var(--paper-card)', color:'var(--ink-soft)',
    transition:'all .15s',
  }
}

function primaryBtn() {
  return {
    display:'flex', alignItems:'center', gap:'.4rem',
    padding:'8px 18px',
    border:'1px solid var(--accent)',
    borderRadius:'var(--r-sm)', cursor:'pointer',
    fontFamily:"'DM Sans',sans-serif", fontSize:'.85rem', fontWeight:500,
    background:'var(--accent)', color:'#fff',
    transition:'all .15s',
  }
}
