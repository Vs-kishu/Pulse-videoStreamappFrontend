import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { videosAPI } from '../services/api'
import VideoPlayer from '../components/VideoPlayer'
import { StatusBadge, SensitivityBadge, ProgressBar, Button, Alert, Card, Spinner } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { getSocket } from '../services/socket'
import styles from './VideoDetail.module.css'

export default function VideoDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isEditor } = useAuth()
  const [video, setVideo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    videosAPI.get(id)
      .then(res => { setVideo(res.data.video); setEditForm({ title: res.data.video.title, description: res.data.video.description, tags: res.data.video.tags?.join(', '), category: res.data.video.category }) })
      .catch(err => setError(err.response?.data?.message || 'Video not found.'))
      .finally(() => setLoading(false))
  }, [id])

  // Real-time updates for this video
  useEffect(() => {
    const socket = getSocket()
    socket.on('processing:progress', ({ videoId, stage, progress }) => {
      if (videoId === id) setVideo(v => v ? { ...v, processingStage: stage, processingProgress: progress, status: 'processing' } : v)
    })
    socket.on('processing:complete', ({ videoId, sensitivity }) => {
      if (videoId === id) setVideo(v => v ? { ...v, status: 'completed', processingProgress: 100, streamReady: true, sensitivity } : v)
    })
    return () => { socket.off('processing:progress'); socket.off('processing:complete') }
  }, [id])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await videosAPI.update(id, { ...editForm })
      setVideo(res.data.video)
      setEditing(false)
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(`Delete "${video.title}"? This cannot be undone.`)) return
    setDeleting(true)
    try {
      await videosAPI.delete(id)
      navigate('/library')
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed.')
      setDeleting(false)
    }
  }

  if (loading) return <div className={styles.center}><Spinner size="lg" /></div>
  if (error && !video) return <div className={styles.center}><Alert variant="error">{error}</Alert><Link to="/library">← Back to Library</Link></div>

  const isProcessing = ['processing', 'queued'].includes(video.status)

  return (
    <div className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/library">← Library</Link> / {video.title}
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* Player or processing state */}
      <div className={styles.playerSection}>
        {video.streamReady && video.status === 'completed' ? (
          <VideoPlayer video={video} />
        ) : (
          <div className={styles.processingPlaceholder}>
            {video.status === 'failed' ? (
              <div className={styles.failedState}>
                <div className={styles.failedIcon}>✕</div>
                <h3>Processing Failed</h3>
                <p>{video.errorMessage || 'An error occurred during analysis.'}</p>
              </div>
            ) : (
              <div className={styles.processingState}>
                <div className={styles.processingSpinner} />
                <h3>Processing Video…</h3>
                <p>{video.processingStage?.replace(/_/g, ' ')}</p>
                <div className={styles.processingBar}>
                  <ProgressBar value={video.processingProgress || 0} variant="warn" />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className={styles.details}>
        {/* Info card */}
        <Card className={styles.infoCard}>
          <div className={styles.infoHeader}>
            {editing ? (
              <input
                value={editForm.title}
                onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))}
                className={styles.titleInput}
              />
            ) : (
              <h1 className={styles.title}>{video.title}</h1>
            )}
            <div className={styles.statusRow}>
              <StatusBadge status={video.status} />
              {video.status === 'completed' && <SensitivityBadge status={video.sensitivity?.status} />}
            </div>
          </div>

          {editing ? (
            <div className={styles.editForm}>
              <textarea
                value={editForm.description}
                onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Description…"
                rows={3}
              />
              <input
                value={editForm.tags}
                onChange={e => setEditForm(f => ({ ...f, tags: e.target.value }))}
                placeholder="Tags (comma-separated)"
              />
              <select value={editForm.category} onChange={e => setEditForm(f => ({ ...f, category: e.target.value }))}>
                {['uncategorized','training','marketing','product','internal','other'].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <div className={styles.editActions}>
                <Button size="sm" loading={saving} onClick={handleSave}>Save Changes</Button>
                <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
              </div>
            </div>
          ) : (
            <>
              {video.description && <p className={styles.description}>{video.description}</p>}
              {video.tags?.length > 0 && (
                <div className={styles.tags}>
                  {video.tags.map(t => <span key={t} className={styles.tag}>{t}</span>)}
                </div>
              )}
            </>
          )}

          {isEditor && !editing && (
            <div className={styles.actions}>
              <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
              <Button size="sm" variant="danger" loading={deleting} onClick={handleDelete}>Delete</Button>
            </div>
          )}
        </Card>

        {/* Metadata */}
        <Card className={styles.metaCard}>
          <h2 className={styles.sectionTitle}>File Information</h2>
          <div className={styles.metaGrid}>
            {[
              { label: 'Original Name', value: video.originalName },
              { label: 'Format', value: video.mimeType },
              { label: 'Size', value: video.formattedSize },
              { label: 'Duration', value: video.formattedDuration || '—' },
              { label: 'Category', value: video.category },
              { label: 'Views', value: video.views },
              { label: 'Uploaded', value: new Date(video.createdAt).toLocaleString() },
              { label: 'Uploaded by', value: video.uploadedBy?.name || '—' },
            ].map(({ label, value }) => (
              <div key={label} className={styles.metaItem}>
                <span className={styles.metaLabel}>{label}</span>
                <span className={styles.metaValue}>{value}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Sensitivity analysis */}
        {video.status === 'completed' && video.sensitivity && (
          <Card className={`${styles.sensitivityCard} ${styles[`sens_${video.sensitivity.status}`]}`}>
            <h2 className={styles.sectionTitle}>Sensitivity Analysis</h2>
            <div className={styles.sensitivityResult}>
              <div className={styles.sensitivityStatus}>
                <span className={styles.sensitivityIcon}>
                  {video.sensitivity.status === 'safe' ? '✓' : '⚑'}
                </span>
                <div>
                  <div className={styles.sensitivityLabel}>
                    {video.sensitivity.status === 'safe' ? 'Content is Safe' : 'Content Flagged'}
                  </div>
                  <div className={styles.sensitivitySub}>
                    Analysed {new Date(video.sensitivity.analyzedAt).toLocaleString()}
                  </div>
                </div>
              </div>
              {video.sensitivity.score != null && (
                <div className={styles.scoreBar}>
                  <ProgressBar
                    value={Math.round(video.sensitivity.score * 100)}
                    label="Sensitivity Score"
                    variant={video.sensitivity.status === 'safe' ? 'safe' : 'flagged'}
                  />
                </div>
              )}
            </div>

            {video.sensitivity.flags?.length > 0 && (
              <div className={styles.flagList}>
                <h3>Detected Issues</h3>
                {video.sensitivity.flags.map((f, i) => (
                  <div key={i} className={styles.flagItem}>
                    <span className={styles.flagName}>{f.category.replace(/_/g, ' ')}</span>
                    <span className={styles.flagConf}>{(f.confidence * 100).toFixed(1)}% confidence</span>
                    <span className={styles.flagTime}>at {f.timestamp?.toFixed(1)}s</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  )
}