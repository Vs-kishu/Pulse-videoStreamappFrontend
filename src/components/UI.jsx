import styles from './UI.module.css'

// ── Button ────────────────────────────────────────────────────────────────────
export const Button = ({ children, variant = 'primary', size = 'md', loading, disabled, className = '', ...props }) => (
  <button
    className={`${styles.btn} ${styles[variant]} ${styles[size]} ${loading ? styles.loading : ''} ${className}`}
    disabled={disabled || loading}
    {...props}
  >
    {loading && <span className={styles.spinner} />}
    {children}
  </button>
)

// ── Badge ─────────────────────────────────────────────────────────────────────
export const Badge = ({ children, variant = 'default', className = '' }) => (
  <span className={`${styles.badge} ${styles[`badge_${variant}`]} ${className}`}>
    {children}
  </span>
)

// ── StatusBadge ───────────────────────────────────────────────────────────────
export const StatusBadge = ({ status }) => {
  const map = {
    completed: { label: 'Completed', variant: 'safe' },
    processing: { label: 'Processing', variant: 'warn' },
    queued: { label: 'Queued', variant: 'default' },
    failed: { label: 'Failed', variant: 'flagged' },
    uploading: { label: 'Uploading', variant: 'warn' },
  }
  const { label, variant } = map[status] || { label: status, variant: 'default' }
  return <Badge variant={variant}>{label}</Badge>
}

// ── SensitivityBadge ──────────────────────────────────────────────────────────
export const SensitivityBadge = ({ status }) => {
  const map = {
    safe: { label: '✓ Safe', variant: 'safe' },
    flagged: { label: '⚠ Flagged', variant: 'flagged' },
    unknown: { label: '— Pending', variant: 'default' },
  }
  const { label, variant } = map[status] || { label: '— Pending', variant: 'default' }
  return <Badge variant={variant}>{label}</Badge>
}

// ── Card ──────────────────────────────────────────────────────────────────────
export const Card = ({ children, className = '', ...props }) => (
  <div className={`${styles.card} ${className}`} {...props}>{children}</div>
)

// ── ProgressBar ───────────────────────────────────────────────────────────────
export const ProgressBar = ({ value = 0, label, variant = 'default' }) => (
  <div className={styles.progressWrap}>
    {label && <div className={styles.progressLabel}>{label}</div>}
    <div className={styles.progressTrack}>
      <div
        className={`${styles.progressFill} ${styles[`progress_${variant}`]}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
    <div className={styles.progressValue}>{value}%</div>
  </div>
)

// ── Spinner ───────────────────────────────────────────────────────────────────
export const Spinner = ({ size = 'md' }) => (
  <span className={`${styles.spinnerIcon} ${styles[`spinner_${size}`]}`} />
)

// ── Alert ─────────────────────────────────────────────────────────────────────
export const Alert = ({ children, variant = 'error', className = '' }) => (
  <div className={`${styles.alert} ${styles[`alert_${variant}`]} ${className}`}>{children}</div>
)

// ── Modal ─────────────────────────────────────────────────────────────────────
export const Modal = ({ open, onClose, title, children }) => {
  if (!open) return null
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3>{title}</h3>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>
        <div className={styles.modalBody}>{children}</div>
      </div>
    </div>
  )
}

// ── Empty State ───────────────────────────────────────────────────────────────
export const EmptyState = ({ icon = '📭', title, message, action }) => (
  <div className={styles.emptyState}>
    <div className={styles.emptyIcon}>{icon}</div>
    <h3>{title}</h3>
    {message && <p>{message}</p>}
    {action}
  </div>
)