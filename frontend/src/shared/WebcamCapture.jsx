import { useState, useRef, useCallback, useEffect } from 'react'
import { Camera, X, RotateCcw } from 'lucide-react'

function WebcamCapture({ onCapture, onClose }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.onloadedmetadata = () => setReady(true)
      }
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        setError('Camera access denied. Please allow camera access in your browser settings.')
      } else if (err.name === 'NotFoundError') {
        setError('No camera found on this device.')
      } else {
        setError('Could not access camera: ' + err.message)
      }
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setReady(false)
  }, [])

  useEffect(() => {
    startCamera()
    return () => stopCamera()
  }, [startCamera, stopCamera])

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return
    const video = videoRef.current
    const canvas = canvasRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0)
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `webcam_${Date.now()}.jpg`, { type: 'image/jpeg' })
        const previewUrl = URL.createObjectURL(blob)
        onCapture(file, previewUrl)
        stopCamera()
        onClose()
      }
    }, 'image/jpeg', 0.9)
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 10000,
      background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center',
    }} onClick={onClose}>
      <div style={{
        background: '#fff', borderRadius: 16, padding: 24, maxWidth: 520, width: '90%',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Take Photo</h3>
          <button onClick={() => { stopCamera(); onClose() }} style={{
            background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4,
          }}><X size={20} /></button>
        </div>

        {error ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#dc2626' }}>
            <p style={{ marginBottom: 16 }}>{error}</p>
            <button onClick={() => { setError(''); startCamera() }} style={{
              display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px',
              background: '#2563eb', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer',
            }}><RotateCcw size={14} /> Retry</button>
          </div>
        ) : (
          <>
            <div style={{ borderRadius: 12, overflow: 'hidden', background: '#000', position: 'relative' }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ width: '100%', display: 'block', transform: 'scaleX(-1)' }}
              />
              {!ready && (
                <div style={{
                  position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontSize: 14,
                }}>Starting camera...</div>
              )}
            </div>
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 16 }}>
              <button onClick={() => { stopCamera(); onClose() }} style={{
                padding: '10px 24px', background: '#f3f4f6', color: '#374151',
                border: '1px solid #e5e7eb', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 500,
              }}>Cancel</button>
              <button onClick={capturePhoto} disabled={!ready} style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '10px 24px', background: ready ? '#2563eb' : '#93c5fd', color: '#fff',
                border: 'none', borderRadius: 8, cursor: ready ? 'pointer' : 'default', fontSize: 14, fontWeight: 500,
              }}><Camera size={16} /> Capture</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default WebcamCapture
