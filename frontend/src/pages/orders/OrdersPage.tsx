import React, { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { ordersApi, customersApi, productsApi } from '../../services/api'
import toast from 'react-hot-toast'
import { Plus, Search, Eye, Trash2, ShoppingCart, ChevronDown } from 'lucide-react'
import { format } from 'date-fns'

const STATUS_OPTS = [
  { val: '',           label: 'Të gjitha' },
  { val: 'pending',    label: 'Në pritje' },
  { val: 'confirmed',  label: 'Konfirmuar' },
  { val: 'processing', label: 'Në proces' },
  { val: 'shipped',    label: 'Dërguar' },
  { val: 'delivered',  label: 'Dorëzuar' },
  { val: 'cancelled',  label: 'Anuluar' },
]

const statusStyle: Record<string, string> = {
  pending: 'badge-yellow', confirmed: 'badge-blue', processing: 'badge-purple',
  shipped: 'badge-blue', delivered: 'badge-green', cancelled: 'badge-red',
}

export default function OrdersPage() {
  const navigate = useNavigate()
  const [orders, setOrders]     = useState<any[]>([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [status, setStatus]     = useState('')
  const [showModal, setShowModal] = useState(false)
  const [deleting, setDeleting] = useState<any>(null)

  const fetchOrders = useCallback(async () => {
    try {
      const { data } = await ordersApi.getAll({ search: search || undefined, status: status || undefined })
      setOrders(data)
    } catch { toast.error('Gabim') }
    finally { setLoading(false) }
  }, [search, status])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const handleDelete = async () => {
    try { await ordersApi.remove(deleting.id); toast.success('Porosia u fshi'); setDeleting(null); fetchOrders() }
    catch (err: any) { toast.error(err.response?.data?.message || 'Gabim gjatë fshirjes') }
  }

  const fmtALL = (n: number) => new Intl.NumberFormat('sq-AL').format(Math.round(n)) + ' L'

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Porositë</div>
          <div className="page-subtitle">{orders.length} porosi</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16}/> Porosi e Re
        </button>
      </div>

      <div className="search-bar">
        <div className="search-input" style={{ flex:1 }}>
          <Search size={15} color="var(--gray-400)"/>
          <input placeholder="Kërko numrin e porosisë ose klientin..." value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <select value={status} onChange={e => setStatus(e.target.value)} style={{ padding:'7px 12px', width:160 }}>
          {STATUS_OPTS.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
        </select>
      </div>

      <div className="card">
        {loading ? <div className="loading"><ShoppingCart size={28}/></div> : (
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>Nr. Porosisë</th><th>Klienti</th><th>Data</th>
                <th>Artikuj</th><th>Total</th><th>Statusi</th><th>Veprime</th>
              </tr></thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr><td colSpan={7}><div className="empty-state"><ShoppingCart size={32}/><p>Nuk u gjetën porosi</p></div></td></tr>
                ) : orders.map((o: any) => (
                  <tr key={o.id}>
                    <td><span style={{ fontWeight:600, color:'var(--primary)', cursor:'pointer' }} onClick={() => navigate(`/orders/${o.id}`)}>{o.orderNumber}</span></td>
                    <td>{o.customer?.name || '—'}</td>
                    <td style={{ fontSize:12, color:'var(--gray-500)' }}>{format(new Date(o.createdAt), 'dd/MM/yyyy HH:mm')}</td>
                    <td style={{ color:'var(--gray-600)' }}>{o.items?.length || 0} artikuj</td>
                    <td className="fw-600">{fmtALL(o.total)}</td>
                    <td>
                      <span className={`badge ${statusStyle[o.status] || 'badge-gray'}`}>
                        {STATUS_OPTS.find(s => s.val === o.status)?.label || o.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="btn-icon" onClick={() => navigate(`/orders/${o.id}`)}><Eye size={14}/></button>
                        {o.status === 'pending' && (
                          <button className="btn-icon" style={{ color:'var(--danger)' }} onClick={() => setDeleting(o)}><Trash2 size={14}/></button>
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

      {showModal && <NewOrderModal onClose={() => setShowModal(false)} onSaved={() => { setShowModal(false); fetchOrders() }}/>}

      {deleting && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth:380 }}>
            <div className="modal-header"><span className="modal-title">Fshi Porosinë</span></div>
            <div className="modal-body">
              <p>A fshini porosinë <strong>"{deleting.orderNumber}"</strong>?</p>
              <p style={{ fontSize:12, color:'var(--gray-500)', marginTop:8 }}>Stoku do të restaurohet automatikisht.</p>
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

function NewOrderModal({ onClose, onSaved }: any) {
  const [customers, setCustomers] = useState<any[]>([])
  const [products, setProducts]   = useState<any[]>([])
  const [customerId, setCustomerId] = useState('')
  const [notes, setNotes]         = useState('')
  const [discount, setDiscount]   = useState('0')
  const [tax, setTax]             = useState('0')
  const [items, setItems]         = useState<any[]>([{ productId: '', qty: 1, discount: 0 }])
  const [saving, setSaving]       = useState(false)

  useEffect(() => {
    customersApi.getAll().then(r => setCustomers(r.data)).catch(() => {})
    productsApi.getAll({ isActive: true }).then(r => setProducts(r.data)).catch(() => {})
  }, [])

  const addItem    = () => setItems(i => [...i, { productId: '', qty: 1, discount: 0 }])
  const removeItem = (idx: number) => setItems(i => i.filter((_, x) => x !== idx))
  const setItem    = (idx: number, k: string, v: any) =>
    setItems(i => i.map((item, x) => x === idx ? { ...item, [k]: v } : item))

  const getProduct = (id: string) => products.find((p: any) => p.id == id)

  const calcSubtotal = () => items.reduce((sum, it) => {
    const p = getProduct(it.productId)
    if (!p) return sum
    return sum + (p.price * it.qty) - (it.discount || 0)
  }, 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customerId) return toast.error('Zgjidh klientin')
    if (items.some(it => !it.productId || it.qty < 1)) return toast.error('Plotëso të gjithë artikujt')
    setSaving(true)
    try {
      await ordersApi.create({
        customerId: parseInt(customerId),
        notes,
        discount: parseFloat(discount) || 0,
        tax: parseFloat(tax) || 0,
        items: items.map(it => ({ productId: parseInt(it.productId), qty: parseInt(it.qty), discount: parseFloat(it.discount) || 0 })),
      })
      toast.success('Porosia u krijua me sukses!')
      onSaved()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gabim gjatë krijimit të porosisë')
    } finally { setSaving(false) }
  }

  const sub = calcSubtotal()
  const disc = parseFloat(discount) || 0
  const taxAmt = ((sub - disc) * (parseFloat(tax) || 0)) / 100
  const total = sub - disc + taxAmt
  const fmtALL = (n: number) => new Intl.NumberFormat('sq-AL').format(Math.round(n)) + ' L'

  return (
    <div className="modal-overlay">
      <div className="modal modal-lg">
        <div className="modal-header">
          <span className="modal-title">Porosi e Re</span>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>Klienti <span className="required">*</span></label>
              <select value={customerId} onChange={e => setCustomerId(e.target.value)}>
                <option value="">— Zgjidh Klientin —</option>
                {customers.map((c: any) => <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ''}</option>)}
              </select>
            </div>

            {/* Order Items */}
            <div style={{ marginBottom:16 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
                <label style={{ marginBottom:0 }}>Artikujt <span className="required">*</span></label>
                <button type="button" className="btn btn-sm btn-secondary" onClick={addItem}><Plus size={13}/> Shto</button>
              </div>
              {items.map((item, idx) => {
                const prod = getProduct(item.productId)
                return (
                  <div key={idx} style={{ display:'grid', gridTemplateColumns:'2fr 80px 100px auto', gap:8, marginBottom:8, alignItems:'end' }}>
                    <div>
                      {idx === 0 && <label style={{ fontSize:11 }}>Produkti</label>}
                      <select value={item.productId} onChange={e => setItem(idx, 'productId', e.target.value)}>
                        <option value="">— Zgjidh —</option>
                        {products.map((p: any) => (
                          <option key={p.id} value={p.id}>{p.name} — {fmtALL(p.price)} (Stok: {p.stockQty})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      {idx === 0 && <label style={{ fontSize:11 }}>Sasia</label>}
                      <input type="number" min="1" max={prod?.stockQty || 9999} value={item.qty}
                        onChange={e => setItem(idx, 'qty', e.target.value)}/>
                    </div>
                    <div>
                      {idx === 0 && <label style={{ fontSize:11 }}>Zbritje (L)</label>}
                      <input type="number" min="0" value={item.discount}
                        onChange={e => setItem(idx, 'discount', e.target.value)}/>
                    </div>
                    <div style={{ paddingBottom:1 }}>
                      {items.length > 1 && (
                        <button type="button" className="btn-icon" style={{ color:'var(--danger)' }} onClick={() => removeItem(idx)}>
                          <Trash2 size={14}/>
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Zbritje Globale (L)</label>
                <input type="number" min="0" value={discount} onChange={e => setDiscount(e.target.value)}/>
              </div>
              <div className="form-group">
                <label>TVSH (%)</label>
                <input type="number" min="0" max="100" value={tax} onChange={e => setTax(e.target.value)}/>
              </div>
            </div>

            <div className="form-group">
              <label>Shënime</label>
              <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Shënime opsionale..."/>
            </div>

            {/* Summary */}
            <div style={{ background:'var(--gray-50)', borderRadius:8, padding:'12px 16px', border:'1px solid var(--gray-200)' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4, fontSize:13 }}>
                <span>Nëntotali:</span><span>{fmtALL(sub)}</span>
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4, fontSize:13, color:'var(--danger)' }}>
                <span>Zbritje:</span><span>-{fmtALL(disc)}</span>
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8, fontSize:13 }}>
                <span>TVSH:</span><span>{fmtALL(taxAmt)}</span>
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', fontWeight:700, fontSize:16, borderTop:'1px solid var(--gray-200)', paddingTop:8 }}>
                <span>TOTALI:</span><span style={{ color:'var(--primary)' }}>{fmtALL(total)}</span>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Anulo</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Duke krijuar...' : 'Krijo Porosinë'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
