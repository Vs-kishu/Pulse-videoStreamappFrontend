import { useState } from 'react'
import { useVideos } from '../hooks/useVideos'
import VideoCard from '../components/VideoCard'
import VideoPlayer from '../components/VideoPlayer'
import { Modal, Button, Spinner, EmptyState } from '../components/UI'
import styles from './Library.module.css'

const STATUS_OPTS = ['', 'completed', 'processing', 'queued', 'failed']
const SENSITIVITY_OPTS = ['', 'safe', 'flagged', 'unknown']
const SORT_OPTS = [
  { value: 'createdAt', label: 'Date Added' },
  { value: 'title', label: 'Title' },
  { value: 'size', label: 'File Size' },
]

export default function Library() {
  const [filters, setFilters] = useState({
    status: '', sensitivity: '', search: '', sortBy: 'createdAt', sortOrder: 'desc', page: 1, limit: 12
  })
  const [playingVideo, setPlayingVideo] = useState(null)

  const { videos, pagination, loading, error, refetch } = useVideos(
    Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
  )

  const setFilter = (k, v) => setFilters(f => ({ ...f, [k]: v, page: 1 }))

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1>Video Library</h1>
        {pagination && (
          <span className={styles.total}>{pagination.total} video{pagination.total !== 1 ? 's' : ''}</span>
        )}
      </div>

      {/* Filters */}
      <div className={styles.filterBar}>
        <input
          className={styles.search}
          placeholder="Search videos…"
          value={filters.search}
          onChange={e => setFilter('search', e.target.value)}
        />
        <select value={filters.status} onChange={e => setFilter('status', e.target.value)}>
          <option value="">All Statuses</option>
          {STATUS_OPTS.filter(Boolean).map(s => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        <select value={filters.sensitivity} onChange={e => setFilter('sensitivity', e.target.value)}>
          <option value="">All Sensitivity</option>
          {SENSITIVITY_OPTS.filter(Boolean).map(s => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        <select value={filters.sortBy} onChange={e => setFilter('sortBy', e.target.value)}>
          {SORT_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <button
          className={styles.sortOrder}
          onClick={() => setFilter('sortOrder', filters.sortOrder === 'desc' ? 'asc' : 'desc')}
          title="Toggle sort direction"
        >
          {filters.sortOrder === 'desc' ? '↓' : '↑'}
        </button>
        {(filters.status || filters.sensitivity || filters.search) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFilters(f => ({ ...f, status: '', sensitivity: '', search: '', page: 1 }))}
          >
            Clear
          </Button>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className={styles.loadingWrap}>
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <div className={styles.errorWrap}>
          <p style={{ color: 'var(--flagged)' }}>{error}</p>
          <Button variant="secondary" size="sm" onClick={refetch}>Retry</Button>
        </div>
      ) : videos.length === 0 ? (
        <EmptyState
          icon="📭"
          title="No videos found"
          message="Try adjusting your filters or upload a new video."
        />
      ) : (
        <div className={styles.grid}>
          {videos.map(v => (
            <VideoCard
              key={v._id}
              video={v}
              onDelete={refetch}
              onPlay={setPlayingVideo}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className={styles.pagination}>
          <Button
            variant="secondary"
            size="sm"
            disabled={filters.page <= 1}
            onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}
          >
            ← Prev
          </Button>
          <span className={styles.pageInfo}>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={filters.page >= pagination.totalPages}
            onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}
          >
            Next →
          </Button>
        </div>
      )}

      {/* Video player modal */}
      <Modal
        open={!!playingVideo}
        onClose={() => setPlayingVideo(null)}
        title=""
      >
        {playingVideo && (
          <VideoPlayer video={playingVideo} onClose={() => setPlayingVideo(null)} />
        )}
      </Modal>
    </div>
  )
}