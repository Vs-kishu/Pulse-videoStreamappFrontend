import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useVideoStats } from '../hooks/useVideos'
import { useVideos } from '../hooks/useVideos'
import { Card, Spinner, SensitivityBadge, StatusBadge, ProgressBar } from '../components/UI'
import { getSocket } from '../services/socket'
import styles from './Dashboard.module.css'

export default function Dashboard() {
  const { user } = useAuth()
  const { stats, loading: statsLoading } = useVideoStats()
  const { videos: recentVideos, loading: videosLoading } = useVideos({ limit: 5, sortBy: 'createdAt', sortOrder: 'desc' })
  const [liveEvents, setLiveEvents] = useState([])

  // Listen for real-time events and show a live feed
useEffect(() => {
  if (!user?._id) return;

  const socket = getSocket();

  // Join the room
  socket.emit('join:user', user._id);

  const addEvent = (ev) => setLiveEvents(prev => [ev, ...prev].slice(0, 8));

  socket.on('processing:progress', ({ videoId, label, progress }) => {
    addEvent({ type: 'progress', videoId, label, progress, time: new Date() });
  });

  socket.on('processing:complete', ({ videoId, sensitivity }) => {
    addEvent({ type: 'complete', videoId, sensitivity, time: new Date() });
  });

  socket.on('processing:error', ({ videoId }) => {
    addEvent({ type: 'error', videoId, time: new Date() });
  });

  return () => {
    socket.off('processing:progress');
    socket.off('processing:complete');
    socket.off('processing:error');
  };
}, [user?._id]);

  const statCards = [
    { label: 'Total Videos', value: stats?.total ?? '—', icon: '▤', color: 'accent' },
    { label: 'Completed', value: stats?.byStatus?.completed ?? 0, icon: '✓', color: 'safe' },
    { label: 'Processing', value: (stats?.byStatus?.processing ?? 0) + (stats?.byStatus?.queued ?? 0), icon: '⟳', color: 'warn' },
    { label: 'Flagged', value: stats?.bySensitivity?.flagged ?? 0, icon: '⚑', color: 'flagged' },
  ]

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.greeting}>
            Good {getTimeOfDay()}, <span className={styles.name}>{user?.name?.split(' ')[0]}</span>
          </h1>
          <p className={styles.sub}>Here's what's happening in your video pipeline.</p>
        </div>
        <Link to="/upload" className={styles.uploadBtn}>
          <span>⬆</span> Upload Video
        </Link>
      </div>

      {/* Stat cards */}
      <div className={styles.statsGrid}>
        {statCards.map((s) => (
          <Card key={s.label} className={`${styles.statCard} ${styles[`stat_${s.color}`]}`}>
            {statsLoading ? (
              <div className="skeleton" style={{ height: 40, borderRadius: 6 }} />
            ) : (
              <>
                <div className={styles.statIcon}>{s.icon}</div>
                <div className={styles.statValue}>{s.value}</div>
                <div className={styles.statLabel}>{s.label}</div>
              </>
            )}
          </Card>
        ))}
      </div>

      <div className={styles.twoCol}>
        {/* Recent uploads */}
        <Card className={styles.recentCard}>
          <div className={styles.cardHeader}>
            <h2>Recent Uploads</h2>
            <Link to="/library">View all →</Link>
          </div>
          {videosLoading ? (
            <div className={styles.skeletonList}>
              {[...Array(4)].map((_, i) => (
                <div key={i} className="skeleton" style={{ height: 56, borderRadius: 8 }} />
              ))}
            </div>
          ) : recentVideos.length === 0 ? (
            <div className={styles.emptyMsg}>No videos yet. <Link to="/upload">Upload one!</Link></div>
          ) : (
            <div className={styles.videoList}>
              {recentVideos.map(v => (
                <Link key={v._id} to={`/library/${v._id}`} className={styles.videoRow}>
                  <div className={styles.videoRowIcon}>▤</div>
                  <div className={styles.videoRowInfo}>
                    <div className={styles.videoRowTitle}>{v.title}</div>
                    <div className={styles.videoRowMeta}>
                      {new Date(v.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className={styles.videoRowBadges}>
                    <StatusBadge status={v.status} />
                    {v.status === 'completed' && <SensitivityBadge status={v.sensitivity?.status} />}
                  </div>
                  {['processing','queued'].includes(v.status) && (
                    <div className={styles.miniProgress}>
                      <ProgressBar value={v.processingProgress || 0} variant="warn" />
                    </div>
                  )}
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Live event feed */}
        <Card className={styles.liveCard}>
          <div className={styles.cardHeader}>
            <h2>Live Activity</h2>
            <span className={styles.liveDot} />
          </div>
          {liveEvents.length === 0 ? (
            <div className={styles.emptyMsg}>Waiting for events…</div>
          ) : (
            <div className={styles.eventList}>
              {liveEvents.map((ev, i) => (
                <div key={i} className={`${styles.event} ${styles[`event_${ev.type}`]}`}>
                  <span className={styles.eventIcon}>
                    {ev.type === 'complete' ? '✓' : ev.type === 'error' ? '✕' : '⟳'}
                  </span>
                  <div className={styles.eventInfo}>
                    {ev.type === 'progress' && (
                      <>
                        <div className={styles.eventText}>{ev.label}</div>
                        <ProgressBar value={ev.progress} variant="warn" />
                      </>
                    )}
                    {ev.type === 'complete' && (
                      <div className={styles.eventText}>
                        Processing complete —{' '}
                        <SensitivityBadge status={ev.sensitivity?.status} />
                      </div>
                    )}
                    {ev.type === 'error' && (
                      <div className={styles.eventText}>Processing failed</div>
                    )}
                    <div className={styles.eventTime}>{ev.time.toLocaleTimeString()}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Sensitivity breakdown */}
      {stats && (
        <Card className={styles.breakdownCard}>
          <h2 className={styles.breakdownTitle}>Sensitivity Breakdown</h2>
          <div className={styles.breakdownGrid}>
            {[
              { label: 'Safe', key: 'safe', color: 'safe' },
              { label: 'Flagged', key: 'flagged', color: 'flagged' },
              { label: 'Pending', key: 'unknown', color: 'default' },
            ].map(({ label, key, color }) => {
              const count = stats.bySensitivity?.[key] ?? 0
              const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0
              return (
                <div key={key} className={styles.breakdownItem}>
                  <div className={styles.breakdownLabel}>{label}</div>
                  <div className={styles.breakdownCount}>{count}</div>
                  <ProgressBar value={pct} variant={color} />
                  <div className={styles.breakdownPct}>{pct}%</div>
                </div>
              )
            })}
          </div>
        </Card>
      )}
    </div>
  )
}

function getTimeOfDay() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}