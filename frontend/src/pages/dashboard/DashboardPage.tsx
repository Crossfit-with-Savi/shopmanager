import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { reportsApi, productsApi } from '../../services/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { Package, Users, ShoppingCart, DollarSign, AlertTriangle, TrendingUp } from 'lucide-react'
import { format } from 'date-fns'

const statusLabel: Record<string, { label: string; cls: string }> = {
  pending:    { label: 'Në pritje',    cls: 'badge-yellow' },
  confirmed:  { label: 'Konfirmuar',  cls: 'badge-blue'   },
  processing: { label: 'Në proces',   cls: 'badge-purple' },
  shipped:    { label: 'Dërguar',     cls: 'badge-blue'   },
  delivered:  { label: 'Dorëzuar',    cls: 'badge-green'  },
  cancelled:  { label: 'Anuluar',     cls: 'badge-red'    },
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [stats, setStats]       = useState<any>(null)
  const [chartData, setChartData] = useState<any[]>([])
  const [rates, setRates]       = useState<any>(null)
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statsRes, periodRes, ratesRes] = await Promise.all([
          reportsApi.dashboard(),
          reportsApi.ordersByPeriod(
            new Date(new Date().setDate(new Date().getDate() - 29)).toISOString().split('T')[0],
            new Date().toISOString().split('T')[0]
          ),
          reportsApi.exchangeRates('EUR'),
        ])
        setStats(statsRes.data)
        setChartData(periodRes.data.map((d: any) => ({
          date: format(new Date(d.date), 'dd/MM'),
          Porosi: parseInt(d.count),
          Të_Ardhura: parseFloat(d.revenue || 0),
        })))
        setRates(ratesRes.data)
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  if (loading) return <div className="loading"><Package size={32}/><span>Duke ngarkuar...</span></div>

  const fmtALL = (n: number) => new Intl.NumberFormat('sq-AL').format(Math.round(n)) + ' L'

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">Pasqyrë e sistemit — {format(new Date(), 'dd MMMM yyyy')}</div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Produktet Aktive</div>
            <div className="stat-value">{stats?.totalProducts || 0}</div>
            <div className="stat-sub">
              {stats?.lowStockProducts > 0
                ? <span style={{ color:'var(--warning)' }}>⚠ {stats.lowStockProducts} me stok të ulët</span>
                : '✓ Stok normal'}
            </div>
          </div>
          <div className="stat-icon" style={{ background:'#dbeafe' }}><Package size={22} color="#1e40af"/></div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Klientët</div>
            <div className="stat-value">{stats?.totalCustomers || 0}</div>
            <div className="stat-sub">Klientë aktivë</div>
          </div>
          <div className="stat-icon" style={{ background:'#d1fae5' }}><Users size={22} color="#065f46"/></div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Porositë Totale</div>
            <div className="stat-value">{stats?.totalOrders || 0}</div>
            <div className="stat-sub">{stats?.pending || 0} në pritje</div>
          </div>
          <div className="stat-icon" style={{ background:'#ede9fe' }}><ShoppingCart size={22} color="#5b21b6"/></div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Të Ardhurat Totale</div>
            <div className="stat-value" style={{ fontSize:20 }}>{fmtALL(stats?.revenue || 0)}</div>
            <div className="stat-sub">Mesatare: {fmtALL(stats?.avgOrderValue || 0)}/porosi</div>
          </div>
          <div className="stat-icon" style={{ background:'#fef3c7' }}><DollarSign size={22} color="#92400e"/></div>
        </div>
      </div>

      {/* Charts row */}
      <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:16, marginBottom:16 }}>
        {/* Revenue Chart */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Të Ardhurat — 30 ditët e fundit</span>
            <TrendingUp size={18} color="var(--gray-400)"/>
          </div>
          <div className="card-body" style={{ padding:'16px 16px 8px' }}>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartData}>
                  <XAxis dataKey="date" tick={{ fontSize:11 }} interval={4}/>
                  <YAxis tick={{ fontSize:11 }} tickFormatter={v => (v/1000)+'k'}/>
                  <Tooltip formatter={(v: any) => [fmtALL(v), 'Të Ardhura']}/>
                  <Line type="monotone" dataKey="Të_Ardhura" stroke="#1a56db" strokeWidth={2} dot={false}/>
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ padding:40 }}>Nuk ka të dhëna</div>
            )}
          </div>
        </div>

        {/* Exchange Rates */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Kursi i Këmbimit</span>
            <span style={{ fontSize:11, color:'var(--gray-400)' }}>EUR bazë</span>
          </div>
          <div className="card-body">
            {rates ? (
              <div>
                {Object.entries(rates.rates || {}).map(([cur, val]: any) => (
                  <div key={cur} style={{ display:'flex', justifyContent:'space-between', padding:'10px 0', borderBottom:'1px solid var(--gray-100)' }}>
                    <span style={{ fontWeight:600 }}>{cur}</span>
                    <span style={{ color:'var(--gray-700)' }}>{Number(val).toFixed(2)}</span>
                  </div>
                ))}
                <div style={{ fontSize:11, color:'var(--gray-400)', marginTop:8 }}>
                  Burimi: {rates.source}
                </div>
              </div>
            ) : <div className="loading">Duke ngarkuar...</div>}
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
        {/* Recent Orders */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Porositë e Fundit</span>
            <button className="btn btn-sm btn-secondary" onClick={() => navigate('/orders')}>Shiko të gjitha</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>Nr. Porosisë</th><th>Klienti</th><th>Total</th><th>Statusi</th>
              </tr></thead>
              <tbody>
                {stats?.recentOrders?.length > 0 ? stats.recentOrders.map((o: any) => (
                  <tr key={o.id} style={{ cursor:'pointer' }} onClick={() => navigate(`/orders/${o.id}`)}>
                    <td><span style={{ fontWeight:600, color:'var(--primary)' }}>{o.orderNumber}</span></td>
                    <td>{o.customer?.name || '—'}</td>
                    <td className="fw-600">{fmtALL(o.total)}</td>
                    <td>
                      <span className={`badge ${statusLabel[o.status]?.cls || 'badge-gray'}`}>
                        {statusLabel[o.status]?.label || o.status}
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={4} className="text-center text-muted">Nuk ka porosi</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Alert */}
        <div className="card">
          <div className="card-header">
            <span className="card-title" style={{ display:'flex', alignItems:'center', gap:6 }}>
              <AlertTriangle size={16} color="var(--warning)"/> Stok i Ulët
            </span>
            <button className="btn btn-sm btn-secondary" onClick={() => navigate('/products')}>Menaxho</button>
          </div>
          <LowStockTable />
        </div>
      </div>
    </div>
  )
}

function LowStockTable() {
  const [items, setItems] = useState<any[]>([])
  useEffect(() => {
    productsApi.getLowStock().then(r => setItems(r.data.slice(0, 6))).catch(() => {})
  }, [])
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Produkt</th><th>Stoku</th><th>Min</th></tr></thead>
        <tbody>
          {items.length > 0 ? items.map((p: any) => (
            <tr key={p.id}>
              <td style={{ maxWidth:160, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.name}</td>
              <td><span className="badge badge-red">{p.stockQty}</span></td>
              <td style={{ color:'var(--gray-400)' }}>{p.minStock}</td>
            </tr>
          )) : <tr><td colSpan={3} className="text-center text-muted">Stoku është normal ✓</td></tr>}
        </tbody>
      </table>
    </div>
  )
}
