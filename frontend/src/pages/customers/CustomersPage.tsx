import React, { useEffect, useState, useCallback } from 'react'
import { customersApi } from '../../services/api'
import toast from 'react-hot-toast'
import { Plus, Search, Pencil, Trash2, Users } from 'lucide-react'

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing]     = useState<any>(null)
  const [deleting, setDeleting]   = useState<any>(null)

  const fetchData = useCallback(async () => {
    try { const { data } = await customersApi.getAll(search || undefined); setCustomers(data) }
    catch { toast.error('Gabim') }
    finally { setLoading(false) }
  }, [search])

  useEffect(() => { fetchData() }, [fetchData])

  const handleDelete = async () => {
    try { await customersApi.remove(deleting.id); toast.success('Klienti u fshi'); setDeleting(null); fetchData() }
    catch { toast.error('Gabim gjatë fshirjes') }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Klientët</div>
          <div className="page-subtitle">{customers.length} klientë</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setShowModal(true) }}>
          <Plus size={16}/> Klient i Ri
        </button>
      </div>

      <div className="search-bar">
        <div className="search-input" style={{ flex:1 }}>
          <Search size={15} color="var(--gray-400)"/>
          <input placeholder="Kërko klient, email, telefon..." value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
      </div>

      <div className="card">
        {loading ? <div className="loading"><Users size={28}/></div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Emri</th><th>Email</th><th>Telefon</th><th>Qyteti</th><th>NIPT</th><th>Statusi</th><th>Veprime</th></tr></thead>
              <tbody>
                {customers.length === 0 ? (
                  <tr><td colSpan={7}><div className="empty-state"><Users size={32}/><p>Nuk u gjetën klientë</p></div></td></tr>
                ) : customers.map((c: any) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong></td>
                    <td style={{ color:'var(--primary)', fontSize:13 }}>{c.email || '—'}</td>
                    <td>{c.phone || '—'}</td>
                    <td>{c.city || '—'}</td>
                    <td style={{ fontSize:12, color:'var(--gray-500)' }}>{c.taxNumber || '—'}</td>
                    <td><span className={`badge ${c.isActive ? 'badge-green' : 'badge-gray'}`}>{c.isActive ? 'Aktiv' : 'Joaktiv'}</span></td>
                    <td>
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="btn-icon" onClick={() => { setEditing(c); setShowModal(true) }}><Pencil size={14}/></button>
                        <button className="btn-icon" style={{ color:'var(--danger)' }} onClick={() => setDeleting(c)}><Trash2 size={14}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && <CustomerModal editing={editing} onClose={() => setShowModal(false)} onSaved={() => { setShowModal(false); fetchData() }}/>}

      {deleting && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth:380 }}>
            <div className="modal-header"><span className="modal-title">Fshi Klientin</span></div>
            <div className="modal-body"><p>A fshini klientin <strong>"{deleting.name}"</strong>?</p></div>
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

function CustomerModal({ editing, onClose, onSaved }: any) {
  const [form, setForm]     = useState<any>(editing || { country: 'Albania', isActive: true })
  const [saving, setSaving] = useState(false)
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name?.trim()) return toast.error('Emri kërkohet')
    setSaving(true)
    try {
      if (editing) await customersApi.update(editing.id, form)
      else         await customersApi.create(form)
      toast.success(editing ? 'Klienti u përditësua' : 'Klienti u shtua')
      onSaved()
    } catch (err: any) { toast.error(err.response?.data?.message || 'Gabim') }
    finally { setSaving(false) }
  }

  return (
    <div className="modal-overlay">
      <div className="modal modal-lg">
        <div className="modal-header">
          <span className="modal-title">{editing ? 'Edito Klientin' : 'Klient i Ri'}</span>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-group">
                <label>Emri <span className="required">*</span></label>
                <input value={form.name || ''} onChange={e => set('name', e.target.value)} placeholder="Emri i klientit"/>
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email || ''} onChange={e => set('email', e.target.value)} placeholder="email@shembull.com"/>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Telefon</label>
                <input value={form.phone || ''} onChange={e => set('phone', e.target.value)} placeholder="+355 69 ..."/>
              </div>
              <div className="form-group">
                <label>NIPT</label>
                <input value={form.taxNumber || ''} onChange={e => set('taxNumber', e.target.value)} placeholder="Numri i NIPT-it"/>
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
