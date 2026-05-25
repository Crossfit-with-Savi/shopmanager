import React, { useEffect, useState } from 'react'
import { usersApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, UserCog, Shield } from 'lucide-react'
import { format } from 'date-fns'

export default function UsersPage() {
  const { user: me }          = useAuth()
  const [users, setUsers]     = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing]   = useState<any>(null)
  const [deleting, setDeleting] = useState<any>(null)

  const fetch = async () => {
    try { const { data } = await usersApi.getAll(); setUsers(data) }
    catch { toast.error('Gabim') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetch() }, [])

  const handleDelete = async () => {
    if (deleting.id === me?.id) return toast.error('Nuk mund të fshini llogarinë tuaj!')
    try { await usersApi.remove(deleting.id); toast.success('Përdoruesi u fshi'); setDeleting(null); fetch() }
    catch { toast.error('Gabim gjatë fshirjes') }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Menaxhimi i Përdoruesve</div>
          <div className="page-subtitle">{users.length} përdorues</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setShowModal(true) }}>
          <Plus size={16}/> Përdorues i Ri
        </button>
      </div>

      <div className="alert alert-warning" style={{ display:'flex', alignItems:'center', gap:8 }}>
        <Shield size={16}/> Kjo faqe është vetëm për administratorët. Kini kujdes kur modifikoni llogaritë e përdoruesve.
      </div>

      <div className="card">
        {loading ? <div className="loading"><UserCog size={28}/></div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Emri</th><th>Email</th><th>Roli</th><th>Statusi</th><th>Krijuar më</th><th>Veprime</th></tr></thead>
              <tbody>
                {users.map((u: any) => (
                  <tr key={u.id} style={{ background: u.id === me?.id ? 'var(--primary-light)' : undefined }}>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <div style={{ width:32, height:32, borderRadius:'50%', background:'var(--primary)', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:600, fontSize:13, flexShrink:0 }}>
                          {u.name?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight:500 }}>{u.name}</div>
                          {u.id === me?.id && <div style={{ fontSize:11, color:'var(--primary)' }}>Ju</div>}
                        </div>
                      </div>
                    </td>
                    <td style={{ color:'var(--primary)', fontSize:13 }}>{u.email}</td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge-purple' : 'badge-blue'}`}>
                        {u.role === 'admin' ? '👑 Admin' : '👤 Staf'}
                      </span>
                    </td>
                    <td><span className={`badge ${u.isActive ? 'badge-green' : 'badge-gray'}`}>{u.isActive ? 'Aktiv' : 'Joaktiv'}</span></td>
                    <td style={{ fontSize:12, color:'var(--gray-500)' }}>{format(new Date(u.createdAt), 'dd/MM/yyyy')}</td>
                    <td>
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="btn-icon" onClick={() => { setEditing(u); setShowModal(true) }}><Pencil size={14}/></button>
                        {u.id !== me?.id && (
                          <button className="btn-icon" style={{ color:'var(--danger)' }} onClick={() => setDeleting(u)}><Trash2 size={14}/></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && <UserModal editing={editing} onClose={() => setShowModal(false)} onSaved={() => { setShowModal(false); fetch() }}/>}

      {deleting && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth:380 }}>
            <div className="modal-header"><span className="modal-title">Fshi Përdoruesin</span></div>
            <div className="modal-body"><p>A deaktivoni përdoruesin <strong>"{deleting.name}"</strong>?</p></div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleting(null)}>Anulo</button>
              <button className="btn btn-danger" onClick={handleDelete}>Deaktivo</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function UserModal({ editing, onClose, onSaved }: any) {
  const [form, setForm]     = useState<any>(editing ? { ...editing, password: '' } : { role: 'staff', isActive: true })
  const [saving, setSaving] = useState(false)
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name?.trim()) return toast.error('Emri kërkohet')
    if (!form.email?.trim()) return toast.error('Email kërkohet')
    if (!editing && !form.password) return toast.error('Fjalëkalimi kërkohet')
    setSaving(true)
    try {
      const payload: any = { name: form.name, email: form.email, role: form.role, isActive: form.isActive }
      if (form.password) payload.password = form.password
      if (editing) await usersApi.update(editing.id, payload)
      else         await usersApi.create(payload)
      toast.success(editing ? 'Përdoruesi u përditësua' : 'Përdoruesi u shtua')
      onSaved()
    } catch (err: any) { toast.error(err.response?.data?.message || 'Gabim') }
    finally { setSaving(false) }
  }

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{editing ? 'Edito Përdoruesin' : 'Përdorues i Ri'}</span>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>Emri i Plotë <span className="required">*</span></label>
              <input value={form.name || ''} onChange={e => set('name', e.target.value)} placeholder="Emri Mbiemri"/>
            </div>
            <div className="form-group">
              <label>Email <span className="required">*</span></label>
              <input type="email" value={form.email || ''} onChange={e => set('email', e.target.value)} placeholder="email@shembull.com"/>
            </div>
            <div className="form-group">
              <label>{editing ? 'Fjalëkalimi i Ri (lër bosh pa ndryshuar)' : 'Fjalëkalimi'} {!editing && <span className="required">*</span>}</label>
              <input type="password" value={form.password || ''} onChange={e => set('password', e.target.value)} placeholder="Min. 6 karaktere"/>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Roli</label>
                <select value={form.role || 'staff'} onChange={e => set('role', e.target.value)}>
                  <option value="staff">👤 Staf</option>
                  <option value="admin">👑 Admin</option>
                </select>
              </div>
              <div className="form-group">
                <label>Statusi</label>
                <select value={form.isActive ? '1' : '0'} onChange={e => set('isActive', e.target.value === '1')}>
                  <option value="1">Aktiv</option>
                  <option value="0">Joaktiv</option>
                </select>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Anulo</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Duke ruajtur...' : editing ? 'Ruaj' : 'Shto'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
