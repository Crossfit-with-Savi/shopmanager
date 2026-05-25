import React, { useEffect, useState, useCallback } from 'react'
import { productsApi, categoriesApi, suppliersApi } from '../../services/api'
import toast from 'react-hot-toast'
import { Plus, Search, Pencil, Trash2, Package, AlertTriangle } from 'lucide-react'

const UNITS = ['cope', 'kg', 'g', 'l', 'ml', 'pako', 'kuti', 'm', 'çift']

export default function ProductsPage() {
  const [products, setProducts]     = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [suppliers, setSuppliers]   = useState<any[]>([])
  const [loading, setLoading]       = useState(true)
  const [search, setSearch]         = useState('')
  const [catFilter, setCatFilter]   = useState('')
  const [showModal, setShowModal]   = useState(false)
  const [editing, setEditing]       = useState<any>(null)
  const [deleting, setDeleting]     = useState<any>(null)

  const fetchProducts = useCallback(async () => {
    try {
      const { data } = await productsApi.getAll({ search: search || undefined, categoryId: catFilter || undefined })
      setProducts(data)
    } catch { toast.error('Gabim në ngarkimin e produkteve') }
    finally { setLoading(false) }
  }, [search, catFilter])

  useEffect(() => {
    categoriesApi.getAll().then(r => setCategories(r.data)).catch(() => {})
    suppliersApi.getAll().then(r => setSuppliers(r.data)).catch(() => {})
  }, [])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  const handleDelete = async () => {
    try {
      await productsApi.remove(deleting.id)
      toast.success('Produkti u fshi')
      setDeleting(null)
      fetchProducts()
    } catch { toast.error('Gabim gjatë fshirjes') }
  }

  const fmtALL = (n: number) => new Intl.NumberFormat('sq-AL').format(n) + ' L'

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Produktet</div>
          <div className="page-subtitle">{products.length} produkte gjithsej</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setShowModal(true) }}>
          <Plus size={16}/> Produkt i Ri
        </button>
      </div>

      <div className="search-bar">
        <div className="search-input" style={{ flex:1 }}>
          <Search size={15} color="var(--gray-400)"/>
          <input placeholder="Kërko produkt, SKU..." value={search}
            onChange={e => setSearch(e.target.value)}/>
        </div>
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
          style={{ width:180, padding:'7px 12px' }}>
          <option value="">Të gjitha kategoritë</option>
          {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading"><Package size={28}/><span>Duke ngarkuar...</span></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>SKU</th><th>Emri</th><th>Kategoria</th><th>Çmimi</th>
                  <th>Stoku</th><th>Furnitori</th><th>Statusi</th><th>Veprime</th>
                </tr>
              </thead>
              <tbody>
                {products.length === 0 ? (
                  <tr><td colSpan={8}><div className="empty-state"><Package size={32}/><p>Nuk u gjetën produkte</p></div></td></tr>
                ) : products.map((p: any) => (
                  <tr key={p.id}>
                    <td><code style={{ fontSize:12, background:'var(--gray-100)', padding:'2px 6px', borderRadius:4 }}>{p.sku}</code></td>
                    <td>
                      <div style={{ fontWeight:500 }}>{p.name}</div>
                      {p.subProducts?.length > 0 && <div style={{ fontSize:11, color:'var(--gray-400)' }}>{p.subProducts.length} nënprodukte</div>}
                    </td>
                    <td><span className="badge badge-blue">{p.category?.name || '—'}</span></td>
                    <td className="fw-600">{fmtALL(p.price)}</td>
                    <td>
                      <span className={`badge ${p.stockQty <= p.minStock ? 'badge-red' : 'badge-green'}`}>
                        {p.stockQty <= p.minStock && <AlertTriangle size={10} style={{ marginRight:2 }}/>}
                        {p.stockQty} {p.unit}
                      </span>
                    </td>
                    <td style={{ color:'var(--gray-500)', fontSize:13 }}>{p.supplier?.name || '—'}</td>
                    <td>
                      <span className={`badge ${p.isActive ? 'badge-green' : 'badge-gray'}`}>
                        {p.isActive ? 'Aktiv' : 'Joaktiv'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="btn-icon" onClick={() => { setEditing(p); setShowModal(true) }}><Pencil size={14}/></button>
                        <button className="btn-icon" style={{ color:'var(--danger)' }} onClick={() => setDeleting(p)}><Trash2 size={14}/></button>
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
        <ProductModal
          editing={editing}
          categories={categories}
          suppliers={suppliers}
          products={products}
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); fetchProducts() }}
        />
      )}

      {deleting && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth:400 }}>
            <div className="modal-header"><span className="modal-title">Konfirmo Fshirjen</span></div>
            <div className="modal-body">
              <p>A jeni të sigurt që doni të fshini produktin <strong>"{deleting.name}"</strong>?</p>
            </div>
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

function ProductModal({ editing, categories, suppliers, products, onClose, onSaved }: any) {
  const isEdit = !!editing
  const [form, setForm]     = useState<any>(editing || { isActive: true, unit: 'cope', stockQty: 0, minStock: 5, costPrice: 0 })
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<any>({})

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }))

  const validate = () => {
    const e: any = {}
    if (!form.sku?.trim())  e.sku  = 'SKU kërkohet'
    if (!form.name?.trim()) e.name = 'Emri kërkohet'
    if (!form.price || form.price <= 0) e.price = 'Çmim i vlefshëm kërkohet'
    if (!form.categoryId)   e.categoryId = 'Kategoria kërkohet'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSaving(true)
    try {
      const payload = {
        ...form,
        price:      parseFloat(form.price),
        costPrice:  parseFloat(form.costPrice || 0),
        stockQty:   parseInt(form.stockQty || 0),
        minStock:   parseInt(form.minStock || 5),
        categoryId: parseInt(form.categoryId),
        supplierId: form.supplierId ? parseInt(form.supplierId) : undefined,
        parentId:   form.parentId   ? parseInt(form.parentId)   : undefined,
      }
      if (isEdit) await productsApi.update(editing.id, payload)
      else        await productsApi.create(payload)
      toast.success(isEdit ? 'Produkti u përditësua' : 'Produkti u shtua')
      onSaved()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gabim gjatë ruajtjes')
    } finally { setSaving(false) }
  }

  return (
    <div className="modal-overlay">
      <div className="modal modal-lg">
        <div className="modal-header">
          <span className="modal-title">{isEdit ? 'Edito Produktin' : 'Produkt i Ri'}</span>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-group">
                <label>SKU <span className="required">*</span></label>
                <input value={form.sku || ''} onChange={e => set('sku', e.target.value)}
                  className={errors.sku ? 'error' : ''} placeholder="p.sh. EL-001"/>
                {errors.sku && <div className="input-error">{errors.sku}</div>}
              </div>
              <div className="form-group">
                <label>Emri <span className="required">*</span></label>
                <input value={form.name || ''} onChange={e => set('name', e.target.value)}
                  className={errors.name ? 'error' : ''} placeholder="Emri i produktit"/>
                {errors.name && <div className="input-error">{errors.name}</div>}
              </div>
            </div>

            <div className="form-group">
              <label>Përshkrimi</label>
              <textarea rows={2} value={form.description || ''} onChange={e => set('description', e.target.value)}
                placeholder="Përshkrimi i produktit..."/>
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label>Çmimi Shitjes (L) <span className="required">*</span></label>
                <input type="number" min="0" step="0.01" value={form.price || ''} onChange={e => set('price', e.target.value)}
                  className={errors.price ? 'error' : ''}/>
                {errors.price && <div className="input-error">{errors.price}</div>}
              </div>
              <div className="form-group">
                <label>Çmimi Blerjes (L)</label>
                <input type="number" min="0" step="0.01" value={form.costPrice || ''} onChange={e => set('costPrice', e.target.value)}/>
              </div>
              <div className="form-group">
                <label>Njësia</label>
                <select value={form.unit || 'cope'} onChange={e => set('unit', e.target.value)}>
                  {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label>Stoku Aktual</label>
                <input type="number" min="0" value={form.stockQty ?? 0} onChange={e => set('stockQty', e.target.value)}/>
              </div>
              <div className="form-group">
                <label>Stoku Minimal</label>
                <input type="number" min="0" value={form.minStock ?? 5} onChange={e => set('minStock', e.target.value)}/>
              </div>
              <div className="form-group">
                <label>Statusi</label>
                <select value={form.isActive ? '1' : '0'} onChange={e => set('isActive', e.target.value === '1')}>
                  <option value="1">Aktiv</option>
                  <option value="0">Joaktiv</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Kategoria <span className="required">*</span></label>
                <select value={form.categoryId || ''} onChange={e => set('categoryId', e.target.value)}
                  className={errors.categoryId ? 'error' : ''}>
                  <option value="">— Zgjidh Kategorinë —</option>
                  {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {errors.categoryId && <div className="input-error">{errors.categoryId}</div>}
              </div>
              <div className="form-group">
                <label>Furnitori</label>
                <select value={form.supplierId || ''} onChange={e => set('supplierId', e.target.value)}>
                  <option value="">— Pa Furnitor —</option>
                  {suppliers.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Produkt Prind (Nënprodukt)</label>
                <select value={form.parentId || ''} onChange={e => set('parentId', e.target.value)}>
                  <option value="">— Produkt i Pavarur —</option>
                  {products.filter((p: any) => !editing || p.id !== editing.id).map((p: any) =>
                    <option key={p.id} value={p.id}>{p.name}</option>
                  )}
                </select>
              </div>
              <div className="form-group">
                <label>URL Imazhi</label>
                <input value={form.imageUrl || ''} onChange={e => set('imageUrl', e.target.value)} placeholder="https://..."/>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Anulo</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Duke ruajtur...' : isEdit ? 'Ruaj Ndryshimet' : 'Shto Produktin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
