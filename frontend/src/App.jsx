import { useState, useCallback, useRef } from 'react'
import Header from './components/Header.jsx'
import UploadZone from './components/UploadZone.jsx'
import Processing from './components/Processing.jsx'
import ResultPanel from './components/ResultPanel.jsx'
import ErrorBanner from './components/ErrorBanner.jsx'
import ApiConfig from './components/ApiConfig.jsx'

const DEFAULT_API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export default function App() {
  const [apiUrl, setApiUrl]       = useState(DEFAULT_API)
  const [phase, setPhase]         = useState('idle')   // idle | uploading | processing | done | error
  const [error, setError]         = useState(null)
  const [result, setResult]       = useState(null)
  const [preview, setPreview]     = useState(null)     // local preview DataURL
  const [fileName, setFileName]   = useState(null)
  const abortRef = useRef(null)

  const reset = useCallback(() => {
    abortRef.current?.abort()
    setPhase('idle')
    setError(null)
    setResult(null)
    setPreview(null)
    setFileName(null)
  }, [])

  const handleFile = useCallback(async (file) => {
    // ── Client-side validation ──────────────────────────────────────────────
    const ALLOWED = ['image/png','image/jpeg','image/webp','image/bmp']
    const MAX_MB  = 10

    if (!ALLOWED.includes(file.type)) {
      setError(`Unsupported file type "${file.type}". Please upload PNG, JPEG, WEBP, or BMP.`)
      setPhase('error')
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`File is ${(file.size/1024/1024).toFixed(1)} MB — maximum is ${MAX_MB} MB.`)
      setPhase('error')
      return
    }

    // Local preview
    const reader = new FileReader()
    reader.onload = e => setPreview(e.target.result)
    reader.readAsDataURL(file)
    setFileName(file.name)
    setError(null)
    setPhase('uploading')

    // ── Upload ──────────────────────────────────────────────────────────────
    const form = new FormData()
    form.append('image', file)

    abortRef.current = new AbortController()

    try {
      setPhase('processing')
      const res = await fetch(`${apiUrl}/upscale`, {
        method: 'POST',
        body: form,
        signal: abortRef.current.signal,
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({ detail: 'Unknown server error.' }))
        throw new Error(body.detail || `HTTP ${res.status}`)
      }

      const data = await res.json()
      setResult(data)
      setPhase('done')
    } catch (err) {
      if (err.name === 'AbortError') return
      setError(err.message || 'Request failed. Is the API server running?')
      setPhase('error')
    }
  }, [apiUrl])

  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column' }}>
      <Header />

      <main style={{
        flex: 1,
        maxWidth: 1200,
        width: '100%',
        margin: '0 auto',
        padding: '2rem 1.5rem 4rem',
        animation: 'fadeUp .5s ease both',
      }}>

        {/* API config strip */}
        <ApiConfig apiUrl={apiUrl} onChange={setApiUrl} />

        {error && (
          <ErrorBanner message={error} onDismiss={() => { setError(null); setPhase('idle') }} />
        )}

        {phase === 'idle' && (
          <UploadZone onFile={handleFile} />
        )}

        {(phase === 'uploading' || phase === 'processing') && (
          <Processing phase={phase} fileName={fileName} preview={preview} onCancel={reset} />
        )}

        {phase === 'done' && result && (
          <ResultPanel
            result={result}
            originalPreview={preview}
            fileName={fileName}
            apiUrl={apiUrl}
            onReset={reset}
          />
        )}

        {phase === 'error' && (
          <UploadZone onFile={handleFile} />
        )}
      </main>

      <footer style={{
        borderTop: '1px solid var(--border-lt)',
        padding: '1.25rem 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        color: 'var(--ink-mute)',
        fontSize: '.78rem',
        fontFamily: "'DM Mono', monospace",
      }}>
        <span>SwinIR · Classical SR · ×4</span>
        <span>DIV2K fine-tuned · FastAPI + React</span>
      </footer>
    </div>
  )
}
