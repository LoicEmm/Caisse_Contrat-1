import { useEffect, useRef, useState } from 'react'
import { getOwnSignature, saveOwnSignature } from '../auth/authApi'
import '../validations/WorkPages.css'
import './SignaturePage.css'

const MAX_FILE_SIZE = 2 * 1024 * 1024
const CANVAS_WIDTH = 900
const CANVAS_HEIGHT = 280

function SignaturePage() {
  const canvasRef = useRef(null)
  const isDrawing = useRef(false)
  const [current, setCurrent] = useState('')
  const [preview, setPreview] = useState('')
  const [hasDrawing, setHasDrawing] = useState(false)
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    getOwnSignature()
      .then((r) => { if (mounted) setCurrent(r?.dataUrl ?? '') })
      .catch((e) => { if (mounted && e.status !== 404) setError(e.message) })
      .finally(() => { if (mounted) setIsLoading(false) })
    return () => { mounted = false }
  }, [])

  function canvasCoordinates(event) {
    const canvas = canvasRef.current
    const bounds = canvas.getBoundingClientRect()
    return {
      x: (event.clientX - bounds.left) * (canvas.width / bounds.width),
      y: (event.clientY - bounds.top) * (canvas.height / bounds.height),
    }
  }

  function handlePointerDown(event) {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    if (!context) {
      setError('Impossible d’ouvrir la zone de dessin dans ce navigateur.')
      return
    }
    const { x, y } = canvasCoordinates(event)
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.beginPath()
    context.moveTo(x, y)
    context.lineWidth = 5
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.strokeStyle = '#172554'
    canvas.setPointerCapture(event.pointerId)
    isDrawing.current = true
    setHasDrawing(true)
    setPreview('')
    setError('')
    setMessage('')
  }

  function handlePointerMove(event) {
    if (!isDrawing.current) return
    const context = canvasRef.current.getContext('2d')
    if (!context) return
    const { x, y } = canvasCoordinates(event)
    context.lineTo(x, y)
    context.stroke()
  }

  function finishDrawing() {
    if (!isDrawing.current) return
    isDrawing.current = false
    const canvas = canvasRef.current
    setPreview(canvas.toDataURL('image/png'))
  }

  function handleFile(file) {
    if (!file) return
    setMessage('')
    setError('')
    if (!file.type.startsWith('image/') || file.size > MAX_FILE_SIZE) {
      setError('La signature doit être une image de 2 Mo maximum.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setError('Impossible de lire le fichier.')
        return
      }
      const image = new Image()
      image.onload = () => {
        const canvas = canvasRef.current
        const context = canvas.getContext('2d')
        if (!context) {
          setError('Impossible d’ouvrir la zone de dessin dans ce navigateur.')
          return
        }
        const scale = Math.min(CANVAS_WIDTH / image.width, CANVAS_HEIGHT / image.height)
        const width = image.width * scale
        const height = image.height * scale
        context.clearRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, (CANVAS_WIDTH - width) / 2, (CANVAS_HEIGHT - height) / 2, width, height)
        setHasDrawing(true)
        setPreview(canvas.toDataURL('image/png'))
      }
      image.onerror = () => setError('Le fichier sélectionné ne peut pas être affiché comme image.')
      image.src = reader.result
    }
    reader.onerror = () => setError('Impossible de lire le fichier.')
    reader.readAsDataURL(file)
  }

  function handleFileInput(event) {
    handleFile(event.target.files?.[0])
    event.target.value = ''
  }

  function clearDrawing() {
    const canvas = canvasRef.current
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
    setHasDrawing(false)
    setPreview('')
    setError('')
  }

  async function handleSave() {
    setError('')
    if (!preview) {
      setError('Dessinez votre signature ou déposez une image avant de l’enregistrer.')
      return
    }
    try {
      await saveOwnSignature(preview)
      setCurrent(preview)
      clearDrawing()
      setMessage('Votre signature a été enregistrée.')
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">MON ESPACE</p>
          <h1>Ma signature</h1>
          <p className="page-description">Enregistrez une signature personnelle. Elle sera automatiquement utilisée pour vos visas.</p>
        </div>
      </div>
      <div className="signature-box">
        {isLoading ? <p role="status">Chargement…</p> : current
          ? <img alt="Votre signature enregistrée" src={current} />
          : <p>Aucune signature enregistrée pour le moment.</p>}
        <h2>{current ? 'Remplacer ma signature' : 'Créer ma signature'}</h2>
        <canvas
          aria-label="Zone pour dessiner votre signature"
          className="signature-drawing-canvas"
          height={CANVAS_HEIGHT}
          onPointerCancel={finishDrawing}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrawing}
          ref={canvasRef}
          width={CANVAS_WIDTH}
        />
        <div className="signature-editor-actions">
          <button className="signature-canvas-clear" disabled={!hasDrawing} onClick={clearDrawing} type="button">
            Effacer le dessin
          </button>
          <span>ou déposez une image de votre signature ci-dessous</span>
        </div>
        <label
          className={`signature-drop-zone${isDraggingOver ? ' is-dragging' : ''}`}
          onDragEnter={(event) => { event.preventDefault(); setIsDraggingOver(true) }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsDraggingOver(false)
          }}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            setIsDraggingOver(false)
            handleFile(event.dataTransfer.files?.[0])
          }}
        >
          <span>Glissez-déposez une image ici, ou cliquez pour la choisir</span>
          <small>Image, 2 Mo maximum</small>
          <input accept="image/*" type="file" onChange={handleFileInput} />
        </label>
        {preview && (
          <>
            <img alt="Aperçu de la nouvelle signature" src={preview} />
            <button disabled={isLoading} type="button" onClick={handleSave}>Enregistrer ma signature</button>
          </>
        )}
        {message && <p role="status">{message}</p>}
        {error && <p className="work-alert" role="alert">{error}</p>}
      </div>
    </section>
  )
}

export default SignaturePage
