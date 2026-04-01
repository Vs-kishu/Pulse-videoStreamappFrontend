import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { videosAPI } from '../services/api'
import { Button, Alert, ProgressBar, Card } from '../components/UI'
import styles from './Upload.module.css'

// List every extension explicitly — this is what makes the file picker show all video types
const ACCEPT_EXTENSIONS = '.mp4,.mkv,.mov,.avi,.wmv,.webm,.flv,.m4v,.mpg,.mpeg,.3gp,.3g2,.ts,.ogv,.h264,.asf,video/*'
const MAX_SIZE = 500 * 1024 * 1024 // 500 MB

export default function Upload() {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [file, setFile] = useState(null)
  const [form, setForm] = useState({ title: '', description: '', tags: '', category: 'uncategorized' })
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(null)

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const validateFile = (f) => {
    // Only block by size — let the backend decide on format
    if (f.size > MAX_SIZE) {
      return `File too large. Max 500 MB (your file: ${(f.size / 1048576).toFixed(1)} MB)`
    }
    return null
  }

  const handleFile = (f) => {
    const err = validateFile(f)
    if (err) { setError(err); setFile(null); return }
    setError('')
    setFile(f)
    if (!form.title) setForm(prev => ({ ...prev, title: f.name.replace(/\.[^.]+$/, '') }))
  }

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [])

  const onDragOver = (e) => { e.preventDefault(); setDragging(true) }
  const onDragLeave = () => setDragging(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file) { setError('Please select a video file.'); return }
    setError('')
    setUploading(true)
    setUploadProgress(0)

    const data = new FormData()
    data.append('video', file)
    data.append('title', form.title || file.name)
    data.append('description', form.description)
    data.append('tags', form.tags)
    data.append('category', form.category)

    try {
      const res = await videosAPI.upload(data, setUploadProgress)
      setSuccess(res.data.video)
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const formatSize = (bytes) => {
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / 1048576).toFixed(1)} MB`
  }

  if (success) {
    return (
      <div className={styles.page}>
        <Card className={styles.successCard}>
          <div className={styles.successIcon}>✓</div>
          <h2>Upload Successful!</h2>
          <p>
            <strong>{success.title}</strong> has been uploaded and is being analysed for content sensitivity.
            You'll receive real-time updates on the Dashboard.
          </p>
          <div className={styles.successActions}>
            <Button onClick={() => navigate('/dashboard')}>View Dashboard</Button>
            <Button variant="secondary" onClick={() => {
              setFile(null); setSuccess(null)
              setForm({ title: '', description: '', tags: '', category: 'uncategorized' })
            }}>
              Upload Another
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1>Upload Video</h1>
        <p>Upload any video file to analyse its content sensitivity and make it available for streaming.</p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <div className={styles.layout}>
        {/* Drop zone */}
        <div
          className={`${styles.dropZone} ${dragging ? styles.dragging : ''} ${file ? styles.hasFile : ''}`}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => !file && fileInputRef.current?.click()}
        >
          {/* Hidden file input with ALL extensions listed explicitly */}
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPT_EXTENSIONS}
            style={{ display: 'none' }}
            onChange={e => { if (e.target.files[0]) handleFile(e.target.files[0]) }}
          />

          {file ? (
            <div className={styles.filePreview}>
              <div className={styles.fileIcon}>▤</div>
              <div className={styles.fileDetails}>
                <div className={styles.fileName}>{file.name}</div>
                <div className={styles.fileMeta}>{formatSize(file.size)} · {file.type || 'video file'}</div>
              </div>
              <button
                className={styles.removeFile}
                onClick={e => { e.stopPropagation(); setFile(null) }}
              >✕</button>
            </div>
          ) : (
            <div className={styles.dropContent}>
              <div className={styles.dropIcon}>⬆</div>
              <div className={styles.dropTitle}>Drop your video here</div>
              <div className={styles.dropSub}>or click to browse</div>
              <div className={styles.dropFormats}>
                MP4 · MKV · MOV · AVI · WMV · WebM · FLV · MPG · 3GP · and more · up to 500 MB
              </div>
            </div>
          )}
        </div>

        {/* Metadata form */}
        <Card className={styles.formCard}>
          <h2 className={styles.formTitle}>Video Details</h2>
          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.field}>
              <label>Title *</label>
              <input value={form.title} onChange={set('title')} placeholder="Enter video title" required />
            </div>
            <div className={styles.field}>
              <label>Description</label>
              <textarea
                value={form.description}
                onChange={set('description')}
                placeholder="Describe this video…"
                rows={3}
                style={{ resize: 'vertical' }}
              />
            </div>
            <div className={styles.field}>
              <label>Tags <span className={styles.hint}>(comma-separated)</span></label>
              <input value={form.tags} onChange={set('tags')} placeholder="training, product, demo" />
            </div>
            <div className={styles.field}>
              <label>Category</label>
              <select value={form.category} onChange={set('category')}>
                <option value="uncategorized">Uncategorized</option>
                <option value="training">Training</option>
                <option value="marketing">Marketing</option>
                <option value="product">Product</option>
                <option value="internal">Internal</option>
                <option value="other">Other</option>
              </select>
            </div>

            {uploading && (
              <ProgressBar value={uploadProgress} label="Uploading…" variant="warn" />
            )}

            <Button
              type="submit"
              size="lg"
              loading={uploading}
              disabled={!file}
              style={{ width: '100%', marginTop: 4 }}
            >
              {uploading ? `Uploading ${uploadProgress}%` : '⬆ Upload Video'}
            </Button>
          </form>
        </Card>
      </div>

      {/* Pipeline info */}
      <Card className={styles.infoCard}>
        <h3>What happens after upload?</h3>
        <div className={styles.steps}>
          {[
            { icon: '✓', label: 'File Validation', desc: 'Format, size, and integrity checks' },
            { icon: '⬡', label: 'Metadata Extraction', desc: 'Duration, resolution, codec info' },
            { icon: '◎', label: 'Content Analysis', desc: 'Frame-by-frame sensitivity scanning' },
            { icon: '⊛', label: 'Classification', desc: 'Safe or Flagged with confidence score' },
            { icon: '▶', label: 'Stream Ready', desc: 'Video available for playback' },
          ].map((step, i) => (
            <div key={i} className={styles.step}>
              <div className={styles.stepIcon}>{step.icon}</div>
              <div>
                <div className={styles.stepLabel}>{step.label}</div>
                <div className={styles.stepDesc}>{step.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}