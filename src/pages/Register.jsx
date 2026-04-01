import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Button, Alert } from '../components/UI'
import styles from './Auth.module.css'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', organisation: '', role: 'editor' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return }
    setLoading(true)
    try {
      await register(form)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.bg} />
      <div className={styles.card}>
        <div className={styles.brand}>
          <span className={styles.brandIcon}>◈</span>
          <span className={styles.brandName}>VideoVault</span>
        </div>
        <h1 className={styles.heading}>Create account</h1>
        <p className={styles.sub}>Start managing your videos</p>

        {error && <Alert variant="error">{error}</Alert>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label>Full Name</label>
            <input value={form.name} onChange={set('name')} required placeholder="Jane Smith" />
          </div>
          <div className={styles.field}>
            <label>Email</label>
            <input type="email" value={form.email} onChange={set('email')} required placeholder="you@example.com" />
          </div>
          <div className={styles.field}>
            <label>Password</label>
            <input type="password" value={form.password} onChange={set('password')} required placeholder="Min 8 characters" />
          </div>
          <div className={styles.field}>
            <label>Organisation <span style={{color:'var(--text3)'}}>(optional)</span></label>
            <input value={form.organisation} onChange={set('organisation')} placeholder="Acme Corp" />
          </div>
          <div className={styles.field}>
            <label>Role</label>
            <select value={form.role} onChange={set('role')}>
              <option value="editor">Editor — upload & manage videos</option>
              <option value="viewer">Viewer — watch assigned videos</option>
            </select>
          </div>
          <Button type="submit" size="lg" loading={loading} style={{ width: '100%' }}>
            Create Account
          </Button>
        </form>

        <p className={styles.switchLink}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}