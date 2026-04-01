import { useState, useEffect } from 'react'
import { adminAPI } from '../services/api'
import { Button, Badge, Alert, Card, Spinner, Modal } from '../components/UI'
import styles from './Admin.module.css'

const ROLES = ['viewer', 'editor', 'admin']

export default function Admin() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [editingUser, setEditingUser] = useState(null)
  const [saving, setSaving] = useState(false)

  const fetchUsers = () => {
    setLoading(true)
    adminAPI.getUsers({ search, role: roleFilter, limit: 50 })
      .then(res => setUsers(res.data.data))
      .catch(err => setError(err.response?.data?.message || 'Failed to load users.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchUsers() }, [search, roleFilter])

  const handleUpdate = async () => {
    setSaving(true)
    try {
      await adminAPI.updateUser(editingUser._id, {
        role: editingUser.role,
        isActive: editingUser.isActive,
      })
      setUsers(prev => prev.map(u => u._id === editingUser._id ? editingUser : u))
      setEditingUser(null)
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (user) => {
    if (!confirm(`Delete user "${user.name}"? This cannot be undone.`)) return
    try {
      await adminAPI.deleteUser(user._id)
      setUsers(prev => prev.filter(u => u._id !== user._id))
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed.')
    }
  }

  const roleCounts = users.reduce((acc, u) => { acc[u.role] = (acc[u.role] || 0) + 1; return acc }, {})

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <h1>Admin Panel</h1>
        <p>Manage users, roles, and permissions across your organisation.</p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* Summary cards */}
      <div className={styles.summaryGrid}>
        {[
          { label: 'Total Users', value: users.length, icon: '◉', color: 'accent' },
          { label: 'Admins', value: roleCounts.admin || 0, icon: '⚙', color: 'flagged' },
          { label: 'Editors', value: roleCounts.editor || 0, icon: '✎', color: 'warn' },
          { label: 'Viewers', value: roleCounts.viewer || 0, icon: '◎', color: 'safe' },
        ].map(s => (
          <Card key={s.label} className={`${styles.summaryCard} ${styles[`sum_${s.color}`]}`}>
            <div className={styles.sumIcon}>{s.icon}</div>
            <div className={styles.sumValue}>{s.value}</div>
            <div className={styles.sumLabel}>{s.label}</div>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className={styles.filterRow}>
        <input
          placeholder="Search users…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: 240 }}
        />
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} style={{ width: 'auto', minWidth: 130 }}>
          <option value="">All Roles</option>
          {ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
        </select>
      </div>

      {/* User table */}
      <Card className={styles.tableCard}>
        {loading ? (
          <div className={styles.loadingWrap}><Spinner size="md" /></div>
        ) : users.length === 0 ? (
          <div className={styles.emptyMsg}>No users found.</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Organisation</th>
                  <th>Last Login</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id} className={!u.isActive ? styles.inactive : ''}>
                    <td>
                      <div className={styles.userCell}>
                        <div className={styles.userAvatar}>{u.name?.[0]?.toUpperCase()}</div>
                        <div>
                          <div className={styles.userName}>{u.name}</div>
                          <div className={styles.userEmail}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <Badge variant={u.role === 'admin' ? 'flagged' : u.role === 'editor' ? 'warn' : 'default'}>
                        {u.role}
                      </Badge>
                    </td>
                    <td>
                      <Badge variant={u.isActive ? 'safe' : 'default'}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className={styles.orgCell}>{u.organisation || '—'}</td>
                    <td className={styles.dateCell}>
                      {u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : 'Never'}
                    </td>
                    <td>
                      <div className={styles.rowActions}>
                        <Button size="sm" variant="secondary" onClick={() => setEditingUser({ ...u })}>
                          Edit
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleDelete(u)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Edit user modal */}
      <Modal open={!!editingUser} onClose={() => setEditingUser(null)} title="Edit User">
        {editingUser && (
          <div className={styles.editForm}>
            <div className={styles.editUserInfo}>
              <strong>{editingUser.name}</strong>
              <span>{editingUser.email}</span>
            </div>
            <div className={styles.field}>
              <label>Role</label>
              <select
                value={editingUser.role}
                onChange={e => setEditingUser(u => ({ ...u, role: e.target.value }))}
              >
                {ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
              </select>
            </div>
            <div className={styles.field}>
              <label>Account Status</label>
              <select
                value={editingUser.isActive ? 'active' : 'inactive'}
                onChange={e => setEditingUser(u => ({ ...u, isActive: e.target.value === 'active' }))}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className={styles.editActions}>
              <Button loading={saving} onClick={handleUpdate}>Save Changes</Button>
              <Button variant="secondary" onClick={() => setEditingUser(null)}>Cancel</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}