import { useRef, useState, useEffect } from 'react'
import { videosAPI } from '../services/api'
import styles from './VideoPlayer.module.css'

export default function VideoPlayer({ video, onClose }) {
  const videoRef = useRef(null)
  const [blobUrl, setBlobUrl] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [muted, setMuted] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  // Fetch video blob with auth token so Authorization header is sent
  useEffect(() => {
    const token = localStorage.getItem('token')
    const streamUrl = videosAPI.streamUrl(video._id)

    setLoading(true)
    setError('')

    fetch(streamUrl, {
      headers: { Authorization: 'Bearer ' + token },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load video (' + res.status + ')')
        return res.blob()
      })
      .then((blob) => {
        const url = URL.createObjectURL(blob)
        setBlobUrl(url)
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })

    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl)
    }
  }, [video._id])

  const toggle = () => {
    const v = videoRef.current
    if (!v) return
    playing ? v.pause() : v.play()
    setPlaying(!playing)
  }

  const onTimeUpdate = () => {
    const v = videoRef.current
    if (!v) return
    setProgress((v.currentTime / v.duration) * 100 || 0)
  }

  const onLoadedMetadata = () => {
    if (videoRef.current) setDuration(videoRef.current.duration)
  }

  const seek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const pct = (e.clientX - rect.left) / rect.width
    if (videoRef.current) videoRef.current.currentTime = pct * videoRef.current.duration
  }

  const fmtTime = (s) => {
    if (!s || isNaN(s)) return '0:00'
    const m = Math.floor(s / 60)
    const sec = Math.floor(s % 60)
    return m + ':' + String(sec).padStart(2, '0')
  }

  const toggleFullscreen = () => {
    const wrap = videoRef.current?.parentElement
    if (!document.fullscreenElement) {
      wrap?.requestFullscreen()
      setFullscreen(true)
    } else {
      document.exitFullscreen()
      setFullscreen(false)
    }
  }

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume
      videoRef.current.muted = muted
    }
  }, [volume, muted])

  return (
    <div className={styles.playerWrap}>
      <div className={styles.playerHeader}>
        <div className={styles.playerTitle}>{video.title}</div>
        {onClose && (
          <button className={styles.closeBtn} onClick={onClose}>✕ Close</button>
        )}
      </div>

      <div className={styles.videoContainer}>
        {loading && (
          <div className={styles.loadingOverlay}>
            <div className={styles.loadingSpinner} />
            <span>Loading video…</span>
          </div>
        )}

        {error && (
          <div className={styles.errorOverlay}>
            <span>⚠ {error}</span>
          </div>
        )}

        {blobUrl && !error && (
          <video
            ref={videoRef}
            src={blobUrl}
            className={styles.video}
            onTimeUpdate={onTimeUpdate}
            onLoadedMetadata={onLoadedMetadata}
            onEnded={() => setPlaying(false)}
            onClick={toggle}
            preload="metadata"
          />
        )}

        {blobUrl && !error && (
          <div className={styles.controls}>
            <div className={styles.progressBar} onClick={seek}>
              <div className={styles.progressFill} style={{ width: progress + '%' }} />
            </div>
            <div className={styles.controlRow}>
              <div className={styles.leftControls}>
                <button className={styles.ctrlBtn} onClick={toggle}>
                  {playing ? '⏸' : '▶'}
                </button>
                <button className={styles.ctrlBtn} onClick={() => setMuted(!muted)}>
                  {muted ? '🔇' : '🔊'}
                </button>
                <input
                  type="range" min="0" max="1" step="0.05"
                  value={muted ? 0 : volume}
                  onChange={e => { setVolume(+e.target.value); setMuted(false) }}
                  className={styles.volumeSlider}
                />
                <span className={styles.timeDisplay}>
                  {fmtTime(videoRef.current?.currentTime)} / {fmtTime(duration)}
                </span>
              </div>
              <div className={styles.rightControls}>
                <button className={styles.ctrlBtn} onClick={toggleFullscreen}>
                  {fullscreen ? '⊠' : '⛶'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className={styles.videoMeta}>
        <div className={styles.metaItem}>
          <span className={styles.metaLabel}>Sensitivity</span>
          <span style={{ color: video.sensitivity?.status === 'safe' ? 'var(--safe)' : 'var(--flagged)', textTransform: 'capitalize' }}>
            {video.sensitivity?.status || 'Unknown'}
          </span>
        </div>
        {video.sensitivity?.score != null && (
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Score</span>
            <span>{(video.sensitivity.score * 100).toFixed(1)}%</span>
          </div>
        )}
        <div className={styles.metaItem}>
          <span className={styles.metaLabel}>Views</span>
          <span>{(video.views || 0) + 1}</span>
        </div>
      </div>
    </div>
  )
}