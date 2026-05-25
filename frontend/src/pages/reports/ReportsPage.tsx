import React, { useEffect, useState } from 'react'
import { reportsApi } from '../../services/api'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts'
import { BarChart3, TrendingUp, Package, Users } from 'lucide-react'

const COLORS = ['#1a56db','#057a55','#b45309','#e02424','#6d28d9','#0891b2','#be185d']

export default function ReportsPage() {
  const [bestSelling, setBestSelling]   = useState<any[]>([])
  const [byCustomer, setByCustomer]     = useState<any[]>([])
  const [stockValue, setStockValue]     = useState<any[]>([])
  const [lowStock, setLowStock]         = useState<any[]>([])
  const [rates, setRates]               = useState<any>(null)
  const [loading, setLoading]           = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [bs, bc, sv, ls, ex] = await Promise.all([
          reportsApi.bestSelling(),
          reportsApi.ordersByCustomer(),
          reportsApi.stockValue(),
          reportsApi.lowStock(),
          reportsApi.exchangeRates(),
        ])
        setBestSelling(bs.data.map((d: any) => ({ ...d, totalSold: parseInt(d.totalSold) })))
        setByCustomer(bc.data)
        setStockValue(sv.data.map((d: any) => ({
          ...d,
          saleValue: parseFloat(d.saleValue || 0),
          costValue: parseFloat(d.costValue || 0),
        })))
        setLowStock(ls.data)
        setRates(ex.data)
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    fetchAll()
  }, [])

  const fmtALL = (n: number) => new Intl.NumberFormat('sq-AL').format(Math.round(n)) + ' L'
  const totalStock = stockValue.reduce((s, r) => s + r.saleValue, 0)

  if (loading) return <div className="loading"><BarChart3 size={32}/><span>Duke ngarkuar raportet...</span></div>

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Raporte & Analitikë</div>
          <div className="page-subtitle">Pasqyrë e performancës së dyqanit</div>
        </div>
      </div>

      {/* Row 1: Best selling + Stock by category */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Produktet Më të Shitura</span>
            <TrendingUp size={16} color="var(--gray-400)"/>
          </div>
          <div className="card-body" style={{ padding:'12px 12px 4px' }}>
            {bestSelling.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={bestSelling.slice(0, 7)} layout="vertical" margin={{ left: 60 }}>
                  <XAxis type="number" tick={{ fontSize:11 }}/>
                  <YAxis type="category" dataKey="productName" tick={{ fontSize:11 }} width={100}
                    tickFormatter={(v: string) => v.length > 14 ? v.slice(0, 13) + '…' : v}/>
                  <Tooltip formatter={(v: any) => [v + ' cope', 'Shitur']}/>
                  <Bar dataKey="totalSold" fill="#1a56db" radius={[0,4,4,0]}/>
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="empty-state">Nuk ka të dhëna</div>}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Vlera e Stokut sipas Kategorisë</span>
            <Package size={16} color="var(--gray-400)"/>
          </div>
          <div className="card-body" style={{ padding:'12px' }}>
            {stockValue.length > 0 ? (
              <div style={{ display:'flex', alignItems:'center', gap:16 }}>
                <ResponsiveContainer width="60%" height={200}>
                  <PieChart>
                    <Pie data={stockValue} dataKey="saleValue" nameKey="category" cx="50%" cy="50%" outerRadius={80}>
                      {stockValue.map((_: any, i: number) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]}/>
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: any) => fmtALL(v)}/>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ flex:1 }}>
                  {stockValue.map((r: any, i: number) => (
                    <div key={i} style={{ display:'flex', alignItems:'center', gap:6, marginBottom:6, fontSize:12 }}>
                      <div style={{ width:10, height:10, borderRadius:2, background:COLORS[i % COLORS.length], flexShrink:0 }}/>
                      <span style={{ flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{r.category}</span>
                      <span style={{ fontWeight:600, fontSize:11 }}>{((r.saleValue/totalStock)*100).toFixed(1)}%</span>
                    </div>
                  ))}
                  <div style={{ borderTop:'1px solid var(--gray-200)', paddingTop:8, marginTop:4, fontWeight:700, fontSize:13 }}>
                    Totali: {fmtALL(totalStock)}
                  </div>
                </div>
              </div>
            ) : <div className="empty-state">Nuk ka të dhëna</div>}
          </div>
        </div>
      </div>

      {/* Row 2: Orders by customer + Exchange rates */}
      <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:16, marginBottom:16 }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Top Klientët sipas Shitjeve</span>
            <Users size={16} color="var(--gray-400)"/>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Klienti</th><th>Email</th><th>Porosi</th><th>Totali Shpenzuar</th><th>Mesatare</th></tr></thead>
              <tbody>
                {byCustomer.length === 0 ? (
                  <tr><td colSpan={6} className="text-center text-muted">Nuk ka të dhëna</td></tr>
                ) : byCustomer.slice(0, 8).map((c: any, i: number) => (
                  <tr key={c.customerId}>
                    <td style={{ color:'var(--gray-400)', fontWeight:600 }}>#{i + 1}</td>
                    <td><strong>{c.customerName}</strong></td>
                    <td style={{ fontSize:12, color:'var(--gray-500)' }}>{c.email || '—'}</td>
                    <td><span className="badge badge-blue">{c.totalOrders}</span></td>
                    <td className="fw-600">{fmtALL(parseFloat(c.totalSpent))}</td>
                    <td style={{ color:'var(--gray-500)' }}>{fmtALL(parseFloat(c.avgOrder))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Kursi i Këmbimit</span>
          </div>
          <div className="card-body">
            {rates ? (
              <>
                {Object.entries(rates.rates || {}).map(([cur, val]: any) => (
                  <div key={cur} style={{ display:'flex', justifyContent:'space-between', padding:'10px 0', borderBottom:'1px solid var(--gray-100)', fontSize:14 }}>
                    <span style={{ fontWeight:600 }}>1 EUR → {cur}</span>
                    <span style={{ color:'var(--primary)', fontWeight:600 }}>{Number(val).toFixed(3)}</span>
                  </div>
                ))}
                <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:10 }}>Burimi: {rates.source}</div>
              </>
            ) : <div className="empty-state">Nuk ka të dhëna</div>}
          </div>
        </div>
      </div>

      {/* Row 3: Low stock report */}
      <div className="card">
        <div className="card-header">
          <span className="card-title" style={{ display:'flex', alignItems:'center', gap:6 }}>
            ⚠️ Raporti i Stokut të Ulët
          </span>
          <span className="badge badge-red">{lowStock.length} produkte</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>SKU</th><th>Produkti</th><th>Kategoria</th><th>Furnitori</th><th>Stoku Aktual</th><th>Stoku Minimal</th><th>Diferenca</th></tr></thead>
            <tbody>
              {lowStock.length === 0 ? (
                <tr><td colSpan={7} className="text-center" style={{ padding:24, color:'var(--success)' }}>✓ Të gjithë produktet kanë stok të mjaftueshëm</td></tr>
              ) : lowStock.map((p: any) => (
                <tr key={p.id}>
                  <td><code style={{ fontSize:11, background:'var(--gray-100)', padding:'2px 5px', borderRadius:4 }}>{p.sku}</code></td>
                  <td><strong>{p.name}</strong></td>
                  <td><span className="badge badge-blue">{p.category || '—'}</span></td>
                  <td style={{ color:'var(--gray-500)' }}>{p.supplier || '—'}</td>
                  <td><span className="badge badge-red">{p.stockQty}</span></td>
                  <td style={{ color:'var(--gray-500)' }}>{p.minStock}</td>
                  <td style={{ color:'var(--danger)', fontWeight:600 }}>-{p.minStock - p.stockQty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
