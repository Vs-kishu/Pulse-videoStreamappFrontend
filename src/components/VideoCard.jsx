import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { StatusBadge, SensitivityBadge, ProgressBar, Button } from './UI'
import { videosAPI } from '../services/api'
import styles from './VideoCard.module.css'

export default function VideoCard({ video, onDelete, onPlay }) {
  const [deleting, setDeleting] = useState(false)
  const navigate = useNavigate()

  const handleDelete = async (e) => {
    e.stopPropagation()
    if (!confirm(`Delete "${video.title}"? This cannot be undone.`)) return
    setDeleting(true)
    try {
      await videosAPI.delete(video._id)
      onDelete?.(video._id)
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed')
      setDeleting(false)
    }
  }

  const handlePlay = (e) => {
    e.stopPropagation()
    if (video.streamReady) onPlay?.(video)
  }

  const isProcessing = ['processing', 'queued'].includes(video.status)
  const canPlay = video.streamReady && video.status === 'completed'

  const sizeLabel = (() => {
    const b = video.size
    if (b < 1048576) return `${(b/1024).toFixed(1)} KB`
    if (b < 1073741824) return `${(b/1048576).toFixed(1)} MB`
    return `${(b/1073741824).toFixed(2)} GB`
  })()

  return (
    <div className={styles.card} onClick={() => navigate(`/library/${video._id}`)}>
      <div className={styles.thumbnail}>
        <div className={styles.thumbInner}>
          {canPlay
            ? <span className={styles.playIcon}>▶</span>
            : isProcessing
              ? <div className={styles.processingIcon}>
                  <span className={styles.processingSpinner} />
                </div>
              : <span className={styles.fileIcon}>▤</span>
          }
        </div>
        <div className={styles.thumbBadges}>
          <StatusBadge status={video.status} />
        </div>
        {video.status === 'completed' && (
          <div className={styles.sensitivityOverlay}>
            <SensitivityBadge status={video.sensitivity?.status} />
          </div>
        )}
      </div>

      <div className={styles.body}>
        <h3 className={styles.title} title={video.title}>{video.title}</h3>

        <div className={styles.meta}>
          <span>{sizeLabel}</span>
          {video.formattedDuration && <span>{video.formattedDuration}</span>}
          <span>{new Date(video.createdAt).toLocaleDateString()}</span>
        </div>

        {isProcessing && (
          <div className={styles.progress}>
            <ProgressBar
              value={video.processingProgress || 0}
              label={video.processingStage?.replace(/_/g, ' ')}
              variant="warn"
            />
          </div>
        )}

        {video.sensitivity?.flags?.length > 0 && (
          <div className={styles.flags}>
            {video.sensitivity.flags.slice(0, 2).map((f, i) => (
              <span key={i} className={styles.flag}>{f.category.replace(/_/g, ' ')}</span>
            ))}
            {video.sensitivity.flags.length > 2 && (
              <span className={styles.flag}>+{video.sensitivity.flags.length - 2} more</span>
            )}
          </div>
        )}

        <div className={styles.actions} onClick={e => e.stopPropagation()}>
          {canPlay && (
            <Button size="sm" onClick={handlePlay}>▶ Play</Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => navigate(`/library/${video._id}`)}>
            Details
          </Button>
          <Button size="sm" variant="danger" loading={deleting} onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </div>
    </div>
  )
}