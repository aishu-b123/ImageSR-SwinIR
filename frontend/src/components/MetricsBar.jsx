import { Cpu, Clock, BarChart2, Layers } from 'lucide-react'

export default function MetricsBar({ inputSize, outputSize, inferenceMs, psnr, ssim, device }) {
  const metrics = [
    {
      icon: <Layers size={14}/>,
      label: 'Input → Output',
      value: `${inputSize.width}×${inputSize.height}  →  ${outputSize.width}×${outputSize.height}`,
      mono: true,
    },
    {
      icon: <Clock size={14}/>,
      label: 'Inference',
      value: inferenceMs < 1000 ? `${inferenceMs} ms` : `${(inferenceMs/1000).toFixed(1)} s`,
      accent: inferenceMs < 500,
    },
    {
      icon: <BarChart2 size={14}/>,
      label: 'PSNR (SR vs Bicubic)',
      value: psnr === Infinity ? '∞ dB' : `${psnr} dB`,
      accent: psnr > 30,
    },
    {
      icon: <BarChart2 size={14}/>,
      label: 'SSIM (SR vs Bicubic)',
      value: ssim?.toFixed(4) ?? '—',
      accent: ssim > 0.85,
    },
    {
      icon: <Cpu size={14}/>,
      label: 'Device',
      value: device.toUpperCase(),
      mono: true,
    },
  ]

  return (
    <div style={{
      display:'flex', flexWrap:'wrap', gap:'.6rem',
      padding:'1rem 1.25rem',
      background:'var(--paper-card)',
      border:'1px solid var(--border-lt)',
      borderRadius:'var(--r-md)',
      marginBottom:'1.5rem',
      boxShadow:'var(--shadow-sm)',
    }}>
      {metrics.map(({ icon, label, value, mono, accent }) => (
        <div key={label} style={{
          display:'flex', flexDirection:'column', gap:'.15rem',
          padding:'.4rem .8rem',
          borderRight:'1px solid var(--border-lt)',
          minWidth:120,
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:'.3rem', color:'var(--ink-mute)', fontSize:'.7rem' }}>
            {icon}
            <span style={{ textTransform:'uppercase', letterSpacing:'.05em', fontFamily:"'DM Mono',monospace" }}>{label}</span>
          </div>
          <span style={{
            fontFamily: mono ? "'DM Mono',monospace" : "'DM Sans',sans-serif",
            fontSize:'.88rem', fontWeight:500,
            color: accent ? 'var(--ok)' : 'var(--ink)',
          }}>{value}</span>
        </div>
      ))}
    </div>
  )
}
