import React, { useEffect, useState } from 'react'
import { categoriesApi } from '../../services/api'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Tag } from 'lucide-react'

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading]       = useState(true)
  const [showModal, setShowModal]   = useState(false)
  const [editing, setEditing]       = useState<any>(null)
  const [deleting, setDeleting]     = useState<any>(null)

  const fetch = async () => {
    try { const { data } = await categoriesApi.getAll(); setCategories(data) }
    catch { toast.error('Gabim në ngarkimin e kategorive') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetch() }, [])

  const handleDelete = async () => {
    try { await categoriesApi.remove(deleting.id); toast.success('Kategoria u fshi'); setDeleting(null); fetch() }
    catch { toast.error('Gabim gjatë fshirjes') }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Kategorit</div>
          <div className="page-subtitle">{categories.length} kategori</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setShowModal(true) }}>
          <Plus size={16}/> Kategori e Re
        </button>
      </div>

      <div className="card">
        {loading ? <div className="loading"><Tag size={28}/></div> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Emri</th><th>Përshkrimi</th><th>Statusi</th><th>Veprime</th></tr></thead>
              <tbody>
                {categories.length === 0 ? (
                  <tr><td colSpan={5}><div className="empty-state"><Tag size={32}/><p>Nuk ka kategori</p></div></td></tr>
                ) : categories.map((c: any) => (
                  <tr key={c.id}>
                    <td style={{ color:'var(--gray-400)', fontSize:12 }}>#{c.id}</td>
                    <td><strong>{c.name}</strong></td>
                    <td style={{ color:'var(--gray-500)', maxWidth:300 }}>{c.description || '—'}</td>
                    <td><span className={`badge ${c.isActive ? 'badge-green' : 'badge-gray'}`}>{c.isActive ? 'Aktive' : 'Joaktive'}</span></td>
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

      {showModal && (
        <CategoryModal editing={editing} onClose={() => setShowModal(false)} onSaved={() => { setShowModal(false); fetch() }}/>
      )}

      {deleting && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth:380 }}>
            <div className="modal-header"><span className="modal-title">Fshi Kategorinë</span></div>
            <div className="modal-body"><p>A fshini kategorinë <strong>"{deleting.name}"</strong>?</p></div>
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

function CategoryModal({ editing, onClose, onSaved }: any) {
  const [form, setForm]     = useState<any>(editing || { isActive: true })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name?.trim()) return toast.error('Emri kërkohet')
    setSaving(true)
    try {
      if (editing) await categoriesApi.update(editing.id, form)
      else         await categoriesApi.create(form)
      toast.success(editing ? 'Kategoria u përditësua' : 'Kategoria u shtua')
      onSaved()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gabim')
    } finally { setSaving(false) }
  }

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{editing ? 'Edito Kategorinë' : 'Kategori e Re'}</span>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>Emri <span className="required">*</span></label>
              <input value={form.name || ''} onChange={e => setForm((f:any) => ({...f, name: e.target.value}))} placeholder="p.sh. Elektronike"/>
            </div>
            <div className="form-group">
              <label>Përshkrimi</label>
              <textarea rows={3} value={form.description || ''} onChange={e => setForm((f:any) => ({...f, description: e.target.value}))} placeholder="Përshkrim opsional..."/>
            </div>
            <div className="form-group">
              <label>Statusi</label>
              <select value={form.isActive ? '1' : '0'} onChange={e => setForm((f:any) => ({...f, isActive: e.target.value === '1'}))}>
                <option value="1">Aktive</option><option value="0">Joaktive</option>
              </select>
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
