import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ordersApi } from '../../services/api'
import toast from 'react-hot-toast'
import { ArrowLeft, Package } from 'lucide-react'
import { format } from 'date-fns'

const STATUS_FLOW = ['pending','confirmed','processing','shipped','delivered']
const STATUS_LABELS: Record<string,string> = {
  pending:'Në pritje', confirmed:'Konfirmuar', processing:'Në proces',
  shipped:'Dërguar', delivered:'Dorëzuar', cancelled:'Anuluar',
}
const STATUS_STYLE: Record<string,string> = {
  pending:'badge-yellow', confirmed:'badge-blue', processing:'badge-purple',
  shipped:'badge-blue', delivered:'badge-green', cancelled:'badge-red',
}

export default function OrderDetailPage() {
  const { id }     = useParams()
  const navigate   = useNavigate()
  const [order, setOrder]     = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)

  const fetch = async () => {
    try { const { data } = await ordersApi.getOne(Number(id)); setOrder(data) }
    catch { toast.error('Porosia nuk u gjet'); navigate('/orders') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetch() }, [id])

  const updateStatus = async (status: string) => {
    setUpdating(true)
    try {
      await ordersApi.updateStatus(Number(id), status)
      toast.success(`Statusi ndryshoi: ${STATUS_LABELS[status]}`)
      fetch()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gabim')
    } finally { setUpdating(false) }
  }

  if (loading) return <div className="loading"><Package size={28}/></div>
  if (!order)  return null

  const fmtALL = (n: number) => new Intl.NumberFormat('sq-AL').format(Math.round(n)) + ' L'
  const isCancelled = order.status === 'cancelled'

  return (
    <div>
      <div className="page-header">
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/orders')}>
            <ArrowLeft size={14}/> Kthehu
          </button>
          <div>
            <div className="page-title">{order.orderNumber}</div>
            <div className="page-subtitle">{format(new Date(order.createdAt), 'dd MMMM yyyy, HH:mm')}</div>
          </div>
        </div>
        <span className={`badge ${STATUS_STYLE[order.status]} `} style={{ fontSize:13, padding:'5px 12px' }}>
          {STATUS_LABELS[order.status]}
        </span>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 360px', gap:16 }}>
        {/* Left */}
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          {/* Status stepper */}
          {!isCancelled && (
            <div className="card">
              <div className="card-header"><span className="card-title">Ndryshimi i Statusit</span></div>
              <div className="card-body">
                <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                  {STATUS_FLOW.map(s => (
                    <button key={s} disabled={updating || order.status === s}
                      className={`btn ${order.status === s ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                      onClick={() => updateStatus(s)}>
                      {STATUS_LABELS[s]}
                    </button>
                  ))}
                  <button disabled={updating || isCancelled}
                    className="btn btn-danger btn-sm" onClick={() => updateStatus('cancelled')}>
                    Anulo
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Items */}
          <div className="card">
            <div className="card-header"><span className="card-title">Artikujt e Porosisë</span></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Produkti</th><th>SKU</th><th>Çmimi</th><th>Sasia</th><th>Zbritje</th><th>Total</th></tr></thead>
                <tbody>
                  {order.items?.map((item: any) => (
                    <tr key={item.id}>
                      <td><strong>{item.product?.name}</strong></td>
                      <td><code style={{ fontSize:11, background:'var(--gray-100)', padding:'2px 5px', borderRadius:4 }}>{item.product?.sku}</code></td>
                      <td>{fmtALL(item.unitPrice)}</td>
                      <td>{item.qty} {item.product?.unit}</td>
                      <td style={{ color:'var(--danger)' }}>{item.discount > 0 ? `-${fmtALL(item.discount)}` : '—'}</td>
                      <td className="fw-600">{fmtALL(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {order.notes && (
            <div className="card">
              <div className="card-header"><span className="card-title">Shënime</span></div>
              <div className="card-body"><p style={{ color:'var(--gray-600)' }}>{order.notes}</p></div>
            </div>
          )}
        </div>

        {/* Right */}
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          {/* Customer */}
          <div className="card">
            <div className="card-header"><span className="card-title">Klienti</span></div>
            <div className="card-body">
              <div style={{ fontWeight:600, fontSize:15, marginBottom:4 }}>{order.customer?.name}</div>
              {order.customer?.email && <div style={{ color:'var(--primary)', fontSize:13 }}>{order.customer.email}</div>}
              {order.customer?.phone && <div style={{ color:'var(--gray-500)', fontSize:13 }}>{order.customer.phone}</div>}
              {order.customer?.address && <div style={{ color:'var(--gray-500)', fontSize:13, marginTop:4 }}>{order.customer.address}, {order.customer.city}</div>}
            </div>
          </div>

          {/* Totals */}
          <div className="card">
            <div className="card-header"><span className="card-title">Detajet e Pagesës</span></div>
            <div className="card-body">
              {[
                { label:'Nëntotali',   val: fmtALL(order.subtotal) },
                { label:'Zbritje',     val: `-${fmtALL(order.discount)}`, color: order.discount > 0 ? 'var(--danger)' : undefined },
                { label:'TVSH',        val: fmtALL(order.tax) },
              ].map(row => (
                <div key={row.label} style={{ display:'flex', justifyContent:'space-between', marginBottom:8, fontSize:13 }}>
                  <span style={{ color:'var(--gray-500)' }}>{row.label}:</span>
                  <span style={{ color: row.color }}>{row.val}</span>
                </div>
              ))}
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:16, fontWeight:700, borderTop:'1px solid var(--gray-200)', paddingTop:10, marginTop:4 }}>
                <span>TOTALI:</span>
                <span style={{ color:'var(--primary)' }}>{fmtALL(order.total)}</span>
              </div>
              <div style={{ marginTop:8, fontSize:12, color:'var(--gray-400)' }}>
                Monedha: {order.currency} | Kursi: {order.exchangeRate}
              </div>
            </div>
          </div>

          {/* Meta */}
          <div className="card">
            <div className="card-header"><span className="card-title">Informacione</span></div>
            <div className="card-body">
              {[
                { label:'Nr. Porosisë', val: order.orderNumber },
                { label:'Krijuar nga',  val: order.createdBy?.name || '—' },
                { label:'Data',         val: format(new Date(order.createdAt), 'dd/MM/yyyy HH:mm') },
                { label:'Përditësuar',  val: format(new Date(order.updatedAt), 'dd/MM/yyyy HH:mm') },
              ].map(row => (
                <div key={row.label} style={{ display:'flex', justifyContent:'space-between', marginBottom:6, fontSize:13 }}>
                  <span style={{ color:'var(--gray-500)' }}>{row.label}:</span>
                  <span style={{ fontWeight:500 }}>{row.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
