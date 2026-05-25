import React, { useEffect, useState } from 'react'
import { suppliersApi } from '../../services/api'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Truck } from 'lucide-react'

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [loading, setLoading]     = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing]     = useState<any>(null)
  const [deleting, setDeleting]   = useState<any>(null)

  const fetch = async () => {
    try { const { data } = await suppliersApi.getAll(); setSuppliers(data) }
    catch { toast.error('Gabim në ngarkimin e furnitorëve') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetch() }, [])

  const handleDelete = async () => {
    try { await suppliersApi.remove(deleting.id); toast.success('Furnitori u fshi'); setDeleting(null); fetch() }
    catch { toast.error('Gabim gjatë fshirjes') }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Furnitorët</div>
          <div className="page-subtitle">{suppliers.length} furnitorë</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setShowModal(true) }}>
          <Plus size={16}/> Furnitor i Ri
        </button>
      </div>

      <div className="card">
        {loading ? <div className="loading"><Truck size={28}/></div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Emri</th><th>Kontakti</th><th>Email</th><th>Tel</th><th>Qyteti</th><th>Statusi</th><th>Veprime</th></tr></thead>
              <tbody>
                {suppliers.length === 0 ? (
                  <tr><td colSpan={7}><div className="empty-state"><Truck size={32}/><p>Nuk ka furnitorë</p></div></td></tr>
                ) : suppliers.map((s: any) => (
                  <tr key={s.id}>
                    <td><strong>{s.name}</strong></td>
                    <td>{s.contactName || '—'}</td>
                    <td style={{ color:'var(--primary)', fontSize:13 }}>{s.email || '—'}</td>
                    <td>{s.phone || '—'}</td>
                    <td>{s.city || '—'}</td>
                    <td><span className={`badge ${s.isActive ? 'badge-green' : 'badge-gray'}`}>{s.isActive ? 'Aktiv' : 'Joaktiv'}</span></td>
                    <td>
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="btn-icon" onClick={() => { setEditing(s); setShowModal(true) }}><Pencil size={14}/></button>
                        <button className="btn-icon" style={{ color:'var(--danger)' }} onClick={() => setDeleting(s)}><Trash2 size={14}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && <SupplierModal editing={editing} onClose={() => setShowModal(false)} onSaved={() => { setShowModal(false); fetch() }}/>}

      {deleting && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth:380 }}>
            <div className="modal-header"><span className="modal-title">Fshi Furnitorin</span></div>
            <div className="modal-body"><p>A fshini furnitorin <strong>"{deleting.name}"</strong>?</p></div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleting(null)}>Anulo</button>
              <button className="btn btn-danger" onClick={handleDelete}>Fshi</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SupplierModal({ editing, onClose, onSaved }: any) {
  const [form, setForm]     = useState<any>(editing || { country: 'Albania', isActive: true })
  const [saving, setSaving] = useState(false)
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name?.trim()) return toast.error('Emri kërkohet')
    setSaving(true)
    try {
      if (editing) await suppliersApi.update(editing.id, form)
      else         await suppliersApi.create(form)
      toast.success(editing ? 'Furnitori u përditësua' : 'Furnitori u shtua')
      onSaved()
    } catch (err: any) { toast.error(err.response?.data?.message || 'Gabim') }
    finally { setSaving(false) }
  }

  return (
    <div className="modal-overlay">
      <div className="modal modal-lg">
        <div className="modal-header">
          <span className="modal-title">{editing ? 'Edito Furnitorin' : 'Furnitor i Ri'}</span>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-group">
                <label>Emri Kompanisë <span className="required">*</span></label>
                <input value={form.name || ''} onChange={e => set('name', e.target.value)} placeholder="Emri i kompanisë"/>
              </div>
              <div className="form-group">
                <label>Personi i Kontaktit</label>
                <input value={form.contactName || ''} onChange={e => set('contactName', e.target.value)} placeholder="Emri kontaktit"/>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email || ''} onChange={e => set('email', e.target.value)} placeholder="email@shembull.com"/>
              </div>
              <div className="form-group">
                <label>Telefon</label>
                <input value={form.phone || ''} onChange={e => set('phone', e.target.value)} placeholder="+355 69 ..."/>
              </div>
            </div>
            <div className="form-group">
              <label>Adresa</label>
              <input value={form.address || ''} onChange={e => set('address', e.target.value)} placeholder="Rruga, Nr..."/>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Qyteti</label>
                <input value={form.city || ''} onChange={e => set('city', e.target.value)} placeholder="Tiranë"/>
              </div>
              <div className="form-group">
                <label>Shteti</label>
                <input value={form.country || ''} onChange={e => set('country', e.target.value)} placeholder="Albania"/>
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
